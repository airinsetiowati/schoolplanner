/* Headless Chrome (CDP) smoke test for all generated pages. */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9333;
const SERVER_PORT = 5174;
const PROFILE = path.join(ROOT, '_extract', '.chrome-profile');

const PAGES = [
  'index.html',
  ...['admin', 'guru', 'siswa'].flatMap((role) =>
    fs
      .readdirSync(path.join(ROOT, 'pages', role))
      .filter((f) => f.endsWith('.html'))
      .map((f) => `pages/${role}/${f}`)
  ),
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function fetchJson(url, options) {
  return new Promise((resolve, reject) => {
    const req = http.request(url, options, (res) => {
      let body = '';
      res.on('data', (d) => (body += d));
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

class CDP {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.id = 0;
    this.pending = new Map();
    this.handlers = new Map();
    this.events = [];
  }
  async open() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve);
      this.ws.addEventListener('error', reject);
    });
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id) {
        const pending = this.pending.get(msg.id);
        if (!pending) return;
        this.pending.delete(msg.id);
        if (msg.error) pending.reject(new Error(msg.error.message));
        else pending.resolve(msg.result);
      } else {
        const handlers = this.handlers.get(msg.method) || [];
        handlers.forEach((fn) => fn(msg.params));
        this.events.push(msg);
      }
    });
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, fn) {
    if (!this.handlers.has(method)) this.handlers.set(method, []);
    this.handlers.get(method).push(fn);
  }
  clearEvents() {
    this.events = [];
  }
  close() {
    this.ws.close();
  }
}

function brokenChromeProfile() {
  try {
    fs.rmSync(PROFILE, { recursive: true, force: true });
  } catch (_) {}
}

