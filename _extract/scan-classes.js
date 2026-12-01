const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, 'parts');
for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith('.js')) continue;
  const s = fs.readFileSync(path.join(dir, f), 'utf8');
  const re = /(?:className\s*=\s*|classList\.(?:add|remove)\()([^\n]{0,220})/g;
  let m;
  const lines = [];
  while ((m = re.exec(s))) lines.push(m[1].trim());
  if (lines.length) {
    console.log('==== ' + f);
    console.log(lines.slice(0, 40).join('\n'));
  }
}
