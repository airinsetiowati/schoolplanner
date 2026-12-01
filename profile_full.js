const fs = require('fs');

// Admin profil - full structure around avatar
let c = fs.readFileSync('pages/admin/profil.html', 'utf8');
const adminAvatarStart = c.indexOf('Profile"');
console.log('=== ADMIN PROFIL - AVATAR & NAME ===');
console.log(c.substring(adminAvatarStart-10, adminAvatarStart+300));

// Guru profil - full structure around avatar
c = fs.readFileSync('pages/guru/profil.html', 'utf8');
const guruAvatarStart = c.indexOf('avatar-teacher');
console.log('\n=== GURU PROFIL - AVATAR & NAME ===');
console.log(c.substring(guruAvatarStart-10, guruAvatarStart+300));

// Siswa profil - full structure
c = fs.readFileSync('pages/siswa/profil.html', 'utf8');
console.log('\n=== SISWA PROFIL ===');
// Look for the name and any avatar-like elements
const searchTerms = ['font-display-sm', 'w-28', 'avatar', 'rounded', 'text-on-surface'];
searchTerms.forEach(term => {
  const idx = c.indexOf(term);
  if (idx > -1) {
    console.log(`  ${term} at ${idx}: ${c.substring(idx, idx+60)}`);
  }
});
// Also look for name
const nameIdx = c.indexOf('font-headline-sm');
if (nameIdx > -1) {
  console.log(`  font-headline-sm at ${nameIdx}: ${c.substring(nameIdx, nameIdx+80)}`);
}