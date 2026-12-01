const fs = require('fs');

let c = fs.readFileSync('pages/admin/profil.html', 'utf8');

// Full profile container
const profileStart = c.indexOf('app-profile>');
console.log('=== FULL PROFILE CONTAINER ===');
console.log(c.substring(profileStart, profileStart + 400));

// Also check the name and detail sections after avatar
const nameStart = c.indexOf('font-label-lg text-label-lg', profileStart);
console.log('\n=== NAME SECTION ===');
console.log(c.substring(nameStart, nameStart + 200));