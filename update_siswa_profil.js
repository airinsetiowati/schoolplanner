const fs = require('fs');

let c = fs.readFileSync('pages/siswa/profil.html', 'utf8');

// Replace the profile container div
const old = '<div class="flex flex-col text-left">';
const newHtml = '<div class="flex flex-col text-left">\n  <img src="../../assets/img/avatar-default.png" alt="Profile" class="w-8 h-8 rounded-full object-cover me-4 mb-4 d-none" id="profilePhotoDefault">\n  <img src="" alt="Profile" class="w-8 h-8 rounded-full object-cover me-4 mb-4 d-none" id="profilePhotoLoaded">\n</div>';

c = c.replace(old, newHtml);
fs.writeFileSync('pages/siswa/profil.html', c);
console.log('Siswa profil updated');
console.log('Done');