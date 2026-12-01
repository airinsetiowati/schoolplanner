const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const https = require('https');

const bodyDir = path.join(__dirname, 'parts');
const urls = [];
for (const f of fs.readdirSync(bodyDir)) {
  if (!f.endsWith('.html')) continue;
  const s = fs.readFileSync(path.join(bodyDir, f), 'utf8');
  const re = /https:\/\/lh3\.googleusercontent\.com\/aida-public\/[^"'\s)]+/g;
  let m;
  while ((m = re.exec(s))) if (!urls.includes(m[0])) urls.push(m[0]);
}

function hash(buf) { return crypto.createHash('sha1').update(buf).digest('hex'); }
const imgDir = path.join(__dirname, '..', 'assets', 'img');
const local = {};
for (const f of fs.readdirSync(imgDir)) {
  if (f.endsWith('.jpg')) local[hash(fs.readFileSync(path.join(imgDir, f)))] = f;
}

function get(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) return get(res.headers.location).then(resolve, reject);
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('HTTP ' + res.statusCode)); }
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
    }).on('error', reject);
  });
}

(async () => {
  const out = {};
  for (let i = 0; i < urls.length; i++) {
    const buf = await get(urls[i]);
    const file = local[hash(buf)];
    out[urls[i]] = file;
    console.log(i, file, urls[i].slice(0, 90));
  }
  fs.writeFileSync(path.join(__dirname, 'image-map.json'), JSON.stringify(out, null, 2));
})();
