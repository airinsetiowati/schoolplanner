const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, 'parts');
for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith('.body.html')) continue;
  const s = fs.readFileSync(path.join(dir, f), 'utf8');
  const start = s.indexOf('<main');
  const end = s.lastIndexOf('</main>');
  const main = s.slice(start, end + 7);
  const re = /<button\b([^>]*)>([\s\S]*?)<\/button>/gi;
  let m;
  const out = [];
  while ((m = re.exec(main))) {
    const attrs = m[1];
    const text = m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 50);
    out.push(`[${text}] ${attrs.replace(/class="[^"]*"/g, '').trim().slice(0, 130)}`);
  }
  console.log('==== ' + f + ' (' + out.length + ')');
  console.log(out.slice(0, 30).join('\n'));
}
