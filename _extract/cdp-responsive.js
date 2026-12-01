/* Responsive geometry audit across all pages and viewport widths. */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9337;
const SERVER_PORT = 5178;
const PROFILE = path.join(ROOT, '_extract', '.chrome-profile-responsive');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PAGES = [
  'index.html',
  ...['admin', 'guru', 'siswa'].flatMap((role) =>
    fs
      .readdirSync(path.join(ROOT, 'pages', role))
      .filter((f) => f.endsWith('.html'))
      .map((f) => `pages/${role}/${f}`)
  ),
];
const WIDTHS = [
  { w: 1440, h: 1000 },
  { w: 1280, h: 900 },
  { w: 1024, h: 768 },
  { w: 768, h: 1024 },
  { w: 430, h: 932 },
  { w: 390, h: 844 },
  { w: 360, h: 800 },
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
  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
    return r.result?.value;
  };
  await send('Page.enable');
  await send('Runtime.enable');

  const audit = `(() => {
    const vw = innerWidth;
    const out = {
      vw,
      docOverflow: document.documentElement.scrollWidth - vw,
      bodyOverflow: document.body.scrollWidth - vw,
      clippedText: [],
      outside: [],
      header: null,
      headerOverflow: 0,
      main: null,
      menuVisible: false,
      sidebarVisible: false,
      horizontalScroll: 0,
    };
    // scrollWidth still includes content clipped with overflow:hidden/clip, so
    // test whether the viewport can actually be scrolled horizontally.
    window.scrollTo(200, 0);
    out.horizontalScroll = window.scrollX;
    window.scrollTo(0, 0);
    const header = document.querySelector('.app-header');
    if (header) {
      const r = header.getBoundingClientRect();
      const right = header.lastElementChild?.getBoundingClientRect();
      const brand = document.querySelector('.app-mobile-brand');
      const br = brand ? brand.getBoundingClientRect() : null;
      const menu = document.querySelector('.app-menu-toggle');
      if (menu) out.menuVisible = getComputedStyle(menu).display !== 'none';
      out.sidebarVisible = document.querySelector('.app-sidebar')?.getBoundingClientRect().right > 0;
      out.header = { left: Math.round(r.left), right: Math.round(r.right), height: Math.round(r.height) };
      if (right) out.headerOverflow = Math.max(0, Math.round(right.right - vw));
      if (br && right) out.header = { ...out.header, brandRight: Math.round(br.right), rightLeft: Math.round(right.left), overlap: Math.round(br.right - right.left) };
    }
    const main = document.querySelector('.app-main');
    if (main) {
      const r = main.getBoundingClientRect();
      out.main = { left: Math.round(r.left), width: Math.round(r.width), right: Math.round(r.right) };
    }

    const hasClipAncestor = (el) => {
      const bodyStyle = getComputedStyle(document.body);
      if (['hidden', 'clip'].includes(bodyStyle.overflowX)) return true;
      let p = el.parentElement;
      while (p && p !== document.body) {
        const s = getComputedStyle(p);
        if (['hidden', 'clip', 'auto', 'scroll'].includes(s.overflowX) || ['hidden', 'clip', 'auto', 'scroll'].includes(s.overflowY)) return true;
        p = p.parentElement;
      }
      return false;
    };

    for (const el of document.querySelectorAll('.app-main *, .app-header *')) {
      if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
      if (el.closest('.app-sidebar, .app-backdrop, .app-palette, .app-popover, #app-toast-stack')) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if ((r.right > vw + 1 || r.left < -1) && !hasClipAncestor(el)) {
        out.outside.push({
          tag: el.tagName.toLowerCase(),
          cls: (el.className || '').toString().slice(0, 90),
          text: (el.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 60),
          left: Math.round(r.left),
          right: Math.round(r.right),
        });
      }
      const s = getComputedStyle(el);
      const isText = el.children.length === 0 && (el.innerText || '').trim().length > 4;
      const intentionallyTruncated = (el.className || '').toString().includes('truncate');
      if (isText && !intentionallyTruncated && el.scrollWidth > el.clientWidth + 8 && ['hidden', 'clip'].includes(s.overflowX)) {
        out.clippedText.push({
          tag: el.tagName.toLowerCase(),
          cls: (el.className || '').toString().slice(0, 70),
          text: (el.innerText || '').trim().slice(0, 60),
          client: el.clientWidth,
          scroll: el.scrollWidth,
        });
      }
    }
    // Deduplicate repetitive clipped labels
    const seen = new Set();
    out.clippedText = out.clippedText.filter((c) => {
      const k = c.text + c.cls;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    out.outside = out.outside.slice(0, 12);
    out.clippedText = out.clippedText.slice(0, 12);
    return out;
  })()`;

  const report = [];
  for (const rel of PAGES) {
    for (const { w, h } of WIDTHS) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
      await send('Page.navigate', { url: `http://127.0.0.1:${SERVER_PORT}/${rel}` });
      for (let i = 0; i < 60; i++) {
        await sleep(80);
        const ready = await ev('document.readyState');
        if (ready === 'complete') break;
      }
      await sleep(450);
      let data;
      try {
        data = await ev(audit);
      } catch (e) {
        data = { error: e.message };
      }
      const issues = [];
      if (data.error) issues.push(data.error);
      if (data.horizontalScroll > 0) issues.push(`page scrolls horizontally by ${data.horizontalScroll}px`);
      if (data.headerOverflow > 1) issues.push(`header control overflow ${data.headerOverflow}`);
      if (data.header && data.header.overlap > 0) issues.push(`header brand/right overlap ${data.header.overlap}px`);
      if (data.main && w >= 1024 && data.main.left !== 256 && rel !== 'index.html') issues.push(`desktop main left ${data.main.left}`);
      if (data.main && w < 1024 && data.main.left !== 0 && rel !== 'index.html') issues.push(`mobile main left ${data.main.left}`);
      if (data.outside && data.outside.length) issues.push('elements outside viewport: ' + JSON.stringify(data.outside.slice(0, 3)));
      if (data.clippedText && data.clippedText.length) issues.push('clipped text: ' + JSON.stringify(data.clippedText.slice(0, 3)));
      if (issues.length) report.push({ rel, width: w, issues, data });
    }
  }

  console.log('Responsive audit');
  if (!report.length) console.log('All pages fit all tested widths.');
  for (const r of report) {
    console.log(`\n${r.rel} @ ${r.width}px`);
    r.issues.forEach((i) => console.log('  - ' + i));
  }
  fs.writeFileSync(path.join(ROOT, '_extract', 'responsive-report.json'), JSON.stringify(report, null, 2));
  chrome.kill();
  server.kill();
  process.exit(report.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});