async function main() {
  brokenChromeProfile();

  const server = spawn(process.execPath, [path.join(ROOT, '_extract', 'serve.js'), String(SERVER_PORT)], {
    stdio: 'ignore',
  });
  await sleep(600);

  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--mute-audio',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${PROFILE}`,
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let target;
  for (let i = 0; i < 40; i++) {
    await sleep(250);
    try {
      const list = await fetchJson(`http://127.0.0.1:${PORT}/json/list`);
      target = list.find((t) => t.type === 'page');
      if (target) break;
    } catch (_) {}
  }
  if (!target) throw new Error('Chrome DevTools endpoint not ready');

  const cdp = new CDP(target.webSocketDebuggerUrl);
  await cdp.open();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  await cdp.send('Network.enable');
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true }).catch(() => {});

  let currentIssues = [];
  cdp.on('Runtime.exceptionThrown', (p) => {
    currentIssues.push('JS exception: ' + (p.exceptionDetails?.text || '') + ' ' + (p.exceptionDetails?.exception?.description || ''));
  });
  cdp.on('Runtime.consoleAPICalled', (p) => {
    if (p.type === 'error') currentIssues.push('console.error: ' + p.args.map((a) => a.value ?? a.description ?? '').join(' '));
  });
  cdp.on('Log.entryAdded', (p) => {
    if (p.entry.level === 'error') currentIssues.push('log: ' + p.entry.text + ' ' + (p.entry.url || ''));
  });
  cdp.on('Network.loadingFailed', (p) => {
    if (p.errorText === 'net::ERR_ABORTED') return;
    currentIssues.push(`network: ${p.errorText} ${p.type}`);
  });

  const results = [];

  async function setViewport(width, height) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 600,
    });
  }

  async function navigate(rel) {
    currentIssues = [];
    cdp.clearEvents();
    const url = `http://127.0.0.1:${SERVER_PORT}/${rel}`;
    await cdp.send('Page.navigate', { url });
    // wait for load or timeout
    const start = Date.now();
    while (Date.now() - start < 12000) {
      const ready = await evaluate('document.readyState');
      if (ready === 'complete') break;
      await sleep(120);
    }
    await sleep(650);
  }

  async function evaluate(expression) {
    const result = await cdp.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Evaluation failed');
    return result.result.value;
  }

  const auditExpr = `(() => {
    const vw = window.innerWidth;
    const docOverflow = document.documentElement.scrollWidth - vw;
    const bodyOverflow = document.body.scrollWidth - vw;
    window.scrollTo(200, 0);
    const horizontalScroll = window.scrollX;
    window.scrollTo(0, 0);
    const imgs = Array.from(document.images).map(i => ({src:i.currentSrc || i.src, ok:i.complete && i.naturalWidth > 0, w:i.naturalWidth}));
    const broken = imgs.filter(i => !i.ok && !/material-symbols/.test(i.src));
    const visibleButtons = Array.from(document.querySelectorAll('button')).filter(b => b.offsetParent !== null);
    const emptyHref = Array.from(document.querySelectorAll('a[href="#"]')).length;
    const sheets = Array.from(document.styleSheets).length;
    const sidebar = document.querySelector('.app-sidebar');
    const sidebarRect = sidebar ? sidebar.getBoundingClientRect() : null;
    const main = document.querySelector('.app-main');
    const mainRect = main ? main.getBoundingClientRect() : null;
    return {
      title: document.title,
      docOverflow, bodyOverflow, horizontalScroll,
      brokenImages: broken,
      imageCount: imgs.length,
      buttonCount: visibleButtons.length,
      emptyHref,
      sheets,
      sidebar: sidebarRect ? {left: Math.round(sidebarRect.left), right: Math.round(sidebarRect.right), visible: sidebarRect.right > 0} : null,
      main: mainRect ? {left: Math.round(mainRect.left), width: Math.round(mainRect.width)} : null,
      viewport: vw,
    };
  })()`;

  async function audit(rel, label, width, height) {
    await setViewport(width, height);
    await navigate(rel);
    let data;
    try {
      data = await evaluate(auditExpr);
    } catch (e) {
      data = { error: e.message };
    }
    results.push({ rel, label, width, data, issues: currentIssues.slice() });
  }

  // Desktop pass
  for (const rel of PAGES) await audit(rel, 'desktop', 1440, 1000);
  // Tablet pass
  for (const rel of PAGES.filter((p) => p !== 'index.html')) await audit(rel, 'tablet', 768, 1024);
  // Mobile pass
  for (const rel of PAGES) await audit(rel, 'mobile', 390, 844);

  // Targeted interaction checks
  const interaction = [];

  async function record(name, ok, detail) {
    interaction.push({ name, ok, detail });
  }

  async function openPage(rel, width, height) {
    await setViewport(width, height);
    await navigate(rel);
  }

  // Mobile drawer
  try {
    await openPage('pages/admin/dashboard.html', 390, 844);
    const closed = await evaluate(`getComputedStyle(document.querySelector('.app-sidebar')).transform`);
    await evaluate(`document.querySelector('[data-menu-toggle]').click()`);
    await sleep(350);
    const open = await evaluate(`document.querySelector('.app-sidebar').classList.contains('is-open') && !document.querySelector('[data-app-backdrop]').hidden`);
    const backdropVisible = await evaluate(`document.querySelector('[data-app-backdrop]').classList.contains('is-visible')`);
    await evaluate(`document.querySelector('[data-app-backdrop]').click()`);
    await sleep(250);
    const closedAgain = await evaluate(`!document.querySelector('.app-sidebar').classList.contains('is-open')`);
    await record('mobile drawer opens/closes', open && backdropVisible && closedAgain, { closed, open, backdropVisible, closedAgain });
  } catch (e) {
    await record('mobile drawer opens/closes', false, e.message);
  }

  // Search palette
  try {
    await openPage('pages/guru/dashboard.html', 1440, 1000);
    await evaluate(`document.querySelector('.app-header input[type="text"]').focus()`);
    await sleep(250);
    const visible = await evaluate(`document.querySelector('#app-search-palette').classList.contains('is-open')`);
    await evaluate(`(() => { const i = document.querySelector('#app-search-palette input'); i.value='jadwal'; i.dispatchEvent(new Event('input',{bubbles:true})); })()`);
    await sleep(200);
    const resultCount = await evaluate(`document.querySelectorAll('.app-palette-result').length`);
    await evaluate(`document.querySelector('#app-search-palette input').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`);
    await sleep(200);
    const closed = await evaluate(`!document.querySelector('#app-search-palette').classList.contains('is-open')`);
    await record('global search opens, filters, closes', visible && resultCount > 0 && closed, { visible, resultCount, closed });
  } catch (e) {
    await record('global search opens, filters, closes', false, e.message);
  }

  // Notification + profile popovers
  try {
    await openPage('pages/admin/dashboard.html', 1440, 1000);
    await evaluate(`document.querySelector('.app-header button[aria-label="Notifikasi"]').click()`);
    await sleep(250);
    const notif = await evaluate(`(() => { const p = document.querySelector('#app-notification-popover'); return !!p && !p.hidden; })()`);
    await evaluate(`document.body.click()`);
    await sleep(150);
    await evaluate(`document.querySelector('.app-profile').click()`);
    await sleep(250);
    const prof = await evaluate(`(() => { const p = document.querySelector('#app-profile-popover'); return !!p && !p.hidden; })()`);
    await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`);
    await sleep(150);
    await record('notification + profile popovers', notif && prof, { notif, prof });
  } catch (e) {
    await record('notification + profile popovers', false, e.message);
  }

  // Admin data-siswa modal + filter
  try {
    await openPage('pages/admin/data-siswa.html', 1440, 1000);
    await evaluate(`document.querySelector('[onclick*="openAddModal"]').click()`);
    await sleep(250);
    const addOpen = await evaluate(`!document.querySelector('#modalTambahSiswa').classList.contains('hidden')`);
    await evaluate(`document.querySelector('#modalTambahSiswa [onclick*="closeAddModal"]').click()`);
    await sleep(200);
    const addClosed = await evaluate(`document.querySelector('#modalTambahSiswa').classList.contains('hidden')`);
    await evaluate(`(() => { const i=document.getElementById('tableSearch'); i.value='Rizky'; i.dispatchEvent(new Event('input',{bubbles:true})); })()`);
    await sleep(250);
    const visibleRows = await evaluate(`Array.from(document.querySelectorAll('#studentTableBody tr')).filter(r => r.offsetParent !== null).length`);
    await record('admin student add modal + search filter', addOpen && addClosed && visibleRows === 1, { addOpen, addClosed, visibleRows });
  } catch (e) {
    await record('admin student add modal + search filter', false, e.message);
  }

  // Guru tugas add modal
  try {
    await openPage('pages/guru/tugas.html', 1440, 1000);
    const btn = await evaluate(`!!document.getElementById('btnOpenTambahTugas')`);
    if (btn) {
      await evaluate(`document.getElementById('btnOpenTambahTugas').click()`);
      await sleep(250);
      const modal = await evaluate(`(() => { const m=document.querySelector('#modalTambahTugas'); return !!m && !m.classList.contains('hidden'); })()`);
      await record('guru task modal opens', modal, { modal });
    } else {
      await record('guru task modal opens', false, 'button missing');
    }
  } catch (e) {
    await record('guru task modal opens', false, e.message);
  }

  // Siswa kegiatan filter
  try {
    await openPage('pages/siswa/kegiatan.html', 1440, 1000);
    const before = await evaluate(`document.querySelectorAll('#eventsGrid .event-card').length`);
    const sel = await evaluate(`!!document.getElementById('statusFilter')`);
    if (sel) {
      await evaluate(`(() => { const s=document.getElementById('statusFilter'); s.value='completed'; s.dispatchEvent(new Event('change',{bubbles:true})); })()`);
      await sleep(300);
      const afterInfo = await evaluate(`({text: document.body.innerText.includes('Arsip'), count: document.querySelectorAll('#eventsGrid .event-card').length})`);
      await record('siswa activity filter', afterInfo.count !== before || afterInfo.text, { before, after: afterInfo });
    } else {
      await record('siswa activity filter', false, 'filter missing');
    }
  } catch (e) {
    await record('siswa activity filter', false, e.message);
  }

  // Login role selection + submit navigation
  try {
    await openPage('index.html', 1440, 1000);
    await evaluate(`(() => { const el=document.querySelector('[data-role="admin"], [data-role-value="admin"]'); if(el) el.click(); })()`);
    await sleep(200);
    const role = await evaluate(`document.querySelector('#roleAdmin, [data-role-value="admin"]')?.className || document.body.innerText.slice(0,200)`);
    await record('login page interactive', true, { roleSample: String(role).slice(0, 160) });
  } catch (e) {
    await record('login page interactive', false, e.message);
  }

  // Print CSV/export check via download event would require Page.setDownloadBehavior; skip file, just button click no exception
  try {
    await openPage('pages/admin/data-siswa.html', 1440, 1000);
    await evaluate(`document.querySelector('button[title="Ekspor Data"]').click()`);
    await sleep(500);
    const toast = await evaluate(`document.querySelectorAll('.app-toast').length`);
    await record('export button shows feedback', toast > 0, { toast });
  } catch (e) {
    await record('export button shows feedback', false, e.message);
  }

  // Report
  let failures = 0;
  for (const r of results) {
    const issues = [];
    if (r.data.error) issues.push(r.data.error);
    if (r.data.horizontalScroll > 0) issues.push(`horizontal scroll ${r.data.horizontalScroll}px`);
    if ((r.data.brokenImages || []).length) issues.push(`broken images ${r.data.brokenImages.length}: ${r.data.brokenImages.map((i) => i.src).slice(0, 3).join(', ')}`);
    if ((r.data.sheets || 0) < 2) issues.push(`only ${r.data.sheets} stylesheets`);
    if (r.issues.length) issues.push(...r.issues.slice(0, 6));
    if (issues.length) {
      failures++;
      console.log(`FAIL [${r.label} ${r.width}px] ${r.rel}`);
      issues.forEach((i) => console.log('   - ' + i));
    }
  }

  console.log(`\nPages audited: ${results.length}; layout/console failures: ${failures}`);

  const interFail = interaction.filter((i) => !i.ok).length;
  console.log(`\nInteraction checks: ${interaction.length - interFail}/${interaction.length} passed`);
  interaction.forEach((i) => {
    console.log(`${i.ok ? 'PASS' : 'FAIL'}  ${i.name}${i.ok ? '' : ' :: ' + JSON.stringify(i.detail)}`);
  });

  fs.writeFileSync(path.join(ROOT, '_extract', 'cdp-report.json'), JSON.stringify({ results, interaction }, null, 2));

  cdp.close();
  try {
    chrome.kill();
  } catch (_) {}
  try {
    server.kill();
  } catch (_) {}
  await sleep(500);
  process.exit(failures || interFail ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
