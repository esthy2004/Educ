import fs from 'node:fs';
import path from 'node:path';

const FRONT = 'http://localhost:5174';
const API = 'http://localhost:3100/api';
const OUT = path.resolve('audit-artifacts');
const SHOTS = path.join(OUT, 'screens');
fs.mkdirSync(SHOTS, { recursive: true });

const setup = JSON.parse(fs.readFileSync(path.join(OUT, 'setup.json'), 'utf8'));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const target = await (
  await fetch(`http://localhost:9222/json/new?${encodeURIComponent('about:blank')}`, {
    method: 'PUT',
  })
).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, { once: true });
  ws.addEventListener('error', reject, { once: true });
});

let nextId = 0;
const pending = new Map();
const consoleErrors = [];
const networkFailures = [];

ws.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.id) {
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    if (message.error) entry.reject(new Error(message.error.message));
    else entry.resolve(message.result);
    return;
  }
  if (message.method === 'Runtime.exceptionThrown') {
    const details = message.params.exceptionDetails;
    consoleErrors.push({
      type: 'exception',
      text: details.text,
      description: details.exception?.description || '',
      url: details.url,
    });
  }
  if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
    consoleErrors.push({
      type: 'log',
      text: message.params.entry.text,
      url: message.params.entry.url,
    });
  }
  if (message.method === 'Network.loadingFailed') {
    networkFailures.push({
      type: 'loadingFailed',
      error: message.params.errorText,
      url: message.params.requestId,
    });
  }
  if (message.method === 'Network.responseReceived') {
    const status = message.params.response.status;
    if (status >= 400) {
      networkFailures.push({
        type: 'http',
        status,
        url: message.params.response.url,
        method: message.params.type,
      });
    }
  }
});

function send(method, params = {}) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`CDP timeout: ${method}`));
    }, 20000);
    pending.set(id, {
      resolve: (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      reject: (error) => {
        clearTimeout(timer);
        reject(error);
      },
    });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const result = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails) {
    throw new Error(
      result.exceptionDetails.exception?.description || result.exceptionDetails.text,
    );
  }
  return result.result?.value;
}

async function viewport(width, height) {
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width <= 768,
    screenWidth: width,
    screenHeight: height,
  });
  await sleep(120);
}

async function navigate(url) {
  await send('Page.navigate', { url });
  for (let attempt = 0; attempt < 40; attempt += 1) {
    await sleep(100);
    const ready = await evaluate(
      `document.readyState === 'complete' && Boolean(document.querySelector('#root')?.children.length)`,
    );
    if (ready) break;
  }
  await sleep(850);
}

async function setSession(role) {
  const session = setup.sessions[role];
  await navigate(`${FRONT}/login`);
  await evaluate(`(() => {
    localStorage.clear();
    localStorage.setItem('eduflow:token', ${JSON.stringify(session.token)});
    localStorage.setItem('eduflow:session', ${JSON.stringify(JSON.stringify(session.user))});
    localStorage.setItem('eduflow:permissions', ${JSON.stringify(JSON.stringify(session.permissions))});
    return true;
  })()`);
}

async function screenshot(name, fullPage = false) {
  let params = { format: 'png' };
  if (fullPage) {
    const layout = await send('Page.getLayoutMetrics');
    const content = layout.cssContentSize;
    const height = Math.min(3200, Math.max(800, Math.ceil(content.height)));
    const width = Math.ceil(content.width);
    params = {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width, height, scale: 1 },
    };
  }
  const result = await send('Page.captureScreenshot', params);
  fs.writeFileSync(path.join(SHOTS, `${name}.png`), Buffer.from(result.data, 'base64'));
}

