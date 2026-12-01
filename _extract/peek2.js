const fs = require('fs');
const s = fs.readFileSync('_extract/parts/kegiatan_sekolah_siswa_schoolplanner.body.html', 'utf8');
const re = /<button[^>]*>[^<]*<span[^>]*>visibility<\/span>[^<]*Lihat Detail[\s\S]{0,80}?<\/button>/g;
let m, n = 0;
while ((m = re.exec(s)) && n < 3) { console.log(m[0]); n++; }
const i = s.indexOf('Lihat Detail');
console.log('--- context ---');
console.log(s.slice(i - 800, i + 300));
const j = s.indexOf('Lihat Arsip');
console.log('--- arsip ---');
console.log(s.slice(j - 600, j + 300));
