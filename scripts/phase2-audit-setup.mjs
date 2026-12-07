import fs from 'node:fs';

const BASE = 'http://localhost:3100/api';
const today = new Date().toISOString().slice(0, 10);
const run = Date.now().toString().slice(-5);

async function request(path, options = {}, token = '') {
  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const raw = await response.text();
  const payload = raw ? JSON.parse(raw) : null;
  if (!response.ok) {
    throw new Error(`${options.method || 'GET'} ${path} → ${response.status}: ${payload?.message || raw}`);
  }
  return payload;
}

async function login(username, password) {
  const result = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  return result;
}

const superSession = await login('admin', 'admin123');
let adminSession;
let establishment;

try {
  const created = await request(
    '/schools',
    {
      method: 'POST',
      body: JSON.stringify({
        name: `École Audit Phase 2 ${run}`,
        code: `AUD2${run}`,
        type: 'Primaire et secondaire',
        city: 'Cotonou',
        country: 'Bénin',
        address: 'Quartier de test',
        phone: '+229 90 00 00 00',
        email: `audit${run}@eduflow.local`,
        director: 'Directeur Audit',
        admin: {
          name: 'Administrateur Audit',
          username: `auditadmin${run}`,
          email: `admin${run}@eduflow.local`,
          password: 'AuditPass123!',
          phone: '+229 90 00 00 01',
        },
      }),
    },
    superSession.token,
  );
  establishment = created.establishment;
} catch (error) {
  if (!String(error.message).includes('409')) throw error;
  const list = await request('/schools', {}, superSession.token);
  establishment = list.find((item) => item.code === `AUD2${run}`);
  if (!establishment) throw error;
}

adminSession = await login(`auditadmin${run}`, 'AuditPass123!');
const adminToken = adminSession.token;

const roles = ['director', 'secretary', 'accountant', 'teacher'];
const sessions = { admin: adminSession };
for (const role of roles) {
  const username = `audit_${role}_${run}`;
  try {
    await request(
      '/users',
      {
        method: 'POST',
        body: JSON.stringify({
          name: `Audit ${role}`,
          username,
          email: `${username}@eduflow.local`,
          password: 'AuditPass123!',
          role,
          phone: '+229 90 00 00 02',
          active: true,
        }),
      },
      adminToken,
    );
  } catch (error) {
    if (!String(error.message).includes('409')) throw error;
  }
  sessions[role] = await login(username, 'AuditPass123!');
}

const overview = await request('/academics/overview', {}, adminToken);
const academicYear = overview.years.find((year) => year.isActive) || overview.years[0];
const terms = await request(`/academics/terms?yearId=${academicYear.id}`, {}, adminToken);
const term = terms[0];
const schoolClass = overview.classes[0];
const subjects = overview.subjects.filter((subject) =>
  subject.levelIds.includes(schoolClass.levelId),
);
const subjectA = subjects[0];
const subjectB = subjects[1] || subjects[0];

const students = [];
const studentNames = [
  ['Awa', 'Diop', 'F'],
  ['Koffi', 'Adjovi', 'M'],
  ['Nadia', 'Sossou', 'F'],
  ['Marius', 'Kpogli', 'M'],
  ['Clarisse', 'Houngbédji', 'F'],
  ['Ismaël', 'Lawani', 'M'],
];
for (const [firstName, lastName, gender] of studentNames) {
  const student = await request(
    '/students',
    {
      method: 'POST',
      body: JSON.stringify({
        firstName,
        lastName,
        gender,
        birthDate: '2012-05-15',
        birthPlace: 'Cotonou',
        classId: schoolClass.id,
        status: 'actif',
        enrollmentDate: today,
        address: 'Quartier de test',
        parentName: `${firstName} Parent`,
        parentRelation: 'Tuteur',
        parentPhone: '+229 97 00 00 00',
        parentEmail: `${firstName.toLowerCase()}${run}@mail.local`,
        parentAddress: 'Quartier de test',
        bloodType: 'Inconnu',
        allergies: '',
        notes: 'Élève de test phase 2',
      }),
    },
    adminToken,
  );
  students.push(student);
}

const due = new Date();
due.setDate(due.getDate() + 20);
const invoices = [];
for (const student of students) {
  const invoice = await request(
    '/finance/invoices',
    {
      method: 'POST',
      body: JSON.stringify({
        studentId: student.id,
        academicYearId: academicYear.id,
        label: 'Frais de test phase 2',
        lines: [
          { label: 'Scolarité test', amount: 50000 },
          { label: 'Frais de dossier test', amount: 10000 },
        ],
        dueDate: due.toISOString().slice(0, 10),
        lifecycle: 'emise',
      }),
    },
    adminToken,
  );
  invoices.push(invoice);
}

