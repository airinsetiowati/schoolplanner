const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9336;
const SERVER_PORT = 5177;
const PROFILE = path.join(ROOT, '_extract', '.chrome-profile-shots');
const OUT = path.join(ROOT, '_extract', 'screens');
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
  fs.mkdirSync(OUT, { recursive: true });
  fs.rmSync(PROFILE, { recursive: true, force: true });
  const server = spawn(process.execPath, [path.join(ROOT, '_extract', 'serve.js'), String(SERVER_PORT)], { stdio: 'ignore' });
  const chrome = spawn(
    CHROME,
    ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, 'about:blank'],
    { stdio: 'ignore' }
  );
  await sleep(2200);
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
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      const n = ++id;
      pending.set(n, resolve);
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  await send('Page.enable');
  await send('Runtime.enable');

  async function shot(rel, name, width, height) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    await send('Page.navigate', { url: `http://127.0.0.1:${SERVER_PORT}/${rel}` });
    for (let i = 0; i < 60; i++) {
      await sleep(100);
      const r = await send('Runtime.evaluate', { expression: 'document.readyState', returnByValue: true });
      if (r.result?.value === 'complete') break;
    }
    await sleep(700);
    const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(res.data, 'base64'));
    console.log('saved', name);
  }

  await shot('index.html', 'login-desktop', 1440, 1000);
  await shot('pages/admin/dashboard.html', 'admin-dashboard', 1440, 1100);
  await shot('pages/admin/data-siswa.html', 'admin-siswa', 1440, 1100);
  await shot('pages/guru/tugas.html', 'guru-tugas', 1440, 1100);
  await shot('pages/siswa/jadwal.html', 'siswa-jadwal', 1440, 1100);
  await shot('pages/admin/dashboard.html', 'admin-dashboard-mobile', 390, 844);
  await shot('pages/admin/data-siswa.html', 'admin-siswa-mobile', 390, 844);
  await shot('pages/siswa/jadwal.html', 'siswa-jadwal-mobile', 390, 844);
  await shot('index.html', 'login-mobile', 390, 844);

  chrome.kill();
  server.kill();
  process.exit(0);
})();
