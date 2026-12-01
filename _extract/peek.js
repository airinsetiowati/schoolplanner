const fs = require('fs');
const s = fs.readFileSync('_extract/parts/halaman_login_schoolplanner.body.html', 'utf8');
const i = s.indexOf('id="passwordInput"');
console.log(JSON.stringify(s.slice(i, i + 220)));
