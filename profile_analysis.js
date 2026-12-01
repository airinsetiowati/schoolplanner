const fs = require('fs');

// Admin profil - get full avatar section
let c = fs.readFileSync('pages/admin/profil.html', 'utf8');
const adminAvatarStart = c.indexOf('Profile"');
console.log('=== ADMIN AVATAR SECTION ===');
console.log(c.substring(adminAvatarStart-30, adminAvatarStart+200));

// Guru profil - get full avatar section
c = fs.readFileSync('pages/guru/profil.html', 'utf8');
const guruAvatarStart = c.indexOf('avatar-teacher');
console.log('\n=== GURU AVATAR SECTION ===');
console.log(c.substring(guruAvatarStart-30, guruAvatarStart+200));

// Siswa profil - check for any avatar
c = fs.readFileSync('pages/siswa/profil.html', 'utf8');
const siswaAvatarStart = c.indexOf('w-28');
if (siswaAvatarStart > -1) {
  console.log('\n=== SISWA AVATAR SECTION ===');
  console.log(c.substring(siswaAvatarStart-30, siswaAvatarStart+200));
} else {
  console.log('\n=== SISWA PROFIL - looking for name ===');
  const nameIdx = c.indexOf('font-display-sm');
  if (nameIdx > -1) {
    console.log(c.substring(nameIdx-30, nameIdx+200));
  }
}