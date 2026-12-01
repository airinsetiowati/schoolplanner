const fs = require('fs');
const path = require('path');
const root = 'C:/schoolplanner/_extract/stitch_schoolplanner_web_ui_system';
const dirs = fs.readdirSync(root).filter(d => fs.statSync(path.join(root, d)).isDirectory());
for (const dir of dirs) {
  const file = path.join(root, dir, 'code.html');
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, 'utf8');
  const nav = [...html.matchAll(/data-path="([^"]+)"[^>]*>[\s\S]*?<span class="material-symbols-outlined[^"]*">([^<]+)<\/span>\s*<span[^>]*>([^<]*)<\/span>/g)].map(m => `${m[1]}:${m[3].trim()}`);
  const headings = [...html.matchAll(/<h[12][^>]*>([\s\S]*?)<\/h[12]>/g)].map(m => m[1].replace(/<[^>]+>/g,'').trim()).filter(Boolean).slice(0,8);
  const scripts = [...html.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1].trim()).filter(s => s && !s.startsWith('tailwind.config'));
  const forms = (html.match(/<form/g)||[]).length;
  const modals = (html.match(/role="dialog"|fixed inset-0|modal/gi)||[]).length;
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);
  console.log('\n=== '+dir+' ===');
  console.log('TITLE:', (html.match(/<title>([^<]*)<\/title>/)||[])[1] || '(none)');
  console.log('NAV:', nav.join(' | '));
  console.log('HEADINGS:', headings.join(' || '));
  console.log('FORMS:', forms, 'MODAL-ish:', modals, 'IDS:', ids.length);
  console.log('SCRIPTS:', scripts.length, scripts.map(s => s.length).join(','));
}
