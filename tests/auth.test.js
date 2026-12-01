'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { createDatabase } = require('../src/db');
const { seedInitialAdmin, DEFAULT_INITIAL_ADMIN } = require('../src/seed');
const { createAppServer } = require('../server');

class CookieJar {
  constructor() {
    this.cookies = new Map();
  }

  capture(res) {
    const setCookies = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
    for (const header of setCookies) {
      const [pair] = header.split(';');
      const idx = pair.indexOf('=');
      if (idx === -1) continue;
      const name = pair.slice(0, idx).trim();
      const val = pair.slice(idx + 1).trim();
      if (!val || /Max-Age=0/i.test(header)) {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, val);
      }
    }
  }

  header() {
    if (this.cookies.size === 0) return '';
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }
}

async function request(baseUrl, jar, pathname, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (jar && jar.header()) {
    headers.Cookie = jar.header();
  }
  if (options.body && typeof options.body === 'object' && !(options.body instanceof Buffer)) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }
  const res = await fetch(`${baseUrl}${pathname}`, {
    redirect: 'manual',
    ...options,
    headers,
  });
  if (jar) jar.capture(res);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch (_) {}
  return { status: res.status, headers: res.headers, text, json };
}

test('SchoolPlanner Auth & Account Management End-to-End', async (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-test-'));
  const dbPath = path.join(tmpDir, 'test.db');
  const db = createDatabase(dbPath);

  const firstSeed = await seedInitialAdmin(db);
  assert.equal(firstSeed.created, true);

  // Verify idempotent seeding does NOT create a second admin
  const secondSeed = await seedInitialAdmin(db);
  assert.equal(secondSeed.created, false);
  const adminCount = db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'").get().c;
  assert.equal(adminCount, 1);

  const server = createAppServer({ db });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  t.after(() => {
    server.close();
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  // Unauthenticated access checks
  await t.test('Dashboard & API blocked without login; public registration blocked', async () => {
    const pageRes = await request(baseUrl, null, '/pages/admin/dashboard.html');
    assert.equal(pageRes.status, 302);
    assert.match(pageRes.headers.get('location'), /\/index\.html\?auth=required/);

    const apiRes = await request(baseUrl, null, '/api/auth/me');
    assert.equal(apiRes.status, 401);

    const regRes = await request(baseUrl, null, '/api/auth/register', {
      method: 'POST',
      body: { username: 'hacker', password: 'Password123!' },
    });
    assert.equal(regRes.status, 403);
  });

  // 1. Admin pertama berhasil login (username & NIP) + wrong password rejected
  const adminJar = new CookieJar();
  await t.test('1 & 8. Admin pertama berhasil login (username & NIP) dan password salah ditolak', async () => {
    const wrong = await request(baseUrl, adminJar, '/api/auth/login', {
      method: 'POST',
      body: {
        role: 'admin',
        identifier: DEFAULT_INITIAL_ADMIN.username,
        password: 'WrongPassword123',
      },
    });
    assert.equal(wrong.status, 401);

    const okUsername = await request(baseUrl, adminJar, '/api/auth/login', {
      method: 'POST',
      body: {
        role: 'admin',
        identifier: DEFAULT_INITIAL_ADMIN.username,
        password: DEFAULT_INITIAL_ADMIN.password,
      },
    });
    assert.equal(okUsername.status, 200);
    assert.equal(okUsername.json.user.role, 'admin');
    assert.equal(okUsername.json.user.password_hash, undefined);

    // Login via NIP in separate jar
    const nipJar = new CookieJar();
    const okNip = await request(baseUrl, nipJar, '/api/auth/login', {
      method: 'POST',
      body: {
        role: 'admin',
        identifier: DEFAULT_INITIAL_ADMIN.nip,
        password: DEFAULT_INITIAL_ADMIN.password,
      },
    });
    assert.equal(okNip.status, 200);
    assert.equal(okNip.json.user.nip, DEFAULT_INITIAL_ADMIN.nip);
  });

  // 2. Admin dapat membuat akun Guru (bcrypt hash verified, password never returned)
  const guruPasswordInitial = 'GuruUnik#2025A';
  let createdGuruId;
  await t.test('2. Admin dapat membuat akun Guru & password ter-hash bcrypt', async () => {
    const createRes = await request(baseUrl, adminJar, '/api/admin/gurus', {
      method: 'POST',
      body: {
        full_name: 'Rina Kusuma, S.Pd.',
        nuptk: '4567890123456789',
        email: 'rina.kusuma@guru.smk.sch.id',
        password: guruPasswordInitial,
        status: 'Aktif',
        mata_pelajaran: 'Pemrograman Web & Mobile',
      },
    });
    assert.equal(createRes.status, 201);
    createdGuruId = createRes.json.guru.id;
    assert.equal(createRes.json.guru.password_hash, undefined);
    assert.equal(createRes.json.guru.password, undefined);

    // Verify stored hash is bcrypt ($2a$/$2b$) and not plaintext
    const row = db
      .prepare('SELECT password_hash FROM users WHERE id = ?')
      .get(createRes.json.guru.user_id);
    assert.match(row.password_hash, /^\$2[aby]\$/);
    assert.notEqual(row.password_hash, guruPasswordInitial);

    // Duplicate NUPTK rejected
    const dupRes = await request(baseUrl, adminJar, '/api/admin/gurus', {
      method: 'POST',
      body: {
        full_name: 'Duplikat Guru',
        nuptk: '4567890123456789',
        email: 'lain@guru.smk.sch.id',
        password: 'OtherUniquePassword#99',
        status: 'Aktif',
      },
    });
    assert.equal(dupRes.status, 409);

    // Nonaktif Guru account for test #9
    const inactiveRes = await request(baseUrl, adminJar, '/api/admin/gurus', {
      method: 'POST',
      body: {
        full_name: 'Guru Nonaktif',
        nuptk: '9999888877776666',
        email: 'nonaktif@guru.smk.sch.id',
        password: 'GuruNonaktif#2025',
        status: 'Nonaktif',
      },
    });
    assert.equal(inactiveRes.status, 201);
  });

  // 3 & 4. Guru login via NUPTK and via official email
  const guruJar = new CookieJar();
  await t.test('3 & 4. Guru berhasil login menggunakan NUPTK dan surel resmi', async () => {
    const nuptkLogin = await request(baseUrl, guruJar, '/api/auth/login', {
      method: 'POST',
      body: {
        role: 'guru',
        identifier: '4567890123456789',
        password: guruPasswordInitial,
      },
    });
    assert.equal(nuptkLogin.status, 200);
    assert.equal(nuptkLogin.json.user.role, 'guru');

    const emailJar = new CookieJar();
    const emailLogin = await request(baseUrl, emailJar, '/api/auth/login', {
      method: 'POST',
      body: {
        role: 'guru',
        identifier: 'RINA.KUSUMA@guru.smk.sch.id',
        password: guruPasswordInitial,
      },
    });
    assert.equal(emailLogin.status, 200);
    assert.equal(emailLogin.json.user.nuptk, '4567890123456789');
  });

  // 5. Admin dapat membuat akun Siswa
  const siswaPasswordInitial = 'SiswaUnik#2025B';
  let createdSiswaId;
  await t.test('5. Admin dapat membuat akun Siswa', async () => {
    const createRes = await request(baseUrl, adminJar, '/api/admin/siswas', {
      method: 'POST',
      body: {
        full_name: 'Nadia Putri',
        nisn: '0081122334',
        nis: '20251042',
        kelas: 'XI RPL 1',
        jurusan: 'Rekayasa Perangkat Lunak',
        password: siswaPasswordInitial,
        status: 'Aktif',
      },
    });
    assert.equal(createRes.status, 201);
    createdSiswaId = createRes.json.siswa.id;
    assert.equal(createRes.json.siswa.password_hash, undefined);

    const inactiveSiswa = await request(baseUrl, adminJar, '/api/admin/siswas', {
      method: 'POST',
      body: {
        full_name: 'Siswa Nonaktif',
        nisn: '0089999999',
        nis: '20259999',
        kelas: 'X TKJ 1',
        jurusan: 'Teknik Komputer & Jaringan',
        password: 'SiswaNonaktif#2025',
        status: 'Nonaktif',
      },
    });
    assert.equal(inactiveSiswa.status, 201);
  });

  // 6 & 7. Siswa login via NISN and via NIS
  const siswaJar = new CookieJar();
  await t.test('6 & 7. Siswa berhasil login menggunakan NISN dan Nomor Induk Siswa', async () => {
    const nisnLogin = await request(baseUrl, siswaJar, '/api/auth/login', {
      method: 'POST',
      body: {
        role: 'siswa',
        identifier: '0081122334',
        password: siswaPasswordInitial,
      },
    });
    assert.equal(nisnLogin.status, 200);
    assert.equal(nisnLogin.json.user.role, 'siswa');

    const nisJar = new CookieJar();
    const nisLogin = await request(baseUrl, nisJar, '/api/auth/login', {
      method: 'POST',
      body: {
        role: 'siswa',
        identifier: '20251042',
        password: siswaPasswordInitial,
      },
    });
    assert.equal(nisLogin.status, 200);
    assert.equal(nisLogin.json.user.nisn, '0081122334');
  });

  // 9. Akun nonaktif tidak dapat login
  await t.test('9. Akun nonaktif tidak dapat login', async () => {
    const guruNonaktif = await request(baseUrl, null, '/api/auth/login', {
      method: 'POST',
      body: {
        role: 'guru',
        identifier: '9999888877776666',
        password: 'GuruNonaktif#2025',
      },
    });
    assert.equal(guruNonaktif.status, 403);

    const siswaNonaktif = await request(baseUrl, null, '/api/auth/login', {
      method: 'POST',
      body: {
        role: 'siswa',
        identifier: '0089999999',
        password: 'SiswaNonaktif#2025',
      },
    });
    assert.equal(siswaNonaktif.status, 403);
  });

  // 10. Setiap role hanya dapat mengakses dashboard sesuai hak aksesnya
  await t.test('10. Pembatasan akses role pada dashboard dan API', async () => {
    // Admin -> own dashboard ok, guru/siswa dashboard redirected
    assert.equal((await request(baseUrl, adminJar, '/pages/admin/dashboard.html')).status, 200);
    const adminToGuru = await request(baseUrl, adminJar, '/pages/guru/dashboard.html');
    assert.equal(adminToGuru.status, 302);
    assert.match(adminToGuru.headers.get('location'), /\/pages\/admin\/dashboard\.html/);

    // Guru -> own dashboard ok, admin/siswa dashboard & admin API blocked
    assert.equal((await request(baseUrl, guruJar, '/pages/guru/dashboard.html')).status, 200);
    const guruToAdmin = await request(baseUrl, guruJar, '/pages/admin/dashboard.html');
    assert.equal(guruToAdmin.status, 302);
    assert.match(guruToAdmin.headers.get('location'), /\/pages\/guru\/dashboard\.html/);
    assert.equal((await request(baseUrl, guruJar, '/api/admin/gurus')).status, 403);

    // Siswa -> own dashboard ok, admin/guru dashboard & admin API blocked
    assert.equal((await request(baseUrl, siswaJar, '/pages/siswa/dashboard.html')).status, 200);
    const siswaToGuru = await request(baseUrl, siswaJar, '/pages/guru/dashboard.html');
    assert.equal(siswaToGuru.status, 302);
    assert.match(siswaToGuru.headers.get('location'), /\/pages\/siswa\/dashboard\.html/);
    assert.equal((await request(baseUrl, siswaJar, '/api/admin/siswas')).status, 403);
  });

  // 11. Pengguna dapat mengganti password
  await t.test('11. Admin, Guru, dan Siswa dapat mengganti password', async () => {
    const newGuruPwd = 'GuruBaru#2026!';
    const changeGuru = await request(baseUrl, guruJar, '/api/profile/password', {
      method: 'PUT',
      body: {
        currentPassword: guruPasswordInitial,
        newPassword: newGuruPwd,
        confirmPassword: newGuruPwd,
      },
    });
    assert.equal(changeGuru.status, 200);

    // Old password rejected, new password accepted
    const oldFail = await request(baseUrl, null, '/api/auth/login', {
      method: 'POST',
      body: { role: 'guru', identifier: '4567890123456789', password: guruPasswordInitial },
    });
    assert.equal(oldFail.status, 401);

    const newOk = await request(baseUrl, null, '/api/auth/login', {
      method: 'POST',
      body: { role: 'guru', identifier: '4567890123456789', password: newGuruPwd },
    });
    assert.equal(newOk.status, 200);

    // Siswa changes password
    const newSiswaPwd = 'SiswaBaru#2026!';
    const changeSiswa = await request(baseUrl, siswaJar, '/api/profile/password', {
      method: 'PUT',
      body: {
        currentPassword: siswaPasswordInitial,
        newPassword: newSiswaPwd,
        confirmPassword: newSiswaPwd,
      },
    });
    assert.equal(changeSiswa.status, 200);
    const siswaNewOk = await request(baseUrl, null, '/api/auth/login', {
      method: 'POST',
      body: { role: 'siswa', identifier: '20251042', password: newSiswaPwd },
    });
    assert.equal(siswaNewOk.status, 200);
  });

  // 12. Session persists across refreshes & logout destroys session; deactivation revokes active session
  await t.test('12. Session persisten saat refresh dan berakhir saat logout / dinonaktifkan', async () => {
    // Refresh /me multiple times
    const me1 = await request(baseUrl, siswaJar, '/api/auth/me');
    const me2 = await request(baseUrl, siswaJar, '/api/auth/me');
    assert.equal(me1.status, 200);
    assert.equal(me2.status, 200);
    assert.equal(me2.json.user.nisn, '0081122334');

    // Admin deactivates siswa -> existing siswaJar session immediately becomes invalid
    const deactivate = await request(baseUrl, adminJar, `/api/admin/siswas/${createdSiswaId}`, {
      method: 'PUT',
      body: {
        full_name: 'Nadia Putri',
        nisn: '0081122334',
        nis: '20251042',
        kelas: 'XI RPL 1',
        jurusan: 'Rekayasa Perangkat Lunak',
        status: 'Nonaktif',
      },
    });
    assert.equal(deactivate.status, 200);
    assert.equal((await request(baseUrl, siswaJar, '/api/auth/me')).status, 401);

    // Logout guruJar -> subsequent request rejected
    const logoutRes = await request(baseUrl, guruJar, '/api/auth/logout', { method: 'POST' });
    assert.equal(logoutRes.status, 200);
    assert.equal((await request(baseUrl, guruJar, '/api/auth/me')).status, 401);
    assert.equal((await request(baseUrl, guruJar, '/pages/guru/dashboard.html')).status, 302);
  });
});
