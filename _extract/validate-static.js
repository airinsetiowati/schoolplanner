const fs=require('fs'),path=require('path');
const root=process.cwd();
const files=[];
(function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){if(e.name==='node_modules'||e.name==='_extract'||e.name==='.git')continue;const p=path.join(d,e.name);e.isDirectory()?walk(p):e.name.endsWith('.html')&&files.push(p);}})(root);
let bad=[],hash=[],remote=[],ids=[];
for(const f of files){
  const html=fs.readFileSync(f,'utf8');
  const rel=path.relative(root,f);
  for(const m of html.matchAll(/(?:src|href)="([^"]+)"/g)){
    const u=m[1];
    if(u.startsWith('#')&&u.length>1){hash.push([rel,u]);continue;}
    if(u==='#'){hash.push([rel,u]);continue;}
    if(/^(https?:)?\/\//.test(u)){ if(/googleusercontent|aida|gstatic|googleapis/.test(u)&&!/fonts\.(googleapis|gstatic)/.test(u))remote.push([rel,u]); continue;}
    if(/^(mailto:|tel:|javascript:|data:)/.test(u))continue;
    const clean=u.split('?')[0].split('#')[0];
    if(!clean)continue;
    const target=path.resolve(path.dirname(f),clean);
    if(!fs.existsSync(target))bad.push([rel,u]);
  }
  for(const m of html.matchAll(/<img\b[^>]*src="([^"]+)"[^>]*>/g)){ if(/^https?:/.test(m[1])&&!/fonts/.test(m[1])) remote.push([rel,m[1]]); }
  const idMatches=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
  const seen=new Set(); for(const id of idMatches){ if(seen.has(id)) ids.push([rel,id]); seen.add(id); }
}
console.log('HTML files:',files.length);
console.log('\nMissing local targets:',bad.length); bad.forEach(x=>console.log('  ',x.join(' -> ')));
console.log('\nRemote non-font assets:',remote.length); remote.forEach(x=>console.log('  ',x.join(' -> ').slice(0,180)));
console.log('\nDuplicate IDs:',ids.length); ids.slice(0,40).forEach(x=>console.log('  ',x.join(' -> ')));
console.log('\nHash links:',hash.length); const counts={}; hash.forEach(([f,u])=>counts[u]=(counts[u]||0)+1); console.log(counts);
