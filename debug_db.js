const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, 'data', 'debug_db.sqlite');

// Remove old test db
try { fs.unlinkSync(dbPath); } catch (e) {}

const db = new DatabaseSync(dbPath);

// Get the ensureSchema SQL from db.js
const fsContent = fs.readFileSync(path.join(__dirname, 'src', 'db.js'), 'utf8');
const match = fsContent.match(/ensureSchema[\s\S]*?\$/);
if (match) {
  const sqlSection = match[0];
  console.log('SQL section from db.js:');
  console.log(sqlSection.substring(0, 500));
}

// Now try creating the database
try {
  const db2 = new DatabaseSync(dbPath);
  db2.exec('PRAGMA foreign_keys = ON;');
  if (dbPath !== ':memory:') {
    db2.exec('PRAGMA journal_mode = WAL;');
  }
  
  // Try ensureSchema
  db2.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role TEXT NOT NULL CHECK(role IN ('admin', 'guru', 'siswa')),
      full_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Aktif' CHECK(status IN ('Aktif', 'Nonaktif')),
      last_login_at TEXT,
      password_updated_at TEXT,
      created_at TEXT,
      updated_at TEXT
    );
  `);
  console.log('Users table created successfully');
} catch (e) {
  console.error('Error:', e.message);
  console.error('SQLite errcode:', e.errcode);
}