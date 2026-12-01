const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9334;
const SERVER_PORT = 5175;
const PROFILE = path.join(ROOT, '_extract', '.chrome-profile-debug');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const get = (url) =>
  new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        let body = '';
        res.on('data', (d) => (body += d));
        res.on('end', () => resolve(JSON.parse(body)));
      })
      .on('error', reject);
  });

(async () => {
  fs.rmSync(PROFILE, { recursive: true, force: true });
  const server = spawn(process.execPath, [path.join(ROOT, '_extract', 'serve.js'), String(SERVER_PORT)], { stdio: 'ignore' });
  const chrome = spawn(
    CHROME,
    ['--headless=new', '--disable-gpu', '--no-first-run', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, 'about:blank'],
    { stdio: 'ignore' }
  );
  await sleep(2000);
  const list = await get(`http://127.0.0.1:${PORT}/json/list`);
  const target = list.find((t) => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m.result);
      pending.delete(m.id);
    } else if (!m.id) {
      if (m.method === 'Runtime.exceptionThrown') console.log('EXCEPTION', JSON.stringify(m.params.exceptionDetails).slice(0, 500));
      if (m.method === 'Runtime.consoleAPICalled') console.log('CONSOLE', m.params.type, m.params.args.map((a) => a.value ?? a.description).join(' '));
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      const n = ++id;
      pending.set(n, resolve);
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    return r.result?.value;
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${SERVER_PORT}/pages/guru/dashboard.html` });
  await sleep(1800);
  console.log('before', await ev(`({palette: !!document.querySelector('#app-search-palette'), cls: document.querySelector('#app-search-palette')?.className, input: !!document.querySelector('.app-header input[type=text]')})`));
  console.log('focus', await ev(`(() => { const i=document.querySelector('.app-header input[type=text]'); i.focus(); return {active: document.activeElement === i, cls: document.querySelector('#app-search-palette').className}; })()`));
  await sleep(50);
  console.log('after 50', await ev(`document.querySelector('#app-search-palette').className`));
  await sleep(200);
  console.log('after 250', await ev(`({cls: document.querySelector('#app-search-palette').className, active: document.activeElement?.tagName + '.' + document.activeElement?.className, z: getComputedStyle(document.querySelector('#app-search-palette')).display})`));
  await sleep(500);
  console.log('after 750', await ev(`document.querySelector('#app-search-palette').className`));
  chrome.kill();
  server.kill();
  process.exit(0);
})();
