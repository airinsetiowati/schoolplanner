const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(':memory:');
try {
  db.exec('CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, role TEXT NOT NULL, full_name TEXT NOT NULL, password_hash TEXT NOT NULL, status TEXT NOT NULL, last_login_at TEXT, created_at TEXT, updated_at TEXT)');
  console.log('Table created successfully');
} catch (e) {
  console.error('Error:', e.message);
}