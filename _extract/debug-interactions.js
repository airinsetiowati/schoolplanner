const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9338;
const SERVER_PORT = 5179;
const PROFILE = path.join(ROOT, '_extract', '.chrome-profile-debug2');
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
  await sleep(2200);
  const list = await get(`http://127.0.0.1:${PORT}/json/list`);
  const target = list.find((t) => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0;
  const pending = new Map();
  let errors = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m.result);
      pending.delete(m.id);
    } else if (!m.id && m.method === 'Runtime.exceptionThrown') {
      errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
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
    if (r.exceptionDetails) return { __exception: r.exceptionDetails.text };
    return r.result?.value;
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  async function go(rel) {
    errors = [];
    await send('Page.navigate', { url: `http://127.0.0.1:${SERVER_PORT}/${rel}` });
    for (let i = 0; i < 60; i++) {
      await sleep(80);
      if ((await ev('document.readyState')) === 'complete') break;
    }
    await sleep(500);
  }

  // Pagination
  await go('pages/admin/data-guru.html');
  console.log('\nPAGINATION data-guru');
  console.log(
    await ev(`Array.from(document.querySelectorAll('.app-main button')).filter(b=>/Prev|Next|^\\d+$/.test(b.innerText.trim())).map(b=>({text:b.innerText.trim(), cls:b.className.slice(0,80), type:b.type, parent:b.parentElement.className.slice(0,100)}))`)
  );
  await ev(`Array.from(document.querySelectorAll('.app-main button')).find(b=>/Prev/.test(b.innerText)).click()`);
  await sleep(400);
  console.log('toasts after Prev:', await ev(`Array.from(document.querySelectorAll('.app-toast')).map(t=>t.innerText.replace(/\\s+/g,' '))`));
  console.log('errors:', errors);

  // Data siswa detail
  await go('pages/admin/data-siswa.html');
  console.log('\nDATA SISWA detail');
  await ev(`document.querySelector('.app-main tbody button[title="Lihat Detail"]').click()`);
  await sleep(300);
  console.log('modal hidden?', await ev(`document.getElementById('modalDetailSiswa').classList.contains('hidden')`));
  console.log('detail name:', await ev(`document.getElementById('detailNama').textContent`));
  console.log('errors:', errors);

  // Admin profile modal
  await go('pages/admin/profil.html');
  console.log('\nADMIN PROFIL edit');
  await ev(`document.getElementById('editProfileModal').style.transition='none'; document.getElementById('openEditModalBtn').click()`);
  await sleep(200);
  console.log(
    await ev(`(() => { const m=document.getElementById('editProfileModal'); const s=getComputedStyle(m); return {opacity:s.opacity, pe:s.pointerEvents, overflow:document.body.style.overflow, name:document.getElementById('inputNama').value}; })()`)
  );
  console.log('errors:', errors);

  // Siswa jadwal day filters / views
  await go('pages/siswa/jadwal.html');
  console.log('\nSISWA JADWAL');
  console.log('buttons', await ev(`Array.from(document.querySelectorAll('#main-content button')).slice(0,12).map(b=>({t:b.innerText.trim().slice(0,30), id:b.id, cls:b.className.slice(0,50)}))`));
  console.log('table before', await ev(`({rows: document.querySelectorAll('#viewTableSection tbody tr').length, tableDisplay: getComputedStyle(document.getElementById('viewTableSection')).display, weeklyDisplay: getComputedStyle(document.getElementById('viewWeeklySection')).display})`));
  await ev(`document.getElementById('viewToggleWeekly').click()`);
  await sleep(200);
  console.log('after weekly', await ev(`({tableDisplay: getComputedStyle(document.getElementById('viewTableSection')).display, weeklyDisplay: getComputedStyle(document.getElementById('viewWeeklySection')).display})`));
  await ev(`document.querySelector('#main-content button[onclick*="filterDay"]')?.click()`);
  console.log('errors:', errors);

  // Siswa tugas view toggle
  await go('pages/siswa/tugas.html');
  console.log('\nSISWA TUGAS');
  console.log('before', await ev(`({table:getComputedStyle(document.getElementById('tableViewContainer')).display, grid:getComputedStyle(document.getElementById('cardGridViewContainer')).display})`));
  await ev(`document.getElementById('btnViewGrid').click()`);
  await sleep(200);
  console.log('after grid', await ev(`({table:getComputedStyle(document.getElementById('tableViewContainer')).display, grid:getComputedStyle(document.getElementById('cardGridViewContainer')).display})`));
  console.log('errors:', errors);

  // Guru kegiatan view toggle
  await go('pages/guru/kegiatan.html');
  console.log('\nGURU KEGIATAN');
  console.log('sections', await ev(`Array.from(document.querySelectorAll('#main-content [id]')).filter(e=>/grid|calendar|list/i.test(e.id)).map(e=>({id:e.id,display:getComputedStyle(e).display, cls:e.className.slice(0,60)}))`));
  await ev(`document.getElementById('view-calendar-btn').click()`);
  await sleep(200);
  console.log('after calendar', await ev(`Array.from(document.querySelectorAll('#main-content [id]')).filter(e=>/grid|calendar|list/i.test(e.id)).map(e=>({id:e.id,display:getComputedStyle(e).display, cls:e.className.slice(0,60)}))`));
  console.log('errors:', errors);

  // Responsive login + table widths
  await send('Emulation.setDeviceMetricsOverride', { width: 768, height: 1024, deviceScaleFactor: 1, mobile: false });
  await go('index.html');
  console.log('\nLOGIN 768 overflow', await ev(`({doc: document.documentElement.scrollWidth-innerWidth, body: document.body.scrollWidth-innerWidth, sw:document.documentElement.scrollWidth, vw:innerWidth})`));

  chrome.kill();
  server.kill();
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});