const metricsExpression = `(() => {
  const all = [...document.querySelectorAll('main *, header *, aside *')];
  const visible = (el) => {
    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
  };
  const offenders = all
    .filter(visible)
    .filter((el) => {
      const rect = el.getBoundingClientRect();
      return rect.right > window.innerWidth + 2 || rect.left < -2;
    })
    .slice(0, 12)
    .map((el) => {
      const rect = el.getBoundingClientRect();
      return {
        tag: el.tagName.toLowerCase(),
        text: (el.textContent || '').trim().slice(0, 55),
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        width: Math.round(rect.width),
        className: String(el.className).slice(0, 100),
      };
    });
  const smallButtons = [...document.querySelectorAll('button')]
    .filter(visible)
    .filter((el) => el.getBoundingClientRect().height < 32)
    .slice(0, 10)
    .map((el) => ({
      text: (el.textContent || '').trim().slice(0, 45),
      height: Math.round(el.getBoundingClientRect().height),
    }));
  const tinyText = all
    .filter(visible)
    .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 11 && (el.textContent || '').trim())
    .slice(0, 12)
    .map((el) => ({
      text: (el.textContent || '').trim().slice(0, 50),
      size: getComputedStyle(el).fontSize,
    }));
  const activeNav = [...document.querySelectorAll('nav a')]
    .filter((a) => a.getAttribute('aria-current') === 'page' || /bg-white\\/10|bg-white\\/\\[0\\.09\\]/.test(String(a.className)))
    .map((a) => (a.textContent || '').trim());
  const scrollOffenders = all
    .filter(visible)
    .filter((el) => el.scrollWidth > el.clientWidth + 4 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowX))
    .slice(0, 10)
    .map((el) => ({
      tag: el.tagName.toLowerCase(),
      className: String(el.className).slice(0, 110),
      clientWidth: el.clientWidth,
      scrollWidth: el.scrollWidth,
    }));
  return {
    path: location.pathname + location.search,
    title: document.title,
    h1: document.querySelector('h1')?.textContent?.trim() || '',
    overflowX: document.documentElement.scrollWidth > window.innerWidth + 2,
    pageHeight: document.documentElement.scrollHeight,
    offenders,
    scrollOffenders,
    smallButtons,
    tinyText,
    activeNav,
    dialogs: document.querySelectorAll('[role="dialog"]').length,
    bodyStart: (document.body.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 420),
  };
})()`;

async function inspectRoute(route, width, height, fullPage = false, label = '') {
  await viewport(width, height);
  await navigate(`${FRONT}${route}`);
  const metrics = await evaluate(metricsExpression);
  const slug = (label || `${width}-${route}`)
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
  await screenshot(slug, fullPage);
  return { route, width, height, ...metrics, screenshot: `${slug}.png` };
}

await send('Page.enable');
await send('Runtime.enable');
await send('Network.enable');
await send('Log.enable');

const result = {
  startedAt: new Date().toISOString(),
  screenshots: [],
  routes: [],
  navigation: [],
  roles: {},
  apiChecks: [],
  flows: {},
  consoleErrors,
  networkFailures,
  pdf: null,
};

// Admin visual inspection.
await setSession('admin');
const desktopRoutes = [
  ['/', 'dashboard'],
  ['/students', 'students'],
  ['/students?new=1', 'student-form'],
  ['/staff', 'staff'],
  ['/academics', 'academics'],
  ['/academics/grades', 'grades'],
  ['/academics/rankings', 'rankings'],
  ['/academics/report-cards', 'report-cards'],
  ['/attendance', 'attendance'],
  ['/finance', 'finance'],
  ['/finance/paiements', 'payments'],
  ['/finance/facturation', 'billing'],
  ['/finance/dettes', 'debts'],
  ['/documents', 'documents'],
  ['/settings', 'settings'],
  ['/settings/utilisateurs', 'users'],
  ['/settings/roles', 'roles'],
  ['/settings/impression', 'printing'],
];
for (const [route, label] of desktopRoutes) {
  result.routes.push(await inspectRoute(route, 1440, 1000, false, `1440-${label}`));
}
const mobileRoutes = [
  ['/', 'dashboard'],
  ['/students', 'students'],
  ['/students?new=1', 'student-form'],
  ['/academics/grades', 'grades'],
  ['/academics/report-cards', 'report-cards'],
  ['/attendance', 'attendance'],
  ['/finance', 'finance'],
  ['/finance/paiements', 'payments'],
  ['/documents', 'documents'],
  ['/settings', 'settings'],
];
for (const [route, label] of mobileRoutes) {
  result.routes.push(await inspectRoute(route, 390, 844, false, `390-${label}`));
}
for (const [route, label] of [
  ['/students', 'students'],
  ['/academics/grades', 'grades'],
  ['/academics/report-cards', 'report-cards'],
  ['/finance', 'finance'],
]) {
  result.routes.push(await inspectRoute(route, 768, 1024, false, `768-${label}`));
}
for (const [route, label] of [
  ['/', 'dashboard'],
  ['/students', 'students'],
  ['/finance', 'finance'],
]) {
  result.routes.push(await inspectRoute(route, 1366, 768, false, `1366-${label}`));
}
for (const [route, label] of [
  ['/students', 'students'],
  ['/academics/report-cards', 'report-cards'],
]) {
  result.routes.push(await inspectRoute(route, 360, 800, false, `360-${label}`));
}

