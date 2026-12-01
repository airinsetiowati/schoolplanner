const fs = require('fs');
const path = require('path');
const root = 'C:/schoolplanner/_extract/stitch_schoolplanner_web_ui_system';
const out = 'C:/schoolplanner/_extract/parts';
fs.mkdirSync(out, {recursive:true});
const dirs = fs.readdirSync(root).filter(d => fs.statSync(path.join(root, d)).isDirectory());
for (const dir of dirs) {
  const file = path.join(root, dir, 'code.html');
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, 'utf8');
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  const body = bodyMatch ? bodyMatch[1] : '';
  fs.writeFileSync(path.join(out, dir + '.body.html'), body);
  const scripts = [...html.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(m => m[1].trim())
    .filter(s => s && !s.startsWith('tailwind.config') && !s.includes('tailwind.config='));
  scripts.forEach((s, i) => {
    fs.writeFileSync(path.join(out, `${dir}.script${i+1}.js`), s);
  });
}
console.log('done');
