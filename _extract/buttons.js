const fs = require('fs');
const path = require('path');
const dir = 'C:/schoolplanner/_extract/parts';
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.body.html'))) {
  const html = fs.readFileSync(path.join(dir, f), 'utf8');
  const btns = [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map(m => {
    const attrs = m[1]; const text = m[2].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
    const onclick = (attrs.match(/onclick="([^"]*)"/)||[])[1] || '';
    const id = (attrs.match(/id="([^"]*)"/)||[])[1] || '';
    const cls = (attrs.match(/class="([^"]*)"/)||[])[1] || '';
    return {text, onclick, id, cls};
  });
  const dead = btns.filter(b => !b.onclick && !b.id && !/type="submit"/.test(b.cls));
  console.log('\n=== '+f.replace('.body.html','')+' === buttons='+btns.length);
  // print all buttons with text, onclick/id to audit
  for (const b of btns) {
    if (b.text.length > 90) continue;
    console.log(`  ${b.id?'#'+b.id:''} ${b.onclick?'ONCLICK='+b.onclick.slice(0,50):''} "${b.text}"`);
  }
}
