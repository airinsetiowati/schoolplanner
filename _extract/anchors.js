const fs = require('fs');
const path = require('path');
const dir = 'C:/schoolplanner/_extract/parts';
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.body.html'))) {
  const html = fs.readFileSync(path.join(dir, f), 'utf8');
  const anchors = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map(m => {
    const attrs = m[1]; const text = m[2].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
    const href = (attrs.match(/href="([^"]*)"/)||[])[1] || '';
    const dataPath = (attrs.match(/data-path="([^"]*)"/)||[])[1] || '';
    return {href, dataPath, text};
  });
  const interesting = anchors.filter(a => a.href === '#' || a.href === '' || a.href === 'javascript:void(0)');
  if (!interesting.length) continue;
  console.log('\n=== '+f.replace('.body.html','')+' ===');
  for (const a of interesting) console.log(`  [${a.dataPath||'-'}] "${a.text}"`);
}
