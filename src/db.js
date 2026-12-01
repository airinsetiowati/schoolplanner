'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DEFAULT_DB_PATH = path.join(__dirname, '..', 'data', 'schoolplanner.db');

/**
 * Open SQLite database and ensure required schema exists.
 */
function createDatabase(dbPath = process.env.DB_PATH || DEFAULT_DB_PATH) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  ensureSchema(db);
  return db;
}

/**
 * Create tables and indexes idempotently without disturbing existing records.
 */
function ensureSchema(db) {
  db.exec(
    'CREATE TABLE IF NOT EXISTS users (' +
      'id INTEGER PRIMARY KEY AUTOINCREMENT,' +
      'role TEXT NOT NULL CHECK(role IN (\'admin\', \'guru\', \'siswa\')), ' +
      'full_name TEXT NOT NULL, ' +
      'password_hash TEXT NOT NULL, ' +
      'status TEXT NOT NULL DEFAULT \'Aktif\' CHECK(status IN (\'Aktif\', \'Nonaktif\')), ' +
      'last_login_at TEXT, ' +
      'password_updated_at TEXT NOT NULL DEFAULT (datetime(\'now\')), ' +
      'created_at TEXT NOT NULL DEFAULT (datetime(\'now\')), ' +
      'updated_at TEXT NOT NULL DEFAULT (datetime(\'now\'))' +
    ');'
  );
  db.exec(
    'CREATE TABLE IF NOT EXISTS admins (' +
      'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
      'user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE, ' +
      'nip TEXT NOT NULL UNIQUE, ' +
      'username TEXT NOT NULL UNIQUE COLLATE NOCASE, ' +
      'email TEXT UNIQUE COLLATE NOCASE, ' +
      'phone TEXT DEFAULT \'+62 812-3456-7890\', ' +
      'unit_kerja TEXT DEFAULT \'SMK Unggulan Terpadu - SchoolPlanner\'' +
    ');'
  );
  db.exec(
    'CREATE TABLE IF NOT EXISTS gurus (' +
      'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
      'user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE, ' +
      'nuptk TEXT NOT NULL UNIQUE, ' +
      'email TEXT NOT NULL UNIQUE COLLATE NOCASE, ' +
      'username TEXT COLLATE NOCASE, ' +
      'mata_pelajaran TEXT NOT NULL DEFAULT \'Umum\', ' +
      'jabatan TEXT NOT NULL DEFAULT \'Guru Mata Pelajaran\', ' +
      'beban_ajar TEXT NOT NULL DEFAULT \'24 JP / Minggu\'' +
    ');'
  );
  db.exec(
    'CREATE TABLE IF NOT EXISTS siswas (' +
      'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
      'user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE, ' +
      'nisn TEXT NOT NULL UNIQUE, ' +
      'nis TEXT NOT NULL UNIQUE, ' +
      'kelas TEXT NOT NULL, ' +
      'jurusan TEXT NOT NULL, ' +
      'email TEXT COLLATE NOCASE, ' +
      'username TEXT COLLATE NOCASE, ' +
      'phone TEXT DEFAULT \'\'' +
    ');'
  );
  db.exec(
    'CREATE TABLE IF NOT EXISTS sessions (' +
      'token_hash TEXT PRIMARY KEY, ' +
      'user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, ' +
      'expires_at INTEGER NOT NULL, ' +
      'remember_me INTEGER NOT NULL DEFAULT 0, ' +
      'user_agent TEXT DEFAULT \'\', ' +
      'created_at TEXT NOT NULL DEFAULT (datetime(\'now\'))' +
    ');'
  );
  db.exec(
    'CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);'
  );
  db.exec(
    'CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);'
  );
  db.exec(
    'CREATE TABLE IF NOT EXISTS jurusans (' +
      'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
      'kode TEXT NOT NULL UNIQUE COLLATE NOCASE, ' +
      'nama TEXT NOT NULL, ' +
      'rumpun TEXT NOT NULL DEFAULT \'TIK\', ' +
      'deskripsi TEXT NOT NULL DEFAULT \'\', ' +
      'status TEXT NOT NULL DEFAULT \'Aktif\' CHECK(status IN (\'Aktif\', \'Nonaktif\')), ' +
      'created_at TEXT NOT NULL DEFAULT (datetime(\'now\')), ' +
      'updated_at TEXT NOT NULL DEFAULT (datetime(\'now\'))' +
    ');'
  );
  db.exec(
    'CREATE TABLE IF NOT EXISTS kelas (' +
      'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
      'nama TEXT NOT NULL UNIQUE COLLATE NOCASE, ' +
      'tingkat TEXT NOT NULL CHECK(tingkat IN (\'X\', \'XI\', \'XII\')), ' +
      'jurusan_id INTEGER REFERENCES jurusans(id) ON DELETE SET NULL, ' +
      'jurusan_kode TEXT NOT NULL DEFAULT \'\', ' +
      'jurusan_nama TEXT NOT NULL DEFAULT \'\', ' +
      'wali_guru_id INTEGER REFERENCES gurus(id) ON DELETE SET NULL, ' +
      'wali_nama TEXT NOT NULL DEFAULT \'\', ' +
      'ruang TEXT NOT NULL DEFAULT \'\', ' +
      'kapasitas INTEGER NOT NULL DEFAULT 36, ' +
      'status TEXT NOT NULL DEFAULT \'Aktif\' CHECK(status IN (\'Aktif\', \'Nonaktif\')), ' +
      'created_at TEXT NOT NULL DEFAULT (datetime(\'now\')), ' +
      'updated_at TEXT NOT NULL DEFAULT (datetime(\'now\'))' +
    ');'
  );
  db.exec(
    'CREATE TABLE IF NOT EXISTS mata_pelajaran (' +
      'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
      'kode TEXT NOT NULL UNIQUE COLLATE NOCASE, ' +
      'nama TEXT NOT NULL, ' +
      'kategori TEXT NOT NULL DEFAULT \'Wajib Umum\', ' +
      'guru_id INTEGER REFERENCES gurus(id) ON DELETE SET NULL, ' +
      'guru_nama TEXT NOT NULL DEFAULT \'\', ' +
      'jp_per_minggu INTEGER NOT NULL DEFAULT 4, ' +
      'kelas_list TEXT NOT NULL DEFAULT \'\', ' +
      'deskripsi TEXT NOT NULL DEFAULT \'\', ' +
      'status TEXT NOT NULL DEFAULT \'Aktif\' CHECK(status IN (\'Aktif\', \'Nonaktif\')), ' +
      'created_at TEXT NOT NULL DEFAULT (datetime(\'now\')), ' +
      'updated_at TEXT NOT NULL DEFAULT (datetime(\'now\'))' +
    ');'
  );
  db.exec(
    'CREATE TABLE IF NOT EXISTS jadwals (' +
      'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
      'hari TEXT NOT NULL CHECK(hari IN (\'Senin\', \'Selasa\', \'Rabu\', \'Kamis\', \'Jumat\', \'Sabtu\')), ' +
      'jam_mulai TEXT NOT NULL, ' +
      'jam_selesai TEXT NOT NULL, ' +
      'jp INTEGER NOT NULL DEFAULT 2, ' +
      'mapel_id INTEGER REFERENCES mata_pelajaran(id) ON DELETE SET NULL, ' +
      'mapel_kode TEXT NOT NULL DEFAULT \'\', ' +
      'mapel_nama TEXT NOT NULL, ' +
      'kelas_id INTEGER REFERENCES kelas(id) ON DELETE SET NULL, ' +
      'kelas_nama TEXT NOT NULL, ' +
      'guru_id INTEGER REFERENCES gurus(id) ON DELETE SET NULL, ' +
      'guru_nama TEXT NOT NULL DEFAULT \'\', ' +
      'ruang TEXT NOT NULL DEFAULT \'\', ' +
      'status TEXT NOT NULL DEFAULT \'Terjadwal\' CHECK(status IN (\'Berlangsung\', \'Akan Datang\', \'Terjadwal\', \'Selesai\')), ' +
      'materi TEXT NOT NULL DEFAULT \'\', ' +
      'created_at TEXT NOT NULL DEFAULT (datetime(\'now\')), ' +
      'updated_at TEXT NOT NULL DEFAULT (datetime(\'now\'))' +
    ');'
  );
  db.exec(
    'CREATE TABLE IF NOT EXISTS ujians (' +
      'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
      'nama TEXT NOT NULL, ' +
      'jenis TEXT NOT NULL DEFAULT \'Ulangan Harian\', ' +
      'mapel_id INTEGER REFERENCES mata_pelajaran(id) ON DELETE SET NULL, ' +
      'mapel_kode TEXT NOT NULL DEFAULT \'\', ' +
      'mapel_nama TEXT NOT NULL, ' +
      'kelas_id INTEGER REFERENCES kelas(id) ON DELETE SET NULL, ' +
      'kelas_nama TEXT NOT NULL, ' +
      'tanggal TEXT NOT NULL, ' +
      'jam_mulai TEXT NOT NULL, ' +
      'jam_selesai TEXT NOT NULL, ' +
      'ruang TEXT NOT NULL DEFAULT \'\', ' +
      'guru_id INTEGER REFERENCES gurus(id) ON DELETE SET NULL, ' +
      'pengawas TEXT NOT NULL DEFAULT \'\', ' +
      'status TEXT NOT NULL DEFAULT \'Terjadwal\' CHECK(status IN (\'Terjadwal\', \'Berlangsung\', \'Sedang Berlangsung\', \'Selesai\')), ' +
      'deskripsi TEXT NOT NULL DEFAULT \'\', ' +
      'created_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, ' +
      'created_at TEXT NOT NULL DEFAULT (datetime(\'now\')), ' +
      'updated_at TEXT NOT NULL DEFAULT (datetime(\'now\'))' +
    ');'
  );
  db.exec(
    'CREATE TABLE IF NOT EXISTS kegiatans (' +
      'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
      'judul TEXT NOT NULL, ' +
      'jenis TEXT NOT NULL DEFAULT \'Kegiatan Sekolah\', ' +
      'status TEXT NOT NULL DEFAULT \'Akan Datang\' CHECK(status IN (\'Akan Datang\', \'Sedang Berlangsung\', \'Selesai\')), ' +
      'tanggal_mulai TEXT NOT NULL, ' +
      'tanggal_selesai TEXT NOT NULL DEFAULT \'\', ' +
      'waktu_mulai TEXT NOT NULL DEFAULT \'08:00\', ' +
      'waktu_selesai TEXT NOT NULL DEFAULT \'15:00\', ' +
      'lokasi TEXT NOT NULL DEFAULT \'\', ' +
      'target_peserta TEXT NOT NULL DEFAULT \'Seluruh Warga Sekolah\', ' +
      'penyelenggara TEXT NOT NULL DEFAULT \'Panitia Sekolah\', ' +
      'deskripsi TEXT NOT NULL DEFAULT \'\', ' +
      'created_at TEXT NOT NULL DEFAULT (datetime(\'now\')), ' +
      'updated_at TEXT NOT NULL DEFAULT (datetime(\'now\'))' +
    ');'
  );
  db.exec(
    'CREATE TABLE IF NOT EXISTS tugas (' +
      'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
      'judul TEXT NOT NULL, ' +
      'mapel_id INTEGER REFERENCES mata_pelajaran(id) ON DELETE SET NULL, ' +
      'mapel_kode TEXT NOT NULL DEFAULT \'\', ' +
      'mapel_nama TEXT NOT NULL, ' +
      'kelas_nama TEXT NOT NULL DEFAULT \'\', ' +
      'guru_id INTEGER REFERENCES gurus(id) ON DELETE SET NULL, ' +
      'guru_nama TEXT NOT NULL DEFAULT \'\', ' +
      'deskripsi TEXT NOT NULL DEFAULT \'\', ' +
      'deadline TEXT NOT NULL, ' +
      'status TEXT NOT NULL DEFAULT \'Aktif\' CHECK(status IN (\'Aktif\', \'Mendekati Deadline\', \'Selesai\', \'Draft\')), ' +
      'created_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, ' +
      'created_at TEXT NOT NULL DEFAULT (datetime(\'now\')), ' +
      'updated_at TEXT NOT NULL DEFAULT (datetime(\'now\'))' +
    ');'
  );
  db.exec(
    'CREATE TABLE IF NOT EXISTS tugas_submissions (' +
      'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
      'tugas_id INTEGER NOT NULL REFERENCES tugas(id) ON DELETE CASCADE, ' +
      'siswa_id INTEGER NOT NULL REFERENCES siswas(id) ON DELETE CASCADE, ' +
      'status TEXT NOT NULL DEFAULT \'Belum Tuntas\' CHECK(status IN (\'Tuntas\', \'Belum Tuntas\')), ' +
      'updated_at TEXT NOT NULL DEFAULT (datetime(\'now\')), ' +
      'profile_photo TEXT, ' +
      'UNIQUE(tugas_id, siswa_id)' +
    ');'
  );
  db.exec(
    'CREATE INDEX IF NOT EXISTS idx_kelas_jurusan_id ON kelas(jurusan_id);'
  );
  db.exec(
    'CREATE INDEX IF NOT EXISTS idx_mapel_guru_id ON mata_pelajaran(guru_id);'
  );
  db.exec(
    'CREATE INDEX IF NOT EXISTS idx_jadwals_kelas_id ON jadwals(kelas_id);'
  );
  db.exec(
    'CREATE INDEX IF NOT EXISTS idx_jadwals_guru_id ON jadwals(guru_id);'
  );
  db.exec(
    'CREATE INDEX IF NOT EXISTS idx_ujians_guru_id ON ujians(guru_id);'
  );
  db.exec(
    'CREATE INDEX IF NOT EXISTS idx_tugas_guru_id ON tugas(guru_id);'
  );
  db.exec(
    'CREATE INDEX IF NOT EXISTS idx_tugas_submissions_tugas_id ON tugas_submissions(tugas_id);'
  );

  // Safe migrations for databases created before newer columns were added.
  ensureColumn(db, 'tugas', 'kelas_nama', "TEXT NOT NULL DEFAULT ''");
}

/**
 * Add a column only when it does not already exist. Keeps existing data intact.
 */
function ensureColumn(db, table, column, definition) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!columns.some((col) => col.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
  }
}

/**
 * Execute a synchronous callback inside an immediate SQLite transaction.
 */
function withTransaction(db, fn) {
  db.exec('BEGIN IMMEDIATE;');
  try {
    const result = fn();
    db.exec('COMMIT;');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK;');
    } catch (_) {
      // Ignore rollback errors if transaction already aborted
    }
    throw err;
  }
}

module.exports = {
  DEFAULT_DB_PATH,
  createDatabase,
  ensureSchema,
  withTransaction,
};
