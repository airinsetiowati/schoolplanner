const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(':memory:');

// Test 1: DEFAULT (datetime('now'))
try {
  db.exec('CREATE TABLE IF NOT EXISTS t1 (id INTEGER PRIMARY KEY, created_at TEXT NOT NULL DEFAULT (datetime(\'now\')))');
  console.log('Test 1 PASSED: DEFAULT (datetime(\'now\'))');
} catch (e) {
  console.log('Test 1 FAILED:', e.message);
}

// Test 2: DEFAULT datetime('now') without parens
try {
  db.exec('CREATE TABLE IF NOT EXISTS t2 (id INTEGER PRIMARY KEY, created_at TEXT NOT NULL DEFAULT datetime(\'now\'))');
  console.log('Test 2 PASSED: DEFAULT datetime(\'now\') without parens');
} catch (e) {
  console.log('Test 2 FAILED:', e.message);
}

// Test 3: DEFAULT 'now'
try {
  db.exec('CREATE TABLE IF NOT EXISTS t3 (id INTEGER PRIMARY KEY, created_at TEXT NOT NULL DEFAULT \'now\')');
  console.log('Test 3 PASSED: DEFAULT \'now\'');
} catch (e) {
  console.log('Test 3 FAILED:', e.message);
}

// Test 4: DEFAULT NULL with NOT NULL removed
try {
  db.exec('CREATE TABLE IF NOT EXISTS t4 (id INTEGER PRIMARY KEY, created_at TEXT)');
  console.log('Test 4 PASSED: DEFAULT NULL (no NOT NULL)');
} catch (e) {
  console.log('Test 4 FAILED:', e.message);
}