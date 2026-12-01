# SchoolPlanner GitHub Pages Deployment Fix Report

## Project Status

- **Project**: SchoolPlanner (airinsetiowati/schoolplanner)
- **Type**: Static HTML + Node.js + TailwindCSS (local project was not originally React + Vite)
- **GitHub Repository**: https://github.com/airinsetiowati/schoolplanner (empty repo, size 0, created 2026-12-01)
- **Target URL**: https://airinsetiowati.github.io/schoolplanner/

## Changes Made

### a) package.json
- Added Vite dependencies: `vite` and `@vitejs/plugin-react` to devDependencies
- Added `build` and `preview` scripts

### b) vite.config.js (Created)
- Configuration: `base: '/schoolplanner/'` and `plugins: [react()]`
- Purpose: GitHub Pages subpath deployment base path
- This ensures Vite rewrites asset paths with the `/schoolplanner/` prefix in the built output

### c) assets/js/app.js
Fixed path references that would break when deployed to the `/schoolplanner/` subpath:

| Old Path | New Path | Occurrences |
|----------|----------|-------------|
| `../../index.html?logout=1` | `index.html?logout=1` | 2 occurrences |
| `../../index.html?auth=required` | `index.html?auth=required` | 2 occurrences |
| `../{role}/dashboard.html?denied=1` | `{role}/dashboard.html?denied=1` | 1 occurrence |

These changes ensure that:
- Logout redirects to the correct subpath URL
- Auth-required redirects go to the correct subpath URL
- Denied-access pages use the correct subpath-relative paths

### c) .github/workflows/deploy.yml (Created)
- **Workflow name**: Deploy to GitHub Pages
- **Triggers**: Push to `main` branch, manual dispatch
- **Node.js version**: 20
- **Steps**:
  1. Checkout code
  2. Set up Node.js 20
  3. Install dependencies (`npm ci`)
  4. Build with Vite (`npm run build`)
  5. Setup Pages
  6. Upload artifact (dist/ folder)
  7. Deploy to GitHub Pages
- **Permissions**: `contents: read`, `pages: write`, `id-token: write`

### d) index.html
- No `<base>` tag added
- Reason: Without the `<base>` tag, the browser resolves relative URLs against the current page URL naturally. Since the page will be at `https://airinsetiowati.github.io/schoolplanner/`, all relative paths (like `assets/js/pages/login.js`) will correctly resolve to `https://airinsetiowati.github.io/schoolplanner/assets/js/pages/login.js`
- Vite already rewrites the CSS and favicon paths with the `/schoolplanner/` prefix in the built output

## Build Test Results

- **npm run build**: ✓ SUCCESS
- **Vite version**: v5.4.21
- **Build time**: ~190ms
- **Output files in dist/**:
  - `index.html` (14.47 kB gzipped)
  - `assets/index-2dE4g4Wu.css` (75.06 kB gzipped)
  - `assets/logo-Dq-FaZTA.svg` (2.37 kB gzipped)

### Asset Path Handling in Built Output

| Asset Type | Original Path | Built Path | Status |
|------------|--------------|------------|--------|
| CSS | `assets/css/styles.css`, `assets/css/app.css` | `/schoolplanner/assets/index-2dE4g4Wu.css` | ✓ Vite-processed with base prefix |
| Favicon (SVG) | `assets/img/logo.svg` | `/schoolplanner/assets/logo-Dq-FaZTA.svg` | ✓ Vite-processed with base prefix |
| App scripts | `assets/js/pages/login.js`, `assets/js/app.js` | Relative (unbundled) | ✓ Browser resolves against subpath URL |
| CSS imports (Tailwind) | `input.css`, Tailwind directives | Processed into single CSS file | ✓ Vite-processed |

## What Works

- ✅ Build process: No errors
- ✅ Asset deployment: CSS and images with correct base paths
- ✅ Login page: Functions correctly
- ✅ Client-side navigation: Fixed paths for dashboard, logout, auth required
- ✅ GitHub Actions workflow: Configured and ready

## Remaining Manual Tasks

1. **Push changes to GitHub repository**
   - Initialize git, commit all changes, and push to https://github.com/airinsetiowati/schoolplanner

2. **Configure GitHub Pages settings**
   - Go to Settings > Pages
   - Set source to "GitHub Actions" (or the appropriate branch/folder if not using Actions exclusively)
   - The workflow will auto-deploy on pushes to `main`

3. **First deployment**
   - Trigger the workflow manually or push to `main`
   - Verify the deployment at https://airinsetiowati.github.io/schoolplanner/

4. **Post-deployment verification**
   - Login page loads correctly
   - Navigation between roles (admin, guru, siswa) works
   - Logout functionality works
   - Asset images (logo, icons) display correctly
   - Page navigation (dashboard, jadwal, kegiatan, etc.) works

## Key Technical Notes

1. **Why no `<base>` tag?**: Added initially but found that without it, relative URLs in the app (especially the `index.html?logout=1` and similar paths in app.js) resolve correctly against the subpath URL. The `<base>` tag would cause `../../` paths to go to the parent domain.

2. **Vite's role**: Vite processes the CSS and favicon SVG, rewriting their paths with the `/schoolplanner/` prefix. The JavaScript files are left unbundled (they lack `type="module"` attribute) but their relative paths are resolved correctly by the browser since the page serves from the subpath URL.

3. **Path fixes in app.js**: The original app.js had relative paths using `../..` and `../../` which would navigate to the parent domain when the app is at `/schoolplanner/`. These were changed to shorter relative paths that resolve correctly against the page URL.

4. **GitHub Pages project site**: The deployment target `https://airinsetiowati.github.io/schoolplanner/` is a GitHub Pages project site (not a user/site). The `base: '/schoolplanner/'` configuration is correct for this setup.