// Navigation: open all collapsible groups and visit every declared link.
await viewport(1440, 1000);
await navigate(`${FRONT}/`);
await evaluate(`(() => {
  const buttons = [...document.querySelectorAll('nav button[aria-expanded]')];
  buttons.forEach((button) => {
    if (button.getAttribute('aria-expanded') !== 'true') button.click();
  });
  return buttons.length;
})()`);
await sleep(350);
const navLinks = await evaluate(`(() => [...new Set([...document.querySelectorAll('nav a[href]')]
  .filter((a) => a.offsetParent !== null)
  .map((a) => a.getAttribute('href')))])()`);
for (const href of navLinks) {
  await navigate(`${FRONT}${href}`);
  const state = await evaluate(`(() => ({
    href: ${JSON.stringify(href)},
    path: location.pathname + location.search,
    h1: document.querySelector('h1')?.textContent?.trim() || '',
    active: [...document.querySelectorAll('nav a[aria-current="page"]')].map((a) => (a.textContent || '').trim()),
    unauthorized: document.body.innerText.includes('Accès non autorisé'),
  }))()`);
  result.navigation.push(state);
}

// Mobile menu open/close.
await setSession('admin');
await viewport(390, 844);
await navigate(`${FRONT}/`);
const menuOpen = await evaluate(`(() => {
  const button = document.querySelector('button[aria-label="Ouvrir le menu"]');
  if (!button) return { opened: false, reason: 'Bouton absent' };
  button.click();
  return { opened: true };
})()`);
await sleep(400);
const menuState = await evaluate(`(() => {
  const dialog = document.querySelector('[role="dialog"][aria-label="Menu principal"]');
  const close = document.querySelector('button[aria-label="Fermer le menu"]');
  return {
    dialogVisible: Boolean(dialog && dialog.getBoundingClientRect().width > 0),
    dialogWidth: dialog ? Math.round(dialog.getBoundingClientRect().width) : 0,
    closeVisible: Boolean(close && close.getBoundingClientRect().width > 0),
    bodyOverflow: getComputedStyle(document.body).overflow,
  };
})()`);
await evaluate(`document.querySelector('button[aria-label="Fermer le menu"]')?.click()`);
await sleep(350);
const menuClosed = await evaluate(
  `Boolean(document.querySelector('[role="dialog"][aria-label="Menu principal"]'))`,
);
result.mobileMenu = { ...menuOpen, ...menuState, closed: !menuClosed };

