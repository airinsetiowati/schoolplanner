const { createDatabase } = require('./src/db');
const db = createDatabase();

console.log('Adding mata pelajaran...');

const mapels = [
  { kode: 'MP-RPL-01', nama: 'Pemrograman Dasar', kategori: 'Wajib Umum' },
  { kode: 'MP-RPL-02', nama: 'Pemrograman Web', kategori: 'Wajib Umum' },
  { kode: 'MP-RPL-03', nama: 'Basis Data', kategori: 'Wajib Umum' },
  { kode: 'MP-KOMP-01', nama: 'Komputer & Jaringan', kategori: 'Kejuruan' },
  { kode: 'MP-DES-01', nama: 'Desain Grafis', kategori: 'Kejuruan' },
];

for (const m of mapels) {
  try {
    const result = db.prepare(
      'INSERT INTO mata_pelajaran (kode, nama, kategori) VALUES (?, ?, ?)'
    ).run(m.kode, m.nama, m.kategori);
    console.log('Added:', m.kode, m.nama, m.kategori);
  } catch (e) {
    console.log('Error adding', m.kode, ':', e.message);
  }
}

const count = db.prepare('SELECT COUNT(*) AS c FROM mata_pelajaran').get().c;
console.log('Total mata pelajaran:', count);

db.close();
