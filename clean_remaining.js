const fs = require('fs');

// All file paths (absolute)
const files = [
  'C:\\\\schoolplanner\\\\pages\\\\admin\\\\dashboard.html',     // 0 - already cleaned
  'C:\\\\schoolplanner\\\\pages\\\\guru\\\\dashboard.html',   // 1 - has Tahun Ajaran
  'C:\\\\schoolplanner\\\\pages\\\\siswa\\\\dashboard.html',  // 2 - has TA and Tahun Ajaran
  'C:\\\\schoolplanner\\\\pages\\\\admin\\\\data-guru.html',   // 3
  'C:\\\\schoolplanner\\\\pages\\\\admin\\\\data-jurusan.html',// 4 - has Vokasi, DUDI, BNSP
  'C:\\\\schoolplanner\\\\pages\\\\admin\\\\data-kelas.html',   // 5
  'C:\\\\schoolplanner\\\\pages\\\\admin\\\\data-siswa.html',  // 6 - has TA
  'C:\\\\schoolplanner\\\\pages\\\\admin\\\\data-ujian.html',  // 7
  'C:\\\\schoolplanner\\\\pages\\\\admin\\\\jadwal.html',      // 8
  'C:\\\\schoolplanner\\\\pages\\\\admin\\\\kegiatan.html',    // 9
  'C:\\\\schoolplanner\\\\pages\\\\admin\\\\mata-pelajaran.html',// 10
  'C:\\\\schoolplanner\\\\pages\\\\admin\\\\profil.html',      // 11
  'C:\\\\schoolplanner\\\\pages\\\\guru\\\\jadwal.html',      // 12
  'C:\\\\schoolplanner\\\\pages\\\\guru\\\\kegiatan.html',    // 13
  'C:\\\\schoolplanner\\\\pages\\\\guru\\\\profil.html',      // 14
  'C:\\\\schoolplanner\\\\pages\\\\guru\\\\tugas.html',       // 15
  'C:\\\\schoolplanner\\\\pages\\\\guru\\\\ulangan-harian.html',// 16
  'C:\\\\schoolplanner\\\\pages\\\\siswa\\\\dashboard.html',   // 17
  'C:\\\\schoolplanner\\\\pages\\\\siswa\\\\jadwal.html',     // 18
  'C:\\\\schoolplanner\\\\pages\\\\siswa\\\\kegiatan.html',   // 19
  'C:\\\\schoolplanner\\\\pages\\\\siswa\\\\profil.html',     // 20
  'C:\\\\schoolplanner\\\\pages\\\\siswa\\\\tugas.html',      // 21
  'C:\\\\schoolplanner\\\\pages\\\\siswa\\\\ujian.html'       // 22
];

