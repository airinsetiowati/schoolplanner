const { createDatabase } = require('./src/db');
const db = createDatabase();

console.log('=== USERS ===');
const users = db.prepare('SELECT * FROM users').all();
console.log(users.length > 0 ? JSON.stringify(users.slice(0, 3)) : 'kosong');

console.log('=== ADMINS ===');
const admins = db.prepare('SELECT * FROM admins').all();
console.log(admins.length > 0 ? JSON.stringify(admins.slice(0, 3)) : 'kosong');

console.log('=== GURUS ===');
const gurus = db.prepare('SELECT * FROM gurus').all();
console.log(gurus.length > 0 ? JSON.stringify(gurus.slice(0, 3)) : 'kosong');

console.log('=== SISWAS ===');
const siswas = db.prepare('SELECT * FROM siswas').all();
console.log(siswas.length > 0 ? JSON.stringify(siswas.slice(0, 3)) : 'kosong');

console.log('=== KELAS ===');
const kelas = db.prepare('SELECT * FROM kelas').all();
console.log(kelas.length > 0 ? JSON.stringify(kelas.slice(0, 3)) : 'kosong');

console.log('=== JURUSANS ===');
const jurusans = db.prepare('SELECT * FROM jurusans').all();
console.log(jurusans.length > 0 ? JSON.stringify(jurusans.slice(0, 3)) : 'kosong');

console.log('=== MATA PELAJARAN ===');
const mapels = db.prepare('SELECT * FROM mata_pelajaran').all();
console.log(mapels.length > 0 ? JSON.stringify(mapels.slice(0, 3)) : 'kosong');

console.log('=== JADWALS ===');
const jadwals = db.prepare('SELECT * FROM jadwals').all();
console.log(jadwals.length > 0 ? JSON.stringify(jadwals.slice(0, 3)) : 'kosong');

console.log('=== UJIANS ===');
const ujians = db.prepare('SELECT * FROM ujians').all();
console.log(ujians.length > 0 ? JSON.stringify(ujians.slice(0, 3)) : 'kosong');

console.log('=== TUGAS ===');
const tugas = db.prepare('SELECT * FROM tugas').all();
console.log(tugas.length > 0 ? JSON.stringify(tugas.slice(0, 3)) : 'kosong');