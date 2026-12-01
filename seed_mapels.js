const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('data/schoolplanner.db');

// Add some mata pelajaran
const mapels = [
  ['MP-RPL-01', 'Pemrograman Dasar', 'Wajib Umum'],
  ['MP-RPL-02', 'Pemrograman Web', 'Wajib Umum'],
  ['MP-RPL-03', 'Basis Data', 'Wajib Umum'],
  ['MP-KOMP-01', 'Komputer & Jaringan', 'Kejuruan'],
  ['MP-DES-01', 'Desain Grafis', 'Kejuruan'],
];

for (const [kode, nama, kategori] of mapels) {
  try {
    db.prepare('INSERT INTO mata_pelajaran (kode, nama, kategori) VALUES (?, ?, ?)').run(kode, nama, kategori);
    console.log('Added:', kode, nama, kategori);
  } catch (e) {
    console.log('Error:', e.message);
  }
}

// Verify
const count = db.prepare('SELECT COUNT(*) AS c FROM mata_pelajaran').get().c;
console.log('Total mata pelajaran:', count);
db.close();
