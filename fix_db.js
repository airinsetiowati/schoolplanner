const fs = require('fs');

let c = fs.readFileSync('src/db.js','utf8');

// Add profile_photo column after updated_at in users table
// The updated_at line is: updated_at TEXT NOT NULL DEFAULT (datetime('now')),
const oldLine = '      updated_at TEXT NOT NULL DEFAULT (datetime(\'now\')),';
const newLine = '      updated_at TEXT NOT NULL DEFAULT (datetime(\'now\')),\n      profile_photo TEXT';

c = c.replace(oldLine, newLine);

fs.writeFileSync('src/db.js', c);

// Verify
const c2 = fs.readFileSync('src/db.js','utf8');
const idx = c2.indexOf('profile_photo');
console.log('profile_photo at:', idx);
if (idx > -1) {
  console.log('SUCCESS: profile_photo column added');
  // Show the section
  const start = Math.max(0, idx - 20);
  const end = Math.min(c2.length, idx + 50);
  console.log('Context:', c2.substring(start, end));
} else {
  console.log('FAILED: profile_photo not found');
}