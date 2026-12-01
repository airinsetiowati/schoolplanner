const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, 'parts');
for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith('.body.html')) continue;
  const s = fs.readFileSync(path.join(dir, f), 'utf8');
  const start = s.indexOf('<main');
  const end = s.lastIndexOf('</main>');
  const main = s.slice(start, end + 7);
  const scripts = (main.match(/<script/gi) || []).length;
  const styles = (main.match(/<style/gi) || []).length;
  console.log(f, 'scripts=' + scripts, 'styles=' + styles, 'len=' + main.length);
}
