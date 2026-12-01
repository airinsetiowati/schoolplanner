'use strict';

const { withTransaction } = require('./db');

function kelasMatches(kelasCell, targetKelas) {
  const target = String(targetKelas || '').trim().toLowerCase();
  if (!target) return false;
  const parts = String(kelasCell || '')
    .split(',')
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);
  return parts.includes(target);
}

function parseKelasTokens(raw) {
  return String(raw || '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
}

function replaceKelasToken(cell, oldName, newName) {
  const oldLow = String(oldName || '').trim().toLowerCase();
  const tokens = parseKelasTokens(cell);
  let changed = false;
  const updated = tokens.map((tok) => {
    if (tok.toLowerCase() === oldLow) {
      changed = true;
      return newName;
    }
    return tok;
  });
  return { changed, value: updated.join(', ') };
}

function isValidTimeString(value) {
  const m = String(value || '').trim().match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  return Boolean(m);
}

function isValidDateString(value) {
  const str = String(value || '').trim();
  const m = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day;
}

function timesOverlap(startA, endA, startB, endB) {
  return startA < endB && endA > startB;
}

function getAdminDropdownOptions(db) {
  const jurusans = db.prepare('SELECT id, kode, nama, status FROM jurusans ORDER BY nama ASC').all();
  const gurus = db
    .prepare(
      `SELECT g.id, u.full_name, g.nuptk, g.mata_pelajaran, u.status
       FROM gurus g
       JOIN users u ON u.id = g.user_id
       ORDER BY u.full_name ASC`
    )
    .all();
  const kelas = db
    .prepare('SELECT id, nama, tingkat, jurusan_kode, jurusan_nama, ruang, status FROM kelas ORDER BY nama ASC')
    .all();
  const mapels = db
    .prepare('SELECT id, kode, nama, kategori, guru_id, guru_nama, jp_per_minggu, status FROM mata_pelajaran ORDER BY nama ASC')
    .all();
  return { jurusans, gurus, kelas, mapels };
}

function resolveMapelFields(db, body, fallback = {}, { strict = false } = {}) {
  const hasId = body.mapel_id != null && body.mapel_id !== '';
  const mapelId = hasId ? Number(body.mapel_id) : null;
  if (hasId) {
    if (!Number.isInteger(mapelId) || mapelId <= 0) {
      return { error: 'Mata pelajaran tidak valid.' };
    }
    const row = db.prepare('SELECT id, kode, nama, guru_id, guru_nama FROM mata_pelajaran WHERE id = ?').get(mapelId);
    if (!row) {
      return { error: 'Mata pelajaran tidak ditemukan di database.' };
    }
    return {
      mapel_id: row.id,
      mapel_kode: row.kode,
      mapel_nama: row.nama,
      guru_id: row.guru_id || null,
      guru_nama: row.guru_nama || '',
    };
  }
  const mapelNama = String(body.mapel_nama || fallback.mapel_nama || '').trim();
  const mapelKode = String(body.mapel_kode || fallback.mapel_kode || '').trim();
  if (mapelNama) {
    const byName = db
      .prepare('SELECT id, kode, nama, guru_id, guru_nama FROM mata_pelajaran WHERE lower(nama) = lower(?) LIMIT 1')
      .get(mapelNama);
    if (byName) {
      return {
        mapel_id: byName.id,
        mapel_kode: byName.kode,
        mapel_nama: byName.nama,
        guru_id: byName.guru_id || null,
        guru_nama: byName.guru_nama || '',
      };
    }
    if (strict) {
      return { error: `Mata pelajaran "${mapelNama}" tidak ditemukan di database.` };
    }
  }
  if (strict) {
    return { error: 'Mata pelajaran wajib dipilih.' };
  }
  return {
    mapel_id: fallback.mapel_id || null,
    mapel_kode: mapelKode,
    mapel_nama: mapelNama,
    guru_id: fallback.guru_id || null,
    guru_nama: fallback.guru_nama || '',
  };
}

function resolveKelasFields(db, body, fallback = {}, { strict = false } = {}) {
  const hasId = body.kelas_id != null && body.kelas_id !== '';
  const kelasId = hasId ? Number(body.kelas_id) : null;
  if (hasId) {
    if (!Number.isInteger(kelasId) || kelasId <= 0) {
      return { error: 'Data kelas tidak valid.' };
    }
    const row = db.prepare('SELECT id, nama FROM kelas WHERE id = ?').get(kelasId);
    if (!row) {
      return { error: 'Data kelas tidak ditemukan di database.' };
    }
    return { kelas_id: row.id, kelas_nama: row.nama };
  }
  const kelasNama = String(body.kelas_nama || fallback.kelas_nama || '').trim();
  if (kelasNama) {
    const byName = db.prepare('SELECT id, nama FROM kelas WHERE lower(nama) = lower(?) LIMIT 1').get(kelasNama);
    if (byName) {
      return { kelas_id: byName.id, kelas_nama: byName.nama };
    }
    if (strict) {
      return { error: `Kelas "${kelasNama}" tidak ditemukan dalam Data Kelas.` };
    }
  }
  if (strict) {
    return { error: 'Kelas wajib dipilih.' };
  }
  return { kelas_id: fallback.kelas_id || null, kelas_nama: kelasNama };
}

function resolveUjianKelasFields(db, body, fallback = {}) {
  const hasId = body.kelas_id != null && body.kelas_id !== '';
  if (hasId) {
    const kelasId = Number(body.kelas_id);
    if (!Number.isInteger(kelasId) || kelasId <= 0) {
      return { error: 'Data kelas tidak valid.' };
    }
    const row = db.prepare('SELECT id, nama FROM kelas WHERE id = ?').get(kelasId);
    if (!row) {
      return { error: 'Data kelas tidak ditemukan di database.' };
    }
    return { kelas_id: row.id, kelas_nama: row.nama, tokens: [row.nama] };
  }
  const rawKelas = body.kelas_nama !== undefined ? String(body.kelas_nama || '').trim() : String(fallback.kelas_nama || '').trim();
  const tokens = parseKelasTokens(rawKelas);
  if (tokens.length === 0) {
    return { error: 'Kelas peserta wajib diisi.' };
  }
  const matched = [];
  const seen = new Set();
  for (const tok of tokens) {
    const row = db.prepare('SELECT id, nama FROM kelas WHERE lower(nama) = lower(?) LIMIT 1').get(tok);
    if (!row) {
      return { error: `Kelas "${tok}" tidak ditemukan dalam Data Kelas.` };
    }
    if (!seen.has(row.id)) {
      seen.add(row.id);
      matched.push(row);
    }
  }
  return {
    kelas_id: matched.length === 1 ? matched[0].id : null,
    kelas_nama: matched.map((m) => m.nama).join(', '),
    tokens: matched.map((m) => m.nama),
  };
}

function resolveGuruFields(db, body, fallback = {}, { strict = false } = {}) {
  const hasId = body.guru_id != null && body.guru_id !== '';
  const guruId = hasId ? Number(body.guru_id) : null;
  if (hasId) {
    if (!Number.isInteger(guruId) || guruId <= 0) {
      return { error: 'Data guru tidak valid.' };
    }
    const row = db
      .prepare(
        `SELECT g.id, u.full_name
         FROM gurus g JOIN users u ON u.id = g.user_id
         WHERE g.id = ?`
      )
      .get(guruId);
    if (!row) {
      return { error: 'Data guru tidak ditemukan di database.' };
    }
    return { guru_id: row.id, guru_nama: row.full_name };
  }
  const guruNama = String(body.guru_nama || fallback.guru_nama || '').trim();
  if (guruNama) {
    const byName = db
      .prepare(
        `SELECT g.id, u.full_name
         FROM gurus g JOIN users u ON u.id = g.user_id
         WHERE lower(u.full_name) = lower(?) LIMIT 1`
      )
      .get(guruNama);
    if (byName) {
      return { guru_id: byName.id, guru_nama: byName.full_name };
    }
    if (strict && body.guru_nama) {
      return { error: `Guru "${guruNama}" tidak ditemukan di database.` };
    }
  }
  return { guru_id: fallback.guru_id || null, guru_nama: guruNama };
}

function checkJadwalConflict(db, { hari, jamMulai, jamSelesai, kelas, guru, ruang, excludeId = null }) {
  const rows = excludeId
    ? db.prepare('SELECT * FROM jadwals WHERE hari = ? AND id != ?').all(hari, excludeId)
    : db.prepare('SELECT * FROM jadwals WHERE hari = ?').all(hari);

  const normRuang = String(ruang || '').trim().toLowerCase();
  const normKelas = String(kelas.kelas_nama || '').trim().toLowerCase();

  for (const row of rows) {
    if (!timesOverlap(jamMulai, jamSelesai, row.jam_mulai, row.jam_selesai)) continue;

    if (
      (kelas.kelas_id && row.kelas_id === kelas.kelas_id) ||
      (normKelas && String(row.kelas_nama || '').trim().toLowerCase() === normKelas)
    ) {
      return `Konflik jadwal: Kelas ${kelas.kelas_nama} sudah memiliki jadwal "${row.mapel_nama}" pada hari ${hari} pukul ${row.jam_mulai} - ${row.jam_selesai}.`;
    }

    if (guru.guru_id && row.guru_id === guru.guru_id) {
      return `Konflik jadwal: Guru ${guru.guru_nama} sudah mengajar kelas ${row.kelas_nama} (${row.mapel_nama}) pada hari ${hari} pukul ${row.jam_mulai} - ${row.jam_selesai}.`;
    }

    if (normRuang && String(row.ruang || '').trim().toLowerCase() === normRuang) {
      return `Konflik ruang: Ruang "${ruang}" sedang digunakan oleh kelas ${row.kelas_nama} (${row.mapel_nama}) pada hari ${hari} pukul ${row.jam_mulai} - ${row.jam_selesai}.`;
    }
  }
  return null;
}

function checkUjianConflict(db, { tanggal, jamMulai, jamSelesai, kelasTokens, guruId, guruNama, ruang, excludeId = null }) {
  const rows = excludeId
    ? db.prepare('SELECT * FROM ujians WHERE tanggal = ? AND id != ?').all(tanggal, excludeId)
    : db.prepare('SELECT * FROM ujians WHERE tanggal = ?').all(tanggal);

  const normRuang = String(ruang || '').trim().toLowerCase();
  const targetTokens = (kelasTokens || []).map((t) => t.toLowerCase());

  for (const row of rows) {
    if (!timesOverlap(jamMulai, jamSelesai, row.jam_mulai, row.jam_selesai)) continue;

    const existingTokens = parseKelasTokens(row.kelas_nama).map((t) => t.toLowerCase());
    const overlapKelas = targetTokens.find((t) => existingTokens.includes(t));
    if (overlapKelas) {
      return `Konflik jadwal ujian: Kelas ${overlapKelas.toUpperCase()} sudah terjadwal ujian "${row.nama}" pada ${tanggal} pukul ${row.jam_mulai} - ${row.jam_selesai}.`;
    }

    if (normRuang && String(row.ruang || '').trim().toLowerCase() === normRuang) {
      return `Konflik ruang ujian: Ruang "${ruang}" sudah dipakai untuk ujian "${row.nama}" pada ${tanggal} pukul ${row.jam_mulai} - ${row.jam_selesai}.`;
    }

    if (guruId && row.guru_id === guruId) {
      return `Konflik pengawas ujian: Guru ${guruNama || row.pengawas} sudah mengawasi ujian "${row.nama}" pada ${tanggal} pukul ${row.jam_mulai} - ${row.jam_selesai}.`;
    }
  }
  return null;
}

async function handleAcademicApi(req, res, pathname, currentUser, db, { sendJson, readJsonBody }) {
  // ====================== ADMIN ACADEMIC ROUTES ======================
  if (pathname.startsWith('/api/admin/')) {
    if (currentUser.role !== 'admin') {
      return sendJson(res, 403, { error: 'Akses ditolak. Halaman ini khusus Administrator.' });
    }

    // --- JURUSAN CRUD ---
    if (pathname === '/api/admin/jurusans' && req.method === 'GET') {
      const rows = db.prepare('SELECT * FROM jurusans ORDER BY id DESC').all();
      const allKelas = db
        .prepare(
          'SELECT id, nama, tingkat, jurusan_id, jurusan_kode, jurusan_nama, wali_nama, ruang, kapasitas, status FROM kelas ORDER BY nama ASC'
        )
        .all();
      const allSiswas = db.prepare('SELECT id, kelas, jurusan FROM siswas').all();

      const jurusans = rows.map((j) => {
        const kodeLow = j.kode.toLowerCase();
        const namaLow = j.nama.toLowerCase();
        const matchedKelas = allKelas.filter(
          (k) =>
            k.jurusan_id === j.id ||
            k.jurusan_kode.toLowerCase() === kodeLow ||
            k.jurusan_nama.toLowerCase() === namaLow
        );
        const kelasNameSet = new Set(matchedKelas.map((k) => k.nama.toLowerCase()));
        const kelasList = matchedKelas.map((k) => ({
          id: k.id,
          nama: k.nama,
          tingkat: k.tingkat,
          wali_nama: k.wali_nama,
          ruang: k.ruang,
          kapasitas: k.kapasitas,
          status: k.status,
          siswa_count: allSiswas.filter((s) => (s.kelas || '').toLowerCase() === k.nama.toLowerCase()).length,
        }));
        const siswaCount = allSiswas.filter((s) => {
          const sj = (s.jurusan || '').toLowerCase();
          const sk = (s.kelas || '').toLowerCase();
          return sj === namaLow || sj === kodeLow || kelasNameSet.has(sk);
        }).length;
        const tingkatOrder = { X: 1, XI: 2, XII: 3 };
        const tingkatList = Array.from(new Set(matchedKelas.map((k) => k.tingkat))).sort(
          (a, b) => (tingkatOrder[a] || 9) - (tingkatOrder[b] || 9)
        );
        return {
          ...j,
          kelas_count: matchedKelas.length,
          siswa_count: siswaCount,
          tingkat_list: tingkatList,
          kelas_list: kelasList,
        };
      });

      const aktif = jurusans.filter((j) => j.status === 'Aktif').length;
      return sendJson(res, 200, {
        jurusans,
        stats: {
          total: jurusans.length,
          aktif,
          nonaktif: jurusans.length - aktif,
          totalKelas: allKelas.length,
          totalSiswa: allSiswas.length,
        },
      });
    }

    if (pathname === '/api/admin/jurusans' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const kode = String(body.kode || '').trim().toUpperCase();
      const nama = String(body.nama || '').trim();
      const rumpun = String(body.rumpun || 'TIK').trim() || 'TIK';
      const deskripsi = String(body.deskripsi || '').trim();
      const status = body.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';

      if (!kode || !nama) {
        return sendJson(res, 400, { error: 'Kode singkat dan nama jurusan wajib diisi.' });
      }
      if (kode.length > 12) {
        return sendJson(res, 400, { error: 'Kode jurusan maksimal 12 karakter.' });
      }
      const dupKode = db.prepare('SELECT id FROM jurusans WHERE lower(kode) = lower(?)').get(kode);
      if (dupKode) {
        return sendJson(res, 409, { error: `Kode jurusan "${kode}" sudah terdaftar.` });
      }
      const dupNama = db.prepare('SELECT id FROM jurusans WHERE lower(nama) = lower(?)').get(nama);
      if (dupNama) {
        return sendJson(res, 409, { error: `Nama jurusan "${nama}" sudah terdaftar.` });
      }

      const row = db
        .prepare(
          `INSERT INTO jurusans (kode, nama, rumpun, deskripsi, status)
           VALUES (?, ?, ?, ?, ?)
           RETURNING *`
        )
        .get(kode, nama, rumpun, deskripsi, status);

      return sendJson(res, 201, { jurusan: { ...row, kelas_count: 0, siswa_count: 0 } });
    }

    const jurusanMatch = pathname.match(/^\/api\/admin\/jurusans\/(\d+)$/);
    if (jurusanMatch) {
      const id = Number(jurusanMatch[1]);
      const existing = db.prepare('SELECT * FROM jurusans WHERE id = ?').get(id);
      if (!existing) {
        return sendJson(res, 404, { error: 'Data jurusan tidak ditemukan.' });
      }

      if (req.method === 'PUT') {
        const body = await readJsonBody(req);
        const kode = String(body.kode || existing.kode).trim().toUpperCase();
        const nama = String(body.nama || '').trim();
        const rumpun = String(body.rumpun || existing.rumpun).trim() || existing.rumpun;
        const deskripsi = body.deskripsi != null ? String(body.deskripsi).trim() : existing.deskripsi;
        const status = body.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';

        if (!kode || !nama) {
          return sendJson(res, 400, { error: 'Kode singkat dan nama jurusan wajib diisi.' });
        }
        if (kode.length > 12) {
          return sendJson(res, 400, { error: 'Kode jurusan maksimal 12 karakter.' });
        }
        const dupKode = db.prepare('SELECT id FROM jurusans WHERE lower(kode) = lower(?) AND id != ?').get(kode, id);
        if (dupKode) {
          return sendJson(res, 409, { error: `Kode jurusan "${kode}" sudah digunakan jurusan lain.` });
        }
        const dupNama = db.prepare('SELECT id FROM jurusans WHERE lower(nama) = lower(?) AND id != ?').get(nama, id);
        if (dupNama) {
          return sendJson(res, 409, { error: `Nama jurusan "${nama}" sudah digunakan jurusan lain.` });
        }

        const updated = withTransaction(db, () => {
          const row = db
            .prepare(
              `UPDATE jurusans
               SET kode = ?, nama = ?, rumpun = ?, deskripsi = ?, status = ?, updated_at = datetime('now')
               WHERE id = ?
               RETURNING *`
            )
            .get(kode, nama, rumpun, deskripsi, status, id);
          db.prepare(
            `UPDATE kelas
             SET jurusan_id = ?, jurusan_kode = ?, jurusan_nama = ?
             WHERE jurusan_id = ? OR (jurusan_id IS NULL AND (lower(jurusan_kode) = lower(?) OR lower(jurusan_nama) = lower(?)))`
          ).run(id, kode, nama, id, existing.kode, existing.nama);
          db.prepare(
            `UPDATE siswas
             SET jurusan = ?
             WHERE lower(jurusan) = lower(?) OR lower(jurusan) = lower(?)`
          ).run(nama, existing.nama, existing.kode);
          return row;
        });
        return sendJson(res, 200, { jurusan: updated });
      }

      if (req.method === 'DELETE') {
        const linkedKelas = db
          .prepare(
            `SELECT COUNT(*) AS c FROM kelas
             WHERE jurusan_id = ? OR lower(jurusan_kode) = lower(?) OR lower(jurusan_nama) = lower(?)`
          )
          .get(id, existing.kode, existing.nama).c;
        const linkedSiswa = db
          .prepare('SELECT COUNT(*) AS c FROM siswas WHERE lower(jurusan) = lower(?) OR lower(jurusan) = lower(?)')
          .get(existing.nama, existing.kode).c;

        if (linkedKelas > 0 || linkedSiswa > 0) {
          return sendJson(res, 409, {
            error: `Jurusan "${existing.nama}" tidak dapat dihapus karena masih digunakan oleh ${linkedKelas} kelas dan ${linkedSiswa} siswa.`,
          });
        }

        db.prepare('DELETE FROM jurusans WHERE id = ?').run(id);
        return sendJson(res, 200, { ok: true });
      }
    }

    // --- KELAS CRUD ---
    if (pathname === '/api/admin/kelas' && req.method === 'GET') {
      const rows = db
        .prepare(
          `SELECT k.*, g.nuptk AS wali_nuptk, g.jabatan AS wali_jabatan
           FROM kelas k
           LEFT JOIN gurus g ON g.id = k.wali_guru_id
           ORDER BY k.id DESC`
        )
        .all();
      const allSiswas = db
        .prepare(
          `SELECT s.id, u.full_name, s.nis, s.nisn, s.kelas, u.status
           FROM siswas s
           JOIN users u ON u.id = s.user_id
           ORDER BY u.full_name ASC`
        )
        .all();
      const options = getAdminDropdownOptions(db);

      const kelasList = rows.map((k) => {
        const matched = allSiswas.filter((s) => (s.kelas || '').toLowerCase() === k.nama.toLowerCase());
        return {
          ...k,
          siswa_count: matched.length,
          students: matched.slice(0, 30),
        };
      });
      const aktif = kelasList.filter((k) => k.status === 'Aktif').length;
      const avgKapasitas =
        kelasList.length > 0
          ? Number((kelasList.reduce((sum, k) => sum + Number(k.kapasitas || 0), 0) / kelasList.length).toFixed(1))
          : 0;

      return sendJson(res, 200, {
        kelas: kelasList,
        stats: { total: kelasList.length, aktif, nonaktif: kelasList.length - aktif, avgKapasitas },
        options: { jurusans: options.jurusans, gurus: options.gurus },
      });
    }

    if (pathname === '/api/admin/kelas' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const nama = String(body.nama || '').trim();
      const tingkat = String(body.tingkat || '').trim().toUpperCase();
      const ruang = String(body.ruang || '').trim();
      const rawKapasitas = body.kapasitas != null && body.kapasitas !== '' ? Number(body.kapasitas) : 36;
      const kapasitas = Number.isFinite(rawKapasitas) ? Math.max(1, Math.min(100, Math.round(rawKapasitas))) : 36;
      const status = body.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';

      if (!nama || !['X', 'XI', 'XII'].includes(tingkat)) {
        return sendJson(res, 400, { error: 'Nama kelas dan tingkat (X, XI, XII) wajib diisi.' });
      }

      const dup = db.prepare('SELECT id FROM kelas WHERE lower(nama) = lower(?)').get(nama);
      if (dup) {
        return sendJson(res, 409, { error: `Kelas "${nama}" sudah terdaftar.` });
      }

      const hasJurusanId = body.jurusan_id != null && body.jurusan_id !== '';
      let jurusanId = hasJurusanId ? Number(body.jurusan_id) : null;
      let jurusanKode = String(body.jurusan_kode || '').trim();
      let jurusanNama = String(body.jurusan_nama || '').trim();

      if (hasJurusanId) {
        if (!Number.isInteger(jurusanId) || jurusanId <= 0) {
          return sendJson(res, 400, { error: 'Kompetensi keahlian / jurusan tidak valid.' });
        }
        const j = db.prepare('SELECT id, kode, nama FROM jurusans WHERE id = ?').get(jurusanId);
        if (!j) {
          return sendJson(res, 400, { error: 'Jurusan yang dipilih tidak ditemukan di database.' });
        }
        jurusanKode = j.kode;
        jurusanNama = j.nama;
      } else if (jurusanKode || jurusanNama) {
        const j = db
          .prepare('SELECT id, kode, nama FROM jurusans WHERE lower(kode) = lower(?) OR lower(nama) = lower(?) LIMIT 1')
          .get(jurusanKode, jurusanNama || jurusanKode);
        if (!j) {
          return sendJson(res, 400, { error: `Jurusan "${jurusanNama || jurusanKode}" tidak ditemukan di database.` });
        }
        jurusanId = j.id;
        jurusanKode = j.kode;
        jurusanNama = j.nama;
      } else {
        return sendJson(res, 400, { error: 'Kompetensi keahlian / jurusan wajib dipilih.' });
      }

      const wali = resolveGuruFields(db, { guru_id: body.wali_guru_id, guru_nama: body.wali_nama });
      if (wali.error) {
        return sendJson(res, 400, { error: wali.error });
      }

      const row = db
        .prepare(
          `INSERT INTO kelas (nama, tingkat, jurusan_id, jurusan_kode, jurusan_nama, wali_guru_id, wali_nama, ruang, kapasitas, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           RETURNING *`
        )
        .get(nama, tingkat, jurusanId, jurusanKode, jurusanNama, wali.guru_id, wali.guru_nama, ruang, kapasitas, status);

      return sendJson(res, 201, { kelas: { ...row, siswa_count: 0 } });
    }

    const kelasMatch = pathname.match(/^\/api\/admin\/kelas\/(\d+)$/);
    if (kelasMatch) {
      const id = Number(kelasMatch[1]);
      const existing = db.prepare('SELECT * FROM kelas WHERE id = ?').get(id);
      if (!existing) {
        return sendJson(res, 404, { error: 'Data kelas tidak ditemukan.' });
      }

      if (req.method === 'PUT') {
        const body = await readJsonBody(req);
        const nama = String(body.nama || '').trim();
        const tingkat = String(body.tingkat || existing.tingkat).trim().toUpperCase();
        const ruang = body.ruang != null ? String(body.ruang).trim() : existing.ruang;
        const rawKapasitas = body.kapasitas != null && body.kapasitas !== '' ? Number(body.kapasitas) : existing.kapasitas;
        const kapasitas = Number.isFinite(rawKapasitas) ? Math.max(1, Math.min(100, Math.round(rawKapasitas))) : existing.kapasitas;
        const status = body.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';

        if (!nama || !['X', 'XI', 'XII'].includes(tingkat)) {
          return sendJson(res, 400, { error: 'Nama kelas dan tingkat wajib diisi.' });
        }
        const dup = db.prepare('SELECT id FROM kelas WHERE lower(nama) = lower(?) AND id != ?').get(nama, id);
        if (dup) {
          return sendJson(res, 409, { error: `Kelas "${nama}" sudah digunakan.` });
        }

        const hasJurusanId = body.jurusan_id != null && body.jurusan_id !== '';
        let jurusanId = existing.jurusan_id;
        let jurusanKode = existing.jurusan_kode;
        let jurusanNama = existing.jurusan_nama;
        if (hasJurusanId) {
          const jId = Number(body.jurusan_id);
          if (!Number.isInteger(jId) || jId <= 0) {
            return sendJson(res, 400, { error: 'Kompetensi keahlian / jurusan tidak valid.' });
          }
          const j = db.prepare('SELECT id, kode, nama FROM jurusans WHERE id = ?').get(jId);
          if (!j) {
            return sendJson(res, 400, { error: 'Jurusan yang dipilih tidak ditemukan di database.' });
          }
          jurusanId = j.id;
          jurusanKode = j.kode;
          jurusanNama = j.nama;
        } else if (body.jurusan_kode || body.jurusan_nama) {
          const j = db
            .prepare('SELECT id, kode, nama FROM jurusans WHERE lower(kode) = lower(?) OR lower(nama) = lower(?) LIMIT 1')
            .get(String(body.jurusan_kode || '').trim(), String(body.jurusan_nama || body.jurusan_kode || '').trim());
          if (!j) {
            return sendJson(res, 400, { error: `Jurusan "${body.jurusan_nama || body.jurusan_kode}" tidak ditemukan di database.` });
          }
          jurusanId = j.id;
          jurusanKode = j.kode;
          jurusanNama = j.nama;
        }

        const clearWali =
          Object.prototype.hasOwnProperty.call(body, 'wali_guru_id') &&
          !body.wali_guru_id &&
          !String(body.wali_nama || '').trim();
        const wali = clearWali
          ? { guru_id: null, guru_nama: '' }
          : resolveGuruFields(
              db,
              { guru_id: body.wali_guru_id, guru_nama: body.wali_nama },
              { guru_id: existing.wali_guru_id, guru_nama: existing.wali_nama }
            );
        if (wali.error) {
          return sendJson(res, 400, { error: wali.error });
        }

        const updated = withTransaction(db, () => {
          const row = db
            .prepare(
              `UPDATE kelas
               SET nama = ?, tingkat = ?, jurusan_id = ?, jurusan_kode = ?, jurusan_nama = ?,
                   wali_guru_id = ?, wali_nama = ?, ruang = ?, kapasitas = ?, status = ?,
                   updated_at = datetime('now')
               WHERE id = ?
               RETURNING *`
            )
            .get(nama, tingkat, jurusanId, jurusanKode, jurusanNama || jurusanKode, wali.guru_id, wali.guru_nama, ruang, kapasitas, status, id);
          if (existing.nama.toLowerCase() !== nama.toLowerCase()) {
            db.prepare('UPDATE jadwals SET kelas_nama = ? WHERE kelas_id = ? OR lower(kelas_nama) = lower(?)').run(
              nama,
              id,
              existing.nama
            );
            db.prepare('UPDATE siswas SET kelas = ? WHERE lower(kelas) = lower(?)').run(nama, existing.nama);

            const ujianRows = db.prepare('SELECT id, kelas_id, kelas_nama FROM ujians').all();
            for (const u of ujianRows) {
              const rep = replaceKelasToken(u.kelas_nama, existing.nama, nama);
              if (rep.changed || u.kelas_id === id) {
                db.prepare('UPDATE ujians SET kelas_nama = ? WHERE id = ?').run(rep.changed ? rep.value : nama, u.id);
              }
            }

            const tugasRows = db.prepare('SELECT id, kelas_nama FROM tugas').all();
            for (const t of tugasRows) {
              const rep = replaceKelasToken(t.kelas_nama, existing.nama, nama);
              if (rep.changed) {
                db.prepare('UPDATE tugas SET kelas_nama = ? WHERE id = ?').run(rep.value, t.id);
              }
            }

            const mapelRows = db.prepare('SELECT id, kelas_list FROM mata_pelajaran').all();
            for (const m of mapelRows) {
              const rep = replaceKelasToken(m.kelas_list, existing.nama, nama);
              if (rep.changed) {
                db.prepare('UPDATE mata_pelajaran SET kelas_list = ? WHERE id = ?').run(rep.value, m.id);
              }
            }
          }
          return row;
        });

        return sendJson(res, 200, { kelas: updated });
      }

      if (req.method === 'DELETE') {
        const linkedSiswa = db
          .prepare('SELECT COUNT(*) AS c FROM siswas WHERE lower(kelas) = lower(?)')
          .get(existing.nama).c;
        if (linkedSiswa > 0) {
          return sendJson(res, 409, {
            error: `Kelas "${existing.nama}" tidak dapat dihapus karena masih memiliki ${linkedSiswa} siswa terdaftar.`,
          });
        }
        const linkedJadwal = db
          .prepare('SELECT COUNT(*) AS c FROM jadwals WHERE kelas_id = ? OR lower(kelas_nama) = lower(?)')
          .get(id, existing.nama).c;
        if (linkedJadwal > 0) {
          return sendJson(res, 409, {
            error: `Kelas "${existing.nama}" tidak dapat dihapus karena masih digunakan pada ${linkedJadwal} jadwal pelajaran.`,
          });
        }
        const linkedUjian = db
          .prepare('SELECT id, kelas_id, kelas_nama FROM ujians')
          .all()
          .filter((u) => u.kelas_id === id || kelasMatches(u.kelas_nama, existing.nama)).length;
        if (linkedUjian > 0) {
          return sendJson(res, 409, {
            error: `Kelas "${existing.nama}" tidak dapat dihapus karena masih digunakan pada ${linkedUjian} jadwal ujian.`,
          });
        }
        const linkedTugas = db
          .prepare('SELECT id, kelas_nama FROM tugas')
          .all()
          .filter((t) => kelasMatches(t.kelas_nama, existing.nama)).length;
        if (linkedTugas > 0) {
          return sendJson(res, 409, {
            error: `Kelas "${existing.nama}" tidak dapat dihapus karena masih digunakan pada ${linkedTugas} data tugas.`,
          });
        }
        db.prepare('DELETE FROM kelas WHERE id = ?').run(id);
        return sendJson(res, 200, { ok: true });
      }
    }

    // --- MATA PELAJARAN CRUD ---
    if (pathname === '/api/admin/mapel' && req.method === 'GET') {
      const mapels = db.prepare('SELECT * FROM mata_pelajaran ORDER BY id DESC').all();
      const options = getAdminDropdownOptions(db);
      const aktif = mapels.filter((m) => m.status === 'Aktif').length;
      const mulok = mapels.filter((m) => /muatan lokal|mulok/i.test(m.kategori)).length;
      const avgJp =
        mapels.length > 0
          ? Number((mapels.reduce((sum, m) => sum + Number(m.jp_per_minggu || 0), 0) / mapels.length).toFixed(1))
          : 0;

      return sendJson(res, 200, {
        mapels,
        stats: {
          total: mapels.length,
          aktif,
          nonaktif: mapels.length - aktif,
          wajib: mapels.length - mulok,
          mulok,
          avgJp,
        },
        options: { gurus: options.gurus, kelas: options.kelas, jurusans: options.jurusans },
      });
    }

    if (pathname === '/api/admin/mapel' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const kode = String(body.kode || '').trim().toUpperCase();
      const nama = String(body.nama || '').trim();
      const kategori = String(body.kategori || 'Wajib Umum').trim() || 'Wajib Umum';
      const rawJp = body.jp_per_minggu != null && body.jp_per_minggu !== '' ? Number(body.jp_per_minggu) : 4;
      const jpPerMinggu = Number.isFinite(rawJp) ? Math.max(1, Math.min(24, Math.round(rawJp))) : 4;
      const kelasList = Array.isArray(body.kelas_list)
        ? body.kelas_list.map((x) => String(x).trim()).filter(Boolean).join(', ')
        : String(body.kelas_list || '').trim();
      const deskripsi = String(body.deskripsi || '').trim();
      const status = body.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';

      if (!kode || !nama) {
        return sendJson(res, 400, { error: 'Kode dan nama mata pelajaran wajib diisi.' });
      }
      const dup = db.prepare('SELECT id FROM mata_pelajaran WHERE lower(kode) = lower(?)').get(kode);
      if (dup) {
        return sendJson(res, 409, { error: `Kode mata pelajaran "${kode}" sudah terdaftar.` });
      }

      const guru = resolveGuruFields(db, body);
      if (guru.error) {
        return sendJson(res, 400, { error: guru.error });
      }

      const row = db
        .prepare(
          `INSERT INTO mata_pelajaran (kode, nama, kategori, guru_id, guru_nama, jp_per_minggu, kelas_list, deskripsi, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           RETURNING *`
        )
        .get(kode, nama, kategori, guru.guru_id, guru.guru_nama, jpPerMinggu, kelasList, deskripsi, status);

      return sendJson(res, 201, { mapel: row });
    }

    const mapelMatch = pathname.match(/^\/api\/admin\/mapel\/(\d+)$/);
    if (mapelMatch) {
      const id = Number(mapelMatch[1]);
      const existing = db.prepare('SELECT * FROM mata_pelajaran WHERE id = ?').get(id);
      if (!existing) {
        return sendJson(res, 404, { error: 'Data mata pelajaran tidak ditemukan.' });
      }

      if (req.method === 'PUT') {
        const body = await readJsonBody(req);
        const nama = String(body.nama || '').trim();
        const kategori = String(body.kategori || existing.kategori).trim();
        const rawJp = body.jp_per_minggu != null && body.jp_per_minggu !== '' ? Number(body.jp_per_minggu) : existing.jp_per_minggu;
        const jpPerMinggu = Number.isFinite(rawJp) ? Math.max(1, Math.min(24, Math.round(rawJp))) : existing.jp_per_minggu;
        const kelasList =
          body.kelas_list != null
            ? Array.isArray(body.kelas_list)
              ? body.kelas_list.map((x) => String(x).trim()).filter(Boolean).join(', ')
              : String(body.kelas_list).trim()
            : existing.kelas_list;
        const deskripsi = body.deskripsi != null ? String(body.deskripsi).trim() : existing.deskripsi;
        const status = body.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';

        if (!nama) {
          return sendJson(res, 400, { error: 'Nama mata pelajaran wajib diisi.' });
        }

        const clearGuru =
          Object.prototype.hasOwnProperty.call(body, 'guru_id') &&
          !body.guru_id &&
          !String(body.guru_nama || '').trim();
        const guru = clearGuru
          ? { guru_id: null, guru_nama: '' }
          : resolveGuruFields(db, body, { guru_id: existing.guru_id, guru_nama: existing.guru_nama });
        if (guru.error) {
          return sendJson(res, 400, { error: guru.error });
        }

        const updated = withTransaction(db, () => {
          const row = db
            .prepare(
              `UPDATE mata_pelajaran
               SET nama = ?, kategori = ?, guru_id = ?, guru_nama = ?, jp_per_minggu = ?,
                   kelas_list = ?, deskripsi = ?, status = ?, updated_at = datetime('now')
               WHERE id = ?
               RETURNING *`
            )
            .get(nama, kategori, guru.guru_id, guru.guru_nama, jpPerMinggu, kelasList, deskripsi, status, id);
          db.prepare('UPDATE jadwals SET mapel_nama = ? WHERE mapel_id = ?').run(nama, id);
          db.prepare('UPDATE ujians SET mapel_nama = ? WHERE mapel_id = ?').run(nama, id);
          db.prepare('UPDATE tugas SET mapel_nama = ? WHERE mapel_id = ?').run(nama, id);
          return row;
        });
        return sendJson(res, 200, { mapel: updated });
      }

      if (req.method === 'DELETE') {
        const usedInJadwal = db.prepare('SELECT COUNT(*) AS c FROM jadwals WHERE mapel_id = ?').get(id).c;
        const usedInUjian = db.prepare('SELECT COUNT(*) AS c FROM ujians WHERE mapel_id = ?').get(id).c;
        const usedInTugas = db.prepare('SELECT COUNT(*) AS c FROM tugas WHERE mapel_id = ?').get(id).c;

        if (usedInJadwal > 0 || usedInUjian > 0 || usedInTugas > 0) {
          return sendJson(res, 409, {
            error: `Mata pelajaran "${existing.nama}" masih terhubung dengan ${usedInJadwal} jadwal, ${usedInUjian} ujian, dan ${usedInTugas} tugas.`,
          });
        }
        db.prepare('DELETE FROM mata_pelajaran WHERE id = ?').run(id);
        return sendJson(res, 200, { ok: true });
      }
    }

    // --- JADWAL CRUD ---
    if (pathname === '/api/admin/jadwals' && req.method === 'GET') {
      const jadwals = db.prepare('SELECT * FROM jadwals ORDER BY id DESC').all();
      const options = getAdminDropdownOptions(db);
      const totalJp = jadwals.reduce((sum, j) => sum + Number(j.jp || 0), 0);
      const hariCount = new Set(jadwals.map((j) => j.hari)).size;
      return sendJson(res, 200, {
        jadwals,
        stats: { total: jadwals.length, totalJp, hariCount },
        options: { mapels: options.mapels, kelas: options.kelas, gurus: options.gurus },
      });
    }

    if (pathname === '/api/admin/jadwals' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const hari = String(body.hari || '').trim();
      const jamMulai = String(body.jam_mulai || '').trim();
      const jamSelesai = String(body.jam_selesai || '').trim();
      const rawJp = body.jp != null && body.jp !== '' ? Number(body.jp) : 2;
      const jp = Number.isFinite(rawJp) ? Math.max(1, Math.min(12, Math.round(rawJp))) : 2;
      const ruang = String(body.ruang || '').trim();
      const status = ['Berlangsung', 'Akan Datang', 'Terjadwal', 'Selesai'].includes(body.status)
        ? body.status
        : 'Terjadwal';
      const materi = String(body.materi || '').trim();

      if (!['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].includes(hari) || !jamMulai || !jamSelesai) {
        return sendJson(res, 400, { error: 'Hari, jam mulai, dan jam selesai wajib diisi.' });
      }
      if (!isValidTimeString(jamMulai) || !isValidTimeString(jamSelesai)) {
        return sendJson(res, 400, { error: 'Format jam mulai dan jam selesai harus HH:MM.' });
      }
      if (jamMulai >= jamSelesai) {
        return sendJson(res, 400, { error: 'Jam selesai harus lebih besar dari jam mulai.' });
      }

      const mapel = resolveMapelFields(db, body, {}, { strict: true });
      if (mapel.error) {
        return sendJson(res, 400, { error: mapel.error });
      }
      const kelas = resolveKelasFields(db, body, {}, { strict: true });
      if (kelas.error) {
        return sendJson(res, 400, { error: kelas.error });
      }
      const guru = resolveGuruFields(db, body, { guru_id: mapel.guru_id, guru_nama: mapel.guru_nama }, { strict: true });
      if (guru.error) {
        return sendJson(res, 400, { error: guru.error });
      }

      const conflict = checkJadwalConflict(db, { hari, jamMulai, jamSelesai, kelas, guru, ruang });
      if (conflict) {
        return sendJson(res, 409, { error: conflict });
      }

      const row = db
        .prepare(
          `INSERT INTO jadwals (hari, jam_mulai, jam_selesai, jp, mapel_id, mapel_kode, mapel_nama, kelas_id, kelas_nama, guru_id, guru_nama, ruang, status, materi)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           RETURNING *`
        )
        .get(
          hari,
          jamMulai,
          jamSelesai,
          jp,
          mapel.mapel_id,
          mapel.mapel_kode,
          mapel.mapel_nama,
          kelas.kelas_id,
          kelas.kelas_nama,
          guru.guru_id,
          guru.guru_nama,
          ruang,
          status,
          materi
        );

      return sendJson(res, 201, { jadwal: row });
    }

    const jadwalMatch = pathname.match(/^\/api\/admin\/jadwals\/(\d+)$/);
    if (jadwalMatch) {
      const id = Number(jadwalMatch[1]);
      const existing = db.prepare('SELECT * FROM jadwals WHERE id = ?').get(id);
      if (!existing) {
        return sendJson(res, 404, { error: 'Data jadwal pelajaran tidak ditemukan.' });
      }

      if (req.method === 'PUT') {
        const body = await readJsonBody(req);
        const hari = String(body.hari || existing.hari).trim();
        const jamMulai = String(body.jam_mulai || existing.jam_mulai).trim();
        const jamSelesai = String(body.jam_selesai || existing.jam_selesai).trim();
        const rawJp = body.jp != null && body.jp !== '' ? Number(body.jp) : existing.jp;
        const jp = Number.isFinite(rawJp) ? Math.max(1, Math.min(12, Math.round(rawJp))) : existing.jp;
        const ruang = body.ruang != null ? String(body.ruang).trim() : existing.ruang;
        const status = ['Berlangsung', 'Akan Datang', 'Terjadwal', 'Selesai'].includes(body.status)
          ? body.status
          : existing.status;
        const materi = body.materi != null ? String(body.materi).trim() : existing.materi;

        if (!['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].includes(hari) || !jamMulai || !jamSelesai) {
          return sendJson(res, 400, { error: 'Hari, jam mulai, dan jam selesai wajib valid.' });
        }
        if (!isValidTimeString(jamMulai) || !isValidTimeString(jamSelesai)) {
          return sendJson(res, 400, { error: 'Format jam mulai dan jam selesai harus HH:MM.' });
        }
        if (jamMulai >= jamSelesai) {
          return sendJson(res, 400, { error: 'Jam selesai harus lebih besar dari jam mulai.' });
        }

        const mapel = resolveMapelFields(db, body, existing, { strict: true });
        if (mapel.error) {
          return sendJson(res, 400, { error: mapel.error });
        }
        const kelas = resolveKelasFields(db, body, existing, { strict: true });
        if (kelas.error) {
          return sendJson(res, 400, { error: kelas.error });
        }

        const clearOrInheritGuru =
          Object.prototype.hasOwnProperty.call(body, 'guru_id') &&
          !body.guru_id &&
          !String(body.guru_nama || '').trim();
        const guru = clearOrInheritGuru
          ? { guru_id: mapel.guru_id || null, guru_nama: mapel.guru_nama || '' }
          : resolveGuruFields(db, body, existing, { strict: true });
        if (guru.error) {
          return sendJson(res, 400, { error: guru.error });
        }

        const conflict = checkJadwalConflict(db, { hari, jamMulai, jamSelesai, kelas, guru, ruang, excludeId: id });
        if (conflict) {
          return sendJson(res, 409, { error: conflict });
        }

        const row = db
          .prepare(
            `UPDATE jadwals
             SET hari = ?, jam_mulai = ?, jam_selesai = ?, jp = ?,
                 mapel_id = ?, mapel_kode = ?, mapel_nama = ?,
                 kelas_id = ?, kelas_nama = ?, guru_id = ?, guru_nama = ?,
                 ruang = ?, status = ?, materi = ?, updated_at = datetime('now')
             WHERE id = ?
             RETURNING *`
          )
          .get(
            hari,
            jamMulai,
            jamSelesai,
            jp,
            mapel.mapel_id,
            mapel.mapel_kode,
            mapel.mapel_nama,
            kelas.kelas_id,
            kelas.kelas_nama,
            guru.guru_id,
            guru.guru_nama,
            ruang,
            status,
            materi,
            id
          );

        return sendJson(res, 200, { jadwal: row });
      }

      if (req.method === 'DELETE') {
        db.prepare('DELETE FROM jadwals WHERE id = ?').run(id);
        return sendJson(res, 200, { ok: true });
      }
    }

    // --- UJIAN CRUD ---
    if (pathname === '/api/admin/ujians' && req.method === 'GET') {
      const ujians = db.prepare('SELECT * FROM ujians ORDER BY id DESC').all();
      const options = getAdminDropdownOptions(db);
      const terjadwal = ujians.filter((u) => u.status === 'Terjadwal').length;
      const berlangsung = ujians.filter((u) => u.status === 'Berlangsung' || u.status === 'Sedang Berlangsung').length;
      const selesai = ujians.filter((u) => u.status === 'Selesai').length;
      return sendJson(res, 200, {
        ujians,
        stats: { total: ujians.length, terjadwal, berlangsung, selesai },
        options: { mapels: options.mapels, kelas: options.kelas, gurus: options.gurus },
      });
    }

    if (pathname === '/api/admin/ujians' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const nama = String(body.nama || '').trim();
      const jenis = String(body.jenis || '').trim();
      const tanggal = String(body.tanggal || '').trim();
      const jamMulai = String(body.jam_mulai || '').trim();
      const jamSelesai = String(body.jam_selesai || '').trim();
      const ruang = String(body.ruang || '').trim();
      const status = ['Terjadwal', 'Berlangsung', 'Sedang Berlangsung', 'Selesai'].includes(body.status)
        ? body.status
        : 'Terjadwal';
      const deskripsi = String(body.deskripsi || '').trim();

      if (!nama || !jenis || !tanggal || !jamMulai || !jamSelesai) {
        return sendJson(res, 400, { error: 'Nama ujian, jenis, mata pelajaran, kelas, tanggal, dan jam wajib diisi.' });
      }
      if (!isValidDateString(tanggal)) {
        return sendJson(res, 400, { error: 'Format tanggal ujian tidak valid (gunakan YYYY-MM-DD).' });
      }
      if (!isValidTimeString(jamMulai) || !isValidTimeString(jamSelesai)) {
        return sendJson(res, 400, { error: 'Format jam mulai dan jam selesai ujian harus HH:MM.' });
      }
      if (jamMulai >= jamSelesai) {
        return sendJson(res, 400, { error: 'Jam selesai ujian harus lebih besar dari jam mulai.' });
      }

      const mapel = resolveMapelFields(db, body, {}, { strict: true });
      if (mapel.error) {
        return sendJson(res, 400, { error: mapel.error });
      }
      const kelasRes = resolveUjianKelasFields(db, body);
      if (kelasRes.error) {
        return sendJson(res, 400, { error: kelasRes.error });
      }
      const guru = resolveGuruFields(
        db,
        { guru_id: body.guru_id, guru_nama: body.pengawas },
        { guru_id: mapel.guru_id, guru_nama: mapel.guru_nama },
        { strict: Boolean(body.guru_id) }
      );
      if (guru.error) {
        return sendJson(res, 400, { error: guru.error });
      }

      const conflict = checkUjianConflict(db, {
        tanggal,
        jamMulai,
        jamSelesai,
        kelasTokens: kelasRes.tokens,
        guruId: guru.guru_id,
        guruNama: guru.guru_nama || String(body.pengawas || '').trim(),
        ruang,
      });
      if (conflict) {
        return sendJson(res, 409, { error: conflict });
      }

      const row = db
        .prepare(
          `INSERT INTO ujians (nama, jenis, mapel_id, mapel_kode, mapel_nama, kelas_id, kelas_nama, tanggal, jam_mulai, jam_selesai, ruang, guru_id, pengawas, status, deskripsi, created_by_user_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           RETURNING *`
        )
        .get(
          nama,
          jenis,
          mapel.mapel_id,
          mapel.mapel_kode,
          mapel.mapel_nama,
          kelasRes.kelas_id,
          kelasRes.kelas_nama,
          tanggal,
          jamMulai,
          jamSelesai,
          ruang,
          guru.guru_id,
          guru.guru_nama || String(body.pengawas || '').trim(),
          status,
          deskripsi,
          currentUser.id
        );

      return sendJson(res, 201, { ujian: row });
    }

    const ujianMatch = pathname.match(/^\/api\/admin\/ujians\/(\d+)$/);
    if (ujianMatch) {
      const id = Number(ujianMatch[1]);
      const existing = db.prepare('SELECT * FROM ujians WHERE id = ?').get(id);
      if (!existing) {
        return sendJson(res, 404, { error: 'Data ujian tidak ditemukan.' });
      }

      if (req.method === 'PUT') {
        const body = await readJsonBody(req);
        const nama = String(body.nama || '').trim();
        const jenis = String(body.jenis || existing.jenis).trim();
        const tanggal = String(body.tanggal || existing.tanggal).trim();
        const jamMulai = String(body.jam_mulai || existing.jam_mulai).trim();
        const jamSelesai = String(body.jam_selesai || existing.jam_selesai).trim();
        const ruang = body.ruang != null ? String(body.ruang).trim() : existing.ruang;
        const status = ['Terjadwal', 'Berlangsung', 'Sedang Berlangsung', 'Selesai'].includes(body.status)
          ? body.status
          : existing.status;
        const deskripsi = body.deskripsi != null ? String(body.deskripsi).trim() : existing.deskripsi;

        if (!nama || !jenis || !tanggal || !jamMulai || !jamSelesai) {
          return sendJson(res, 400, { error: 'Lengkapi seluruh kolom wajib ujian.' });
        }
        if (!isValidDateString(tanggal)) {
          return sendJson(res, 400, { error: 'Format tanggal ujian tidak valid (gunakan YYYY-MM-DD).' });
        }
        if (!isValidTimeString(jamMulai) || !isValidTimeString(jamSelesai)) {
          return sendJson(res, 400, { error: 'Format jam mulai dan jam selesai ujian harus HH:MM.' });
        }
        if (jamMulai >= jamSelesai) {
          return sendJson(res, 400, { error: 'Jam selesai ujian harus lebih besar dari jam mulai.' });
        }

        const mapel = resolveMapelFields(db, body, existing, { strict: true });
        if (mapel.error) {
          return sendJson(res, 400, { error: mapel.error });
        }
        const kelasRes = resolveUjianKelasFields(db, body, existing);
        if (kelasRes.error) {
          return sendJson(res, 400, { error: kelasRes.error });
        }
        const clearOrInheritGuru =
          Object.prototype.hasOwnProperty.call(body, 'guru_id') &&
          !body.guru_id &&
          !String(body.pengawas || '').trim();
        const guru = clearOrInheritGuru
          ? { guru_id: mapel.guru_id || null, guru_nama: mapel.guru_nama || '' }
          : resolveGuruFields(
              db,
              { guru_id: body.guru_id, guru_nama: body.pengawas },
              { guru_id: existing.guru_id, guru_nama: existing.pengawas },
              { strict: Boolean(body.guru_id) }
            );
        if (guru.error) {
          return sendJson(res, 400, { error: guru.error });
        }

        const conflict = checkUjianConflict(db, {
          tanggal,
          jamMulai,
          jamSelesai,
          kelasTokens: kelasRes.tokens,
          guruId: guru.guru_id,
          guruNama: guru.guru_nama || existing.pengawas,
          ruang,
          excludeId: id,
        });
        if (conflict) {
          return sendJson(res, 409, { error: conflict });
        }

        const row = db
          .prepare(
            `UPDATE ujians
             SET nama = ?, jenis = ?, mapel_id = ?, mapel_kode = ?, mapel_nama = ?,
                 kelas_id = ?, kelas_nama = ?, tanggal = ?, jam_mulai = ?, jam_selesai = ?, ruang = ?,
                 guru_id = ?, pengawas = ?, status = ?, deskripsi = ?, updated_at = datetime('now')
             WHERE id = ?
             RETURNING *`
          )
          .get(
            nama,
            jenis,
            mapel.mapel_id,
            mapel.mapel_kode,
            mapel.mapel_nama,
            kelasRes.kelas_id,
            kelasRes.kelas_nama,
            tanggal,
            jamMulai,
            jamSelesai,
            ruang,
            guru.guru_id,
            guru.guru_nama || String(body.pengawas || existing.pengawas || '').trim(),
            status,
            deskripsi,
            id
          );
        return sendJson(res, 200, { ujian: row });
      }

      if (req.method === 'DELETE') {
        withTransaction(db, () => {
          db.prepare('DELETE FROM ujians WHERE id = ?').run(id);
        });
        return sendJson(res, 200, { ok: true, message: 'Data ujian berhasil dihapus.' });
      }
    }

    // --- MANAJEMEN ADMIN ---

  // GET /api/admin/manajemen-admin - Daftar Admin dengan pencarian dan filter
  if (pathname === '/api/admin/manajemen-admin' && req.method === 'GET') {
    const search = String(req.query?.search || '').trim();
    const statusFilter = String(req.query?.status || '').trim();

    let baseQuery = 'SELECT u.id, u.role, u.full_name, u.status, u.created_at, a.username, a.email, a.nip, a.phone, a.unit_kerja FROM users u JOIN admins a ON a.user_id = u.id WHERE u.role = \'admin\'';

    const params = [];
    if (search) {
      baseQuery += ' AND (LOWER(u.full_name) LIKE ? OR LOWER(a.username) LIKE ? OR LOWER(a.email) LIKE ?)';
      const searchPattern = '%' + search.toLowerCase() + '%';
      params.push(searchPattern, searchPattern, searchPattern);
    }
    if (statusFilter && statusFilter !== 'all') {
      baseQuery += ' AND u.status = ?';
      params.push(statusFilter);
    }
    baseQuery += ' ORDER BY u.created_at DESC';

    const adminRows = db.prepare(baseQuery).all(...params);

    const totalAdmin = adminRows.length;
    const aktifAdmin = adminRows.filter((a) => a.status === 'Aktif').length;
    const nonAktifAdmin = totalAdmin - aktifAdmin;

    return sendJson(res, 200, {
      admins: adminRows,
      stats: {
        total: totalAdmin,
        aktif: aktifAdmin,
        nonaktif: nonAktifAdmin,
      },
      search,
      statusFilter,
    });
  }

  // POST /api/admin/manajemen-admin - Tambah Admin baru
  if (pathname === '/api/admin/manajemen-admin' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const fullName = String(body.full_name || '').trim();
    const username = String(body.username || '').trim();
    const email = String(body.email || '').trim();
    const password = String(body.password || '').trim();

    if (!fullName || !username || !email || !password) {
      return sendJson(res, 400, { error: 'Nama lengkap, username, email, dan password wajib diisi.' });
    }

    const { validatePasswordStrength } = require('./auth');
    const pwError = validatePasswordStrength(password);
    if (pwError) {
      return sendJson(res, 400, { error: pwError });
    }

    const dupUsername = db.prepare('SELECT id FROM users WHERE lower(username) = lower(?)').get(username);
    if (dupUsername) {
      return sendJson(res, 409, { error: 'Username sudah digunakan. Pilih username lain.' });
    }

    const dupEmail = db.prepare('SELECT id FROM admins WHERE lower(email) = lower(?)').get(email);
    if (dupEmail) {
      return sendJson(res, 409, { error: 'Email sudah terdaftar. Gunakan email lain.' });
    }

    const passwordHash = await hashPassword(password);

    const createdUser = withTransaction(db, () => {
      const userRow = db.prepare("INSERT INTO users (role, full_name, password_hash, status) VALUES ('admin', ?, ?, 'Aktif') RETURNING id").get(fullName, passwordHash);
      db.prepare("INSERT INTO admins (user_id, username, email, phone, unit_kerja) VALUES (?, ?, ?, ?, ?)").run(userRow.id, username, email, body.phone || '+62 812-3456-7890', body.unit_kerja || 'Administrator Sekolah');
      return getSafeUserById(db, userRow.id);
    });

    return sendJson(res, 201, { user: createdUser, message: 'Akun admin baru berhasil dibuat dan dapat digunakan untuk login.' });
  }

  // PUT /api/admin/manajemen-admin/:id - Edit Admin
  const adminMatch = pathname.match(/^\/api\/admin\/manajemen-admin\/(\d+)$/);
  if (adminMatch) {
    const adminId = Number(adminMatch[1]);

    if (currentUser.role === 'admin' && currentUser.id === adminId) {
      return sendJson(res, 403, { error: 'Anda tidak dapat menghapus atau menonaktifkan akun administrator sendiri.' });
    }

    const existingAdmin = db.prepare("SELECT u.id, u.role, u.full_name, u.status, a.username, a.email, a.user_id FROM users u JOIN admins a ON a.user_id = u.id WHERE u.id = ?").get(adminId);

    if (!existingAdmin) {
      return sendJson(res, 404, { error: 'Data admin tidak ditemukan.' });
    }

    if (req.method === 'PUT') {
      const body = await readJsonBody(req);
      const fullName = String(body.full_name || '').trim();
      const username = String(body.username || '').trim();
      const email = String(body.email || '').trim();
      const status = body.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';
      const newPassword = typeof body.password === 'string' ? body.password : '';

      if (!fullName || !username || !email) {
        return sendJson(res, 400, { error: 'Nama lengkap, username, dan email wajib diisi.' });
      }

    const dupUsername = db.prepare('SELECT id FROM users WHERE lower(username) = lower(?) AND id != ?').get(username, adminId);
    if (dupUsername) {
      return sendJson(res, 409, { error: 'Username sudah digunakan oleh admin lain.' });
    }

    const dupEmail = db.prepare('SELECT id FROM admins WHERE lower(email) = lower(?) AND id != ?').get(email, adminId);
    if (dupEmail) {
      return sendJson(res, 409, { error: 'Email sudah terdaftar oleh admin lain.' });
    }

    let passwordHash = null;
    if (newPassword.length > 0) {
      const { validatePasswordStrength } = require('./auth');
      const pwError = validatePasswordStrength(newPassword);
      if (pwError) {
        return sendJson(res, 400, { error: pwError });
      }
      passwordHash = await hashPassword(newPassword);
    }

    withTransaction(db, () => {
      db.prepare("UPDATE users SET full_name = ?, updated_at = datetime('now') WHERE id = ?").run(fullName, existingAdmin.user_id);
      db.prepare("UPDATE admins SET username = ?, email = ?, phone = COALESCE(?, phone), unit_kerja = COALESCE(?, unit_kerja) WHERE user_id = ?").run(username, email, body.phone || null, body.unit_kerja || '', existingAdmin.user_id);
      if (status !== existingAdmin.status) {
        db.prepare("UPDATE users SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, existingAdmin.user_id);
      }
    });

    const updatedUser = getSafeUserById(db, existingAdmin.user_id);
    return sendJson(res, 200, { user: updatedUser, message: 'Data admin berhasil diperbarui.' });
    }

    if (req.method === 'DELETE') {
      const totalAktif = db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'admin' AND status = 'Aktif'").get().c;
      if (totalAktif <= 1 && existingAdmin.status === 'Aktif') {
        return sendJson(res, 403, { error: 'Tidak dapat menghapus akun admin terakhir yang masih aktif. Nonaktifkan akun jika perlu.' });
      }

      withTransaction(db, () => {
        db.prepare('DELETE FROM admins WHERE user_id = ?').run(existingAdmin.user_id);
        db.prepare('DELETE FROM users WHERE id = ?').run(existingAdmin.user_id);
      });

      return sendJson(res, 200, { ok: true, message: 'Akun admin berhasil dihapus dari sistem.' });
    }
  }

  // --- KEGIATAN CRUD ---
// --- MANAJEMEN ADMIN ---
// GET /api/admin/manajemen-admin - Daftar Admin dengan pencarian dan filter
if (pathname === '/api/admin/manajemen-admin' && req.method === 'GET') {
  const search = String(req.query?.search || '').trim();
  const statusFilter = String(req.query?.status || '').trim();

  let baseQuery = `SELECT u.id, u.role, u.full_name, u.status, u.created_at,
                          a.username, a.email, a.nip, a.phone, a.unit_kerja
                   FROM users u
                   JOIN admins a ON a.user_id = u.id
                   WHERE u.role = 'admin'`;

  const params = [];
  if (search) {
    baseQuery += ` AND (LOWER(u.full_name) LIKE ? OR LOWER(a.username) LIKE ? OR LOWER(a.email) LIKE ?)`;
    const searchPattern = `%${search.toLowerCase()}%`;
    params.push(searchPattern, searchPattern, searchPattern);
  }
  if (statusFilter && statusFilter !== 'all') {
    baseQuery += ` AND u.status = ?`;
    params.push(statusFilter);
  }
  baseQuery += ` ORDER BY u.created_at DESC`;

  const adminRows = db.prepare(baseQuery).all(...params);

  // Hitung statistik
  const totalAdmin = adminRows.length;
  const aktifAdmin = adminRows.filter((a) => a.status === 'Aktif').length;
  const nonAktifAdmin = totalAdmin - aktifAdmin;

  return sendJson(res, 200, {
    admins: adminRows,
    stats: {
      total: totalAdmin,
      aktif: aktifAdmin,
      nonaktif: nonAktifAdmin,
    },
    search,
    statusFilter,
  });
}

// --- KEGIATAN CRUD ---
if (pathname === '/api/admin/kegiatans' && req.method === 'GET') {
      const kegiatans = db.prepare('SELECT * FROM kegiatans ORDER BY id DESC').all();
      const akanDatang = kegiatans.filter((k) => k.status === 'Akan Datang').length;
      const berlangsung = kegiatans.filter((k) => k.status === 'Sedang Berlangsung').length;
      const selesai = kegiatans.filter((k) => k.status === 'Selesai').length;
      return sendJson(res, 200, {
        kegiatans,
        stats: { total: kegiatans.length, akan_datang: akanDatang, berlangsung, selesai },
      });
    }

    if (pathname === '/api/admin/kegiatans' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const judul = String(body.judul || '').trim();
      const jenis = String(body.jenis || 'Kegiatan Sekolah').trim() || 'Kegiatan Sekolah';
      const status = ['Akan Datang', 'Sedang Berlangsung', 'Selesai'].includes(body.status)
        ? body.status
        : 'Akan Datang';
      const tanggalMulai = String(body.tanggal_mulai || '').trim();
      const tanggalSelesai = String(body.tanggal_selesai || tanggalMulai).trim() || tanggalMulai;
      const waktuMulai = String(body.waktu_mulai || '08:00').trim();
      const waktuSelesai = String(body.waktu_selesai || '15:00').trim();
      const lokasi = String(body.lokasi || '').trim();
      const targetPeserta = String(body.target_peserta || 'Seluruh Warga Sekolah').trim() || 'Seluruh Warga Sekolah';
      const penyelenggara = String(body.penyelenggara || 'Panitia Sekolah').trim() || 'Panitia Sekolah';
      const deskripsi = String(body.deskripsi || '').trim();

      if (!judul || !tanggalMulai || !lokasi) {
        return sendJson(res, 400, { error: 'Nama kegiatan, tanggal mulai, dan lokasi wajib diisi.' });
      }
      if (!isValidDateString(tanggalMulai) || !isValidDateString(tanggalSelesai)) {
        return sendJson(res, 400, { error: 'Format tanggal kegiatan tidak valid (gunakan YYYY-MM-DD).' });
      }
      if (tanggalSelesai < tanggalMulai) {
        return sendJson(res, 400, { error: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.' });
      }
      if (!isValidTimeString(waktuMulai) || !isValidTimeString(waktuSelesai)) {
        return sendJson(res, 400, { error: 'Format waktu mulai dan waktu selesai harus HH:MM.' });
      }
      if (tanggalSelesai === tanggalMulai && waktuMulai >= waktuSelesai) {
        return sendJson(res, 400, { error: 'Waktu selesai harus lebih besar dari waktu mulai.' });
      }

      const dup = db
        .prepare('SELECT id FROM kegiatans WHERE lower(judul) = lower(?) AND tanggal_mulai = ?')
        .get(judul, tanggalMulai);
      if (dup) {
        return sendJson(res, 409, { error: `Kegiatan "${judul}" pada tanggal ${tanggalMulai} sudah terdaftar.` });
      }

      const row = db
        .prepare(
          `INSERT INTO kegiatans (judul, jenis, status, tanggal_mulai, tanggal_selesai, waktu_mulai, waktu_selesai, lokasi, target_peserta, penyelenggara, deskripsi)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           RETURNING *`
        )
        .get(judul, jenis, status, tanggalMulai, tanggalSelesai, waktuMulai, waktuSelesai, lokasi, targetPeserta, penyelenggara, deskripsi);

      return sendJson(res, 201, { kegiatan: row });
    }

    const kegiatanMatch = pathname.match(/^\/api\/admin\/kegiatans\/(\d+)$/);
    if (kegiatanMatch) {
      const id = Number(kegiatanMatch[1]);
      const existing = db.prepare('SELECT * FROM kegiatans WHERE id = ?').get(id);
      if (!existing) {
        return sendJson(res, 404, { error: 'Data kegiatan tidak ditemukan.' });
      }

      if (req.method === 'PUT') {
        const body = await readJsonBody(req);
        const judul = String(body.judul || '').trim();
        const jenis = String(body.jenis || existing.jenis).trim();
        const status = ['Akan Datang', 'Sedang Berlangsung', 'Selesai'].includes(body.status)
          ? body.status
          : existing.status;
        const tanggalMulai = String(body.tanggal_mulai || existing.tanggal_mulai).trim();
        const tanggalSelesai = String(body.tanggal_selesai || tanggalMulai).trim() || tanggalMulai;
        const waktuMulai = String(body.waktu_mulai || existing.waktu_mulai).trim();
        const waktuSelesai = String(body.waktu_selesai || existing.waktu_selesai).trim();
        const lokasi = String(body.lokasi || '').trim();
        const targetPeserta = String(body.target_peserta || existing.target_peserta).trim() || 'Seluruh Warga Sekolah';
        const penyelenggara = String(body.penyelenggara || existing.penyelenggara).trim() || 'Panitia Sekolah';
        const deskripsi = body.deskripsi != null ? String(body.deskripsi).trim() : existing.deskripsi;

        if (!judul || !tanggalMulai || !lokasi) {
          return sendJson(res, 400, { error: 'Nama kegiatan, tanggal mulai, dan lokasi wajib diisi.' });
        }
        if (!isValidDateString(tanggalMulai) || !isValidDateString(tanggalSelesai)) {
          return sendJson(res, 400, { error: 'Format tanggal kegiatan tidak valid (gunakan YYYY-MM-DD).' });
        }
        if (tanggalSelesai < tanggalMulai) {
          return sendJson(res, 400, { error: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.' });
        }
        if (!isValidTimeString(waktuMulai) || !isValidTimeString(waktuSelesai)) {
          return sendJson(res, 400, { error: 'Format waktu mulai dan waktu selesai harus HH:MM.' });
        }
        if (tanggalSelesai === tanggalMulai && waktuMulai >= waktuSelesai) {
          return sendJson(res, 400, { error: 'Waktu selesai harus lebih besar dari waktu mulai.' });
        }

        const dup = db
          .prepare('SELECT id FROM kegiatans WHERE lower(judul) = lower(?) AND tanggal_mulai = ? AND id != ?')
          .get(judul, tanggalMulai, id);
        if (dup) {
          return sendJson(res, 409, { error: `Kegiatan "${judul}" pada tanggal ${tanggalMulai} sudah terdaftar.` });
        }

        const row = db
          .prepare(
            `UPDATE kegiatans
             SET judul = ?, jenis = ?, status = ?, tanggal_mulai = ?, tanggal_selesai = ?,
                 waktu_mulai = ?, waktu_selesai = ?, lokasi = ?, target_peserta = ?,
                 penyelenggara = ?, deskripsi = ?, updated_at = datetime('now')
             WHERE id = ?
             RETURNING *`
          )
          .get(judul, jenis, status, tanggalMulai, tanggalSelesai, waktuMulai, waktuSelesai, lokasi, targetPeserta, penyelenggara, deskripsi, id);

        return sendJson(res, 200, { kegiatan: row });
      }

      if (req.method === 'DELETE') {
        db.prepare('DELETE FROM kegiatans WHERE id = ?').run(id);
        return sendJson(res, 200, { ok: true });
      }
    }

    // --- ADMIN TUGAS MANAGEMENT (PENGAWASAN AKADEMIK) ---
    if (pathname === '/api/admin/tugas' && req.method === 'GET') {
      const tugasList = db
        .prepare(
          `SELECT t.*, COALESCE(sc.total_siswa, 0) AS total_siswa, COALESCE(sb.total_tuntas, 0) AS total_tuntas
           FROM tugas t
           LEFT JOIN (
             SELECT s.kelas AS kelas_nama, COUNT(*) AS total_siswa
             FROM siswas s JOIN users u ON u.id = s.user_id
             WHERE u.status = 'Aktif'
             GROUP BY s.kelas
           ) sc ON lower(sc.kelas_nama) = lower(t.kelas_nama)
           LEFT JOIN (
             SELECT tugas_id, COUNT(*) AS total_tuntas
             FROM tugas_submissions WHERE status = 'Tuntas'
             GROUP BY tugas_id
           ) sb ON sb.tugas_id = t.id
           ORDER BY t.id DESC`
        )
        .all();
      return sendJson(res, 200, {
        tugas: tugasList,
        stats: {
          total: tugasList.length,
          aktif: tugasList.filter((t) => t.status === 'Aktif' || t.status === 'Mendekati Deadline').length,
          selesai: tugasList.filter((t) => t.status === 'Selesai').length,
          draft: tugasList.filter((t) => t.status === 'Draft').length,
        },
      });
    }

    const adminTugasMatch = pathname.match(/^\/api\/admin\/tugas\/(\d+)$/);
    if (adminTugasMatch && req.method === 'DELETE') {
      const tugasId = Number(adminTugasMatch[1]);
      const existing = db.prepare('SELECT * FROM tugas WHERE id = ?').get(tugasId);
      if (!existing) {
        return sendJson(res, 404, { error: 'Data tugas tidak ditemukan.' });
      }
      withTransaction(db, () => {
        db.prepare('DELETE FROM tugas_submissions WHERE tugas_id = ?').run(tugasId);
        db.prepare('DELETE FROM tugas WHERE id = ?').run(tugasId);
      });
      return sendJson(res, 200, { ok: true, message: 'Data tugas berhasil dihapus.' });
    }

    return null;
  }

  // ====================== GURU ACADEMIC ROUTES ======================
  if (pathname.startsWith('/api/guru/')) {
    if (currentUser.role !== 'guru') {
      return sendJson(res, 403, { error: 'Akses ditolak. Halaman ini khusus Guru.' });
    }

    const guruId = currentUser.guru_id;

    const getGuruJadwals = () =>
      db
        .prepare(
          `SELECT * FROM jadwals
           WHERE guru_id = ? OR (guru_id IS NULL AND lower(guru_nama) = lower(?))
           ORDER BY id DESC`
        )
        .all(guruId, currentUser.full_name || '');

    const getGuruTugas = () => {
      const rows = db
        .prepare(
          `SELECT * FROM tugas
           WHERE guru_id = ? OR created_by_user_id = ?
           ORDER BY id DESC`
        )
        .all(guruId, currentUser.id);
      return rows.map((t) => {
        const studentCount = db
          .prepare('SELECT COUNT(*) AS c FROM siswas s JOIN users u ON u.id = s.user_id WHERE lower(s.kelas) = lower(?) AND u.status = \'Aktif\'')
          .get(t.kelas_nama).c;
        const doneCount = db
          .prepare("SELECT COUNT(*) AS c FROM tugas_submissions WHERE tugas_id = ? AND status = 'Tuntas'")
          .get(t.id).c;
        return { ...t, total_siswa: studentCount, total_tuntas: doneCount };
      });
    };

    const getGuruUlangans = () =>
      db
        .prepare(
          `SELECT * FROM ujians
           WHERE guru_id = ? OR created_by_user_id = ?
           ORDER BY id DESC`
        )
        .all(guruId, currentUser.id);

    if (pathname === '/api/guru/dashboard' && req.method === 'GET') {
      const jadwals = getGuruJadwals();
      const tugasList = getGuruTugas();
      const ulangans = getGuruUlangans();
      const kegiatans = db.prepare('SELECT * FROM kegiatans ORDER BY id DESC').all();

      const totalJp = jadwals.reduce((s, j) => s + Number(j.jp || 0), 0);
      const pendingEvalCount = tugasList.reduce(
        (s, t) => s + Math.max(0, Number(t.total_siswa || 0) - Number(t.total_tuntas || 0)),
        0
      );

      return sendJson(res, 200, {
        stats: {
          jadwalCount: jadwals.length,
          totalJp,
          tugasAktif: tugasList.filter((t) => t.status !== 'Selesai' && t.status !== 'Draft').length,
          tugasTotal: tugasList.length,
          perluDiperiksa: pendingEvalCount,
          ulanganCount: ulangans.length,
          nearestUlangan: ulangans[0] || null,
        },
        jadwals: jadwals.slice(0, 4),
        tugas: tugasList.slice(0, 4),
        ulangans: ulangans.slice(0, 4),
        kegiatans: kegiatans.slice(0, 4),
      });
    }

    if (pathname === '/api/guru/jadwals' && req.method === 'GET') {
      const jadwals = getGuruJadwals();
      const totalJp = jadwals.reduce((s, j) => s + Number(j.jp || 0), 0);
      const hariCount = new Set(jadwals.map((j) => j.hari)).size;
      return sendJson(res, 200, {
        jadwals,
        stats: { total: jadwals.length, totalJp, hariCount },
      });
    }

    if (pathname === '/api/guru/kegiatans' && req.method === 'GET') {
      const kegiatans = db.prepare('SELECT * FROM kegiatans ORDER BY id DESC').all();
      const akanDatang = kegiatans.filter((k) => k.status === 'Akan Datang').length;
      const berlangsung = kegiatans.filter((k) => k.status === 'Sedang Berlangsung').length;
      const selesai = kegiatans.filter((k) => k.status === 'Selesai').length;
      return sendJson(res, 200, {
        kegiatans,
        stats: { total: kegiatans.length, akan_datang: akanDatang, berlangsung, selesai },
      });
    }

    if (pathname === '/api/guru/tugas' && req.method === 'GET') {
      const tugasList = getGuruTugas();
      const options = getAdminDropdownOptions(db);
      return sendJson(res, 200, {
        tugas: tugasList,
        stats: {
          total: tugasList.length,
          berlangsung: tugasList.filter((t) => t.status === 'Aktif' || t.status === 'Mendekati Deadline').length,
          selesai: tugasList.filter((t) => t.status === 'Selesai').length,
        },
        options: { mapels: options.mapels, kelas: options.kelas },
      });
    }

    if (pathname === '/api/guru/tugas' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const judul = String(body.judul || '').trim();
      const kelasNama = String(body.kelas_nama || '').trim();
      const deskripsi = String(body.deskripsi || '').trim();
      const deadline = String(body.deadline || '').trim();
      const status = ['Aktif', 'Mendekati Deadline', 'Selesai', 'Draft'].includes(body.status)
        ? body.status
        : 'Aktif';
      const mapel = resolveMapelFields(db, body);

      if (!judul || !mapel.mapel_nama || !kelasNama || !deadline) {
        return sendJson(res, 400, { error: 'Judul tugas, mata pelajaran, kelas, dan deadline wajib diisi.' });
      }

      const row = db
        .prepare(
          `INSERT INTO tugas (judul, mapel_id, mapel_kode, mapel_nama, kelas_nama, guru_id, guru_nama, deskripsi, deadline, status, created_by_user_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           RETURNING *`
        )
        .get(
          judul,
          mapel.mapel_id,
          mapel.mapel_kode,
          mapel.mapel_nama,
          kelasNama,
          guruId,
          currentUser.full_name,
          deskripsi,
          deadline,
          status,
          currentUser.id
        );

      return sendJson(res, 201, { tugas: { ...row, total_siswa: 0, total_tuntas: 0 } });
    }

    const tugasSubMatch = pathname.match(/^\/api\/guru\/tugas\/(\d+)\/submissions$/);
    if (tugasSubMatch && req.method === 'GET') {
      const tugasId = Number(tugasSubMatch[1]);
      const task = db.prepare('SELECT * FROM tugas WHERE id = ?').get(tugasId);
      if (!task) return sendJson(res, 404, { error: 'Tugas tidak ditemukan.' });
      if (task.guru_id !== guruId && task.created_by_user_id !== currentUser.id) {
        return sendJson(res, 403, { error: 'Anda tidak memiliki akses ke tugas ini.' });
      }
      const students = db
        .prepare(
          `SELECT s.id AS siswa_id, u.full_name, s.nisn, s.nis,
                  COALESCE(sub.status, 'Belum Tuntas') AS status
           FROM siswas s
           JOIN users u ON u.id = s.user_id
           LEFT JOIN tugas_submissions sub ON sub.tugas_id = ? AND sub.siswa_id = s.id
           WHERE lower(s.kelas) = lower(?) AND u.status = 'Aktif'
           ORDER BY u.full_name ASC`
        )
        .all(tugasId, task.kelas_nama);
      return sendJson(res, 200, { tugas: task, students });
    }

    const tugasSubPutMatch = pathname.match(/^\/api\/guru\/tugas\/(\d+)\/submissions\/(\d+)$/);
    if (tugasSubPutMatch && req.method === 'PUT') {
      const tugasId = Number(tugasSubPutMatch[1]);
      const siswaId = Number(tugasSubPutMatch[2]);
      const task = db.prepare('SELECT * FROM tugas WHERE id = ?').get(tugasId);
      if (!task) return sendJson(res, 404, { error: 'Tugas tidak ditemukan.' });
      if (task.guru_id !== guruId && task.created_by_user_id !== currentUser.id) {
        return sendJson(res, 403, { error: 'Anda tidak memiliki akses ke tugas ini.' });
      }
      const body = await readJsonBody(req);
      const status = body.status === 'Tuntas' ? 'Tuntas' : 'Belum Tuntas';
      db.prepare(
        `INSERT INTO tugas_submissions (tugas_id, siswa_id, status, updated_at)
         VALUES (?, ?, ?, datetime('now'))
         ON CONFLICT(tugas_id, siswa_id) DO UPDATE SET status = excluded.status, updated_at = datetime('now')`
      ).run(tugasId, siswaId, status);
      return sendJson(res, 200, { ok: true, status });
    }

    const tugasMatch = pathname.match(/^\/api\/guru\/tugas\/(\d+)$/);
    if (tugasMatch) {
      const id = Number(tugasMatch[1]);
      const existing = db.prepare('SELECT * FROM tugas WHERE id = ?').get(id);
      if (!existing) {
        return sendJson(res, 404, { error: 'Data tugas tidak ditemukan.' });
      }
      if (existing.guru_id !== guruId && existing.created_by_user_id !== currentUser.id) {
        return sendJson(res, 403, { error: 'Anda tidak memiliki akses untuk mengubah tugas ini.' });
      }

      if (req.method === 'PUT') {
        const body = await readJsonBody(req);
        const judul = String(body.judul || '').trim();
        const kelasNama = String(body.kelas_nama || existing.kelas_nama).trim();
        const deskripsi = body.deskripsi != null ? String(body.deskripsi).trim() : existing.deskripsi;
        const deadline = String(body.deadline || existing.deadline).trim();
        const status = ['Aktif', 'Mendekati Deadline', 'Selesai', 'Draft'].includes(body.status)
          ? body.status
          : existing.status;
        const mapel = resolveMapelFields(db, body, existing);

        if (!judul || !mapel.mapel_nama || !kelasNama || !deadline) {
          return sendJson(res, 400, { error: 'Judul tugas, mata pelajaran, kelas, dan deadline wajib diisi.' });
        }

        const row = db
          .prepare(
            `UPDATE tugas
             SET judul = ?, mapel_id = ?, mapel_kode = ?, mapel_nama = ?,
                 kelas_nama = ?, deskripsi = ?, deadline = ?, status = ?, updated_at = datetime('now')
             WHERE id = ?
             RETURNING *`
          )
          .get(judul, mapel.mapel_id, mapel.mapel_kode, mapel.mapel_nama, kelasNama, deskripsi, deadline, status, id);
        return sendJson(res, 200, { tugas: row });
      }

      if (req.method === 'DELETE') {
        withTransaction(db, () => {
          db.prepare('DELETE FROM tugas_submissions WHERE tugas_id = ?').run(id);
          db.prepare('DELETE FROM tugas WHERE id = ?').run(id);
        });
        return sendJson(res, 200, { ok: true, message: 'Data tugas berhasil dihapus.' });
      }
    }

    // --- GURU ULANGAN HARIAN CRUD ---
    if (pathname === '/api/guru/ulangans' && req.method === 'GET') {
      const ulangans = getGuruUlangans();
      const options = getAdminDropdownOptions(db);
      return sendJson(res, 200, {
        ulangans,
        stats: {
          total: ulangans.length,
          terjadwal: ulangans.filter((u) => u.status === 'Terjadwal' || u.status === 'Sedang Berlangsung' || u.status === 'Berlangsung').length,
          selesai: ulangans.filter((u) => u.status === 'Selesai').length,
        },
        options: { mapels: options.mapels, kelas: options.kelas },
      });
    }

    if (pathname === '/api/guru/ulangans' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const nama = String(body.nama || '').trim();
      const tanggal = String(body.tanggal || '').trim();
      const jamMulai = String(body.jam_mulai || '').trim();
      const jamSelesai = String(body.jam_selesai || '').trim();
      const ruang = String(body.ruang || '').trim();
      const status = ['Terjadwal', 'Berlangsung', 'Sedang Berlangsung', 'Selesai'].includes(body.status)
        ? body.status
        : 'Terjadwal';
      const deskripsi = String(body.deskripsi || '').trim();

      if (!nama || !tanggal || !jamMulai || !jamSelesai) {
        return sendJson(res, 400, { error: 'Nama ulangan, mata pelajaran, kelas, tanggal, dan jam wajib diisi.' });
      }
      if (!isValidDateString(tanggal)) {
        return sendJson(res, 400, { error: 'Format tanggal ulangan tidak valid (gunakan YYYY-MM-DD).' });
      }
      if (!isValidTimeString(jamMulai) || !isValidTimeString(jamSelesai)) {
        return sendJson(res, 400, { error: 'Format jam mulai dan jam selesai harus HH:MM.' });
      }
      if (jamMulai >= jamSelesai) {
        return sendJson(res, 400, { error: 'Jam selesai harus lebih besar dari jam mulai.' });
      }

      const mapel = resolveMapelFields(db, body, {}, { strict: true });
      if (mapel.error) {
        return sendJson(res, 400, { error: mapel.error });
      }
      const kelasRes = resolveUjianKelasFields(db, body);
      if (kelasRes.error) {
        return sendJson(res, 400, { error: kelasRes.error });
      }

      const conflict = checkUjianConflict(db, {
        tanggal,
        jamMulai,
        jamSelesai,
        kelasTokens: kelasRes.tokens,
        guruId,
        guruNama: currentUser.full_name,
        ruang,
      });
      if (conflict) {
        return sendJson(res, 409, { error: conflict });
      }

      const row = db
        .prepare(
          `INSERT INTO ujians (nama, jenis, mapel_id, mapel_kode, mapel_nama, kelas_id, kelas_nama, tanggal, jam_mulai, jam_selesai, ruang, guru_id, pengawas, status, deskripsi, created_by_user_id)
           VALUES (?, 'Ulangan Harian', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           RETURNING *`
        )
        .get(
          nama,
          mapel.mapel_id,
          mapel.mapel_kode,
          mapel.mapel_nama,
          kelasRes.kelas_id,
          kelasRes.kelas_nama,
          tanggal,
          jamMulai,
          jamSelesai,
          ruang,
          guruId,
          currentUser.full_name,
          status,
          deskripsi,
          currentUser.id
        );

      return sendJson(res, 201, { ulangan: row });
    }

    const ulanganMatch = pathname.match(/^\/api\/guru\/ulangans\/(\d+)$/);
    if (ulanganMatch) {
      const id = Number(ulanganMatch[1]);
      const existing = db.prepare('SELECT * FROM ujians WHERE id = ?').get(id);
      if (!existing) {
        return sendJson(res, 404, { error: 'Data ulangan tidak ditemukan.' });
      }
      if (existing.guru_id !== guruId && existing.created_by_user_id !== currentUser.id) {
        return sendJson(res, 403, { error: 'Anda tidak memiliki akses untuk mengubah ulangan ini.' });
      }

      if (req.method === 'PUT') {
        const body = await readJsonBody(req);
        const nama = String(body.nama || '').trim();
        const tanggal = String(body.tanggal || existing.tanggal).trim();
        const jamMulai = String(body.jam_mulai || existing.jam_mulai).trim();
        const jamSelesai = String(body.jam_selesai || existing.jam_selesai).trim();
        const ruang = body.ruang != null ? String(body.ruang).trim() : existing.ruang;
        const status = ['Terjadwal', 'Berlangsung', 'Sedang Berlangsung', 'Selesai'].includes(body.status)
          ? body.status
          : existing.status;
        const deskripsi = body.deskripsi != null ? String(body.deskripsi).trim() : existing.deskripsi;

        if (!nama || !tanggal || !jamMulai || !jamSelesai) {
          return sendJson(res, 400, { error: 'Lengkapi seluruh kolom wajib ulangan.' });
        }
        if (!isValidDateString(tanggal)) {
          return sendJson(res, 400, { error: 'Format tanggal ulangan tidak valid (gunakan YYYY-MM-DD).' });
        }
        if (!isValidTimeString(jamMulai) || !isValidTimeString(jamSelesai)) {
          return sendJson(res, 400, { error: 'Format jam mulai dan jam selesai harus HH:MM.' });
        }
        if (jamMulai >= jamSelesai) {
          return sendJson(res, 400, { error: 'Jam selesai harus lebih besar dari jam mulai.' });
        }

        const mapel = resolveMapelFields(db, body, existing, { strict: true });
        if (mapel.error) {
          return sendJson(res, 400, { error: mapel.error });
        }
        const kelasRes = resolveUjianKelasFields(db, body, existing);
        if (kelasRes.error) {
          return sendJson(res, 400, { error: kelasRes.error });
        }

        const conflict = checkUjianConflict(db, {
          tanggal,
          jamMulai,
          jamSelesai,
          kelasTokens: kelasRes.tokens,
          guruId: existing.guru_id || guruId,
          guruNama: existing.pengawas || currentUser.full_name,
          ruang,
          excludeId: id,
        });
        if (conflict) {
          return sendJson(res, 409, { error: conflict });
        }

        const row = db
          .prepare(
            `UPDATE ujians
             SET nama = ?, mapel_id = ?, mapel_kode = ?, mapel_nama = ?,
                 kelas_id = ?, kelas_nama = ?, tanggal = ?, jam_mulai = ?, jam_selesai = ?,
                 ruang = ?, status = ?, deskripsi = ?, updated_at = datetime('now')
             WHERE id = ?
             RETURNING *`
          )
          .get(
            nama,
            mapel.mapel_id,
            mapel.mapel_kode,
            mapel.mapel_nama,
            kelasRes.kelas_id,
            kelasRes.kelas_nama,
            tanggal,
            jamMulai,
            jamSelesai,
            ruang,
            status,
            deskripsi,
            id
          );

        return sendJson(res, 200, { ulangan: row });
      }

      if (req.method === 'DELETE') {
        withTransaction(db, () => {
          db.prepare('DELETE FROM ujians WHERE id = ?').run(id);
        });
        return sendJson(res, 200, { ok: true, message: 'Data ulangan berhasil dihapus.' });
      }
    }

    return null;
  }

  // ====================== SISWA ACADEMIC ROUTES ======================
  if (pathname.startsWith('/api/siswa/')) {
    if (currentUser.role !== 'siswa') {
      return sendJson(res, 403, { error: 'Akses ditolak. Halaman ini khusus Siswa.' });
    }

    const siswaKelas = currentUser.kelas || '';
    const siswaId = currentUser.siswa_id;

    const getSiswaJadwals = () =>
      db
        .prepare('SELECT * FROM jadwals WHERE lower(kelas_nama) = lower(?) ORDER BY id ASC')
        .all(siswaKelas);

    const getSiswaTugas = () => {
      const rows = db
        .prepare("SELECT * FROM tugas WHERE status != 'Draft' ORDER BY id DESC")
        .all()
        .filter((t) => kelasMatches(t.kelas_nama, siswaKelas));
      return rows.map((t) => {
        const sub = siswaId
          ? db.prepare('SELECT status FROM tugas_submissions WHERE tugas_id = ? AND siswa_id = ?').get(t.id, siswaId)
          : null;
        return {
          ...t,
          submission_status: sub ? sub.status : t.status === 'Selesai' ? 'Tuntas' : 'Belum Tuntas',
        };
      });
    };

    const getSiswaUjians = () =>
      db
        .prepare(
          `SELECT u.*,
                  m.nama AS mapel_nama,
                  m.kode AS mapel_kode,
                  COALESCE(guruUser.full_name, u.pengawas, '-') AS guru_nama
           FROM ujians u
           LEFT JOIN mata_pelajaran m ON m.id = u.mapel_id
           LEFT JOIN gurus g ON g.id = u.guru_id
           LEFT JOIN users guruUser ON guruUser.id = g.user_id
           ORDER BY u.tanggal ASC, u.jam_mulai ASC`
        )
        .all()
        .filter((u) => kelasMatches(u.kelas_nama, siswaKelas));

    if (pathname === '/api/siswa/dashboard' && req.method === 'GET') {
      const jadwals = getSiswaJadwals();
      const tugasList = getSiswaTugas();
      const ujians = getSiswaUjians();
      const kegiatans = db.prepare('SELECT * FROM kegiatans ORDER BY id DESC').all();

      const totalJp = jadwals.reduce((s, j) => s + Number(j.jp || 0), 0);
      const belumTuntas = tugasList.filter((t) => t.submission_status !== 'Tuntas').length;

      return sendJson(res, 200, {
        stats: {
          jadwalCount: jadwals.length,
          totalJp,
          tugasBelumSelesai: belumTuntas,
          ujianCount: ujians.length,
          kegiatanCount: kegiatans.length,
        },
        jadwals: jadwals.slice(0, 4),
        tugas: tugasList.slice(0, 4),
        ujians: ujians.slice(0, 4),
        kegiatans: kegiatans.slice(0, 4),
      });
    }

    if (pathname === '/api/siswa/jadwals' && req.method === 'GET') {
      return sendJson(res, 200, { jadwals: getSiswaJadwals() });
    }

    if (pathname === '/api/siswa/tugas' && req.method === 'GET') {
      return sendJson(res, 200, { tugas: getSiswaTugas() });
    }

    if (pathname === '/api/siswa/ujians' && req.method === 'GET') {
      return sendJson(res, 200, { ujians: getSiswaUjians() });
    }

    if (pathname === '/api/siswa/kegiatans' && req.method === 'GET') {
      const kegiatans = db.prepare('SELECT * FROM kegiatans ORDER BY id DESC').all();
      const akanDatang = kegiatans.filter((k) => k.status === 'Akan Datang').length;
      const berlangsung = kegiatans.filter((k) => k.status === 'Sedang Berlangsung').length;
      const selesai = kegiatans.filter((k) => k.status === 'Selesai').length;
      return sendJson(res, 200, {
        kegiatans,
        stats: { total: kegiatans.length, akan_datang: akanDatang, berlangsung, selesai },
      });
    }

    return null;
  }

  return null;
}

module.exports = {
  handleAcademicApi,
};
