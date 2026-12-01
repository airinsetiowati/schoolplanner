const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, 'parts');
for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith('.html')) continue;
  const s = fs.readFileSync(path.join(dir, f), 'utf8');
  const matches = [...s.matchAll(/.{0,20}\uFFFD.{0,20}/g)];
  if (matches.length) {
    console.log('== ' + f + ' (' + matches.length + ')');
    for (const m of matches.slice(0, 8)) console.log(JSON.stringify(m[0]));
  }
}
