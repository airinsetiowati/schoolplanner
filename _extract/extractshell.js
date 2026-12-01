const fs = require('fs');
const path = require('path');
const dir = 'C:/schoolplanner/_extract/parts';
const map = {
  admin: 'dashboard_admin_schoolplanner.body.html',
  guru: 'dashboard_guru_schoolplanner.body.html',
  siswa: 'dashboard_siswa_schoolplanner.body.html'
};
for (const [role, f] of Object.entries(map)) {
  const html = fs.readFileSync(path.join(dir, f), 'utf8');
  const aside = html.match(/<aside[\s\S]*?<\/aside>/)[0];
  const header = html.match(/<header[\s\S]*?<\/header>/)[0];
  const out = '<!DOCTYPE html>\n<html><body>\n' + aside.replace(/></g, '>\n<') + '\n' + header.replace(/></g, '>\n<') + '\n</body></html>';
  fs.writeFileSync(`C:/schoolplanner/_extract/parts/shell-${role}.html`, out);
  console.log(role, 'aside', aside.length, 'header', header.length);
}