// Per-file removal specifications
const specs = [
  // admin dashboard - already cleaned, but keep spec for consistency
  { span: '', tahun: '', kurikulum: '', vokasi: '', dudi: '', bnsp: '' },
  // guru dashboard - has Tahun Ajaran 2024/2025
  { span: '<span>Senin, 10 Maret 2025 • TA 2024/2025 Genap</span>', tahun: 'Tahun Ajaran 2024/2025 Semester Genap', kurikulum: 'Kurikulum Merdeka Terintegrasi', vokasi: '', dudi: '', bnsp: '' },
  // siswa dashboard - has TA and Tahun Ajaran
  { span: '<span>Senin, 10 Maret 2025 • TA 2024/2025 Genap</span>', tahun: 'Tahun Ajaran 2024/2025 Semester Genap', kurikulum: 'Kurikulum Merdeka Terintegrasi', vokasi: '', dudi: '', bnsp: '' },
  // admin data-guru
  { span: '', tahun: '', kurikulum: '', vokasi: '', dudi: '', bnsp: '' },
  // admin data-jurusan - has Vokasi 2024/2025, DUDI, BNSP
  { span: '', tahun: '', kurikulum: '', vokasi: 'Kurikulum Merdeka Vokasi 2024/2025', dudi: 'DUDI', bnsp: 'BNSP' },
  // admin data-kelas
  { span: '', tahun: '', kurikulum: '', vokasi: '', dudi: '', bnsp: '' },
  // admin data-siswa
  { span: '', tahun: '', kurikulum: '', vokasi: '', dudi: '', bnsp: '' },
  // admin data-ujian
  { span: '', tahun: '', kurikulum: '', vokasi: '', dudi: '', bnsp: '' },
  // admin jadwal
  { span: '', tahun: '', kurikulum: '', vokasi: '', dudi: '', bnsp: '' },
  // admin kegiatan
  { span: '', tahun: '', kurikulum: '', vokasi: '', dudi: '', bnsp: '' },
  // admin mata-pelajaran
  { span: '', tahun: '', kurikulum: '', vokasi: '', dudi: '', bnsp: '' },
  // admin profil
  { span: '', tahun: '', kurikulum: '', vokasi: '', dudi: '', bnsp: '' },
  // guru jadwal
  { span: '', tahun: '', kurikulum: '', vokasi: '', dudi: '', bnsp: '' },
  // guru kegiatan
  { span: '', tahun: '', kurikulum: '', vokasi: '', dudi: '', bnsp: '' },
  // guru profil
  { span: '', tahun: '', kurikulum: '', vokasi: '', dudi: '', bnsp: '' },
  // guru tugas
  { span: '', tahun: '', kurikulum: '', vokasi: '', dudi: '', bnsp: '' },
  // guru ulangan-harian
  { span: '', tahun: '', kurikulum: '', vokasi: '', dudi: '', bnsp: '' },
  // siswa dashboard - has TA and Tahun Ajaran
  { span: '<span>Senin, 10 Maret 2025 • TA 2024/2025 Genap</span>', tahun: 'Tahun Ajaran 2024/2025 Semester Genap', kurikulum: 'Kurikulum Merdeka Terintegrasi', vokasi: '', dudi: '', bnsp: '' },
  // siswa jadwal
  { span: '', tahun: '', kurikulum: '', vokasi: '', dudi: '', bnsp: '' },
  // siswa kegiatan
  { span: '', tahun: '', kurikulum: '', vokasi: '', dudi: '', bnsp: '' },
  // siswa profil
  { span: '', tahun: '', kurikulum: '', vokasi: '', dudi: '', bnsp: '' },
  // siswa tugas
  { span: '', tahun: '', kurikulum: '', vokasi: '', dudi: '', bnsp: '' },
  // siswa ujian
  { span: '', tahun: '', kurikulum: '', vokasi: '', dudi: '', bnsp: '' }
];

let totalRemoved = 0;

files.forEach((filePath, index) => {
  try {
    let c = fs.readFileSync(filePath, 'utf8');
    let original = c;
    const spec = specs[index];
    
    // Remove span element (contains date + TA)
    if (spec.span && spec.span.length > 0) {
      c = c.replace(spec.span, '');
    }
    
    // Remove Tahun Ajaran line
    if (spec.tahun && spec.tahun.length > 0) {
      c = c.replace(spec.tahun, '');
    }
    
    // Remove Kurikulum Merdeka Terintegrasi line
    if (spec.kurikulum && spec.kurikulum.length > 0) {
      c = c.replace(spec.kurikulum, '');
    }
    
    // Remove Kurikulum Merdeka Vokasi 2024/2025
    if (spec.vokasi && spec.vokasi.length > 0) {
      c = c.replace(spec.vokasi, '');
    }
    
    // Remove DUDI
    if (spec.dudi && spec.dudi.length > 0) {
      c = c.replace(spec.dudi, '');
    }
    
    // Remove BNSP
    if (spec.bnsp && spec.bnsp.length > 0) {
      c = c.replace(spec.bnsp, '');
    }
    
    if (c !== original) {
      fs.writeFileSync(filePath, c);
      // Count removals
      let count = 0;
      if (spec.span && spec.span.length > 0) count += (original.match(new RegExp(spec.span.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&'), 'g')) || []).length;
      if (spec.tahun && spec.tahun.length > 0) count += (original.match(new RegExp(spec.tahun.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&'), 'g')) || []).length;
      if (spec.kurikulum && spec.kurikulum.length > 0) count += (original.match(new RegExp(spec.kurikulum.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&'), 'g')) || []).length;
      if (spec.vokasi && spec.vokasi.length > 0) count += (original.match(new RegExp(spec.vokasi.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&'), 'g')) || []).length;
      if (spec.dudi && spec.dudi.length > 0) count += (original.match(new RegExp(spec.dudi.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&'), 'g')) || []).length;
      if (spec.bnsp && spec.bnsp.length > 0) count += (original.match(new RegExp(spec.bnsp.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&'), 'g')) || []).length;
      totalRemoved += count;
      console.log(filePath.substring(20) + ': removed ' + count + ' items');
    }
  } catch (e) {
    console.log('Error ' + filePath.substring(20) + ': ' + e.message);
  }
});

console.log('\\nTotal items removed: ' + totalRemoved);