// Roles: visible navigation and access checks.
const roleExpectations = {
  admin: {
    settings: true,
    users: true,
    finance: true,
    academics: true,
    staff: true,
  },
  director: {
    settings: true,
    users: false,
    finance: true,
    academics: true,
    staff: true,
  },
  secretary: {
    settings: false,
    users: false,
    finance: true,
    academics: true,
    staff: true,
  },
  accountant: {
    settings: false,
    users: false,
    finance: true,
    academics: false,
    staff: true,
  },
  teacher: {
    settings: false,
    users: false,
    finance: false,
    academics: true,
    staff: false,
  },
};
const routeByCapability = {
  settings: '/settings',
  users: '/settings/utilisateurs',
  finance: '/finance',
  academics: '/academics',
  staff: '/staff',
};
for (const role of Object.keys(roleExpectations)) {
  await setSession(role);
  await viewport(1440, 1000);
  await navigate(`${FRONT}/`);
  await evaluate(`(() => {
    [...document.querySelectorAll('nav button[aria-expanded="false"]')].forEach((button) => button.click());
    return true;
  })()`);
  await sleep(250);
  const nav = await evaluate(`(() => ({
    groups: [...document.querySelectorAll('nav > div > p')].map((p) => (p.textContent || '').trim()).filter(Boolean),
    links: [...document.querySelectorAll('nav a[href]')].filter((a) => a.offsetParent !== null).map((a) => ({ text: (a.textContent || '').trim(), href: a.getAttribute('href') })),
    bodyStart: document.body.innerText.replace(/\\s+/g, ' ').trim().slice(0, 280),
  }))()`);
  const checks = {};
  for (const [capability, expected] of Object.entries(roleExpectations[role])) {
    const route = routeByCapability[capability];
    await navigate(`${FRONT}${route}`);
    const state = await evaluate(`(() => ({
      denied: document.body.innerText.includes('Accès non autorisé'),
      h1: document.querySelector('h1')?.textContent?.trim() || '',
      path: location.pathname,
    }))()`);
    checks[capability] = { expected, allowed: !state.denied, ...state };
  }
  result.roles[role] = { nav, checks };
}

