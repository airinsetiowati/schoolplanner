const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const db = new DatabaseSync(path.join('data', 'schoolplanner.db'));
db.exec('PRAGMA foreign_keys = ON');

console.log('=== USERS ===');
const users = db.prepare('SELECT id, role, full_name FROM users').all();
users.forEach(u => console.log('  id=' + u.id + ', role=' + u.role + ', name=' + u.full_name));

console.log('\n=== GURUS ===');
const gurus = db.prepare('SELECT * FROM gurus').all();
gurus.forEach(g => console.log('  ' + JSON.stringify(g)));

console.log('\n=== SISWAS ===');
const siswas = db.prepare('SELECT * FROM siswas').all();
siswas.forEach(s => console.log('  ' + JSON.stringify(s)));

console.log('\n=== JADWALS ===');
const jadwals = db.prepare('SELECT * FROM jadwals').all();
jadwals.forEach(j => console.log('  ' + JSON.stringify(j)));

console.log('\n=== TUGAS ===');
const tugas = db.prepare('SELECT * FROM tugas').all();
tugas.forEach(t => console.log('  ' + JSON.stringify(t)));

console.log('\n=== UJIANS ===');
const ujians = db.prepare('SELECT * FROM ujians').all();
ujians.forEach(u => console.log('  ' + JSON.stringify(u)));

console.log('\n=== KEGIATANS ===');
const kegiatans = db.prepare('SELECT * FROM kegiatans').all();
kegiatans.forEach(k => console.log('  ' + JSON.stringify(k)));

console.log('\n=== KELAS ===');
const kelas = db.prepare('SELECT * FROM kelas').all();
kelas.forEach(k => console.log('  ' + JSON.stringify(k)));

console.log('\n=== JURUSANS ===');
const jurusans = db.prepare('SELECT * FROM jurusans').all();
jurusans.forEach(j => console.log('  ' + JSON.stringify(j)));

db.close();