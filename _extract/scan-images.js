const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, 'parts');
const urls = new Map();
for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith('.html')) continue;
  const s = fs.readFileSync(path.join(dir, f), 'utf8');
  const re = /https:\/\/lh3\.googleusercontent\.com\/[^"'\s)]+/g;
  let m;
  while ((m = re.exec(s))) {
    if (!urls.has(m[0])) urls.set(m[0], []);
    urls.get(m[0]).push(f);
  }
}
let i = 0;
for (const [u, files] of urls) {
  console.log(`#${i++} len=${u.length} files=${[...new Set(files)].join(',')}`);
  console.log(u.slice(0, 160));
}
