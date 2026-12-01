const fs = require('fs');
const h = fs.readFileSync('pages/siswa/tugas.html', 'utf8');
for (const m of h.matchAll(/\bid="([0-9]+)"/g)) {
  const s = Math.max(0, m.index - 100);
  console.log(h.slice(s, m.index + 140).replace(/\s+/g, ' '));
  console.log('---');
}