const firstInvoice = invoices[0];
const paymentAmount = 20000;
const payment = await request(
  '/finance/payments',
  {
    method: 'POST',
    body: JSON.stringify({
      studentId: students[0].id,
      amount: paymentAmount,
      method: 'espece',
      date: today,
      note: 'Paiement de test phase 2',
      allocations: [{ invoiceId: firstInvoice.invoice.id, amount: paymentAmount }],
    }),
  },
  adminToken,
);
const invoiceAfterPayment = await request(
  `/finance/invoices/${firstInvoice.invoice.id}`,
  {},
  adminToken,
);
const receipt = await request(`/finance/receipts/${payment.id}`, {}, adminToken);
const paymentsAfter = await request('/finance/payments', {}, adminToken);

for (const [index, subject] of [subjectA, subjectB].entries()) {
  await request(
    '/academics/grades',
    {
      method: 'POST',
      body: JSON.stringify({
        classId: schoolClass.id,
        subjectId: subject.id,
        termId: term.id,
        entries: students.flatMap((student, studentIndex) => [
          {
            studentId: student.id,
            type: 'devoir',
            score: 8 + ((studentIndex + index * 2) % 11),
          },
          {
            studentId: student.id,
            type: 'composition',
            score: 9 + ((studentIndex + index * 3) % 10),
          },
        ]),
      }),
    },
    adminToken,
  );
}

const ranking = await request(
  `/academics/rankings?classId=${schoolClass.id}&termId=${term.id}`,
  {},
  adminToken,
);
const reportCard = await request(
  `/academics/report-cards/${students[0].id}?termId=${term.id}`,
  {},
  adminToken,
);

const statuses = ['present', 'absent', 'retard', 'justifie', 'present', 'present'];
const attendanceCount = await request(
  '/attendance/session',
  {
    method: 'POST',
    body: JSON.stringify({
      classId: schoolClass.id,
      date: today,
      entries: students.map((student, index) => ({
        studentId: student.id,
        status: statuses[index],
        minutesLate: statuses[index] === 'retard' ? 10 : 0,
        justification: statuses[index] === 'justifie' ? 'Rendez-vous médical de test' : '',
      })),
    }),
  },
  adminToken,
);
const attendanceHistory = await request(
  `/attendance?classId=${schoolClass.id}&from=${today}&to=${today}`,
  {},
  adminToken,
);

const artifact = {
  run,
  base: BASE,
  frontend: 'http://localhost:5174',
  establishment: {
    id: establishment.id,
    name: establishment.name,
    code: establishment.code,
  },
  academicYear,
  term,
  schoolClass,
  subjectA,
  subjectB,
  students,
  invoices,
  payment,
  invoiceAfterPayment,
  receipt,
  paymentsAfter,
  ranking,
  reportCard,
  attendanceCount,
  attendanceHistory,
  credentials: {
    admin: { username: `auditadmin${run}`, password: 'AuditPass123!' },
    director: { username: `audit_director_${run}`, password: 'AuditPass123!' },
    secretary: { username: `audit_secretary_${run}`, password: 'AuditPass123!' },
    accountant: { username: `audit_accountant_${run}`, password: 'AuditPass123!' },
    teacher: { username: `audit_teacher_${run}`, password: 'AuditPass123!' },
  },
  sessions: Object.fromEntries(Object.entries(sessions).map(([role, session]) => [role, session])),
};

fs.mkdirSync('audit-artifacts', { recursive: true });
fs.writeFileSync('audit-artifacts/setup.json', JSON.stringify(artifact, null, 2));
console.log(
  JSON.stringify(
    {
      establishment: artifact.establishment,
      class: schoolClass.name,
      term: term.name,
      students: students.length,
      invoices: invoices.length,
      payment: {
        id: payment.id,
        receiptNumber: payment.receiptNumber,
        amount: payment.amount,
        invoicePaid: invoiceAfterPayment.paid,
        invoiceBalance: invoiceAfterPayment.balance,
        receiptAllocations: receipt.allocations?.length ?? 0,
        historyRows: paymentsAfter.length,
      },
      rankingRows: ranking.length,
      reportCardAverage: reportCard.average,
      attendanceSaved: attendanceCount,
      attendanceHistoryRows: attendanceHistory.length,
      roles: Object.keys(sessions),
    },
    null,
    2,
  ),
);
