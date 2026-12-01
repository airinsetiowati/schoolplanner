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

test('SchoolPlanner Full Academic CRUD, Relations, Conflicts & RBAC', async (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-acad-'));
  const dbPath = path.join(tmpDir, 'academic-test.db');
  const db = createDatabase(dbPath);
  await seedInitialAdmin(db);

  const server = createAppServer({ db });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  t.after(() => {
    server.close();
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  const adminJar = new CookieJar();
  const guru1Jar = new CookieJar();
  const siswaJar = new CookieJar();

  let guru1Id;
  let guru2Id;
  let siswaId;
  let jurusanRplId;
  let jurusanTkjId;
  let kelasRpl1Id;
  let kelasRpl2Id;
  let mapelPboId;
  let mapelWebId;
  let jadwal1Id;
  let ujian1Id;
  let kegiatan1Id;

  await t.test('Setup: Login Admin & verify empty database state', async () => {
    const login = await request(baseUrl, adminJar, '/api/auth/login', {
      method: 'POST',
      body: {
        role: 'admin',
        identifier: DEFAULT_INITIAL_ADMIN.username,
        password: DEFAULT_INITIAL_ADMIN.password,
      },
    });
    assert.equal(login.status, 200);

    // Empty DB checks across all 6 modules + dashboard stats
    const [jur, kel, map, jad, uji, keg, dash] = await Promise.all([
      request(baseUrl, adminJar, '/api/admin/jurusans'),
      request(baseUrl, adminJar, '/api/admin/kelas'),
      request(baseUrl, adminJar, '/api/admin/mapel'),
      request(baseUrl, adminJar, '/api/admin/jadwals'),
      request(baseUrl, adminJar, '/api/admin/ujians'),
      request(baseUrl, adminJar, '/api/admin/kegiatans'),
      request(baseUrl, adminJar, '/api/admin/dashboard-stats'),
    ]);

    assert.equal(jur.status, 200);
    assert.deepEqual(jur.json.jurusans, []);
    assert.equal(kel.status, 200);
    assert.deepEqual(kel.json.kelas, []);
    assert.equal(map.status, 200);
    assert.deepEqual(map.json.mapels, []);
    assert.equal(jad.status, 200);
    assert.deepEqual(jad.json.jadwals, []);
    assert.equal(uji.status, 200);
    assert.deepEqual(uji.json.ujians, []);
    assert.equal(keg.status, 200);
    assert.deepEqual(keg.json.kegiatans, []);
    assert.equal(dash.status, 200);
    assert.equal(dash.json.jadwal.total, 0);
    assert.equal(dash.json.ujian.total, 0);
    assert.equal(dash.json.kegiatan.total, 0);
  });

  await t.test('Setup: Create Guru & Siswa accounts for relational testing', async () => {
    const g1 = await request(baseUrl, adminJar, '/api/admin/gurus', {
      method: 'POST',
      body: {
        full_name: 'Ahmad Fauzi, S.Kom.',
        nuptk: '1111222233334444',
        email: 'ahmad.fauzi@schoolplanner.sch.id',
        password: 'GuruPassword#123',
        status: 'Aktif',
        mata_pelajaran: 'PBO',
      },
    });
    assert.equal(g1.status, 201);
    guru1Id = g1.json.guru.id;

    const g2 = await request(baseUrl, adminJar, '/api/admin/gurus', {
      method: 'POST',
      body: {
        full_name: 'Siti Rahma, M.Pd.',
        nuptk: '5555666677778888',
        email: 'siti.rahma@schoolplanner.sch.id',
        password: 'GuruPassword#456',
        status: 'Aktif',
        mata_pelajaran: 'Pemrograman Web',
      },
    });
    assert.equal(g2.status, 201);
    guru2Id = g2.json.guru.id;

    const g1Login = await request(baseUrl, guru1Jar, '/api/auth/login', {
      method: 'POST',
      body: { role: 'guru', identifier: '1111222233334444', password: 'GuruPassword#123' },
    });
    assert.equal(g1Login.status, 200);
  });

  // 1. JURUSAN CRUD & VALIDATION
  await t.test('Jurusan: Create, Read, Update, Duplicate/Empty Validation', async () => {
    // Empty input rejected
    const emptyRes = await request(baseUrl, adminJar, '/api/admin/jurusans', {
      method: 'POST',
      body: { kode: '', nama: '' },
    });
    assert.equal(emptyRes.status, 400);

    // Create RPL & TKJ
    const c1 = await request(baseUrl, adminJar, '/api/admin/jurusans', {
      method: 'POST',
      body: { kode: 'rpl', nama: 'Rekayasa Perangkat Lunak', rumpun: 'TIK', deskripsi: 'Fokus software engineering', status: 'Aktif' },
    });
    assert.equal(c1.status, 201);
    assert.equal(c1.json.jurusan.kode, 'RPL');
    jurusanRplId = c1.json.jurusan.id;

    const c2 = await request(baseUrl, adminJar, '/api/admin/jurusans', {
      method: 'POST',
      body: { kode: 'TKJ', nama: 'Teknik Komputer & Jaringan', rumpun: 'TIK', status: 'Aktif' },
    });
    assert.equal(c2.status, 201);
    jurusanTkjId = c2.json.jurusan.id;

    // Duplicate code & duplicate name rejected
    const dupCode = await request(baseUrl, adminJar, '/api/admin/jurusans', {
      method: 'POST',
      body: { kode: 'RPL', nama: 'Jurusan Lain' },
    });
    assert.equal(dupCode.status, 409);

    const dupName = await request(baseUrl, adminJar, '/api/admin/jurusans', {
      method: 'POST',
      body: { kode: 'RPL2', nama: 'Rekayasa Perangkat Lunak' },
    });
    assert.equal(dupName.status, 409);

    // Read
    const list = await request(baseUrl, adminJar, '/api/admin/jurusans');
    assert.equal(list.status, 200);
    assert.equal(list.json.jurusans.length, 2);

    // Update
    const upd = await request(baseUrl, adminJar, `/api/admin/jurusans/${jurusanRplId}`, {
      method: 'PUT',
      body: { kode: 'RPL', nama: 'Rekayasa Perangkat Lunak (PPLG)', rumpun: 'TIK', status: 'Aktif' },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.json.jurusan.nama, 'Rekayasa Perangkat Lunak (PPLG)');

    // 404 on missing ID
    const missing = await request(baseUrl, adminJar, '/api/admin/jurusans/999999', {
      method: 'PUT',
      body: { kode: 'XX', nama: 'Test' },
    });
    assert.equal(missing.status, 404);
  });

  // 2. KELAS CRUD, FK VALIDATION, & RELATION TO JURUSAN
  await t.test('Kelas: Create, Read, Update, FK Validation & Jurusan relation', async () => {
    // Empty input rejected
    const empty = await request(baseUrl, adminJar, '/api/admin/kelas', {
      method: 'POST',
      body: { nama: '', tingkat: 'X', jurusan_id: jurusanRplId },
    });
    assert.equal(empty.status, 400);

    // Invalid foreign key jurusan_id rejected (must NOT 500!)
    const badFkJurusan = await request(baseUrl, adminJar, '/api/admin/kelas', {
      method: 'POST',
      body: { nama: 'X RPL 9', tingkat: 'X', jurusan_id: 999999 },
    });
    assert.equal(badFkJurusan.status, 400);

    // Invalid foreign key wali_guru_id rejected
    const badFkGuru = await request(baseUrl, adminJar, '/api/admin/kelas', {
      method: 'POST',
      body: { nama: 'X RPL 9', tingkat: 'X', jurusan_id: jurusanRplId, wali_guru_id: 999999 },
    });
    assert.equal(badFkGuru.status, 400);

    // Create 2 classes
    const k1 = await request(baseUrl, adminJar, '/api/admin/kelas', {
      method: 'POST',
      body: {
        nama: 'XI RPL 1',
        tingkat: 'XI',
        jurusan_id: jurusanRplId,
        wali_guru_id: guru1Id,
        ruang: 'Lab RPL 1',
        kapasitas: 36,
        status: 'Aktif',
      },
    });
    assert.equal(k1.status, 201);
    kelasRpl1Id = k1.json.kelas.id;
    assert.equal(k1.json.kelas.jurusan_kode, 'RPL');
    assert.equal(k1.json.kelas.wali_nama, 'Ahmad Fauzi, S.Kom.');

    const k2 = await request(baseUrl, adminJar, '/api/admin/kelas', {
      method: 'POST',
      body: {
        nama: 'XI RPL 2',
        tingkat: 'XI',
        jurusan_id: jurusanRplId,
        wali_guru_id: guru2Id,
        ruang: 'Lab RPL 2',
        kapasitas: 34,
        status: 'Aktif',
      },
    });
    assert.equal(k2.status, 201);
    kelasRpl2Id = k2.json.kelas.id;

    // Duplicate kelas rejected
    const dup = await request(baseUrl, adminJar, '/api/admin/kelas', {
      method: 'POST',
      body: { nama: 'xi rpl 1', tingkat: 'XI', jurusan_id: jurusanRplId },
    });
    assert.equal(dup.status, 409);

    // Create Siswa in XI RPL 1 to verify student-kelas-jurusan links
    const s1 = await request(baseUrl, adminJar, '/api/admin/siswas', {
      method: 'POST',
      body: {
        full_name: 'Bima Sakti',
        nisn: '0091234567',
        nis: '20250001',
        kelas: 'XI RPL 1',
        jurusan: 'Rekayasa Perangkat Lunak (PPLG)',
        password: 'SiswaPassword#123',
        status: 'Aktif',
      },
    });
    assert.equal(s1.status, 201);
    siswaId = s1.json.siswa.id;

    const sLogin = await request(baseUrl, siswaJar, '/api/auth/login', {
      method: 'POST',
      body: { role: 'siswa', identifier: '0091234567', password: 'SiswaPassword#123' },
    });
    assert.equal(sLogin.status, 200);

    // Jurusan delete must be blocked while kelas/siswa depend on it
    const delBlocked = await request(baseUrl, adminJar, `/api/admin/jurusans/${jurusanRplId}`, { method: 'DELETE' });
    assert.equal(delBlocked.status, 409);

    // Update Jurusan name cascades to kelas & siswa
    const updJur = await request(baseUrl, adminJar, `/api/admin/jurusans/${jurusanRplId}`, {
      method: 'PUT',
      body: { kode: 'PPLG', nama: 'Pengembangan Perangkat Lunak & Gim', rumpun: 'TIK', status: 'Aktif' },
    });
    assert.equal(updJur.status, 200);
    const kelasList = await request(baseUrl, adminJar, '/api/admin/kelas');
    const updatedK1 = kelasList.json.kelas.find((k) => k.id === kelasRpl1Id);
    assert.equal(updatedK1.jurusan_kode, 'PPLG');
    assert.equal(updatedK1.jurusan_nama, 'Pengembangan Perangkat Lunak & Gim');
    assert.equal(updatedK1.siswa_count, 1);
  });

  // 3. MATA PELAJARAN CRUD & FK VALIDATION
  await t.test('Mata Pelajaran: Create, Read, Update, FK & Duplicate Validation', async () => {
    const empty = await request(baseUrl, adminJar, '/api/admin/mapel', {
      method: 'POST',
      body: { kode: '', nama: '' },
    });
    assert.equal(empty.status, 400);

    const badFk = await request(baseUrl, adminJar, '/api/admin/mapel', {
      method: 'POST',
      body: { kode: 'MP-ERR', nama: 'Mapel Error', guru_id: 999999 },
    });
    assert.equal(badFk.status, 400);

    const m1 = await request(baseUrl, adminJar, '/api/admin/mapel', {
      method: 'POST',
      body: {
        kode: 'MP-PBO-01',
        nama: 'Pemrograman Berorientasi Objek',
        kategori: 'Kejuruan PPLG',
        guru_id: guru1Id,
        jp_per_minggu: 6,
        kelas_list: ['XI RPL 1', 'XI RPL 2'],
        deskripsi: 'OOP Java & Kotlin',
        status: 'Aktif',
      },
    });
    assert.equal(m1.status, 201);
    mapelPboId = m1.json.mapel.id;

    const m2 = await request(baseUrl, adminJar, '/api/admin/mapel', {
      method: 'POST',
      body: {
        kode: 'MP-WEB-01',
        nama: 'Pemrograman Web',
        kategori: 'Kejuruan PPLG',
        guru_id: guru2Id,
        jp_per_minggu: 6,
        kelas_list: ['XI RPL 1', 'XI RPL 2'],
        status: 'Aktif',
      },
    });
    assert.equal(m2.status, 201);
    mapelWebId = m2.json.mapel.id;

    const dup = await request(baseUrl, adminJar, '/api/admin/mapel', {
      method: 'POST',
      body: { kode: 'mp-pbo-01', nama: 'Duplikat' },
    });
    assert.equal(dup.status, 409);

    const upd = await request(baseUrl, adminJar, `/api/admin/mapel/${mapelPboId}`, {
      method: 'PUT',
      body: {
        nama: 'Pemrograman Berorientasi Objek Lanjut',
        kategori: 'Kejuruan PPLG',
        guru_id: guru1Id,
        jp_per_minggu: 8,
        kelas_list: ['XI RPL 1', 'XI RPL 2'],
        status: 'Aktif',
      },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.json.mapel.nama, 'Pemrograman Berorientasi Objek Lanjut');
  });

  // 4. JADWAL CRUD, RELATIONS & CONFLICT VALIDATION
  await t.test('Jadwal: Create, Read, Update, FK & Conflict Validation (Kelas, Guru, Ruang)', async () => {
    // Invalid empty/time
    assert.equal(
      (await request(baseUrl, adminJar, '/api/admin/jadwals', { method: 'POST', body: { hari: 'Senin' } })).status,
      400
    );
    assert.equal(
      (
        await request(baseUrl, adminJar, '/api/admin/jadwals', {
          method: 'POST',
          body: {
            hari: 'Senin',
            jam_mulai: '09:00',
            jam_selesai: '08:00',
            mapel_id: mapelPboId,
            kelas_id: kelasRpl1Id,
          },
        })
      ).status,
      400
    );

    // Invalid FK rejected (400, not 500)
    assert.equal(
      (
        await request(baseUrl, adminJar, '/api/admin/jadwals', {
          method: 'POST',
          body: {
            hari: 'Senin',
            jam_mulai: '07:00',
            jam_selesai: '08:30',
            mapel_id: 999999,
            kelas_id: kelasRpl1Id,
          },
        })
      ).status,
      400
    );
    assert.equal(
      (
        await request(baseUrl, adminJar, '/api/admin/jadwals', {
          method: 'POST',
          body: {
            hari: 'Senin',
            jam_mulai: '07:00',
            jam_selesai: '08:30',
            mapel_id: mapelPboId,
            kelas_id: 999999,
          },
        })
      ).status,
      400
    );

    // Create valid jadwal 1
    const j1 = await request(baseUrl, adminJar, '/api/admin/jadwals', {
      method: 'POST',
      body: {
        hari: 'Senin',
        jam_mulai: '07:00',
        jam_selesai: '08:30',
        jp: 2,
        mapel_id: mapelPboId,
        kelas_id: kelasRpl1Id,
        guru_id: guru1Id,
        ruang: 'Lab Komputer 1',
        status: 'Terjadwal',
        materi: 'Class & Object',
      },
    });
    assert.equal(j1.status, 201);
    jadwal1Id = j1.json.jadwal.id;
    assert.equal(j1.json.jadwal.kelas_nama, 'XI RPL 1');
    assert.equal(j1.json.jadwal.guru_nama, 'Ahmad Fauzi, S.Kom.');

    // Conflict 1: Same Kelas overlapping time
    const conflictKelas = await request(baseUrl, adminJar, '/api/admin/jadwals', {
      method: 'POST',
      body: {
        hari: 'Senin',
        jam_mulai: '08:00',
        jam_selesai: '09:30',
        mapel_id: mapelWebId,
        kelas_id: kelasRpl1Id,
        guru_id: guru2Id,
        ruang: 'Lab Komputer 2',
      },
    });
    assert.equal(conflictKelas.status, 409);

    // Conflict 2: Different Kelas, Same Guru overlapping time
    const conflictGuru = await request(baseUrl, adminJar, '/api/admin/jadwals', {
      method: 'POST',
      body: {
        hari: 'Senin',
        jam_mulai: '07:30',
        jam_selesai: '09:00',
        mapel_id: mapelPboId,
        kelas_id: kelasRpl2Id,
        guru_id: guru1Id,
        ruang: 'Lab Komputer 2',
      },
    });
    assert.equal(conflictGuru.status, 409);

    // Conflict 3: Different Kelas, Different Guru, Same Ruang overlapping time
    const conflictRuang = await request(baseUrl, adminJar, '/api/admin/jadwals', {
      method: 'POST',
      body: {
        hari: 'Senin',
        jam_mulai: '07:30',
        jam_selesai: '09:00',
        mapel_id: mapelWebId,
        kelas_id: kelasRpl2Id,
        guru_id: guru2Id,
        ruang: 'lab komputer 1',
      },
    });
    assert.equal(conflictRuang.status, 409);

    // Non-overlapping time on same day/kelas/guru/ruang succeeds!
    const j2 = await request(baseUrl, adminJar, '/api/admin/jadwals', {
      method: 'POST',
      body: {
        hari: 'Senin',
        jam_mulai: '08:30',
        jam_selesai: '10:00',
        jp: 2,
        mapel_id: mapelWebId,
        kelas_id: kelasRpl1Id,
        guru_id: guru2Id,
        ruang: 'Lab Komputer 1',
      },
    });
    assert.equal(j2.status, 201);

    // Update j1 (must NOT conflict with itself!)
    const upd = await request(baseUrl, adminJar, `/api/admin/jadwals/${jadwal1Id}`, {
      method: 'PUT',
      body: {
        hari: 'Senin',
        jam_mulai: '07:00',
        jam_selesai: '08:30',
        jp: 3,
        mapel_id: mapelPboId,
        kelas_id: kelasRpl1Id,
        guru_id: guru1Id,
        ruang: 'Lab Komputer 1',
        status: 'Berlangsung',
        materi: 'Inheritance & Polymorphism',
      },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.json.jadwal.jp, 3);
    assert.equal(upd.json.jadwal.status, 'Berlangsung');

    // Verify Guru & Siswa see their respective schedules
    const guruJadwal = await request(baseUrl, guru1Jar, '/api/guru/jadwals');
    assert.equal(guruJadwal.status, 200);
    assert.equal(guruJadwal.json.jadwals.length, 1);

    const siswaJadwal = await request(baseUrl, siswaJar, '/api/siswa/jadwals');
    assert.equal(siswaJadwal.status, 200);
    assert.equal(siswaJadwal.json.jadwals.length, 2);

    // Delete j2 safely
    const delJ2 = await request(baseUrl, adminJar, `/api/admin/jadwals/${j2.json.jadwal.id}`, { method: 'DELETE' });
    assert.equal(delJ2.status, 200);
  });

  // 5. UJIAN CRUD, RELATIONS & CONFLICT VALIDATION
  await t.test('Ujian: Create, Read, Update, FK & Conflict Validation', async () => {
    // Empty / invalid date/time rejected
    assert.equal(
      (await request(baseUrl, adminJar, '/api/admin/ujians', { method: 'POST', body: { nama: '' } })).status,
      400
    );
    assert.equal(
      (
        await request(baseUrl, adminJar, '/api/admin/ujians', {
          method: 'POST',
          body: {
            nama: 'Ujian Invalid Waktu',
            jenis: 'PTS',
            mapel_id: mapelPboId,
            kelas_nama: 'XI RPL 1',
            tanggal: '2026-12-10',
            jam_mulai: '10:00',
            jam_selesai: '09:00',
            ruang: 'Ruang 1',
          },
        })
      ).status,
      400
    );

    // Non-existent kelas rejected (FK / relation integrity)
    assert.equal(
      (
        await request(baseUrl, adminJar, '/api/admin/ujians', {
          method: 'POST',
          body: {
            nama: 'Ujian Kelas Fiktif',
            jenis: 'PTS',
            mapel_id: mapelPboId,
            kelas_nama: 'XII FIKTIF 99',
            tanggal: '2026-12-10',
            jam_mulai: '07:30',
            jam_selesai: '09:30',
            ruang: 'Ruang 1',
          },
        })
      ).status,
      400
    );

    // Create valid Ujian
    const u1 = await request(baseUrl, adminJar, '/api/admin/ujians', {
      method: 'POST',
      body: {
        nama: 'PTS Genap PBO',
        jenis: 'PTS',
        mapel_id: mapelPboId,
        kelas_nama: 'XI RPL 1',
        guru_id: guru1Id,
        tanggal: '2026-12-10',
        jam_mulai: '07:30',
        jam_selesai: '09:30',
        ruang: 'Lab CBT 1',
        status: 'Terjadwal',
        deskripsi: 'Bab 1-4',
      },
    });
    assert.equal(u1.status, 201);
    ujian1Id = u1.json.ujian.id;
    assert.equal(u1.json.ujian.kelas_id, kelasRpl1Id);

    // Conflict: Same class overlapping time on same date
    const conflictKelas = await request(baseUrl, adminJar, '/api/admin/ujians', {
      method: 'POST',
      body: {
        nama: 'PTS Web Bentrok',
        jenis: 'PTS',
        mapel_id: mapelWebId,
        kelas_nama: 'XI RPL 1, XI RPL 2',
        guru_id: guru2Id,
        tanggal: '2026-12-10',
        jam_mulai: '08:00',
        jam_selesai: '10:00',
        ruang: 'Lab CBT 2',
      },
    });
    assert.equal(conflictKelas.status, 409);

    // Conflict: Same room overlapping time
    const conflictRuang = await request(baseUrl, adminJar, '/api/admin/ujians', {
      method: 'POST',
      body: {
        nama: 'PTS Web Ruang Bentrok',
        jenis: 'PTS',
        mapel_id: mapelWebId,
        kelas_nama: 'XI RPL 2',
        guru_id: guru2Id,
        tanggal: '2026-12-10',
        jam_mulai: '09:00',
        jam_selesai: '11:00',
        ruang: 'lab cbt 1',
      },
    });
    assert.equal(conflictRuang.status, 409);

    // Conflict: Same pengawas/guru overlapping time
    const conflictGuru = await request(baseUrl, adminJar, '/api/admin/ujians', {
      method: 'POST',
      body: {
        nama: 'PTS Web Pengawas Bentrok',
        jenis: 'PTS',
        mapel_id: mapelWebId,
        kelas_nama: 'XI RPL 2',
        guru_id: guru1Id,
        tanggal: '2026-12-10',
        jam_mulai: '08:00',
        jam_selesai: '10:00',
        ruang: 'Lab CBT 2',
      },
    });
    assert.equal(conflictGuru.status, 409);

    // Non-conflicting ujian in XI RPL 2 succeeds
    const u2 = await request(baseUrl, adminJar, '/api/admin/ujians', {
      method: 'POST',
      body: {
        nama: 'PTS Genap Web',
        jenis: 'PTS',
        mapel_id: mapelWebId,
        kelas_nama: 'XI RPL 2',
        guru_id: guru2Id,
        tanggal: '2026-12-10',
        jam_mulai: '07:30',
        jam_selesai: '09:30',
        ruang: 'Lab CBT 2',
      },
    });
    assert.equal(u2.status, 201);

    // Update u1
    const upd = await request(baseUrl, adminJar, `/api/admin/ujians/${ujian1Id}`, {
      method: 'PUT',
      body: {
        nama: 'PTS Genap PBO (Revisi)',
        jenis: 'PTS',
        mapel_id: mapelPboId,
        kelas_nama: 'XI RPL 1',
        guru_id: guru1Id,
        tanggal: '2026-12-10',
        jam_mulai: '07:30',
        jam_selesai: '09:30',
        ruang: 'Lab CBT 1',
        status: 'Berlangsung',
      },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.json.ujian.nama, 'PTS Genap PBO (Revisi)');

    // Siswa sees only XI RPL 1 ujian
    const siswaUjian = await request(baseUrl, siswaJar, '/api/siswa/ujians');
    assert.equal(siswaUjian.status, 200);
    assert.equal(siswaUjian.json.ujians.length, 1);
    assert.equal(siswaUjian.json.ujians[0].id, ujian1Id);

    // Delete u2 safely
    assert.equal((await request(baseUrl, adminJar, `/api/admin/ujians/${u2.json.ujian.id}`, { method: 'DELETE' })).status, 200);
  });

  // 6. KEGIATAN CRUD, VALIDATION & MULTI-ROLE VISIBILITY
  await t.test('Kegiatan: Create, Read, Update, Delete & Dashboard/Guru/Siswa Integration', async () => {
    // Empty input rejected
    assert.equal(
      (await request(baseUrl, adminJar, '/api/admin/kegiatans', { method: 'POST', body: { judul: '' } })).status,
      400
    );
    // End date < start date rejected
    assert.equal(
      (
        await request(baseUrl, adminJar, '/api/admin/kegiatans', {
          method: 'POST',
          body: {
            judul: 'Tanggal Terbalik',
            tanggal_mulai: '2026-12-15',
            tanggal_selesai: '2026-12-10',
            lokasi: 'Aula',
          },
        })
      ).status,
      400
    );
    // End time <= start time on single day rejected
    assert.equal(
      (
        await request(baseUrl, adminJar, '/api/admin/kegiatans', {
          method: 'POST',
          body: {
            judul: 'Waktu Terbalik',
            tanggal_mulai: '2026-12-15',
            tanggal_selesai: '2026-12-15',
            waktu_mulai: '14:00',
            waktu_selesai: '10:00',
            lokasi: 'Aula',
          },
        })
      ).status,
      400
    );

    // Create Kegiatan
    const k1 = await request(baseUrl, adminJar, '/api/admin/kegiatans', {
      method: 'POST',
      body: {
        judul: 'Workshop Cloud & DevOps SMK',
        jenis: 'Workshop',
        status: 'Akan Datang',
        tanggal_mulai: '2026-12-20',
        tanggal_selesai: '2026-12-21',
        waktu_mulai: '08:00',
        waktu_selesai: '15:30',
        lokasi: 'Auditorium Utama',
        target_peserta: 'Siswa & Guru RPL',
        penyelenggara: 'Tim Kurikulum & Hubin',
        deskripsi: 'Pelatihan intensif cloud deployment.',
      },
    });
    assert.equal(k1.status, 201);
    kegiatan1Id = k1.json.kegiatan.id;

    // Duplicate kegiatan (same judul & tanggal_mulai) rejected
    const dup = await request(baseUrl, adminJar, '/api/admin/kegiatans', {
      method: 'POST',
      body: {
        judul: 'workshop cloud & devops smk',
        tanggal_mulai: '2026-12-20',
        lokasi: 'Auditorium',
      },
    });
    assert.equal(dup.status, 409);

    // Verify visibility in Admin, Guru, Siswa dashboards & Kegiatan endpoints
    const [admDash, guruDash, guruKeg, siswaDash, siswaKeg] = await Promise.all([
      request(baseUrl, adminJar, '/api/admin/dashboard-stats'),
      request(baseUrl, guru1Jar, '/api/guru/dashboard'),
      request(baseUrl, guru1Jar, '/api/guru/kegiatans'),
      request(baseUrl, siswaJar, '/api/siswa/dashboard'),
      request(baseUrl, siswaJar, '/api/siswa/kegiatans'),
    ]);
    assert.equal(admDash.json.recentKegiatans[0].id, kegiatan1Id);
    assert.equal(guruDash.json.kegiatans[0].id, kegiatan1Id);
    assert.equal(guruKeg.json.kegiatans[0].id, kegiatan1Id);
    assert.equal(siswaDash.json.kegiatans[0].id, kegiatan1Id);
    assert.equal(siswaKeg.json.kegiatans[0].id, kegiatan1Id);

    // Update Kegiatan
    const upd = await request(baseUrl, adminJar, `/api/admin/kegiatans/${kegiatan1Id}`, {
      method: 'PUT',
      body: {
        judul: 'Workshop Cloud & DevOps SMK (Updated)',
        jenis: 'Workshop',
        status: 'Sedang Berlangsung',
        tanggal_mulai: '2026-12-20',
        tanggal_selesai: '2026-12-21',
        waktu_mulai: '08:30',
        waktu_selesai: '16:00',
        lokasi: 'Lab RPL 1',
        target_peserta: 'Seluruh Siswa RPL',
        penyelenggara: 'Tim IT Sekolah',
        deskripsi: 'Updated desc',
      },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.json.kegiatan.status, 'Sedang Berlangsung');

    // Verify Guru & Siswa see updated data
    const siswaKegAfter = await request(baseUrl, siswaJar, '/api/siswa/kegiatans');
    assert.equal(siswaKegAfter.json.kegiatans[0].judul, 'Workshop Cloud & DevOps SMK (Updated)');
    assert.equal(siswaKegAfter.json.stats.berlangsung, 1);

    // Delete Kegiatan
    const del = await request(baseUrl, adminJar, `/api/admin/kegiatans/${kegiatan1Id}`, { method: 'DELETE' });
    assert.equal(del.status, 200);
    assert.equal((await request(baseUrl, siswaJar, '/api/siswa/kegiatans')).json.kegiatans.length, 0);
  });

  // 7. SAFE DELETION & RELATION PROTECTION + RBAC
  await t.test('Relations Protection, Safe Cascading Delete & RBAC Enforcement', async () => {
    // RBAC: Guru & Siswa cannot create/edit/delete Admin resources or access wrong role pages
    assert.equal((await request(baseUrl, guru1Jar, '/api/admin/kegiatans', { method: 'POST', body: { judul: 'Hack' } })).status, 403);
    assert.equal((await request(baseUrl, siswaJar, '/api/admin/jadwals')).status, 403);
    assert.equal((await request(baseUrl, adminJar, '/api/guru/dashboard')).status, 403);
    assert.equal((await request(baseUrl, adminJar, '/api/siswa/dashboard')).status, 403);

    // Page routes for Kegiatan & Academic pages enforce role
    assert.equal((await request(baseUrl, adminJar, '/pages/admin/jadwal.html')).status, 200);
    assert.equal((await request(baseUrl, adminJar, '/pages/admin/data-ujian.html')).status, 200);
    assert.equal((await request(baseUrl, adminJar, '/pages/admin/kegiatan.html')).status, 200);
    assert.equal((await request(baseUrl, guru1Jar, '/pages/guru/kegiatan.html')).status, 200);
    assert.equal((await request(baseUrl, siswaJar, '/pages/siswa/kegiatan.html')).status, 200);
    assert.equal((await request(baseUrl, guru1Jar, '/pages/admin/kegiatan.html')).status, 302);
    assert.equal((await request(baseUrl, siswaJar, '/pages/admin/jadwal.html')).status, 302);

    // Deleting Mapel while Jadwal & Ujian still reference it is blocked (409)
    assert.equal((await request(baseUrl, adminJar, `/api/admin/mapel/${mapelPboId}`, { method: 'DELETE' })).status, 409);

    // Deleting Kelas while Siswa, Jadwal & Ujian still reference it is blocked (409)
    assert.equal((await request(baseUrl, adminJar, `/api/admin/kelas/${kelasRpl1Id}`, { method: 'DELETE' })).status, 409);

    // Delete Jadwal -> Ujian -> Siswa -> Kelas -> Mapel -> Jurusan in safe order
    assert.equal((await request(baseUrl, adminJar, `/api/admin/jadwals/${jadwal1Id}`, { method: 'DELETE' })).status, 200);
    assert.equal((await request(baseUrl, adminJar, `/api/admin/ujians/${ujian1Id}`, { method: 'DELETE' })).status, 200);
    // Kelas still blocked by Siswa!
    assert.equal((await request(baseUrl, adminJar, `/api/admin/kelas/${kelasRpl1Id}`, { method: 'DELETE' })).status, 409);
    // Delete Siswa -> now Kelas & Mapel & Jurusan can be deleted cleanly!
    assert.equal((await request(baseUrl, adminJar, `/api/admin/siswas/${siswaId}`, { method: 'DELETE' })).status, 200);
    assert.equal((await request(baseUrl, adminJar, `/api/admin/kelas/${kelasRpl1Id}`, { method: 'DELETE' })).status, 200);
    assert.equal((await request(baseUrl, adminJar, `/api/admin/kelas/${kelasRpl2Id}`, { method: 'DELETE' })).status, 200);
    assert.equal((await request(baseUrl, adminJar, `/api/admin/mapel/${mapelPboId}`, { method: 'DELETE' })).status, 200);
    assert.equal((await request(baseUrl, adminJar, `/api/admin/mapel/${mapelWebId}`, { method: 'DELETE' })).status, 200);
    assert.equal((await request(baseUrl, adminJar, `/api/admin/jurusans/${jurusanRplId}`, { method: 'DELETE' })).status, 200);
    assert.equal((await request(baseUrl, adminJar, `/api/admin/jurusans/${jurusanTkjId}`, { method: 'DELETE' })).status, 200);
  });
});
