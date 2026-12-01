/* Headless Chrome checks for the guru activity calendar. */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9343;
const SERVER_PORT = 5176;
const PROFILE = path.join(ROOT, '_extract', '.chrome-profile-calendar');
const PAGE = 'pages/guru/kegiatan.html';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            resolve(JSON.parse(body));
          } catch (error) {
            reject(error);
          }
        });
      })
      .on('error', reject);
  });
}

class CDP {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.id = 0;
    this.pending = new Map();
    this.handlers = new Map();
  }
  async open() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve);
      this.ws.addEventListener('error', reject);
    });
    this.ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (!message.id) {
        const handlers = this.handlers.get(message.method) || [];
        handlers.forEach((handler) => handler(message.params));
        return;
      }
      const pending = this.pending.get(message.id);
      if (!pending) return;
      this.pending.delete(message.id);
      if (message.error) pending.reject(new Error(message.error.message));
      else pending.resolve(message.result);
    });
  }
  on(method, handler) {
    if (!this.handlers.has(method)) this.handlers.set(method, []);
    this.handlers.get(method).push(handler);
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() {
    this.ws.close();
  }
}

async function main() {
  try {
    fs.rmSync(PROFILE, { recursive: true, force: true });
  } catch (_) {}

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
  for (let attempt = 0; attempt < 40; attempt += 1) {
    await sleep(250);
    try {
      const list = await fetchJson(`http://127.0.0.1:${PORT}/json/list`);
      target = list.find((item) => item.type === 'page');
      if (target) break;
    } catch (_) {}
  }
  if (!target) throw new Error('Chrome DevTools endpoint not ready');

  const cdp = new CDP(target.webSocketDebuggerUrl);
  await cdp.open();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');

  const errors = [];
  cdp.on('Runtime.exceptionThrown', (payload) => {
    errors.push(payload.exceptionDetails?.exception?.description || payload.exceptionDetails?.text || 'JS exception');
  });
  cdp.on('Runtime.consoleAPICalled', (payload) => {
    if (payload.type === 'error') errors.push('console.error: ' + payload.args.map((arg) => arg.value || arg.description || '').join(' '));
  });
  cdp.on('Log.entryAdded', (payload) => {
    if (payload.entry.level === 'error') errors.push('log: ' + payload.entry.text);
  });

  async function evaluate(expression) {
    const result = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  }

  async function viewport(width, height) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 600,
    });
  }

  async function navigate() {
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${SERVER_PORT}/${PAGE}` });
    for (let attempt = 0; attempt < 80; attempt += 1) {
      if ((await evaluate('document.readyState')) === 'complete') break;
      await sleep(100);
    }
    await sleep(700);
  }

  const checks = [];
  function record(name, ok, detail) {
    checks.push({ name, ok, detail });
  }

  function resetState() {
    return evaluate(`(() => {
      const search = document.getElementById('search-input');
      const category = document.getElementById('filter-kategori');
      const status = document.getElementById('filter-status');
      const time = document.getElementById('filter-waktu');
      search.value = '';
      category.value = 'all';
      status.value = 'all';
      time.value = 'all';
      if (typeof window.resetAllFilters === 'function') window.resetAllFilters();
      [search, category, status, time].forEach((input) => {
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
      return true;
    })()`);
  }

  await viewport(1440, 1000);
  await navigate();

  try {
    const initial = await evaluate(`(() => ({
      calendarExists: !!document.getElementById('activity-calendar'),
      calendarHidden: document.getElementById('activity-calendar')?.classList.contains('hidden'),
      gridHidden: document.getElementById('activity-grid').classList.contains('hidden'),
      viewGridPressed: document.getElementById('view-grid-btn').getAttribute('aria-pressed'),
      eventCount: document.querySelectorAll('.app-calendar-event').length,
    }))()`);
    await evaluate(`document.getElementById('view-calendar-btn').click()`);
    await sleep(250);
    const opened = await evaluate(`(() => ({
      calendarHidden: document.getElementById('activity-calendar').classList.contains('hidden'),
      gridHidden: document.getElementById('activity-grid').classList.contains('hidden'),
      month: document.querySelector('[data-calendar-month]').textContent,
      count: document.querySelector('[data-calendar-count]').textContent,
      chips: document.querySelectorAll('.app-calendar-event').length,
      cells: document.querySelectorAll('.app-calendar-day').length,
      today: document.querySelectorAll('.app-calendar-day.is-today').length,
      overflow: window.scrollX,
    }))()`);
    record(
      'calendar toggle reveals month grid',
      initial.calendarExists &&
        initial.calendarHidden &&
        !initial.gridHidden &&
        !opened.calendarHidden &&
        opened.gridHidden &&
        opened.month === 'Maret 2025' &&
        opened.count === '6 agenda' &&
        opened.chips === 8 &&
        opened.cells >= 35 &&
        opened.today === 1 &&
        opened.overflow === 0,
      { initial, opened }
    );
  } catch (error) {
    record('calendar toggle reveals month grid', false, error.message);
  }

  try {
    await evaluate(`document.querySelector('.app-calendar-event[data-calendar-event="6"]').click()`);
    await sleep(250);
    const modal = await evaluate(`(() => ({
      open: !document.getElementById('detail-modal').classList.contains('hidden'),
      title: document.getElementById('modal-title').textContent,
      lock: document.body.classList.contains('app-modal-open'),
    }))()`);
    await evaluate(`document.getElementById('detail-modal').querySelector('button[onclick="closeDetailModal()"]').click()`);
    await sleep(300);
    record(
      'calendar event opens read-only detail modal',
      modal.open && /Diseminasi/.test(modal.title) && modal.lock,
      modal
    );
  } catch (error) {
    record('calendar event opens read-only detail modal', false, error.message);
  }

  try {
    await evaluate(`(() => {
      const input = document.getElementById('search-input');
      input.value = 'LSP';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await sleep(250);
    const search = await evaluate(`(() => ({
      count: document.querySelector('[data-calendar-count]')?.textContent,
      chips: Array.from(document.querySelectorAll('.app-calendar-event')).map((chip) => chip.getAttribute('data-calendar-event')),
      gridCards: Array.from(document.querySelectorAll('.activity-card')).filter((card) => card.style.display !== 'none').length,
      calendarVisible: !document.getElementById('activity-calendar').classList.contains('hidden'),
    }))()`);
    record(
      'calendar respects text search',
      search.count === '1 agenda' &&
        search.chips.length === 1 &&
        search.chips[0] === '6' &&
        search.gridCards === 1 &&
        search.calendarVisible,
      search
    );
    await resetState();
    await sleep(200);
  } catch (error) {
    record('calendar respects text search', false, error.message);
  }

  try {
    await evaluate(`document.querySelector('.category-pill[onclick*="Seminar"]').click()`);
    await sleep(250);
    const category = await evaluate(`(() => ({
      filter: document.getElementById('filter-kategori').value,
      count: document.querySelector('[data-calendar-count]')?.textContent,
      chips: Array.from(document.querySelectorAll('.app-calendar-event')).map((chip) => chip.getAttribute('data-calendar-event')),
      gridCards: Array.from(document.querySelectorAll('.activity-card')).filter((card) => card.style.display !== 'none').length,
    }))()`);
    record(
      'calendar respects category pills',
      category.filter === 'Seminar' && category.count === '1 agenda' && category.chips.length === 1 && category.chips[0] === '3' && category.gridCards === 1,
      category
    );
    await resetState();
    await sleep(200);
  } catch (error) {
    record('calendar respects category pills', false, error.message);
  }

  try {
    await evaluate(`(() => {
      const status = document.getElementById('filter-status');
      status.value = 'Selesai';
      status.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await sleep(250);
    const status = await evaluate(`(() => ({
      count: document.querySelector('[data-calendar-count]')?.textContent,
      chips: Array.from(document.querySelectorAll('.app-calendar-event')).map((chip) => chip.getAttribute('data-calendar-event')),
      gridCards: Array.from(document.querySelectorAll('.activity-card')).filter((card) => card.style.display !== 'none').length,
    }))()`);
    record(
      'calendar respects status filter',
      status.count === '1 agenda' && status.chips.length === 1 && status.chips[0] === '6' && status.gridCards === 1,
      status
    );
    await resetState();
    await sleep(200);
  } catch (error) {
    record('calendar respects status filter', false, error.message);
  }

  try {
    await evaluate(`(() => {
      const time = document.getElementById('filter-waktu');
      time.value = 'april';
      time.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await sleep(300);
    const april = await evaluate(`(() => ({
      month: document.querySelector('[data-calendar-month]')?.textContent,
      count: document.querySelector('[data-calendar-count]')?.textContent,
      chips: document.querySelectorAll('.app-calendar-event').length,
      gridCards: Array.from(document.querySelectorAll('.activity-card')).filter((card) => card.style.display !== 'none').length,
      empty: !!document.querySelector('.app-calendar-empty'),
      list: !!document.querySelector('.app-calendar-list-item'),
    }))()`);
    record(
      'time filter switches to empty April and hides March cards',
      april.month === 'April 2025' && april.count === '0 agenda' && april.chips === 0 && april.gridCards === 0 && april.empty && !april.list,
      april
    );
    await resetState();
    await sleep(300);
    const restored = await evaluate(`(() => ({
      month: document.querySelector('[data-calendar-month]')?.textContent,
      count: document.querySelector('[data-calendar-count]')?.textContent,
      gridCards: Array.from(document.querySelectorAll('.activity-card')).filter((card) => card.style.display !== 'none').length,
    }))()`);
    record('reset restores March agenda', restored.month === 'Maret 2025' && restored.count === '6 agenda' && restored.gridCards === 6, restored);
  } catch (error) {
    record('time filter switches to empty April and hides March cards', false, error.message);
  }

  try {
    await evaluate(`document.querySelector('[data-calendar-prev]').click()`);
    await sleep(300);
    const previous = await evaluate(`(() => ({
      month: document.querySelector('[data-calendar-month]')?.textContent,
      count: document.querySelector('[data-calendar-count]')?.textContent,
      time: document.getElementById('filter-waktu').value,
      empty: !!document.querySelector('.app-calendar-empty'),
      back: !!document.querySelector('[data-calendar-return]'),
    }))()`);
    await evaluate(`document.querySelector('[data-calendar-return]').click()`);
    await sleep(300);
    const back = await evaluate(`(() => ({
      month: document.querySelector('[data-calendar-month]')?.textContent,
      count: document.querySelector('[data-calendar-count]')?.textContent,
      time: document.getElementById('filter-waktu').value,
    }))()`);
    record(
      'month navigation handles empty months and returns to March',
      previous.month === 'Februari 2025' && previous.count === '0 agenda' && previous.time === 'semua' && previous.empty && previous.back &&
        back.month === 'Maret 2025' && back.count === '6 agenda' && back.time === 'all',
      { previous, back }
    );
  } catch (error) {
    record('month navigation handles empty months and returns to March', false, error.message);
  }

  try {
    await evaluate(`document.getElementById('view-grid-btn').click()`);
    await sleep(250);
    const grid = await evaluate(`(() => ({
      calendarHidden: document.getElementById('activity-calendar').classList.contains('hidden'),
      gridHidden: document.getElementById('activity-grid').classList.contains('hidden'),
      noResultsHidden: document.getElementById('no-results-state').classList.contains('hidden'),
      cards: Array.from(document.querySelectorAll('.activity-card')).filter((card) => card.style.display !== 'none').length,
    }))()`);
    record(
      'grid toggle restores all activity cards',
      grid.calendarHidden && !grid.gridHidden && grid.noResultsHidden && grid.cards === 6,
      grid
    );
  } catch (error) {
    record('grid toggle restores all activity cards', false, error.message);
  }

  for (const [width, height] of [
    [768, 1024],
    [430, 932],
    [390, 844],
    [360, 780],
  ]) {
    try {
      await viewport(width, height);
      await navigate();
      await evaluate(`document.getElementById('view-calendar-btn').click()`);
      await sleep(300);
      const audit = await evaluate(`(() => {
        const calendar = document.getElementById('activity-calendar');
        const grid = document.querySelector('.app-calendar-grid');
        const section = calendar.getBoundingClientRect();
        const gridRect = grid.getBoundingClientRect();
        window.scrollTo(1000, 0);
        const horizontalScroll = window.scrollX;
        window.scrollTo(0, 0);
        return {
          calendarWidth: Math.round(section.width),
          gridWidth: Math.round(gridRect.width),
          viewport: window.innerWidth,
          sectionWithinViewport: section.left >= 0 && section.right <= window.innerWidth + 0.5,
          gridWithinSection: gridRect.left >= section.left - 0.5 && gridRect.right <= section.right + 0.5,
          horizontalScroll,
          listVisible: getComputedStyle(document.querySelector('.app-calendar-list')).display !== 'none',
          labelVisible: getComputedStyle(document.querySelector('.app-calendar-event-label')).display !== 'none',
          chips: document.querySelectorAll('.app-calendar-event').length,
          count: document.querySelector('[data-calendar-count]')?.textContent,
        };
      })()`);
      record(
        `calendar responsive at ${width}x${height}`,
        audit.chips === 8 &&
          audit.count === '6 agenda' &&
          audit.sectionWithinViewport &&
          audit.gridWithinSection &&
          audit.horizontalScroll === 0 &&
          (width < 768 ? audit.listVisible && !audit.labelVisible : !audit.listVisible && audit.labelVisible),
        audit
      );
    } catch (error) {
      record(`calendar responsive at ${width}x${height}`, false, error.message);
    }
  }

  record('no console/runtime errors', errors.length === 0, errors);

  const failed = checks.filter((check) => !check.ok);
  checks.forEach((check) => {
    console.log(`${check.ok ? 'PASS' : 'FAIL'}  ${check.name}`);
    if (!check.ok) console.log('      ' + JSON.stringify(check.detail));
  });
  console.log(`\n${checks.length - failed.length}/${checks.length} checks passed.`);

  cdp.close();
  chrome.kill();
  server.kill();
  process.exitCode = failed.length ? 1 : 0;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
