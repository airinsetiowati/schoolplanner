/* Verify representative modals fit and scroll at mobile widths. */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9341;
const SERVER_PORT = 5191;
const PROFILE = path.join(ROOT, '_extract', '.chrome-profile-modals');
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

  async function go(rel) {
    errors = [];
    await send('Page.navigate', { url: `http://127.0.0.1:${SERVER_PORT}/${rel}` });
    for (let i = 0; i < 60; i++) { await sleep(80); if ((await ev('document.readyState')) === 'complete') break; }
    await sleep(400);
  }

  const cases = [
    { rel: 'pages/admin/data-siswa.html', open: `document.querySelector('[onclick*="openAddModal"]').click()`, modal: 'modalTambahSiswa' },
    { rel: 'pages/admin/data-siswa.html', open: `document.querySelector('tbody button[title="Lihat Detail"]').click()`, modal: 'modalDetailSiswa' },
    { rel: 'pages/admin/data-guru.html', open: `document.getElementById('btnOpenModal').click()`, modal: 'modalTambahGuru' },
    { rel: 'pages/admin/data-guru.html', open: `document.querySelector('tbody button[title="Lihat Profil"]').click()`, modal: 'modalDetailGuru' },
    { rel: 'pages/admin/data-jurusan.html', open: `openModal('modal-tambah')`, modal: 'modal-tambah' },
    { rel: 'pages/guru/tugas.html', open: `document.getElementById('btnOpenTambahTugas').click()`, modal: 'modalTambahTugas' },
    { rel: 'pages/guru/tugas.html', open: `document.querySelector('tbody .btnLihat').click()`, modal: 'modalDetailTugas' },
    { rel: 'pages/admin/profil.html', open: `document.getElementById('openEditModalBtn').click()`, modal: 'editProfileModal' },
    { rel: 'pages/admin/profil.html', open: `document.getElementById('openPasswordModalBtn').click()`, modal: 'passwordModal' },
  ];

  const viewports = [
    { width: 390, height: 844 },
    { width: 430, height: 932 },
    { width: 390, height: 640 },
    { width: 844, height: 390 },
  ];
  for (const { width, height } of viewports) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    console.log(`\n================ ${width}x${height} ================`);
    for (const c of cases) {
      await go(c.rel);
      await ev(c.open);
      await sleep(250);
      const out = await ev(`(() => {
        const m = document.getElementById(${JSON.stringify(c.modal)});
        if (!m) return { missing: true };
        const panel = m.firstElementChild;
        const mr = m.getBoundingClientRect();
        const pr = panel.getBoundingClientRect();
        const cs = getComputedStyle(m);
        return {
          hidden: m.classList.contains('hidden'),
          modal: { top: Math.round(mr.top), bottom: Math.round(mr.bottom), h: Math.round(mr.height) },
          panel: { top: Math.round(pr.top), bottom: Math.round(pr.bottom), h: Math.round(pr.height), w: Math.round(pr.width) },
          panelOverflowY: getComputedStyle(panel).overflowY,
          panelScrollH: panel.scrollHeight,
          panelClientH: panel.clientHeight,
          viewport: innerHeight,
          inside: pr.top >= -1 && pr.bottom <= innerHeight + 1,
          panelScrollable: panel.scrollHeight > panel.clientHeight + 1,
          overlayOverflowY: cs.overflowY,
          bodyOverflow: getComputedStyle(document.body).overflow,
          errors: ${JSON.stringify(errors)},
        };
      })()`);
      console.log(`${c.rel} :: ${c.modal}`);
      console.log('  ' + JSON.stringify(out));
      const m = await ev(`document.getElementById(${JSON.stringify(c.modal)}).classList.contains('hidden')`);
      if (!m) { await ev(`(() => { const el=document.getElementById(${JSON.stringify(c.modal)}); const b=el.querySelector('button[onclick*="close"], button[onclick*="Close"]'); if(b) b.click(); else el.classList.add('hidden'); })()`); }
    }
  }
  chrome.kill(); server.kill(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(2); });
