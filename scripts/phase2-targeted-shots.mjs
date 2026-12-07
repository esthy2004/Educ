import fs from 'node:fs';
import path from 'node:path';

const setup = JSON.parse(fs.readFileSync('audit-artifacts/setup.json', 'utf8'));
const OUT = path.resolve('audit-artifacts/screens');
const target = await (
  await fetch(`http://localhost:9222/json/new?${encodeURIComponent('about:blank')}`, { method: 'PUT' })
).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, { once: true });
  ws.addEventListener('error', reject, { once: true });
});
let id = 0;
const pending = new Map();
ws.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (!message.id) return;
  const entry = pending.get(message.id);
  if (!entry) return;
  pending.delete(message.id);
  message.error ? entry.reject(new Error(message.error.message)) : entry.resolve(message.result);
});
function send(method, params = {}) {
  const next = ++id;
  return new Promise((resolve, reject) => {
    pending.set(next, { resolve, reject });
    ws.send(JSON.stringify({ id: next, method, params }));
  });
}
const evaluate = async (expression) =>
  (
    await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    })
  ).result?.value;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', {
  width: 390,
  height: 844,
  deviceScaleFactor: 1,
  mobile: true,
});
await send('Page.navigate', { url: 'http://localhost:5174/login' });
await sleep(1200);
await evaluate(`(() => {
  localStorage.clear();
  localStorage.setItem('eduflow:token', ${JSON.stringify(setup.sessions.admin.token)});
  localStorage.setItem('eduflow:session', ${JSON.stringify(JSON.stringify(setup.sessions.admin.user))});
  localStorage.setItem('eduflow:permissions', ${JSON.stringify(JSON.stringify(setup.sessions.admin.permissions))});
})()`);

async function shot(route, name, width = 390) {
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height: 844,
    deviceScaleFactor: 1,
    mobile: width <= 768,
  });
  await send('Page.navigate', { url: `http://localhost:5174${route}` });
  await sleep(1600);
  const metrics = await evaluate(`(() => {
    const all = [...document.querySelectorAll('main *')].filter((el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden';
    });
    return {
      path: location.pathname,
      h1: document.querySelector('h1')?.textContent?.trim() || '',
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      scrollOffenders: all
        .filter((el) => el.scrollWidth > el.clientWidth + 4 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowX))
        .slice(0, 8)
        .map((el) => ({ className: String(el.className).slice(0, 100), client: el.clientWidth, scroll: el.scrollWidth })),
      text: document.body.innerText.replace(/\\s+/g, ' ').trim().slice(0, 700),
    };
  })()`);
  const layout = await send('Page.getLayoutMetrics');
  const height = Math.min(6000, Math.max(844, Math.ceil(layout.cssContentSize.height)));
  const screenshot = await send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: true,
    clip: { x: 0, y: 0, width, height, scale: 1 },
  });
  fs.writeFileSync(path.join(OUT, `${name}.png`), Buffer.from(screenshot.data, 'base64'));
  return { ...metrics, height, file: `${name}.png` };
}

const results = [];
results.push(await shot('/academics/grades', '390-grades-full'));
results.push(await shot('/academics/report-cards', '390-report-cards-full'));
results.push(await shot('/academics/grades', '360-grades-full', 360));
results.push(await shot('/finance', '390-finance-full'));

await send('Emulation.setDeviceMetricsOverride', {
  width: 390,
  height: 844,
  deviceScaleFactor: 1,
  mobile: true,
});
await send('Page.navigate', { url: 'http://localhost:5174/' });
await sleep(1500);
const menuOpened = await evaluate(`(() => {
  const button = document.querySelector('button[aria-label="Ouvrir le menu"]');
  button?.click();
  return Boolean(button);
})()`);
await sleep(500);
const menuMetrics = await evaluate(`(() => {
  const dialog = document.querySelector('[role="dialog"][aria-label="Menu principal"]');
  const close = dialog?.querySelector('button[aria-label="Fermer le menu"]');
  return {
    visible: Boolean(dialog),
    width: dialog?.getBoundingClientRect().width ?? 0,
    bodyOverflow: document.body.style.overflow,
    bodyStyle: document.body.getAttribute('style'),
    computedOverflow: getComputedStyle(document.body).overflow,
    closeVisible: Boolean(close),
  };
})()`);
await evaluate(`(() => document.querySelector('button[aria-label="Fermer le menu"]')?.click())()`);
await sleep(400);
const menuClosed = await evaluate(`(() => ({
  closed: !document.querySelector('[role="dialog"][aria-label="Menu principal"]'),
  bodyOverflow: document.body.style.overflow,
}))()`);
results.push({ route: '/ (menu mobile)', width: 390, opened: menuOpened, ...menuMetrics, ...menuClosed });

await send('Emulation.setDeviceMetricsOverride', {
  width: 1440,
  height: 1000,
  deviceScaleFactor: 1,
  mobile: false,
});
await send('Page.navigate', { url: 'http://localhost:5174/finance' });
await sleep(1800);
await evaluate(`(() => {
  const heading = [...document.querySelectorAll('h2, h3, p, div')].find((el) => (el.textContent || '').trim() === 'Derniers reçus');
  heading?.scrollIntoView({ block: 'center' });
})()`);
await sleep(500);
const financeShot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(OUT, '1440-finance-receipts.png'), Buffer.from(financeShot.data, 'base64'));
const financeMetrics = await evaluate(`(() => ({
  scrollWidth: document.documentElement.scrollWidth,
  innerWidth: window.innerWidth,
  scrollOffenders: [...document.querySelectorAll('main *')]
    .filter((el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.display !== 'none' && el.scrollWidth > el.clientWidth + 4 && ['auto', 'scroll'].includes(s.overflowX);
    })
    .slice(0, 8)
    .map((el) => ({ className: String(el.className).slice(0, 100), client: el.clientWidth, scroll: el.scrollWidth })),
}))()`);
results.push({ route: '/finance', width: 1440, file: '1440-finance-receipts.png', ...financeMetrics });

fs.writeFileSync(path.join(OUT, '..', 'targeted-shots.json'), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
ws.close();
