const fs = require('fs');

// Read admin profil
let c = fs.readFileSync('pages/admin/profil.html', 'utf8');

// Find the avatar img tag
const avatarImgStart = c.indexOf('w-8 h-8 rounded-full object-cover');
console.log('Avatar img at:', avatarImgStart);

if (avatarImgStart > -1) {
  const avatarImgEnd = avatarImgStart + 100;
  console.log('Avatar img section:', c.substring(avatarImgStart, avatarImgEnd));
  
  // Also find the name after it
  const nameSection = c.indexOf('font-label-lg text-label-lg', avatarImgStart);
  console.log('Name section at:', nameSection);
  if (nameSection > -1) {
    console.log('Name section:', c.substring(nameSection, nameSection + 150));
  }
}

// Let's also check what comes before the avatar (the app-profile container)
const profileContainerStart = c.indexOf('app-profile');
console.log('\nProfile container at:', profileContainerStart);
if (profileContainerStart > -1) {
  console.log('Container start:', c.substring(profileContainerStart, profileContainerStart + 50));
}