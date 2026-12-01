/**
 * Vite configuration for SchoolPlanner GitHub Pages deployment.
 * base: '/schoolplanner/' ensures assets and routes work correctly
 * when the site is deployed at https://airinsetiowati.github.io/schoolplanner/
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = __dirname;

function collectHtmlEntries() {
  const entries = {};
  const roots = [path.join(ROOT_DIR, 'index.html')];

  const pagesDir = path.join(ROOT_DIR, 'pages');
  if (fs.existsSync(pagesDir)) {
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.name.endsWith('.html')) roots.push(full);
      }
    };
    walk(pagesDir);
  }

  for (const file of roots) {
    const relative = path.relative(ROOT_DIR, file).replace(/\\/g, '/');
    const key = relative.replace(/\.html$/, '');
    entries[key] = file;
  }
  return entries;
}

function copyStaticAssets() {
  return {
    name: 'schoolplanner-copy-static-assets',
    closeBundle() {
      const source = path.join(ROOT_DIR, 'assets');
      const destination = path.join(ROOT_DIR, 'dist', 'assets');
      if (!fs.existsSync(source)) return;
      fs.rmSync(destination, { recursive: true, force: true });
      fs.cpSync(source, destination, { recursive: true });
    },
  };
}

export default defineConfig({
  plugins: [react(), copyStaticAssets()],
  base: '/schoolplanner/',
  build: {
    rollupOptions: {
      input: collectHtmlEntries(),
    },
  },
});