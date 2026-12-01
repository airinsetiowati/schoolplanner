'use strict';

/**
 * TAHAP AKHIR — Pengujian menyeluruh.
 *
 * Memverifikasi:
 *  1. CRUD seluruh modul (Jurusan, Kelas, Mata Pelajaran, Jadwal, Ujian, Kegiatan, Guru, Siswa)
 *     + data benar-benar masuk DB, tampilan baca, edit tersimpan, hapus benar,
 *       respons sukses/gagal, tidak ada perubahan tanpa tindakan pengguna.
 *  2. Relasi antartabel + foreign key + perlindungan hapus + tidak ada orphan.
 *  3. RBAC Admin / Guru / Siswa + akses langsung URL + API.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { createDatabase } = require('../src/db');
const { seedInitialAdmin, DEFAULT_INITIAL_ADMIN } = require('../src/seed');
const { createAppServer } = require('../server');

class CookieJar {
  constructor() { this.cookies = new Map(); }
  capture(res) {
    const setCookies = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
    for (const header of setCookies) {
      const [pair] = header.split(';');
      const idx = pair.indexOf('=');
      if (idx === -1) continue;
      const name = pair.slice(0, idx).trim();
      const val = pair.slice(idx + 1).trim();
      if (!val || /Max-Age=0/i.test(header)) this.cookies.delete(name);
      else this.cookies.set(name, val);
    }
  }
  header() {
    if (this.cookies.size === 0) return '';
    return Array.from(this.cookies.entries()).map(([k, v]) => `${k}=${v}`).join('; ');
  }
}

async function request(baseUrl, jar, pathname, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (jar && jar.header()) headers.Cookie = jar.header();
  if (options.body && typeof options.body === 'object' && !(options.body instanceof Buffer)) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }
  const res = await fetch(`${baseUrl}${pathname}`, { redirect: 'manual', ...options, headers });
  if (jar) jar.capture(res);
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch (_) {}
  return { status: res.status, headers: res.headers, text, json };
}

const TABLES = ['users','admins','gurus','siswas','sessions','jurusans','kelas','mata_pelajaran','jadwals','ujians','kegiatans','tugas','tugas_submissions'];

function dbCounts(db) {
  const out = {};
  for (const t of TABLES) out[t] = db.prepare(`SELECT COUNT(*) AS c FROM ${t}`).get().c;
  return out;
}

test('TAHAP AKHIR — Pengujian CRUD, Relasi Database, Foreign Key & RBAC', async (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-final-'));
  const dbPath = path.join(tmpDir, 'final-test.db');
  const db = createDatabase(dbPath);
  await seedInitialAdmin(db);

  const server = createAppServer({ db });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  t.after(() => { server.close(); db.close(); fs.rmSync(tmpDir, { recursive: true, force: true }); });

  const admin = new CookieJar();
  const guru = new CookieJar();
  const siswa = new CookieJar();
  const anon = null;

  // ---------- Foreign key pragma on ----------
  assert.equal(db.prepare('PRAGMA foreign_keys').get().foreign_keys, 1, 'PRAGMA foreign_keys harus ON');

  // ---------- RBAC: unauthenticated ----------
  await t.test('RBAC: tanpa login API 401 & halaman redirect', async () => {
    assert.equal((await request(baseUrl, anon, '/api/admin/jurusans')).status, 401);
    assert.equal((await request(baseUrl, anon, '/api/guru/dashboard')).status, 401);
    assert.equal((await request(baseUrl, anon, '/api/siswa/dashboard')).status, 401);
    assert.equal((await request(baseUrl, anon, '/api/admin/jurusans', { method: 'POST', body: {} })).status, 401);
    const page = await request(baseUrl, anon, '/pages/admin/dashboard.html');
    assert.equal(page.status, 302);
    assert.match(page.headers.get('location') || '', /index\.html\?auth=required/);
    // static sources not exposed
    assert.equal((await request(baseUrl, anon, '/src/db.js')).status, 404);
    assert.equal((await request(baseUrl, anon, '/data/schoolplanner.db')).status, 404);
    assert.equal((await request(baseUrl, anon, '/server.js')).status, 404);
  });

  // ---------- Admin login ----------
  await t.test('Admin login', async () => {
    const login = await request(baseUrl, admin, '/api/auth/login', {
      method: 'POST',
      body: { role: 'admin', identifier: DEFAULT_INITIAL_ADMIN.username, password: DEFAULT_INITIAL_ADMIN.password },
    });
    assert.equal(login.status, 200);
    assert.equal(login.json.user.role, 'admin');
    assert.ok(!('password_hash' in login.json.user), 'password_hash tidak boleh bocor');
  });

  // ============================================================
  // CRUD: GURU & SISWA (backend account management)
  // ============================================================
  let guruId;
  let guruUserId;
  let siswaId;
  let siswaUserId;

  await t.test('CRUD Guru', async () => {
    const before = dbCounts(db);
    // create validation: missing fields -> 400
    assert.equal((await request(baseUrl, admin, '/api/admin/gurus', { method: 'POST', body: {} })).status, 400);
    // weak password -> 400
    assert.equal((await request(baseUrl, admin, '/api/admin/gurus', { method: 'POST', body: { full_name: 'X', nuptk: '1', email: 'x@schoolplanner.sch.id', password: '123' } })).status, 400);
    // nothing changed by failed requests
    assert.deepEqual(dbCounts(db), before, 'gagal create tidak boleh mengubah DB');

    const c = await request(baseUrl, admin, '/api/admin/gurus', { method: 'POST', body: {
      full_name: 'Guru Final Test', nuptk: '9999000011112222', email: 'guru.final@schoolplanner.sch.id',
      password: 'GuruFinal#2025', status: 'Aktif', mata_pelajaran: 'Matematika', jabatan: 'Guru Mata Pelajaran', beban_ajar: '24 JP / Minggu',
    }});
    assert.equal(c.status, 201);
    guruId = c.json.guru.id;
    guruUserId = c.json.guru.user_id;
    // really in DB + bcrypt hash + no password leak
    const row = db.prepare('SELECT * FROM gurus WHERE id = ?').get(guruId);
    assert.equal(row.email, 'guru.final@schoolplanner.sch.id');
    const u = db.prepare('SELECT * FROM users WHERE id = ?').get(guruUserId);
    assert.equal(u.role, 'guru');
    assert.ok(u.password_hash.startsWith('$2'), 'bcrypt hash');
    assert.ok(!JSON.stringify(c.json).includes('GuruFinal#2025'));
    // duplicate NUPTK / email -> 409
    assert.equal((await request(baseUrl, admin, '/api/admin/gurus', { method: 'POST', body: { full_name: 'Dup', nuptk: '9999000011112222', email: 'dup@schoolplanner.sch.id', password: 'GuruFinal#2025' } })).status, 409);
    assert.equal((await request(baseUrl, admin, '/api/admin/gurus', { method: 'POST', body: { full_name: 'Dup', nuptk: '123', email: 'guru.final@schoolplanner.sch.id', password: 'GuruFinal#2025' } })).status, 409);
    // read list
    const list = await request(baseUrl, admin, '/api/admin/gurus');
    assert.ok(list.json.gurus.some((g) => g.id === guruId));
    // update
    const upd = await request(baseUrl, admin, `/api/admin/gurus/${guruId}`, { method: 'PUT', body: {
      full_name: 'Guru Final Test Revisi', nuptk: '9999000011112222', email: 'guru.final@schoolplanner.sch.id', status: 'Aktif', mata_pelajaran: 'Fisika',
    }});
    assert.equal(upd.status, 200);
    assert.equal(db.prepare('SELECT full_name FROM users WHERE id = ?').get(guruUserId).full_name, 'Guru Final Test Revisi');
    assert.equal(db.prepare('SELECT mata_pelajaran FROM gurus WHERE id = ?').get(guruId).mata_pelajaran, 'Fisika');
    // update non-existent -> 404
    assert.equal((await request(baseUrl, admin, '/api/admin/gurus/999999', { method: 'PUT', body: { full_name: 'X', nuptk: '1', email: 'x@x.co.id' } })).status, 404);
    // guru can login
    const glogin = await request(baseUrl, guru, '/api/auth/login', { method: 'POST', body: { role: 'guru', identifier: '9999000011112222', password: 'GuruFinal#2025' } });
    assert.equal(glogin.status, 200);
  });

  await t.test('CRUD Siswa', async () => {
    // validation
    assert.equal((await request(baseUrl, admin, '/api/admin/siswas', { method: 'POST', body: {} })).status, 400);
    const c = await request(baseUrl, admin, '/api/admin/siswas', { method: 'POST', body: {
      full_name: 'Siswa Final', nisn: '0099009900', nis: '20250099', kelas: 'XI RPL 1', jurusan: 'Rekayasa Perangkat Lunak', password: 'SiswaFinal#2025', status: 'Aktif',
    }});
    assert.equal(c.status, 201);
    siswaId = c.json.siswa.id;
    siswaUserId = c.json.siswa.user_id;
    assert.equal(db.prepare('SELECT kelas FROM siswas WHERE id = ?').get(siswaId).kelas, 'XI RPL 1');
    // duplicate NISN / NIS
    assert.equal((await request(baseUrl, admin, '/api/admin/siswas', { method: 'POST', body: { full_name: 'Dup', nisn: '0099009900', nis: '999', kelas: 'X', jurusan: 'X', password: 'SiswaFinal#2025' } })).status, 409);
    // read
    const list = await request(baseUrl, admin, '/api/admin/siswas');
    assert.ok(list.json.siswas.some((s) => s.id === siswaId));
    // update
    const upd = await request(baseUrl, admin, `/api/admin/siswas/${siswaId}`, { method: 'PUT', body: {
      full_name: 'Siswa Final Revisi', nisn: '0099009900', nis: '20250099', kelas: 'XI RPL 1', jurusan: 'Rekayasa Perangkat Lunak', status: 'Aktif',
    }});
    assert.equal(upd.status, 200);
    assert.equal(db.prepare('SELECT full_name FROM users WHERE id = ?').get(siswaUserId).full_name, 'Siswa Final Revisi');
    // siswa login by NISN
    const slogin = await request(baseUrl, siswa, '/api/auth/login', { method: 'POST', body: { role: 'siswa', identifier: '0099009900', password: 'SiswaFinal#2025' } });
    assert.equal(slogin.status, 200);
  });

  // ============================================================
  // CRUD: JURUSAN
  // ============================================================
  let jurusanId;
  await t.test('CRUD Jurusan + validasi', async () => {
    assert.equal((await request(baseUrl, admin, '/api/admin/jurusans', { method: 'POST', body: { kode: '', nama: '' } })).status, 400);
    const c = await request(baseUrl, admin, '/api/admin/jurusans', { method: 'POST', body: { kode: 'RPL', nama: 'Rekayasa Perangkat Lunak', rumpun: 'TIK', deskripsi: 'Software', status: 'Aktif' } });
    assert.equal(c.status, 201);
    jurusanId = c.json.jurusan.id;
    assert.equal(db.prepare('SELECT nama FROM jurusans WHERE id = ?').get(jurusanId).nama, 'Rekayasa Perangkat Lunak');
    // duplicate kode + nama
    assert.equal((await request(baseUrl, admin, '/api/admin/jurusans', { method: 'POST', body: { kode: 'rpl', nama: 'Lain' } })).status, 409);
    assert.equal((await request(baseUrl, admin, '/api/admin/jurusans', { method: 'POST', body: { kode: 'XX', nama: 'Rekayasa Perangkat Lunak' } })).status, 409);
    // read
    assert.ok((await request(baseUrl, admin, '/api/admin/jurusans')).json.jurusans.some((j) => j.id === jurusanId));
    // update
    const upd = await request(baseUrl, admin, `/api/admin/jurusans/${jurusanId}`, { method: 'PUT', body: { kode: 'RPL', nama: 'Rekayasa Perangkat Lunak (PPLG)', rumpun: 'TIK', status: 'Aktif' } });
    assert.equal(upd.status, 200);
    assert.equal(db.prepare('SELECT nama FROM jurusans WHERE id = ?').get(jurusanId).nama, 'Rekayasa Perangkat Lunak (PPLG)');
  });

  // ============================================================
  // CRUD: KELAS + relasi jurusan
  // ============================================================
  let kelasId;
  await t.test('CRUD Kelas + relasi jurusan + FK validation', async () => {
    assert.equal((await request(baseUrl, admin, '/api/admin/kelas', { method: 'POST', body: { nama: '', tingkat: 'X' } })).status, 400);
    // invalid FK jurusan -> 400 not 500
    assert.equal((await request(baseUrl, admin, '/api/admin/kelas', { method: 'POST', body: { nama: 'XI RPL 9', tingkat: 'XI', jurusan_id: 999999 } })).status, 400);
    assert.equal((await request(baseUrl, admin, '/api/admin/kelas', { method: 'POST', body: { nama: 'XI RPL 9', tingkat: 'XI', jurusan_id: jurusanId, wali_guru_id: 999999 } })).status, 400);
    const c = await request(baseUrl, admin, '/api/admin/kelas', { method: 'POST', body: { nama: 'XI RPL 1', tingkat: 'XI', jurusan_id: jurusanId, wali_guru_id: guruId, ruang: 'Lab 1', kapasitas: 36, status: 'Aktif' } });
    assert.equal(c.status, 201);
    kelasId = c.json.kelas.id;
    const row = db.prepare('SELECT * FROM kelas WHERE id = ?').get(kelasId);
    assert.equal(row.jurusan_id, jurusanId, 'kelas.jurusan_id FK');
    assert.equal(row.jurusan_nama, 'Rekayasa Perangkat Lunak (PPLG)');
    assert.equal(row.wali_guru_id, guruId, 'kelas.wali_guru_id FK');
    // duplicate
    assert.equal((await request(baseUrl, admin, '/api/admin/kelas', { method: 'POST', body: { nama: 'xi rpl 1', tingkat: 'XI', jurusan_id: jurusanId } })).status, 409);
    // read
    assert.ok((await request(baseUrl, admin, '/api/admin/kelas')).json.kelas.some((k) => k.id === kelasId));
    // update
    const upd = await request(baseUrl, admin, `/api/admin/kelas/${kelasId}`, { method: 'PUT', body: { nama: 'XI RPL 1', tingkat: 'XI', jurusan_id: jurusanId, kapasitas: 40, status: 'Aktif' } });
    assert.equal(upd.status, 200);
    assert.equal(db.prepare('SELECT kapasitas FROM kelas WHERE id = ?').get(kelasId).kapasitas, 40);
  });

  // ============================================================
  // CRUD: MATA PELAJARAN + relasi guru
  // ============================================================
  let mapelId;
  await t.test('CRUD Mata Pelajaran + relasi guru + FK validation', async () => {
    assert.equal((await request(baseUrl, admin, '/api/admin/mapel', { method: 'POST', body: { kode: '', nama: '' } })).status, 400);
    assert.equal((await request(baseUrl, admin, '/api/admin/mapel', { method: 'POST', body: { kode: 'X', nama: 'X', guru_id: 999999 } })).status, 400);
    const c = await request(baseUrl, admin, '/api/admin/mapel', { method: 'POST', body: { kode: 'MP-MAT-01', nama: 'Matematika', kategori: 'Wajib Umum', guru_id: guruId, jp_per_minggu: 4, kelas_list: ['XI RPL 1'], status: 'Aktif' } });
    assert.equal(c.status, 201);
    mapelId = c.json.mapel.id;
    assert.equal(db.prepare('SELECT guru_id FROM mata_pelajaran WHERE id = ?').get(mapelId).guru_id, guruId, 'mapel.guru_id FK');
    assert.equal((await request(baseUrl, admin, '/api/admin/mapel', { method: 'POST', body: { kode: 'mp-mat-01', nama: 'Dup' } })).status, 409);
    assert.ok((await request(baseUrl, admin, '/api/admin/mapel')).json.mapels.some((m) => m.id === mapelId));
    const upd = await request(baseUrl, admin, `/api/admin/mapel/${mapelId}`, { method: 'PUT', body: { nama: 'Matematika Peminatan', kategori: 'Wajib Umum', guru_id: guruId, jp_per_minggu: 5, status: 'Aktif' } });
    assert.equal(upd.status, 200);
    assert.equal(db.prepare('SELECT jp_per_minggu FROM mata_pelajaran WHERE id = ?').get(mapelId).jp_per_minggu, 5);
  });

  // ============================================================
  // CRUD: JADWAL + relasi kelas/guru/mapel
  // ============================================================
  let jadwalId;
  await t.test('CRUD Jadwal + relasi + FK + konflik', async () => {
    // invalid
    assert.equal((await request(baseUrl, admin, '/api/admin/jadwals', { method: 'POST', body: { hari: 'Senin' } })).status, 400);
    assert.equal((await request(baseUrl, admin, '/api/admin/jadwals', { method: 'POST', body: { hari: 'Senin', jam_mulai: '09:00', jam_selesai: '08:00', mapel_id: mapelId, kelas_id: kelasId } })).status, 400);
    // FK invalid
    assert.equal((await request(baseUrl, admin, '/api/admin/jadwals', { method: 'POST', body: { hari: 'Senin', jam_mulai: '07:00', jam_selesai: '08:30', mapel_id: 999999, kelas_id: kelasId } })).status, 400);
    assert.equal((await request(baseUrl, admin, '/api/admin/jadwals', { method: 'POST', body: { hari: 'Senin', jam_mulai: '07:00', jam_selesai: '08:30', mapel_id: mapelId, kelas_id: 999999 } })).status, 400);
    // create
    const c = await request(baseUrl, admin, '/api/admin/jadwals', { method: 'POST', body: { hari: 'Senin', jam_mulai: '07:00', jam_selesai: '08:30', jp: 2, mapel_id: mapelId, kelas_id: kelasId, guru_id: guruId, ruang: 'Lab 1', materi: 'Intro' } });
    assert.equal(c.status, 201);
    jadwalId = c.json.jadwal.id;
    const row = db.prepare('SELECT * FROM jadwals WHERE id = ?').get(jadwalId);
    assert.equal(row.mapel_id, mapelId);
    assert.equal(row.kelas_id, kelasId);
    assert.equal(row.guru_id, guruId);
    // conflict kelas / guru / ruang
    assert.equal((await request(baseUrl, admin, '/api/admin/jadwals', { method: 'POST', body: { hari: 'Senin', jam_mulai: '08:00', jam_selesai: '09:30', mapel_id: mapelId, kelas_id: kelasId } })).status, 409);
    assert.equal((await request(baseUrl, admin, '/api/admin/jadwals', { method: 'POST', body: { hari: 'Senin', jam_mulai: '07:30', jam_selesai: '09:00', mapel_id: mapelId, kelas_id: kelasId, guru_id: guruId } })).status, 409);
    // read
    assert.ok((await request(baseUrl, admin, '/api/admin/jadwals')).json.jadwals.some((j) => j.id === jadwalId));
    // update
    const upd = await request(baseUrl, admin, `/api/admin/jadwals/${jadwalId}`, { method: 'PUT', body: { hari: 'Senin', jam_mulai: '07:00', jam_selesai: '08:30', jp: 3, mapel_id: mapelId, kelas_id: kelasId, guru_id: guruId, materi: 'Revisi' } });
    assert.equal(upd.status, 200);
    assert.equal(db.prepare('SELECT materi FROM jadwals WHERE id = ?').get(jadwalId).materi, 'Revisi');
    // delete protection checks happen for kelas/mapel below
  });

  // ============================================================
  // CRUD: UJIAN + relasi kelas/mapel
  // ============================================================
  let ujianId;
  await t.test('CRUD Ujian + relasi + FK + konflik', async () => {
    assert.equal((await request(baseUrl, admin, '/api/admin/ujians', { method: 'POST', body: { nama: '' } })).status, 400);
    // invalid FK mapel/kelas
    assert.equal((await request(baseUrl, admin, '/api/admin/ujians', { method: 'POST', body: { nama: 'U', jenis: 'PTS', mapel_id: 999999, kelas_nama: 'XI RPL 1', tanggal: '2026-12-10', jam_mulai: '07:30', jam_selesai: '09:30' } })).status, 400);
    assert.equal((await request(baseUrl, admin, '/api/admin/ujians', { method: 'POST', body: { nama: 'U', jenis: 'PTS', mapel_id: mapelId, kelas_nama: 'KELAS FIKTIF', tanggal: '2026-12-10', jam_mulai: '07:30', jam_selesai: '09:30' } })).status, 400);
    const c = await request(baseUrl, admin, '/api/admin/ujians', { method: 'POST', body: { nama: 'PTS Matematika', jenis: 'PTS', mapel_id: mapelId, kelas_nama: 'XI RPL 1', guru_id: guruId, tanggal: '2026-12-10', jam_mulai: '07:30', jam_selesai: '09:30', ruang: 'Lab CBT', status: 'Terjadwal' } });
    assert.equal(c.status, 201);
    ujianId = c.json.ujian.id;
    const row = db.prepare('SELECT * FROM ujians WHERE id = ?').get(ujianId);
    assert.equal(row.mapel_id, mapelId, 'ujian.mapel_id FK');
    assert.equal(row.kelas_id, kelasId, 'ujian.kelas_id FK');
    assert.equal(row.kelas_nama, 'XI RPL 1');
    // conflict kelas
    assert.equal((await request(baseUrl, admin, '/api/admin/ujians', { method: 'POST', body: { nama: 'U2', jenis: 'PTS', mapel_id: mapelId, kelas_nama: 'XI RPL 1', tanggal: '2026-12-10', jam_mulai: '08:00', jam_selesai: '10:00' } })).status, 409);
    // read
    assert.ok((await request(baseUrl, admin, '/api/admin/ujians')).json.ujians.some((u) => u.id === ujianId));
    // update
    const upd = await request(baseUrl, admin, `/api/admin/ujians/${ujianId}`, { method: 'PUT', body: { nama: 'PTS Matematika (Revisi)', jenis: 'PTS', mapel_id: mapelId, kelas_nama: 'XI RPL 1', guru_id: guruId, tanggal: '2026-12-10', jam_mulai: '07:30', jam_selesai: '09:30', status: 'Berlangsung' } });
    assert.equal(upd.status, 200);
    assert.equal(db.prepare('SELECT nama FROM ujians WHERE id = ?').get(ujianId).nama, 'PTS Matematika (Revisi)');
  });

  // ============================================================
  // CRUD: KEGIATAN
  // ============================================================
  let kegiatanId;
  await t.test('CRUD Kegiatan + validasi', async () => {
    assert.equal((await request(baseUrl, admin, '/api/admin/kegiatans', { method: 'POST', body: { judul: '' } })).status, 400);
    const c = await request(baseUrl, admin, '/api/admin/kegiatans', { method: 'POST', body: { judul: 'Pentas Seni', jenis: 'Acara Sekolah', status: 'Akan Datang', tanggal_mulai: '2026-12-20', tanggal_selesai: '2026-12-20', waktu_mulai: '08:00', waktu_selesai: '15:00', lokasi: 'Aula', target_peserta: 'Seluruh Warga Sekolah', penyelenggara: 'Panitia', deskripsi: 'Acara' } });
    assert.equal(c.status, 201);
    kegiatanId = c.json.kegiatan.id;
    assert.equal(db.prepare('SELECT judul FROM kegiatans WHERE id = ?').get(kegiatanId).judul, 'Pentas Seni');
    // duplicate same title + date
    assert.equal((await request(baseUrl, admin, '/api/admin/kegiatans', { method: 'POST', body: { judul: 'pentas seni', tanggal_mulai: '2026-12-20', lokasi: 'X' } })).status, 409);
    // invalid date range
    assert.equal((await request(baseUrl, admin, '/api/admin/kegiatans', { method: 'POST', body: { judul: 'X', tanggal_mulai: '2026-12-20', tanggal_selesai: '2026-12-10', lokasi: 'X' } })).status, 400);
    // read
    assert.ok((await request(baseUrl, admin, '/api/admin/kegiatans')).json.kegiatans.some((k) => k.id === kegiatanId));
    // update
    const upd = await request(baseUrl, admin, `/api/admin/kegiatans/${kegiatanId}`, { method: 'PUT', body: { judul: 'Pentas Seni Revisi', tanggal_mulai: '2026-12-20', tanggal_selesai: '2026-12-20', lokasi: 'Aula' } });
    assert.equal(upd.status, 200);
    assert.equal(db.prepare('SELECT judul FROM kegiatans WHERE id = ?').get(kegiatanId).judul, 'Pentas Seni Revisi');
  });

  // ============================================================
  // GURU read access + ownership
  // ============================================================
  let tugasId;
  await t.test('Guru: jadwal, dashboard, tugas CRUD + ketuntasan, ulangan, kegiatan read', async () => {
    // guru reads own schedule
    const gj = await request(baseUrl, guru, '/api/guru/jadwals');
    assert.equal(gj.status, 200);
    assert.ok(gj.json.jadwals.some((j) => j.id === jadwalId));
    assert.equal((await request(baseUrl, guru, '/api/guru/dashboard')).status, 200);
    assert.equal((await request(baseUrl, guru, '/api/guru/kegiatans')).status, 200);
    // tugas create
    const tc = await request(baseUrl, guru, '/api/guru/tugas', { method: 'POST', body: { judul: 'Tugas Final', kelas_nama: 'XI RPL 1', mapel_id: mapelId, deskripsi: 'kerjakan', deadline: '2026-12-15', status: 'Aktif' } });
    assert.equal(tc.status, 201);
    tugasId = tc.json.tugas.id;
    assert.equal(db.prepare('SELECT kelas_nama FROM tugas WHERE id = ?').get(tugasId).kelas_nama, 'XI RPL 1');
    // read list
    const tl = await request(baseUrl, guru, '/api/guru/tugas');
    assert.ok(tl.json.tugas.some((x) => x.id === tugasId));
    // update own
    assert.equal((await request(baseUrl, guru, `/api/guru/tugas/${tugasId}`, { method: 'PUT', body: { judul: 'Tugas Final Revisi', kelas_nama: 'XI RPL 1', mapel_id: mapelId, deadline: '2026-12-16' } })).status, 200);
    assert.equal(db.prepare('SELECT judul FROM tugas WHERE id = ?').get(tugasId).judul, 'Tugas Final Revisi');
    // ketuntasan list + set
    const subs = await request(baseUrl, guru, `/api/guru/tugas/${tugasId}/submissions`);
    assert.equal(subs.status, 200);
    assert.ok(subs.json.students.some((s) => s.siswa_id === siswaId));
    assert.equal((await request(baseUrl, guru, `/api/guru/tugas/${tugasId}/submissions/${siswaId}`, { method: 'PUT', body: { status: 'Tuntas' } })).status, 200);
    assert.equal(db.prepare('SELECT status FROM tugas_submissions WHERE tugas_id = ? AND siswa_id = ?').get(tugasId, siswaId).status, 'Tuntas');
    // ulangan CRUD
    const uc = await request(baseUrl, guru, '/api/guru/ulangans', { method: 'POST', body: { nama: 'Ulangan Final', mapel_id: mapelId, kelas_nama: 'XI RPL 1', tanggal: '2026-12-11', jam_mulai: '07:00', jam_selesai: '08:00' } });
    assert.equal(uc.status, 201);
    const ulanganId = uc.json.ulangan.id;
    assert.equal((await request(baseUrl, guru, '/api/guru/ulangans')).status, 200);
    assert.equal((await request(baseUrl, guru, `/api/guru/ulangans/${ulanganId}`, { method: 'PUT', body: { nama: 'Ulangan Final Revisi', tanggal: '2026-12-11', jam_mulai: '07:00', jam_selesai: '08:00', kelas_nama: 'XI RPL 1', mapel_id: mapelId } })).status, 200);
    assert.equal((await request(baseUrl, guru, `/api/guru/ulangans/${ulanganId}`, { method: 'DELETE' })).status, 200);
  });

  // ============================================================
  // TUGAS: admin supervision + ownership protection + cascade
  // ============================================================
  await t.test('Tugas: admin delete & guru ownership protection', async () => {
    // second guru account to prove ownership isolation
    const g2 = await request(baseUrl, admin, '/api/admin/gurus', { method: 'POST', body: {
      full_name: 'Guru Kedua', nuptk: '8888000011112222', email: 'guru.kedua@schoolplanner.sch.id',
      password: 'GuruKedua#2025', status: 'Aktif', mata_pelajaran: 'Bahasa Indonesia',
    }});
    assert.equal(g2.status, 201);
    const guru2 = new CookieJar();
    assert.equal((await request(baseUrl, guru2, '/api/auth/login', { method: 'POST', body: { role: 'guru', identifier: '8888000011112222', password: 'GuruKedua#2025' } })).status, 200);

    // other guru cannot delete or read submissions of a task they do not own
    assert.equal((await request(baseUrl, guru2, `/api/guru/tugas/${tugasId}`, { method: 'DELETE' })).status, 403);
    assert.equal((await request(baseUrl, guru2, `/api/guru/tugas/${tugasId}/submissions`)).status, 403);
    assert.ok(db.prepare('SELECT id FROM tugas WHERE id = ?').get(tugasId), 'tugas guru lain tetap ada');

    // guru2 creates own task, admin supervises and deletes it
    const own = await request(baseUrl, guru2, '/api/guru/tugas', { method: 'POST', body: { judul: 'Tugas Admin Hapus', kelas_nama: 'XI RPL 1', mapel_id: mapelId, deadline: '2026-12-18', status: 'Aktif' } });
    assert.equal(own.status, 201);
    const adminTaskId = own.json.tugas.id;
    db.prepare("INSERT INTO tugas_submissions (tugas_id, siswa_id, status) VALUES (?, ?, 'Tuntas')").run(adminTaskId, siswaId);

    const adminList = await request(baseUrl, admin, '/api/admin/tugas');
    assert.equal(adminList.status, 200);
    assert.ok(adminList.json.tugas.some((x) => x.id === adminTaskId));
    assert.ok(adminList.json.stats.total >= 2);

    // guru cannot access admin supervision endpoint
    assert.equal((await request(baseUrl, guru, '/api/admin/tugas')).status, 403);
    assert.equal((await request(baseUrl, guru, `/api/admin/tugas/${adminTaskId}`, { method: 'DELETE' })).status, 403);

    assert.equal((await request(baseUrl, admin, `/api/admin/tugas/${adminTaskId}`, { method: 'DELETE' })).status, 200);
    assert.equal(db.prepare('SELECT COUNT(*) c FROM tugas WHERE id = ?').get(adminTaskId).c, 0);
    assert.equal(db.prepare('SELECT COUNT(*) c FROM tugas_submissions WHERE tugas_id = ?').get(adminTaskId).c, 0);
    assert.equal((await request(baseUrl, admin, `/api/admin/tugas/${adminTaskId}`, { method: 'DELETE' })).status, 404);
  });

  // ============================================================
  // SISWA read-only + ownership
  // ============================================================
  await t.test('Siswa: read-only akses akademik', async () => {
    assert.equal((await request(baseUrl, siswa, '/api/siswa/dashboard')).status, 200);
    const j = await request(baseUrl, siswa, '/api/siswa/jadwals');
    assert.ok(j.json.jadwals.some((x) => x.id === jadwalId));
    const tg = await request(baseUrl, siswa, '/api/siswa/tugas');
    assert.ok(tg.json.tugas.some((x) => x.id === tugasId));
    // own submission reflected
    const mine = tg.json.tugas.find((x) => x.id === tugasId);
    assert.equal(mine.submission_status, 'Tuntas');
    const u = await request(baseUrl, siswa, '/api/siswa/ujians');
    assert.ok(u.json.ujians.some((x) => x.id === ujianId));
    const k = await request(baseUrl, siswa, '/api/siswa/kegiatans');
    assert.ok(k.json.kegiatans.some((x) => x.id === kegiatanId));
  });

  // ============================================================
  // RBAC MATRIX
  // ============================================================
  await t.test('RBAC: role separation backend', async () => {
    // Admin pages for admin
    assert.equal((await request(baseUrl, admin, '/pages/admin/dashboard.html')).status, 200);
    assert.equal((await request(baseUrl, admin, '/pages/admin/data-jurusan.html')).status, 200);
    assert.equal((await request(baseUrl, admin, '/pages/admin/data-kelas.html')).status, 200);
    assert.equal((await request(baseUrl, admin, '/pages/admin/mata-pelajaran.html')).status, 200);
    assert.equal((await request(baseUrl, admin, '/pages/admin/jadwal.html')).status, 200);
    assert.equal((await request(baseUrl, admin, '/pages/admin/data-ujian.html')).status, 200);
    assert.equal((await request(baseUrl, admin, '/pages/admin/kegiatan.html')).status, 200);
    assert.equal((await request(baseUrl, admin, '/pages/admin/data-guru.html')).status, 200);
    assert.equal((await request(baseUrl, admin, '/pages/admin/data-siswa.html')).status, 200);
    // Guru cannot access admin
    for (const p of ['/pages/admin/dashboard.html','/pages/admin/data-jurusan.html','/pages/admin/data-kelas.html','/pages/admin/mata-pelajaran.html','/pages/admin/jadwal.html','/pages/admin/data-ujian.html','/pages/admin/kegiatan.html','/pages/admin/data-guru.html','/pages/admin/data-siswa.html']) {
      assert.equal((await request(baseUrl, guru, p)).status, 302, `guru ${p}`);
    }
    // Siswa cannot access admin or guru pages
    for (const p of ['/pages/admin/dashboard.html','/pages/admin/data-jurusan.html','/pages/guru/dashboard.html','/pages/guru/tugas.html','/pages/guru/jadwal.html','/pages/guru/ulangan-harian.html','/pages/guru/kegiatan.html']) {
      assert.equal((await request(baseUrl, siswa, p)).status, 302, `siswa ${p}`);
    }
    // Guru cannot access siswa-only pages
    assert.equal((await request(baseUrl, guru, '/pages/siswa/dashboard.html')).status, 302);
    // API cross-role
    assert.equal((await request(baseUrl, guru, '/api/admin/jurusans')).status, 403);
    assert.equal((await request(baseUrl, guru, '/api/admin/jurusans', { method: 'POST', body: {} })).status, 403);
    assert.equal((await request(baseUrl, guru, `/api/admin/jurusans/${jurusanId}`, { method: 'DELETE' })).status, 403);
    assert.equal((await request(baseUrl, guru, `/api/admin/kelas/${kelasId}`, { method: 'PUT', body: {} })).status, 403);
    assert.equal((await request(baseUrl, guru, `/api/admin/mapel/${mapelId}`, { method: 'DELETE' })).status, 403);
    assert.equal((await request(baseUrl, guru, `/api/admin/jadwals/${jadwalId}`, { method: 'DELETE' })).status, 403);
    assert.equal((await request(baseUrl, guru, `/api/admin/ujians/${ujianId}`, { method: 'DELETE' })).status, 403);
    assert.equal((await request(baseUrl, guru, `/api/admin/kegiatans/${kegiatanId}`, { method: 'DELETE' })).status, 403);
    assert.equal((await request(baseUrl, guru, `/api/admin/siswas/${siswaId}`, { method: 'DELETE' })).status, 403);
    assert.equal((await request(baseUrl, guru, '/api/admin/gurus', { method: 'POST', body: {} })).status, 403);
    assert.equal((await request(baseUrl, siswa, '/api/admin/dashboard-stats')).status, 403);
    assert.equal((await request(baseUrl, siswa, '/api/guru/dashboard')).status, 403);
    assert.equal((await request(baseUrl, siswa, '/api/guru/tugas', { method: 'POST', body: {} })).status, 403);
    assert.equal((await request(baseUrl, siswa, `/api/guru/tugas/${tugasId}`, { method: 'DELETE' })).status, 403);
    assert.equal((await request(baseUrl, siswa, `/api/guru/tugas/${tugasId}/submissions/${siswaId}`, { method: 'PUT', body: { status: 'Tuntas' } })).status, 403);
    assert.equal((await request(baseUrl, admin, '/api/guru/dashboard')).status, 403);
    assert.equal((await request(baseUrl, admin, '/api/siswa/dashboard')).status, 403);
    // Siswa cannot mutate anything
    assert.equal((await request(baseUrl, siswa, `/api/admin/jurusans/${jurusanId}`, { method: 'PUT', body: {} })).status, 403);
    assert.equal((await request(baseUrl, siswa, `/api/guru/ulangans`, { method: 'POST', body: {} })).status, 403);
    // Siswa cannot modify own academic records through siswa API (read-only)
    const before = dbCounts(db);
    assert.equal((await request(baseUrl, siswa, '/api/siswa/tugas', { method: 'POST', body: { judul: 'x' } })).status, 404);
    assert.equal((await request(baseUrl, siswa, `/api/siswa/tugas/${tugasId}`, { method: 'PUT', body: {} })).status, 404);
    assert.equal((await request(baseUrl, siswa, `/api/siswa/tugas/${tugasId}`, { method: 'DELETE' })).status, 404);
    assert.equal((await request(baseUrl, siswa, `/api/siswa/jadwals/${jadwalId}`, { method: 'PUT', body: {} })).status, 404);
    assert.deepEqual(dbCounts(db), before, 'siswa request tidak boleh mengubah DB');
  });

  // ============================================================
  // RELASI & FOREIGN KEY + safe deletion + no orphans
  // ============================================================
  await t.test('Relasi DB + perlindungan hapus + tidak ada orphan', async () => {
    assert.equal(db.prepare('PRAGMA foreign_keys').get().foreign_keys, 1);
    assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0);
    // kelas linked jurusan
    assert.equal(db.prepare('SELECT jurusan_id FROM kelas WHERE id = ?').get(kelasId).jurusan_id, jurusanId);
    // jadwal links
    const j = db.prepare('SELECT kelas_id, guru_id, mapel_id FROM jadwals WHERE id = ?').get(jadwalId);
    assert.ok(j.kelas_id && j.guru_id && j.mapel_id);
    // ujian links
    const u = db.prepare('SELECT kelas_id, mapel_id FROM ujians WHERE id = ?').get(ujianId);
    assert.ok(u.kelas_id && u.mapel_id);
    // blocked deletions
    assert.equal((await request(baseUrl, admin, `/api/admin/jurusans/${jurusanId}`, { method: 'DELETE' })).status, 409, 'jurusan dipakai kelas');
    assert.equal((await request(baseUrl, admin, `/api/admin/mapel/${mapelId}`, { method: 'DELETE' })).status, 409, 'mapel dipakai jadwal/ujian/tugas');
    assert.equal((await request(baseUrl, admin, `/api/admin/kelas/${kelasId}`, { method: 'DELETE' })).status, 409, 'kelas dipakai siswa/jadwal/ujian');
    // safe ordered deletion
    assert.equal((await request(baseUrl, admin, `/api/admin/jadwals/${jadwalId}`, { method: 'DELETE' })).status, 200);
    assert.equal((await request(baseUrl, admin, `/api/admin/ujians/${ujianId}`, { method: 'DELETE' })).status, 200);
    assert.equal((await request(baseUrl, admin, `/api/admin/gurus/tugas/${tugasId}`, { method: 'DELETE' })).status, 404); // wrong namespace -> 404, no mutation
    assert.equal((await request(baseUrl, guru, `/api/guru/tugas/${tugasId}`, { method: 'DELETE' })).status, 200);
    // submissions cascade removed
    assert.equal(db.prepare('SELECT COUNT(*) c FROM tugas_submissions WHERE tugas_id = ?').get(tugasId).c, 0);
    // mapel still used by nothing after jadwal+ujian+tugas removed; kelas still has siswa
    assert.equal((await request(baseUrl, admin, `/api/admin/mapel/${mapelId}`, { method: 'DELETE' })).status, 200);
    assert.equal((await request(baseUrl, admin, `/api/admin/kelas/${kelasId}`, { method: 'DELETE' })).status, 409, 'kelas masih dipakai siswa');
    assert.equal((await request(baseUrl, admin, `/api/admin/siswas/${siswaId}`, { method: 'DELETE' })).status, 200);
    assert.equal(db.prepare('SELECT COUNT(*) c FROM tugas_submissions WHERE siswa_id = ?').get(siswaId).c, 0);
    assert.equal((await request(baseUrl, admin, `/api/admin/kelas/${kelasId}`, { method: 'DELETE' })).status, 200);
    assert.equal((await request(baseUrl, admin, `/api/admin/jurusans/${jurusanId}`, { method: 'DELETE' })).status, 200);
    // kegiatan delete
    assert.equal((await request(baseUrl, admin, `/api/admin/kegiatans/${kegiatanId}`, { method: 'DELETE' })).status, 200);
    // no orphans + no FK violations
    assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0);
    assert.equal(db.prepare('SELECT COUNT(*) c FROM kelas k WHERE k.jurusan_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM jurusans j WHERE j.id=k.jurusan_id)').get().c, 0);
    assert.equal(db.prepare('SELECT COUNT(*) c FROM kelas k WHERE k.wali_guru_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM gurus g WHERE g.id=k.wali_guru_id)').get().c, 0);
    assert.equal(db.prepare('SELECT COUNT(*) c FROM mata_pelajaran m WHERE m.guru_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM gurus g WHERE g.id=m.guru_id)').get().c, 0);
    assert.equal(db.prepare('SELECT COUNT(*) c FROM jadwals x WHERE x.kelas_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM kelas k WHERE k.id=x.kelas_id)').get().c, 0);
    assert.equal(db.prepare('SELECT COUNT(*) c FROM ujians x WHERE x.kelas_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM kelas k WHERE k.id=x.kelas_id)').get().c, 0);
  });

  // ============================================================
  // Tidak ada perubahan tanpa tindakan pengguna
  // ============================================================
  await t.test('Read-only endpoints tidak mengubah data', async () => {
    const before = dbCounts(db);
    await request(baseUrl, admin, '/api/admin/dashboard-stats');
    await request(baseUrl, admin, '/api/admin/jurusans');
    await request(baseUrl, admin, '/api/admin/kelas');
    await request(baseUrl, admin, '/api/admin/mapel');
    await request(baseUrl, admin, '/api/admin/jadwals');
    await request(baseUrl, admin, '/api/admin/ujians');
    await request(baseUrl, admin, '/api/admin/kegiatans');
    await request(baseUrl, admin, '/api/admin/gurus');
    await request(baseUrl, admin, '/api/admin/siswas');
    await request(baseUrl, guru, '/api/guru/dashboard');
    await request(baseUrl, siswa, '/api/siswa/dashboard');
    assert.deepEqual(dbCounts(db), before);
    assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0);
  });
});
