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

for (const rel of pages) {
  const html = fs.readFileSync(rel, 'utf8');
  const main = html.slice(html.indexOf('<main'), html.lastIndexOf('</main>'));
  const buttons = [...main.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map((m) => {
    const attrs = m[1];
    const text = m[2]
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return {
      text,
      onclick: (attrs.match(/onclick="([^"]*)"/) || [])[1] || '',
      id: (attrs.match(/\bid="([^"]*)"/) || [])[1] || '',
      type: (attrs.match(/\btype="([^"]*)"/) || [])[1] || 'submit',
      title: (attrs.match(/\btitle="([^"]*)"/) || [])[1] || '',
      cls: (attrs.match(/\bclass="([^"]*)"/) || [])[1] || '',
    };
  });
  const links = [...main.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map((m) => {
    const attrs = m[1];
    return {
      href: (attrs.match(/\bhref="([^"]*)"/) || [])[1] || '',
      text: m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
      onclick: (attrs.match(/onclick="([^"]*)"/) || [])[1] || '',
      target: (attrs.match(/\btarget="([^"]*)"/) || [])[1] || '',
    };
  });
  const forms = [...main.matchAll(/<form\b([^>]*)>/g)].map((m) => ({
    onsubmit: (m[1].match(/onsubmit="([^"]*)"/) || [])[1] || '',
    id: (m[1].match(/\bid="([^"]*)"/) || [])[1] || '',
  }));

  console.log(`\n=== ${rel} (${buttons.length} buttons, ${links.length} links, ${forms.length} forms)`);
  for (const b of buttons) {
    const signals = [];
    if (b.onclick) signals.push('onclick=' + b.onclick);
    if (b.id) signals.push('#' + b.id);
    if (!b.onclick && !b.id && !b.type) signals.push('NO-HANDLER');
    console.log(`  BTN [${b.type}] "${b.text.slice(0, 52)}" ${signals.join(' | ')}`);
  }
  for (const l of links) {
    if (!l.href || l.href === '#' || l.onclick) {
      console.log(`  LINK "${l.text.slice(0, 42)}" href="${l.href}" ${l.onclick ? 'onclick=' + l.onclick : ''}`);
    }
  }
  for (const f of forms) {
    if (!f.onsubmit && !f.id) console.log('  FORM without id/onsubmit');
    else console.log(`  FORM ${f.id || ''} onsubmit="${f.onsubmit}"`);
  }
}
