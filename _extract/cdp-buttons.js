/* Click every initially visible main-content button once and report errors/no-ops. */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9335;
const SERVER_PORT = 5176;
const PROFILE = path.join(ROOT, '_extract', '.chrome-profile-buttons');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PAGES = [
  ...['admin', 'guru', 'siswa'].flatMap((role) =>
    fs
      .readdirSync(path.join(ROOT, 'pages', role))
      .filter((f) => f.endsWith('.html'))
      .map((f) => `pages/${role}/${f}`)
  ),
];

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
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${PROFILE}`,
      'about:blank',
    ],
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
    } else if (!m.id) {
      if (m.method === 'Runtime.exceptionThrown') {
        errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'exception');
      }
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
        errors.push('console.error: ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
      }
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
  await send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: path.join(ROOT, '_extract', '.downloads') }).catch(() => {});
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });

  const report = [];

  async function navigate(rel) {
    await send('Page.navigate', { url: `http://127.0.0.1:${SERVER_PORT}/${rel}` });
    for (let i = 0; i < 60; i++) {
      await sleep(100);
      const ready = await ev('document.readyState');
      if (ready === 'complete') break;
    }
    await sleep(550);
  }

  function listExpr() {
    return `(() => {
      const items = Array.from(document.querySelectorAll('.app-main button'));
      const out = [];
      items.forEach((b, i) => {
        if (b.offsetParent === null) return;
        if (b.closest('#app-toast-stack, .app-header, .app-sidebar, .app-palette, .app-popover')) return;
        const rect = b.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const label = (b.innerText || b.getAttribute('title') || b.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim();
        if (/cetak|print/i.test(label)) return;
        if (/keluar|logout/i.test(label)) return;
        b.setAttribute('data-audit-index', String(i));
        out.push({ index: i, label, type: b.type, title: b.getAttribute('title') || '', id: b.id || '' });
      });
      return out;
    })()`;
  }

  function stateExpr() {
    return `(() => {
      const text = document.body.innerText;
      let hash = 0;
      for (let i = 0; i < text.length; i++) hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0;
      const modals = Array.from(document.querySelectorAll('.fixed.inset-0')).filter(el => !el.classList.contains('hidden') && el.offsetParent !== null).length;
      const toasts = document.querySelectorAll('.app-toast').length;
      return { url: location.href, hash, modals, toasts, textLen: text.length };
    })()`;
  }

  for (const rel of PAGES) {
    await navigate(rel);
    const buttons = await ev(listExpr());
    if (!Array.isArray(buttons)) {
      report.push({ rel, error: 'could not list buttons', raw: buttons });
      continue;
    }
    const seen = new Set();
    for (const b of buttons) {
      const key = b.label + '|' + b.type + '|' + b.id;
      if (!b.label) continue;
      // Click one of each distinct button label/handler per page, but always
      // test the first occurrence of each label.
      if (seen.has(key)) continue;
      seen.add(key);

      await navigate(rel);
      errors = [];
      const before = await ev(stateExpr());
      await ev(`(() => { const b = document.querySelectorAll('.app-main button')[${b.index}]; if (b) b.click(); })()`);
      await sleep(320);
      const after = await ev(stateExpr());
      const errs = errors.slice();

      let changed = false;
      if (before && after) {
        changed =
          before.url !== after.url ||
          before.hash !== after.hash ||
          before.modals !== after.modals ||
          after.toasts > before.toasts;
      }
      if (!changed && !errs.length) {
        report.push({ rel, button: b, issue: 'no visible change/toast/navigation' });
      }
      if (errs.length) {
        report.push({ rel, button: b, issue: 'javascript error', errors: errs.slice(0, 4) });
      }

      // Close any modal that opened and restore the page for the next button.
      const openModals = await ev(`Array.from(document.querySelectorAll('.fixed.inset-0')).filter(el => !el.classList.contains('hidden') && el.offsetParent !== null).length`);
      if (openModals || (after && before && after.url !== before.url)) {
        await navigate(rel);
      }
    }
  }

  console.log('\n=== Button audit ===');
  if (!report.length) console.log('Every sampled button produced a visible result and no JS errors.');
  for (const r of report) {
    console.log(`\n${r.rel}  [${r.button?.label}]`);
    console.log('  ' + r.issue);
    if (r.errors) r.errors.forEach((e) => console.log('    ' + String(e).split('\n')[0].slice(0, 300)));
    if (r.error) console.log('  ' + r.error);
  }
  fs.writeFileSync(path.join(ROOT, '_extract', 'button-audit.json'), JSON.stringify(report, null, 2));

  chrome.kill();
  server.kill();
  process.exit(report.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});
