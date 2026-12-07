import assert from 'node:assert/strict';

/**
 * Scénarios de bout en bout du module Finances.
 * Lancez une instance isolée :
 *   cd back && DB_FILE=./data/finance-smoke.sqlite DATABASE_URL= PORT=3100 npm start
 * puis :
 *   API_BASE=http://localhost:3100/api node scripts/finance-smoke.mjs
 */
const BASE = process.env.API_BASE || 'http://localhost:3100/api';
const uniq = `FIN${Date.now().toString().slice(-8)}`;
const platform = { token: '' };
let schoolToken = '';


async function raw(method, path, { token = schoolToken, body, allow = [200, 201, 204] } = {}) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!allow.includes(response.status)) {
    throw new Error(`${method} ${path} -> ${response.status} : ${text.slice(0, 300)}`);
  }
  return { status: response.status, data };
}

const get = async (path, token) => (await raw('GET', path, { token })).data;
const post = async (path, body, token) => (await raw('POST', path, { token, body })).data;
const put = async (path, body, token) => (await raw('PUT', path, { token, body })).data;
const del = (path, token) => raw('DELETE', path, { token });

function pass(label) {
  console.log(`PASS ${label}`);
}

function invoiceOf(account, predicate) {
  return account.invoices.find(predicate);
}

