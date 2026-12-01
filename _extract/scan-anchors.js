const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, 'parts');
for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith('.body.html')) continue;
  const s = fs.readFileSync(path.join(dir, f), 'utf8');
  const mainStart = s.indexOf('<main');
  const main = mainStart >= 0 ? s.slice(mainStart) : s;
  const re = /<a\b[^>]*href="#"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  const seen = new Set();
  const lines = [];
  while ((m = re.exec(main))) {
    const text = m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (seen.has(text)) continue;
    seen.add(text);
    lines.push(`${f} :: ${text}`);
  }
  if (lines.length) console.log(lines.join('\n'));
}
