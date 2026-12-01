const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const dbPath = path.join(process.cwd(), 'data', 'schoolplanner.db');

// Remove existing db
try { require('node:fs').unlinkSync(dbPath); } catch (e) {}

const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');
db.exec("CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, role TEXT NOT NULL CHECK(role IN ('admin', 'guru', 'siswa')), full_name TEXT NOT NULL, password_hash TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Aktif' CHECK(status IN ('Aktif', 'Nonaktif')), last_login_at TEXT, password_updated_at TEXT NOT NULL DEFAULT (datetime('now')), created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')))");
console.log('users ok');