// Backend permission checks.
const apiChecks = [
  ['admin', '/users', 200],
  ['director', '/users', 403],
  ['secretary', '/users', 403],
  ['accountant', '/users', 403],
  ['teacher', '/users', 403],
  ['admin', '/settings', 200],
  ['director', '/settings', 200],
  ['secretary', '/settings', 403],
  ['accountant', '/settings', 403],
  ['teacher', '/settings', 403],
  ['teacher', '/staff', 403],
  ['accountant', '/staff', 200],
  ['teacher', '/finance/dashboard', 403],
  ['accountant', '/finance/dashboard', 200],
  ['secretary', '/finance/dashboard', 200],
  ['accountant', '/academics/overview', 200],
  ['teacher', '/academics/overview', 200],
  ['admin', '/dashboard', 200],
  ['teacher', '/dashboard', 200],
];
for (const [role, route, expected] of apiChecks) {
  const response = await fetch(`${API}${route}`, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${setup.sessions[role].token}`,
    },
  });
  result.apiChecks.push({
    role,
    route,
    expected,
    actual: response.status,
    pass: response.status === expected,
  });
}

// Flow A: create a student through the UI.
await setSession('admin');
await viewport(1440, 1000);
await navigate(`${FRONT}/students?new=1`);
const formStep1 = await evaluate(`(() => {
  const dialog = document.querySelector('[role="dialog"]');
  if (!dialog) return { open: false };
  const setValue = (labelText, value) => {
    const label = [...dialog.querySelectorAll('label')].find((item) => (item.textContent || '').trim().startsWith(labelText));
    const field = label?.parentElement?.querySelector('input, select, textarea');
    if (!field) return false;
    const proto = field instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    setter.call(field, value);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  };
  const result = {
    open: true,
    title: dialog.querySelector('h2')?.textContent || '',
    step: dialog.textContent.includes('Étape 1 sur 3'),
    fields: [
      setValue('Prénom', 'TestUI'),
      setValue('Nom', 'AuditPhase2'),
      setValue('Date de naissance', '2012-04-12'),
      setValue('Lieu de naissance', 'Cotonou'),
    ],
  };
  const next = [...dialog.querySelectorAll('button')].find((button) => (button.textContent || '').includes('Suivant'));
  next?.click();
  return result;
})()`);
await sleep(500);
const formStep2 = await evaluate(`(() => {
  const dialog = document.querySelector('[role="dialog"]');
  const setValue = (labelText, value) => {
    const label = [...dialog.querySelectorAll('label')].find((item) => (item.textContent || '').trim().startsWith(labelText));
    const field = label?.parentElement?.querySelector('input, select, textarea');
    if (!field) return false;
    const proto = field instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    setter.call(field, value);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  };
  const result = {
    step: Boolean(dialog?.textContent.includes('Étape 2 sur 3')),
    retainedName: dialog?.textContent.includes('TestUI'),
    fields: [
      setValue('Nom complet', 'Responsable Test UI'),
      setValue('Téléphone', '+229 91 11 11 11'),
      setValue('E-mail', 'responsable.test@mail.local'),
    ],
  };
  const next = [...(dialog?.querySelectorAll('button') || [])].find((button) => (button.textContent || '').includes('Suivant'));
  next?.click();
  return result;
})()`);
await sleep(500);
const formStep3 = await evaluate(`(() => {
  const dialog = document.querySelector('[role="dialog"]');
  const setValue = (labelText, value) => {
    const label = [...dialog.querySelectorAll('label')].find((item) => (item.textContent || '').trim().startsWith(labelText));
    const field = label?.parentElement?.querySelector('input, select, textarea');
    if (!field) return false;
    const proto = field instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    setter.call(field, value);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  };
  const classId = ${JSON.stringify(setup.schoolClass.id)};
  const result = {
    step: Boolean(dialog?.textContent.includes('Étape 3 sur 3')),
    summaryVisible: Boolean(dialog?.textContent.includes('Récapitulatif avant validation')),
    classSelected: setValue('Classe', classId),
  };
  const submit = [...(dialog?.querySelectorAll('button') || [])].find((button) => (button.textContent || '').includes('Inscrire l’élève'));
  submit?.click();
  return result;
})()`);
await sleep(2200);
const formSaved = await evaluate(`(() => ({
  dialogClosed: !document.querySelector('[role="dialog"]'),
  bodyStart: document.body.innerText.replace(/\\s+/g, ' ').trim().slice(0, 500),
}))()`);
const createdStudentResponse = await fetch(`${API}/students?search=TestUI`, {
  headers: {
    Accept: 'application/json',
    Authorization: `Bearer ${setup.sessions.admin.token}`,
  },
});
const createdStudents = await createdStudentResponse.json();
result.flows.student = {
  step1: formStep1,
  step2: formStep2,
  step3: formStep3,
  saved: formSaved,
  created: createdStudents,
  pass:
    Boolean(formStep1.open && formStep1.step) &&
    Boolean(formStep2.step) &&
    Boolean(formStep3.step && formStep3.summaryVisible) &&
    Boolean(formSaved.dialogClosed) &&
    Array.isArray(createdStudents) &&
    createdStudents.some(
      (student) =>
        student.firstName === 'TestUI' &&
        student.parentName === 'Responsable Test UI' &&
        student.classId === setup.schoolClass.id,
    ),
};

// Flow B: record a payment through the UI for Nadia.
const nadia = setup.students[2];
const nadiaInvoice = setup.invoices[2];
const paymentBeforeUi = await fetch(`${API}/finance/invoices/${nadiaInvoice.invoice.id}`, {
  headers: { Authorization: `Bearer ${setup.sessions.admin.token}` },
}).then((response) => response.json());
await navigate(`${FRONT}/finance/paiements`);
await evaluate(`(() => {
  const button = [...document.querySelectorAll('button')].find((item) => (item.textContent || '').includes('Encaisser un paiement'));
  button?.click();
  return Boolean(button);
})()`);
await sleep(500);
const paymentSetup = await evaluate(`(() => {
  const dialog = document.querySelector('[role="dialog"]');
  if (!dialog) return { open: false };
  const search = dialog.querySelector('input[type="search"]');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(search, ${JSON.stringify(nadia.lastName)});
  search.dispatchEvent(new Event('input', { bubbles: true }));
  return { open: true, searched: ${JSON.stringify(nadia.lastName)} };
})()`);
await sleep(500);
const paymentSelected = await evaluate(`(() => {
  const dialog = document.querySelector('[role="dialog"]');
  const selectLabel = [...dialog.querySelectorAll('label')].find((label) => (label.textContent || '').includes('Élève à encaisser'));
  const select = selectLabel?.parentElement?.querySelector('select');
  if (!select) return { selected: false };
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
  setter.call(select, ${JSON.stringify(nadia.id)});
  select.dispatchEvent(new Event('change', { bubbles: true }));
  return { selected: true, value: select.value };
})()`);
await sleep(1200);
const paymentInvoiceReady = await evaluate(`(() => {
  const dialog = document.querySelector('[role="dialog"]');
  const checkbox = dialog?.querySelector('input[type="checkbox"]');
  checkbox?.click();
  const amount = dialog?.querySelector('input[type="number"]');
  if (amount) {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(amount, '10000');
    amount.dispatchEvent(new Event('input', { bubbles: true }));
  }
  return {
    checkbox: Boolean(checkbox),
    amount: Boolean(amount),
    text: (dialog?.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 400),
  };
})()`);
await sleep(350);
await evaluate(`(() => {
  const dialog = document.querySelector('[role="dialog"]');
  const button = [...(dialog?.querySelectorAll('button') || [])].find((item) => (item.textContent || '').trim() === 'Encaisser');
  button?.click();
  return Boolean(button);
})()`);
await sleep(2200);
const paymentAfterUi = await fetch(`${API}/finance/invoices/${nadiaInvoice.invoice.id}`, {
  headers: { Authorization: `Bearer ${setup.sessions.admin.token}` },
}).then((response) => response.json());
const paymentRowsAfterUi = await fetch(`${API}/finance/payments?search=${encodeURIComponent(nadia.lastName)}`, {
  headers: { Authorization: `Bearer ${setup.sessions.admin.token}` },
}).then((response) => response.json());
result.flows.payment = {
  setup: paymentSetup,
  selected: paymentSelected,
  invoiceReady: paymentInvoiceReady,
  before: { paid: paymentBeforeUi.paid, balance: paymentBeforeUi.balance },
  invoiceAfter: { paid: paymentAfterUi.paid, balance: paymentAfterUi.balance, status: paymentAfterUi.status },
  historyRows: paymentRowsAfterUi.length,
  lastReceipt: paymentRowsAfterUi[0]?.receiptNumber || '',
  pass:
    paymentSetup.open &&
    paymentSelected.selected &&
    paymentInvoiceReady.checkbox &&
    paymentAfterUi.paid === paymentBeforeUi.paid + 10000 &&
    paymentAfterUi.balance === paymentBeforeUi.balance - 10000 &&
    paymentRowsAfterUi.length >= 1,
};

// Flow C: attendance through the UI.
await navigate(`${FRONT}/attendance`);
await sleep(500);
const attendanceAction = await evaluate(`(() => {
  const main = document.querySelector('main');
  const rows = [...(main?.querySelectorAll('ul > li') || [])].filter((li) => li.querySelector('button'));
  if (rows.length === 0) return { rows: 0, saved: false };
  const setStatus = (row, status) => {
    const button = [...row.querySelectorAll('button')].find((item) => (item.textContent || '').trim() === status);
    button?.click();
    return Boolean(button);
  };
  const result = {
    rows: rows.length,
    present: setStatus(rows[0], 'Présent'),
    absent: setStatus(rows[1], 'Absent'),
    late: setStatus(rows[2], 'Retard'),
  };
  const save = [...document.querySelectorAll('button')].find((button) => (button.textContent || '').includes('Enregistrer l’appel'));
  save?.click();
  return { ...result, saved: Boolean(save) };
})()`);
await sleep(1500);
const attendanceAfterUi = await fetch(`${API}/attendance?classId=${setup.schoolClass.id}`, {
  headers: { Authorization: `Bearer ${setup.sessions.admin.token}` },
}).then((response) => response.json());
result.flows.attendance = {
  action: attendanceAction,
  historyRows: attendanceAfterUi.length,
  statuses: attendanceAfterUi.slice(0, 6).map((row) => row.status),
  pass:
    attendanceAction.rows >= 6 &&
    attendanceAction.saved &&
    attendanceAfterUi.length >= 6 &&
    attendanceAfterUi.some((row) => row.status === 'absent') &&
    attendanceAfterUi.some((row) => row.status === 'retard'),
};

// Flow D: grades, ranking, bulletin and print.
await navigate(`${FRONT}/academics/grades`);
await sleep(800);
const gradeAction = await evaluate(`(() => {
  const inputs = [...document.querySelectorAll('main table tbody input[type="number"]')];
  if (inputs.length === 0) return { inputs: 0, saved: false };
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(inputs[0], '15');
  inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
  if (inputs[1]) {
    setter.call(inputs[1], '16');
    inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
  }
  const save = [...document.querySelectorAll('button')].find((button) => (button.textContent || '').includes('Enregistrer les notes'));
  save?.click();
  return { inputs: inputs.length, saved: Boolean(save) };
})()`);
await sleep(1600);
const gradesAfterUi = await fetch(
  `${API}/academics/grades?classId=${setup.schoolClass.id}&termId=${setup.term.id}&subjectId=${setup.subjectA.id}`,
  { headers: { Authorization: `Bearer ${setup.sessions.admin.token}` } },
).then((response) => response.json());
await navigate(`${FRONT}/academics/rankings`);
await sleep(1000);
const rankingUi = await evaluate(`(() => ({
  rows: document.querySelectorAll('main table tbody tr').length,
  text: document.body.innerText.replace(/\\s+/g, ' ').trim().slice(0, 500),
}))()`);
await navigate(`${FRONT}/academics/report-cards`);
await sleep(1800);
const reportUi = await evaluate(`(() => ({
  sheets: document.querySelectorAll('.document-sheet').length,
  text: document.body.innerText.replace(/\\s+/g, ' ').trim().slice(0, 600),
}))()`);
const pdf = await send('Page.printToPDF', {
  printBackground: true,
  paperWidth: 8.27,
  paperHeight: 11.69,
  marginTop: 0.55,
  marginBottom: 0.55,
  marginLeft: 0.55,
  marginRight: 0.55,
});
fs.writeFileSync(path.join(OUT, 'bulletins-apercu.pdf'), Buffer.from(pdf.data, 'base64'));
result.pdf = {
  file: 'audit-artifacts/bulletins-apercu.pdf',
  bytes: Buffer.from(pdf.data, 'base64').length,
};
result.flows.grades = {
  action: gradeAction,
  savedGrades: gradesAfterUi.length,
  ranking: rankingUi,
  report: reportUi,
  pdf: result.pdf,
  pass:
    gradeAction.inputs > 0 &&
    gradeAction.saved &&
    gradesAfterUi.length >= 10 &&
    rankingUi.rows >= 6 &&
    reportUi.sheets >= 6 &&
    result.pdf.bytes > 10000,
};

// Final route screenshot for the newly created list entry.
await navigate(`${FRONT}/students`);
await sleep(700);
const finalList = await evaluate(`(() => ({
  text: document.body.innerText.replace(/\\s+/g, ' ').trim().slice(0, 700),
  found: document.body.innerText.includes('TestUI'),
}))()`);
result.flows.student.listFound = finalList.found;

result.finishedAt = new Date().toISOString();
result.consoleErrors = consoleErrors;
result.networkFailures = networkFailures;
fs.writeFileSync(path.join(OUT, 'browser-audit.json'), JSON.stringify(result, null, 2));
console.log(
  JSON.stringify(
    {
      screenshots: fs.readdirSync(SHOTS).length,
      routes: result.routes.length,
      navigation: result.navigation.length,
      roles: Object.fromEntries(
        Object.entries(result.roles).map(([role, value]) => [
          role,
          {
            groups: value.nav.groups,
            links: value.nav.links.map((link) => link.text),
            checks: Object.fromEntries(
              Object.entries(value.checks).map(([key, check]) => [
                key,
                { expected: check.expected, allowed: check.allowed, h1: check.h1, path: check.path },
              ]),
            ),
          },
        ]),
      ),
      apiFailures: result.apiChecks.filter((check) => !check.pass),
      flows: {
        student: { pass: result.flows.student.pass, listFound: result.flows.student.listFound, created: result.flows.student.created.length },
        payment: result.flows.payment,
        attendance: result.flows.attendance,
        grades: result.flows.grades,
      },
      mobileMenu: result.mobileMenu,
      consoleErrors: result.consoleErrors.length,
      networkFailures: result.networkFailures.slice(0, 10),
      overflowRoutes: result.routes
        .filter((route) => route.overflowX || route.scrollOffenders.length > 0)
        .map((route) => ({
          width: route.width,
          route: route.route,
          h1: route.h1,
          offenders: route.offenders.slice(0, 3),
          scrollOffenders: route.scrollOffenders,
        })),
    },
    null,
    2,
  ),
);

ws.close();
