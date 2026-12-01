const fs = require('fs');
const path = require('path');
const dir = 'C:/schoolplanner/_extract/parts';
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.body.html'))) {
  const html = fs.readFileSync(path.join(dir, f), 'utf8');
  const hasAside = /<aside/.test(html);
  const hasHeader = /<header/.test(html);
  const hasMain = /<main/.test(html);
  const pl64 = /class="pl-64/.test(html);
  const firstTags = [...html.matchAll(/<(aside|header|main|div|nav|body)[^>]*class="([^"]*)"/g)].slice(0,5).map(m=>m[1]+':'+m[2].slice(0,90));
  console.log('\n'+f.replace('.body.html',''), 'aside='+hasAside, 'header='+hasHeader, 'main='+hasMain, 'pl64='+pl64);
  console.log(firstTags.join('\n'));
}
