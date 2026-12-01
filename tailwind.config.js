/** @type {import('tailwindcss').Config} */
const exportedConfig = require('./_extract/tailwind-config.json');

module.exports = {
  content: [
    './index.html',
    './pages/**/*.html',
    './assets/js/**/*.js',
    './assets/css/input.css',
  ],
  darkMode: exportedConfig.darkMode,
  theme: exportedConfig.theme,
  plugins: [],
};
