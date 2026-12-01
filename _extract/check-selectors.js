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
  const pageJs = scriptPaths.filter((p) => !p.endsWith('app.js')).map((p) => fs.readFileSync(p, 'utf8')).join('\n');
  if (!pageJs) continue;

  const domIds = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const createdIds = new Set([...pageJs.matchAll(/\.id\s*=\s*['"]([^'"]+)['"]/g)].map((m) => m[1]));
  const htmlStringIds = new Set(
    [...pageJs.matchAll(/id=["']([^"']+)["']/g)].map((m) => m[1]).filter((id) => !id.includes('${'))
  );
  const missing = new Set();
  for (const m of pageJs.matchAll(/querySelector(?:All)?\(\s*['"`]([^'"`]+)['"`]/g)) {
    const sel = m[1];
    for (const idm of sel.matchAll(/#([A-Za-z][\w-]*)/g)) {
      const id = idm[1];
      if (!domIds.has(id) && !createdIds.has(id) && !htmlStringIds.has(id)) missing.add(id);
    }
  }
  if (missing.size) console.log(rel, '->', [...missing].join(', '));
}
