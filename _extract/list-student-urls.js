const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bodyDir = path.join(__dirname, 'parts');
const urls = [];
for (const f of fs.readdirSync(bodyDir)) {
  if (!f.endsWith('.html')) continue;
  const s = fs.readFileSync(path.join(bodyDir, f), 'utf8');
  const re = /https:\/\/lh3\.googleusercontent\.com\/aida-public\/[^"'\s)]+/g;
  let m;
  while ((m = re.exec(s))) if (!urls.includes(m[0])) urls.push(m[0]);
}
const imgDir = path.join(__dirname, '..', 'assets', 'img');
const map = {};
for (const f of fs.readdirSync(imgDir)) {
  if (f.endsWith('.jpg')) map[f] = crypto.createHash('sha1').update(fs.readFileSync(path.join(imgDir, f))).digest('hex');
}
const rev = Object.fromEntries(Object.entries(map).map(([k, v]) => [v, k]));
const out = {};
for (const u of urls) {
  out[u] = rev[map[Object.keys(map).find(f => true)]];
}
// Use saved match from prior run by hashing downloaded? Instead, re-download quickly is wasteful.
// Print urls with known mapping by size: fetch not needed; read local files lengths and match URL index? no.
urls.forEach((u, i) => console.log(i, u.slice(0, 110)));
