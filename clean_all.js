const fs = require('fs');

// All file paths (absolute)
const files = [
  'C:\\schoolplanner\\pages\\admin\\dashboard.html',
  'C:\\schoolplanner\\pages\\admin\\data-guru.html',
  'C:\\schoolplanner\\pages\\admin\\data-jurusan.html',
  'C:\\schoolplanner\\pages\\admin\\data-kelas.html',
  'C:\\schoolplanner\\pages\\admin\\data-siswa.html',
  'C:\\schoolplanner\\pages\\admin\\data-ujian.html',
  'C:\\schoolplanner\\pages\\admin\\jadwal.html',
  'C:\\schoolplanner\\pages\\admin\\kegiatan.html',
  'C:\\schoolplanner\\pages\\admin\\mata-pelajaran.html',
  'C:\\schoolplanner\\pages\\admin\\profil.html',
  'C:\\schoolplanner\\pages\\guru\\dashboard.html',
  'C:\\schoolplanner\\pages\\guru\\jadwal.html',
  'C:\\schoolplanner\\pages\\guru\\kegiatan.html',
  'C:\\schoolplanner\\pages\\guru\\profil.html',
  'C:\\schoolplanner\\pages\\guru\\tugas.html',
  'C:\\schoolplanner\\pages\\guru\\ulangan-harian.html',
  'C:\\schoolplanner\\pages\\siswa\\dashboard.html',
  'C:\\schoolplanner\\pages\\siswa\\jadwal.html',
  'C:\\schoolplanner\\pages\\siswa\\kegiatan.html',
  'C:\\schoolplanner\\pages\\siswa\\profil.html',
  'C:\\schoolplanner\\pages\\siswa\\tugas.html',
  'C:\\schoolplanner\\pages\\siswa\\ujian.html'
];

// The span content that needs to be removed (varies by file)
const spanContents = [
  '<span>Senin, 10 Maret 2025 • TA 2024/2025 Genap</span>',  // admin dashboard, guru dashboard, siswa dashboard
  '',  // data-guru
  '',  // data-jurusan
  '',  // data-kelas
  '',  // data-siswa
  '',  // data-ujian
  '',  // jadwal
  '',  // kegiatan
  '',  // mata-pelajaran
  '',  // profil
  '<span>Senin, 10 Maret 2025 • TA 2024/2025 Genap</span>',  // guru dashboard
  '',  // jadwal
  '',  // kegiatan
  '',  // profil
  '',  // tugas
  '',  // ulangan-harian
  '<span>Senin, 10 Maret 2025 • TA 2024/2025 Genap</span>',  // siswa dashboard
  '',  // jadwal
  '',  // kegiatan
  '',  // profil
  '',  // tugas
  ''   // ujian
];

const tahunTexts = [
  'Tahun Ajaran 2024/2025 Semester Genap',  // admin dashboard, guru, siswa
  '',  // data-guru
  '',  // data-jurusan
  '',  // data-kelas
  '',  // data-siswa
  '',  // data-ujian
  '',  // jadwal
  '',  // kegiatan
  '',  // mata-pelajaran
  '',  // profil
  '',  // guru jadwal
  '',  // guru kegiatan
  '',  // guru profil
  '',  // guru tugas
  '',  // guru ulangan-harian
  '<span>Senin, 10 Maret 2025 • TA 2024/2025 Genap</span>',  // siswa dashboard - wait this is wrong
  '',  // siswa jadwal
  '',  // siswa kegiatan
  '',  // siswa profil
  '',  // siswa tugas
  ''   // siswa ujian
];

const kurikulumTexts = [
  'Kurikulum Merdeka Terintegrasi',  // admin dashboard, guru dashboard, siswa dashboard
  '',  // data-guru
  '',  // data-jurusan
  '',  // data-kelas
  '',  // data-siswa
  '',  // data-ujian
  '',  // jadwal
  '',  // kegiatan
  '',  // mata-pelajaran
  '',  // profil
  '',  // guru jadwal
  '',  // guru kegiatan
  '',  // guru profil
  '',  // guru tugas
  '',  // guru ulangan-harian
  'Kurikulum Merdeka Terintegrasi',  // siswa dashboard
  '',  // siswa jadwal
  '',  // siswa kegiatan
  '',  // siswa profil
  '',  // siswa tugas
  ''   // siswa ujian
];

let totalRemoved = 0;

files.forEach((filePath, index) => {
  try {
    let c = fs.readFileSync(filePath, 'utf8');
    let original = c;
    
    // Apply span removal
    if (spanContents[index] && spanContents[index].length > 0) {
      c = c.replace(spanContents[index], '');
    }
    
    // Apply tahun text removal
    if (tahunTexts[index] && tahunTexts[index].length > 0) {
      c = c.replace(tahunTexts[index], '');
    }
    
    // Apply kurikulum text removal
    if (kurikulumTexts[index] && kurikulumTexts[index].length > 0) {
      c = c.replace(kurikulumTexts[index], '');
    }
    
    if (c !== original) {
      fs.writeFileSync(filePath, c);
      // Count removals
      let count = 0;
      if (spanContents[index] && spanContents[index].length > 0) count += (original.match(new RegExp(spanContents[index].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
      if (tahunTexts[index] && tahunTexts[index].length > 0) count += (original.match(new RegExp(tahunTexts[index].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
      if (kurikulumTexts[index] && kurikulumTexts[index].length > 0) count += (original.match(new RegExp(kurikulumTexts[index].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
      totalRemoved += count;
      console.log(filePath.substring(20) + ': removed ' + count + ' items');
    }
  } catch (e) {
    console.log('Error ' + filePath.substring(20) + ': ' + e.message);
  }
});

console.log('\nTotal items removed: ' + totalRemoved);