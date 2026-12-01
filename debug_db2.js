const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, 'data', 'debug_db2.sqlite');

// Remove old test db
try { fs.unlinkSync(dbPath); } catch (e) {}

const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

// Read and execute the ensureSchema from db.js
const dbContent = fs.readFileSync(path.join(__dirname, 'src', 'db.js'), 'utf8');

// Execute the db.exec template literal from ensureSchema
// Let's extract the SQL between the backticks
const execMatch = dbContent.match(/db\.exec\(`([\s\S]*?)`\)/);
if (execMatch) {
  const sql = execMatch[1];
  console.log('SQL length:', sql.length);
  console.log('First 200 chars:', sql.substring(0, 200));
  console.log('Last 200 chars:', sql.substring(sql.length - 200));
  
  try {
    db.exec(sql);
    console.log('ensureSchema executed successfully');
  } catch (e) {
    console.error('Error executing ensureSchema:', e.message);
    console.error('Errcode:', e.errcode);
  }
} else {
  console.log('Could not find db.exec template literal');
}