{
  /* ------------------------------------------------------------------ */
  pass('0. health');
  const health = await get('/health', '');
  assert.equal(health.status, 'ok');

  const login = await post('/auth/login', { username: 'admin', password: 'admin123' }, '');
  platform.token = login.token;
  assert(platform.token, 'jeton plateforme manquant');

  const school = await post(
    '/schools',
    {
      name: `École Finance ${uniq}`,
      code: uniq,
      type: 'Collège',
      city: 'Cotonou',
      country: 'Bénin',
      admin: {
        name: 'Admin Finance',
        username: `finance_${uniq}`.toLowerCase(),
        password: 'Finance2026!',
        email: `finance_${uniq}@example.com`,
      },
    },
    platform.token,
  );
  assert(school.establishment.id);
  const schoolLogin = await post(
    '/auth/login',
    { username: `finance_${uniq}`.toLowerCase(), password: 'Finance2026!' },
    '',
  );
  schoolToken = schoolLogin.token;
  assert(schoolLogin.permissions.includes('finance.manage'), 'permissions finance manquantes');
  pass('1. établissement et compte administrateur créés');

  /* ------------------------------------------------------------------ */
  const overview = await get('/academics/overview');
  const year = overview.years.find((item) => item.isActive) ?? overview.years[0];
  const schoolClass = overview.classes[0];
  const level = overview.levels.find((item) => item.id === schoolClass.levelId);
  assert(year && schoolClass && level, 'paramétrage académique par défaut absent');
  const today = new Date().toISOString().slice(0, 10);

  const category = await post('/finance/categories', {
    name: `Scolarité ${uniq}`,
    description: 'Frais de scolarité annuels',
    defaultPeriodicity: 'unique',
  });
  const fee = await post('/finance/fees', {
    categoryId: category.id,
    academicYearId: year.id,
    levelId: level.id,
    classId: schoolClass.id,
    label: `Scolarité ${uniq}`,
    amount: 100000,
    periodicity: 'unique',
    installments: 1,
    firstDueDate: today,
    mandatory: true,
    active: true,
  });
  pass('2. catégorie et tarif standard créés');

  /* ------------------------------------------------------------------ */
  const student = await post('/students', {
    firstName: 'Awa',
    lastName: `Test${uniq}`,
    gender: 'F',
    birthDate: '2012-05-10',
    classId: schoolClass.id,
    parentName: 'Parent Test',
    parentPhone: '+22990000000',
  });
  let account = await get(`/finance/students/${student.id}/account?academicYearId=${year.id}`);
  assert.equal(account.invoices.length, 1, 'la facture d’inscription doit être générée');
  const firstInvoice = account.invoices[0];
  assert.equal(firstInvoice.invoice.amount, 100000, 'montant de la facture incorrect');
  assert.equal(account.summary.invoiced, 100000);
  assert.equal(account.summary.balance, 100000);
  assert.equal(account.fees?.length ?? account.invoices.length, 1);
  pass('3. inscription → facture individuelle générée automatiquement');

  /* ------------------------------------------------------------------ */
  const regeneration = await post('/finance/generate', { academicYearId: year.id });
  assert.equal(regeneration.invoices, 0, 'la génération ne doit pas dupliquer les factures');
  account = await get(`/finance/students/${student.id}/account?academicYearId=${year.id}`);
  assert.equal(account.invoices.length, 1);
  pass('4. anti-double facturation sur une nouvelle génération');

  /* ------------------------------------------------------------------ */
  const partial = await post('/finance/payments', {
    studentId: student.id,
    amount: 40000,
    method: 'espece',
    date: today,
    note: 'Premier versement',
    invoiceId: firstInvoice.invoice.id,
  });
  assert(partial.receiptNumber, 'numéro de reçu manquant');
  account = await get(`/finance/students/${student.id}/account?academicYearId=${year.id}`);
  assert.equal(account.invoices[0].status, 'partielle');
  assert.equal(account.invoices[0].paid, 40000);
  assert.equal(account.invoices[0].balance, 60000);
  const receipts = await get(`/finance/receipts?search=${encodeURIComponent(student.matricule)}`);
  assert(receipts.some((row) => row.id === partial.id), 'le reçu doit être listé');
  pass('5. paiement partiel, statut et reçu');

  const overpay = await raw('POST', '/finance/payments', {
    body: {
      studentId: student.id,
      amount: 70000,
      method: 'espece',
      date: today,
      note: 'Trop-perçu',
      invoiceId: firstInvoice.invoice.id,
    },
    allow: [400],
  });
  assert.match(String(overpay.data.message), /solde|montant/i);
  pass('6. trop-perçu refusé');

  /* ------------------------------------------------------------------ */
  const feeRow = await get(`/finance/student-fees?studentId=${student.id}`);
  assert.equal(feeRow.length, 1);
  await put(`/finance/student-fees/${feeRow[0].id}`, { amount: 150000 });
  account = await get(`/finance/students/${student.id}/account?academicYearId=${year.id}`);
  assert.equal(account.invoices.length, 1, 'aucune facture ne doit être ajoutée sur une facture partiellement payée');
  assert.equal(account.invoices[0].invoice.amount, 100000, 'une facture émise ne se modifie jamais');
  pass('7. modification tarifaire sans impact rétroactif');

  /* ------------------------------------------------------------------ */
  const full = await post('/finance/payments', {
    studentId: student.id,
    amount: 60000,
    method: 'mobile',
    date: today,
    note: 'Solde',
    invoiceId: firstInvoice.invoice.id,
  });
  account = await get(`/finance/students/${student.id}/account?academicYearId=${year.id}`);
  assert.equal(account.invoices[0].status, 'payee');
  assert.equal(account.summary.balance, 0);
  pass('8. paiement du solde → facture payée');

  await put(`/finance/payments/${full.id}/cancel`, { reason: 'Test annulation avec trace' });
  account = await get(`/finance/students/${student.id}/account?academicYearId=${year.id}`);
  assert.equal(account.invoices[0].status, 'partielle');
  assert.equal(account.invoices[0].balance, 60000);
  const cancelledPayment = (await get('/finance/payments')).find((row) => row.id === full.id);
  assert.equal(cancelledPayment.status, 'annule');
  assert.equal(cancelledPayment.cancelReason, 'Test annulation avec trace');
  pass('9. annulation de paiement traçable et solde recalculé');

  const replacement = await post('/finance/payments', {
    studentId: student.id,
    amount: 60000,
    method: 'mobile',
    date: today,
    note: 'Réencaissement',
    invoiceId: firstInvoice.invoice.id,
  });
  assert(replacement.receiptNumber);
  pass('10. réencaissement après annulation');

  /* ------------------------------------------------------------------ */
  await put(`/finance/student-fees/${feeRow[0].id}`, {
    amount: 120000,
    applyToUnpaid: true,
  });
  account = await get(`/finance/students/${student.id}/account?academicYearId=${year.id}`);
  assert.equal(account.invoices.length, 1, 'une facture payée ne doit pas être régénérée');
  assert.equal(account.invoices[0].invoice.amount, 100000, 'une facture payée reste immuable');
  pass('11. application d’un nouveau tarif : les factures payées sont intactes');

  /* ------------------------------------------------------------------ */
  const manual = await post('/finance/invoices', {
    studentId: student.id,
    academicYearId: year.id,
    label: `Frais examen ${uniq}`,
    lines: [{ label: 'Frais d’examen', amount: 25000 }],
    dueDate: today,
    lifecycle: 'emise',
  });
  assert.equal(manual.invoice.amount, 25000);
  await put(`/finance/invoices/${manual.invoice.id}/cancel`, { reason: 'Créée par erreur' });
  const allInvoices = await get(
    `/finance/invoices?studentId=${student.id}&academicYearId=${year.id}&includeCancelled=1`,
  );
  assert(allInvoices.some((row) => row.invoice.id === manual.invoice.id && row.status === 'annulee'));
  pass('12. facture manuelle émise, annulée et conservée dans l’historique');

  /* ------------------------------------------------------------------ */
  const student2 = await post('/students', {
    firstName: 'Koffi',
    lastName: `Bourse${uniq}`,
    gender: 'M',
    birthDate: '2011-03-03',
    classId: schoolClass.id,
  });
  let account2 = await get(`/finance/students/${student2.id}/account?academicYearId=${year.id}`);
  assert.equal(account2.invoices.length, 1);
  const discount = await post('/finance/discounts', {
    studentId: student2.id,
    academicYearId: year.id,
    categoryId: category.id,
    type: 'bourse',
    value: 0,
    reason: 'Bourse d’excellence',
    validFrom: today,
    validTo: '',
    applyToUnpaid: true,
  });
  assert.equal(discount.invoices, 1, 'la facture impayée doit être régénérée avec la bourse');
  account2 = await get(`/finance/students/${student2.id}/account?academicYearId=${year.id}`);
  assert.equal(account2.invoices.length, 1);
  assert.equal(account2.invoices[0].invoice.amount, 0, 'une bourse couvre 100 % des frais');
  assert.equal(account2.invoices[0].status, 'payee');
  pass('13. bourse appliquée : facture nette à zéro');

  /* ------------------------------------------------------------------ */
  const student3 = await post('/students', {
    firstName: 'Nadia',
    lastName: `Plan${uniq}`,
    gender: 'F',
    birthDate: '2010-09-21',
    classId: schoolClass.id,
  });
  let account3 = await get(`/finance/students/${student3.id}/account?academicYearId=${year.id}`);
  const sourceInvoice = account3.invoices[0];
  const plan = await post('/finance/installments', {
    studentId: student3.id,
    academicYearId: year.id,
    invoiceIds: [sourceInvoice.invoice.id],
    count: 3,
    firstDueDate: today,
    label: `Échéancier ${uniq}`,
  });
  account3 = await get(`/finance/students/${student3.id}/account?academicYearId=${year.id}`);
  const tranches = account3.installments;
  assert.equal(tranches.length, 3);
  assert.equal(tranches.reduce((sum, row) => sum + row.amount, 0), 100000);
  const cancelledSource = account3.invoices.find((row) => row.invoice.id === sourceInvoice.invoice.id);
  assert.equal(cancelledSource, undefined, 'la facture source doit être annulée et retirée des factures actives');
  pass('14. échéancier en 3 tranches, total conservé');

  const reminder = await post('/finance/reminders', {
    studentId: student3.id,
    invoiceIds: [tranches[0].invoiceId],
    channel: 'sms',
    message: 'Rappel : une tranche de scolarité arrive à échéance.',
    date: today,
  });
  assert(reminder.id);
  const debts = await get(`/finance/debts?academicYearId=${year.id}`);
  assert(debts.rows.some((row) => row.invoice.studentId === student3.id));
  pass('15. relance enregistrée et dette listée');

  await put(`/finance/installments/${plan.id}/cancel`, { reason: 'Retour à la facturation initiale' });
  const plans = await get(`/finance/installments?academicYearId=${year.id}`);
  assert(plans.plans.some((item) => item.id === plan.id && item.status === 'annule'));
  pass('16. annulation d’échéancier');

  /* ------------------------------------------------------------------ */
  const dashboard = await get(`/finance/dashboard?academicYearId=${year.id}`);
  assert.equal(typeof dashboard.totals.invoiced, 'number');
  assert.equal(typeof dashboard.totals.paid, 'number');
  assert(Array.isArray(dashboard.statusSplit));
  assert(Array.isArray(dashboard.recentPayments));
  const reports = await get(`/finance/reports?academicYearId=${year.id}`);
  assert(Array.isArray(reports.byClass) && Array.isArray(reports.byCategory));
  pass('17. tableau de bord et rapports cohérents');

  const secretary = await post('/users', {
    name: 'Secrétaire Test',
    username: `secretaire_${uniq}`.toLowerCase(),
    password: 'Secretaire2026!',
    role: 'secretary',
  });
  const secretaryLogin = await post(
    '/auth/login',
    { username: `secretaire_${uniq}`.toLowerCase(), password: 'Secretaire2026!' },
    '',
  );
  const secretaryView = await raw('GET', '/finance/dashboard', {
    token: secretaryLogin.token,
    allow: [200],
  });
  assert(secretaryView.data.totals);
  await raw('POST', '/finance/payments', {
    token: secretaryLogin.token,
    body: { studentId: student.id, amount: 1000, method: 'espece', date: today },
    allow: [403],
  });
  await del(`/users/${secretary.id}`);
  pass('18. permissions : consultation autorisée, encaissement interdit');

  console.log('\nTous les scénarios finances sont passés.');
}
