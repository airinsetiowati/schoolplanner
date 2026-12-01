const fs = require('fs');
const path = require('path');
const root = process.cwd();
const pages = [
  'index.html',
  ...['admin', 'guru', 'siswa'].flatMap((r) =>
    fs
      .readdirSync(path.join(root, 'pages', r))
      .filter((f) => f.endsWith('.html'))
      .map((f) => `pages/${r}/${f}`)
  ),
];

const appJs = fs.readFileSync('assets/js/app.js', 'utf8');

for (const rel of pages) {
  const html = fs.readFileSync(rel, 'utf8');
  const scriptPaths = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)]
    .map((m) => path.resolve(path.dirname(rel), m[1]))
    .filter((p) => fs.existsSync(p));
  const js = scriptPaths.map((p) => fs.readFileSync(p, 'utf8')).join('\n') + '\n' + appJs;

  // Inline event handler names
  const handlers = [...html.matchAll(/\bon(?:click|submit|change|input|keyup|keydown|blur|focus)="([^"]*)"/g)].map((m) => m[1]);
  const called = new Set();
  for (const h of handlers) {
    for (const m of h.matchAll(/(?:^|[^\w.$])([A-Za-z_$][\w$]*)\s*\(/g)) {
      const name = m[1];
      if (['if', 'for', 'while', 'return', 'function', 'switch', 'catch', 'event', 'Number', 'String'].includes(name)) continue;
      called.add(name);
    }
  }
  const missing = [...called].filter((name) => {
    if (name === 'window' || name === 'document' || name === 'alert' || name === 'confirm') return false;
    const re = new RegExp(`(?:function\\s+${name}\\b|(?:const|let|var)\\s+${name}\\b|window\\.${name}\\s*=)`);
    return !re.test(js);
  });

  // getElementById references
  const pageJsMatch = js.match(/getElementById\('([^']+)'\)/g) || [];
  const referenced = new Set(pageJsMatch.map((s) => s.slice(16, -2)));
  const domIds = new Set([...html.matchAll(/\s(?<![\w-])id="([^"]+)"/g)].map((m) => m[1]));
  // dynamic ids created by scripts
  const created = new Set([...js.matchAll(/\.id\s*=\s*['"]([^'"]+)['"]/g)].map((m) => m[1]));
  const missingIds = [...referenced].filter((id) => !domIds.has(id) && !created.has(id));

  if (missing.length || missingIds.length) {
    console.log(`\n${rel}`);
    if (missing.length) console.log('  missing functions:', missing.join(', '));
    if (missingIds.length) console.log('  getElementById missing IDs:', missingIds.join(', '));
  }
}
