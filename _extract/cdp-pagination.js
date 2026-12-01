/* Verify pagination feedback across representative pages. */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9342;
const SERVER_PORT = 5192;
const PROFILE = path.join(ROOT, '_extract', '.chrome-profile-pagination');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = (url) => new Promise((resolve, reject) => {
  http.get(url, (res) => { let b = ''; res.on('data', (d) => (b += d)); res.on('end', () => resolve(JSON.parse(b))); }).on('error', reject);
});

(async () => {
  fs.rmSync(PROFILE, { recursive: true, force: true });
  const server = spawn(process.execPath, [path.join(ROOT, '_extract', 'serve.js'), String(SERVER_PORT)], { stdio: 'ignore' });
  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, 'about:blank'], { stdio: 'ignore' });
  await sleep(2200);
  const list = await get(`http://127.0.0.1:${PORT}/json/list`);
  const target = list.find((t) => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const pending = new Map();
  let errors = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
    else if (!m.id && m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
  });
  const send = (method, params = {}) => new Promise((resolve) => { const n = ++id; pending.set(n, resolve); ws.send(JSON.stringify({ id: n, method, params })); });
  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) return { __exception: r.exceptionDetails.exception?.description || r.exceptionDetails.text };
    return r.result?.value;
  };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });

  async function go(rel) {
    errors = [];
    await send('Page.navigate', { url: `http://127.0.0.1:${SERVER_PORT}/${rel}` });
    for (let i = 0; i < 60; i++) { await sleep(80); if ((await ev('document.readyState')) === 'complete') break; }
    await sleep(450);
  }

  const cases = [
    { rel: 'pages/admin/data-guru.html', pick: `Array.from(document.querySelectorAll('.app-main button')).find(b=>/Next/.test(b.innerText))` },
    { rel: 'pages/admin/data-guru.html', pick: `Array.from(document.querySelectorAll('.app-main button')).find(b=>/^\\s*2\\s*$/.test(b.innerText))` },
    { rel: 'pages/admin/data-ujian.html', pick: `Array.from(document.querySelectorAll('.app-main button')).find(b=>/Berikutnya/.test(b.innerText))` },
    { rel: 'pages/guru/ulangan-harian.html', pick: `Array.from(document.querySelectorAll('.app-main button')).find(b=>/chevron_right/.test(b.innerText) && !b.disabled)` },
    { rel: 'pages/guru/tugas.html', pick: `Array.from(document.querySelectorAll('.app-main button')).find(b=>/chevron_right/.test(b.innerText) && !b.disabled)` },
    { rel: 'pages/admin/kegiatan.html', pick: `Array.from(document.querySelectorAll('.app-main button')).find(b=>/Berikutnya/.test(b.innerText) && !b.disabled)` },
    { rel: 'pages/siswa/tugas.html', pick: `Array.from(document.querySelectorAll('.app-main button')).find(b=>/chevron_right/.test(b.innerText) && !b.disabled)` },
  ];

  for (const c of cases) {
    await go(c.rel);
    const before = await ev(`(() => { const b=${c.pick}; if(!b) return null; return {label:b.innerText.replace(/\\s+/g,' ').trim(), disabled:b.disabled, group:b.parentElement.innerText.replace(/\\s+/g,' ').trim(), active:Array.from(b.parentElement.querySelectorAll('button,span')).filter(n=>/bg-primary-container|bg-primary\\b/.test(n.className)).map(n=>n.innerText.trim())}; })()`);
    const clicked = await ev(`(() => { const b=${c.pick}; if(!b) return false; b.click(); return true; })()`);
    await sleep(350);
    const after = await ev(`({toasts:Array.from(document.querySelectorAll('.app-toast')).map(t=>t.innerText.replace(/\\s+/g,' ').trim()), active:Array.from(document.querySelectorAll('.app-main button, .app-main span')).filter(n=>/bg-primary-container|\\bbg-primary\\b/.test(n.className)).map(n=>n.innerText.trim())})`);
    console.log(`\n${c.rel}`);
    console.log('  before:', JSON.stringify(before));
    console.log('  clicked:', clicked, 'after:', JSON.stringify(after), 'errors:', errors);
  }

  chrome.kill(); server.kill(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(2); });
