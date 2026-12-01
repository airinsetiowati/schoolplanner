/* Verify guru/siswa profile modals at phone and landscape widths. */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9344;
const SERVER_PORT = 5192;
const PROFILE = path.join(ROOT, '_extract', '.chrome-profile-profilemodals');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const get = (url) =>
  new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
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
      '--hide-scrollbars',
      '--no-first-run',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${PROFILE}`,
      'about:blank',
    ],
    { stdio: 'ignore' }
  );
  await sleep(2200);

  const list = await get(`http://127.0.0.1:${PORT}/json/list`);
  const target = list.find((item) => item.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve) => ws.addEventListener('open', resolve));
  let id = 0;
  const pending = new Map();
  let errors = [];
  ws.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message.result);
      pending.delete(message.id);
    } else if (!message.id && message.method === 'Runtime.exceptionThrown') {
      errors.push(message.params.exceptionDetails?.exception?.description || message.params.exceptionDetails?.text);
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      const next = ++id;
      pending.set(next, resolve);
      ws.send(JSON.stringify({ id: next, method, params }));
    });
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result?.value;
  };
  await send('Page.enable');
  await send('Runtime.enable');

  async function go(rel) {
    errors = [];
    await send('Page.navigate', { url: `http://127.0.0.1:${SERVER_PORT}/${rel}` });
    for (let attempt = 0; attempt < 80; attempt += 1) {
      if ((await evaluate('document.readyState')) === 'complete') break;
      await sleep(80);
    }
    await sleep(500);
  }

  const checks = [];
  function record(name, ok, detail) {
    checks.push({ name, ok, detail });
  }

  async function modalGeometry(modalId) {
    return evaluate(`(() => {
      const modal = document.getElementById(${JSON.stringify(modalId)});
      const panel = modal.firstElementChild;
      const overlay = modal.getBoundingClientRect();
      const rect = panel.getBoundingClientRect();
      const style = getComputedStyle(modal);
      return {
        panel: { top: Math.round(rect.top), bottom: Math.round(rect.bottom), width: Math.round(rect.width) },
        overlay: { top: Math.round(overlay.top), bottom: Math.round(overlay.bottom) },
        viewport: innerHeight,
        inside: rect.top >= -1 && rect.bottom <= innerHeight + 1 && rect.left >= -1 && rect.right <= innerWidth + 1,
        panelScrollable: panel.scrollHeight > panel.clientHeight + 1,
        panelOverflowY: getComputedStyle(panel).overflowY,
        overlayOverflowY: style.overflowY,
        bodyLocked: document.body.classList.contains('app-modal-open') || getComputedStyle(document.body).overflow === 'hidden',
      };
    })()`);
  }

  async function toastVisible(prefix) {
    return evaluate(`(() => {
      if (${JSON.stringify(prefix)} === 'app-toast') {
        return !!document.querySelector('#app-toast-stack .app-toast');
      }
      const toast = document.getElementById('toastNotification');
      if (!toast) return false;
      return toast.className.includes(${JSON.stringify(prefix)});
    })()`);
  }

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 430, height: 932 },
    { width: 844, height: 390 },
  ]) {
    await send('Emulation.setDeviceMetricsOverride', { width: viewport.width, height: viewport.height, deviceScaleFactor: 1, mobile: viewport.width < 600 });
    const label = `${viewport.width}x${viewport.height}`;

    try {
      await go('pages/guru/profil.html');
      await evaluate(`document.getElementById('openEditModal').click()`);
      await sleep(250);
      const open = await modalGeometry('modalEditProfile');
      const visible = await evaluate(`!document.getElementById('modalEditProfile').classList.contains('hidden')`);
      await evaluate(`document.getElementById('closeEditModal').click()`);
      await sleep(150);
      const closed = await evaluate(`document.getElementById('modalEditProfile').classList.contains('hidden')`);

      await evaluate(`document.getElementById('openPasswordModal').click()`);
      await sleep(200);
      const pass = await modalGeometry('modalPassword');
      await evaluate(`document.getElementById('cancelPasswordModal').click()`);
      await sleep(150);
      const passClosed = await evaluate(`document.getElementById('modalPassword').classList.contains('hidden')`);

      record(
        `guru profile modals fit and dismiss at ${label}`,
        visible && closed && passClosed && open.inside && pass.inside && open.overlay.top === 0 && pass.overlay.top === 0 && open.bodyLocked && pass.bodyLocked,
        { visible, closed, passClosed, open, pass }
      );
    } catch (error) {
      record(`guru profile modals fit and dismiss at ${label}`, false, error.message);
    }

    try {
      await go('pages/guru/profil.html');
      await evaluate(`document.getElementById('openEditModal').click()`);
      await sleep(150);
      await evaluate(`document.getElementById('formEditProfile').requestSubmit()`);
      await sleep(250);
      const closed = await evaluate(`document.getElementById('modalEditProfile').classList.contains('hidden')`);
      const toast = await toastVisible('translate-y-0');
      record(`guru edit profile submits at ${label}`, closed && toast, { closed, toast });
    } catch (error) {
      record(`guru edit profile submits at ${label}`, false, error.message);
    }

    try {
      await go('pages/guru/profil.html');
      await evaluate(`document.getElementById('openPasswordModal').click()`);
      await sleep(150);
      await evaluate(`(() => {
        document.getElementById('inputOldPassword').value = 'lama123';
        document.getElementById('inputNewPassword').value = 'baru123';
        document.getElementById('inputConfirmPassword').value = 'beda123';
        document.getElementById('formPassword').requestSubmit();
      })()`);
      await sleep(250);
      const mismatchOpen = await evaluate(`!document.getElementById('modalPassword').classList.contains('hidden')`);
      const mismatchToast = await toastVisible('app-toast');
      await evaluate(`(() => {
        document.getElementById('inputNewPassword').value = 'baru123';
        document.getElementById('inputConfirmPassword').value = 'baru123';
        document.getElementById('formPassword').requestSubmit();
      })()`);
      await sleep(250);
      const matchClosed = await evaluate(`document.getElementById('modalPassword').classList.contains('hidden')`);
      const matchToast = await toastVisible('translate-y-0');
      record(
        `guru password validation and submit at ${label}`,
        mismatchOpen && mismatchToast && matchClosed && matchToast,
        { mismatchOpen, mismatchToast, matchClosed, matchToast }
      );
    } catch (error) {
      record(`guru password validation and submit at ${label}`, false, error.message);
    }

    try {
      await go('pages/siswa/profil.html');
      await evaluate(`openEditModal()`);
      await sleep(250);
      const open = await modalGeometry('editProfileModal');
      const visible = await evaluate(`!document.getElementById('editProfileModal').classList.contains('pointer-events-none')`);
      await evaluate(`closeEditModal()`);
      await sleep(200);
      const closed = await evaluate(`document.getElementById('editProfileModal').classList.contains('pointer-events-none')`);

      await evaluate(`openPasswordModal()`);
      await sleep(200);
      const pass = await modalGeometry('passwordModal');
      await evaluate(`closePasswordModal()`);
      await sleep(200);
      const passClosed = await evaluate(`document.getElementById('passwordModal').classList.contains('pointer-events-none')`);

      record(
        `siswa profile modals fit and dismiss at ${label}`,
        visible && closed && passClosed && open.inside && pass.inside && open.overlay.top === 0 && pass.overlay.top === 0 && open.bodyLocked && pass.bodyLocked,
        { visible, closed, passClosed, open, pass }
      );
    } catch (error) {
      record(`siswa profile modals fit and dismiss at ${label}`, false, error.message);
    }

    try {
      await go('pages/siswa/profil.html');
      await evaluate(`openEditModal()`);
      await sleep(150);
      await evaluate(`(() => {
        document.getElementById('inputFullName').value = 'Rina Test';
        document.getElementById('inputUsername').value = 'rinatest';
        document.getElementById('inputEmail').value = 'rina@test.sch.id';
        document.getElementById('inputPhone').value = '08123456789';
        document.getElementById('editProfileForm').requestSubmit();
      })()`);
      await sleep(300);
      const result = await evaluate(`(() => ({
        closed: document.getElementById('editProfileModal').classList.contains('pointer-events-none'),
        name: document.getElementById('viewFullName').textContent,
        email: document.getElementById('viewEmail').textContent,
        toast: document.getElementById('toastNotification').className.includes('translate-y-0'),
      }))()`);
      record(
        `siswa edit profile submits and updates view at ${label}`,
        result.closed && result.name === 'Rina Test' && result.email === 'rina@test.sch.id' && result.toast,
        result
      );
    } catch (error) {
      record(`siswa edit profile submits and updates view at ${label}`, false, error.message);
    }

    try {
      await go('pages/siswa/profil.html');
      await evaluate(`openPasswordModal()`);
      await sleep(150);
      await evaluate(`(() => {
        document.getElementById('modalCurrentPass').value = 'lama123';
        document.getElementById('modalNewPass').value = 'baru123';
        document.getElementById('modalConfirmPass').value = 'beda123';
        document.getElementById('modalPasswordForm').requestSubmit();
      })()`);
      await sleep(250);
      const mismatchOpen = await evaluate(`!document.getElementById('passwordModal').classList.contains('pointer-events-none')`);
      const mismatchToast = await toastVisible('app-toast');
      await evaluate(`(() => {
        document.getElementById('modalNewPass').value = 'baru123';
        document.getElementById('modalConfirmPass').value = 'baru123';
        document.getElementById('modalPasswordForm').requestSubmit();
      })()`);
      await sleep(250);
      const matchClosed = await evaluate(`document.getElementById('passwordModal').classList.contains('pointer-events-none')`);
      const matchToast = await toastVisible('translate-y-0');
      record(
        `siswa password validation and submit at ${label}`,
        mismatchOpen && mismatchToast && matchClosed && matchToast,
        { mismatchOpen, mismatchToast, matchClosed, matchToast }
      );
    } catch (error) {
      record(`siswa password validation and submit at ${label}`, false, error.message);
    }

    record(`no runtime errors at ${label}`, errors.length === 0, errors);
  }

  const failed = checks.filter((check) => !check.ok);
  checks.forEach((check) => {
    console.log(`${check.ok ? 'PASS' : 'FAIL'}  ${check.name}`);
    if (!check.ok) console.log('      ' + JSON.stringify(check.detail));
  });
  console.log(`\n${checks.length - failed.length}/${checks.length} checks passed.`);

  ws.close();
  chrome.kill();
  server.kill();
  process.exitCode = failed.length ? 1 : 0;
})().catch((error) => {
  console.error(error);
  process.exitCode = 2;
});
