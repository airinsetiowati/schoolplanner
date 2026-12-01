/**
 * Vite configuration for SchoolPlanner GitHub Pages deployment.
 * base: '/schoolplanner/' ensures assets and routes work correctly
 * when the site is deployed at https://airinsetiowati.github.io/schoolplanner/
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/schoolplanner/',
});