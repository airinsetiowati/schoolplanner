/**
 * SchoolPlanner static site builder.
 *
 * Takes the original Stitch export fragments in `_extract/parts`, inserts each
 * page's <main> content into the matching role shell, rewires navigation and
 * assets, and writes the finished site to the project root.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PARTS = path.join(__dirname, 'parts');
const PAGES_DIR = path.join(ROOT, 'pages');
const PAGE_JS_DIR = path.join(ROOT, 'assets', 'js', 'pages');

const imageMap = JSON.parse(fs.readFileSync(path.join(__dirname, 'image-map.json'), 'utf8'));

const TEACHER_AVATAR_URL =
  'https://lh3.googleusercontent.com/aida/AEtjO1WBnvhGUgISFGM0tDpXUof6e5VoOQ-Ggw6z032A0dwpN1C7ZzBk3eVkWxaFUVlNVxqsqEjmkVHgHNTYIwy_luk05AfrVP9lL9yKoM1lbE_GrfRCjTONcseaM0C04471n3N4K9o2GxCQ1atfMdfJfw13uphl3--86RqeStDOYbv6uut5vukndfkJFesDYgz_WntbWc5pSEWksFHDRU-YEzxpZ5o3iyxCrIAwKQ0Y0nOnj4JbWMUHe6VJXGA';

const ROLE_NAV = {
  admin: {
    dashboard: 'dashboard.html',
    'data-siswa': 'data-siswa.html',
    'data-guru': 'data-guru.html',
    'data-kelas': 'data-kelas.html',
    'data-jurusan': 'data-jurusan.html',
    'mata-pelajaran': 'mata-pelajaran.html',
    jadwal: 'jadwal.html',
    ujian: 'data-ujian.html',
    kegiatan: 'kegiatan.html',
    profil: 'profil.html',
    keluar: '../../index.html?logout=1',
  },
  guru: {
    dashboard: 'dashboard.html',
    'jadwal-mengajar': 'jadwal.html',
    tugas: 'tugas.html',
    'ulangan-harian': 'ulangan-harian.html',
    kegiatan: 'kegiatan.html',
    profil: 'profil.html',
    login: '../../index.html?logout=1',
    keluar: '../../index.html?logout=1',
  },
  siswa: {
    dashboard: 'dashboard.html',
    'jadwal-pelajaran': 'jadwal.html',
    tugas: 'tugas.html',
    ujian: 'ujian.html',
    kegiatan: 'kegiatan.html',
    profil: 'profil.html',
    keluar: '../../index.html?logout=1',
  },
};

const PAGES = [
  // ------------------------------------------------------------------ admin
  {
    role: 'admin',
    slug: 'dashboard',
    src: 'dashboard_admin_schoolplanner',
    nav: 'dashboard',
    title: 'Dashboard Admin',
    description: 'Ringkasan operasional akademik, jadwal, ujian, dan agenda sekolah.',
  },
  {
    role: 'admin',
    slug: 'data-siswa',
    src: 'data_siswa_admin_schoolplanner',
    nav: 'data-siswa',
    title: 'Data Siswa',
    description: 'Kelola data induk siswa, kelas, jurusan, dan status aktif.',
  },
  {
    role: 'admin',
    slug: 'data-guru',
    src: 'data_guru_admin_schoolplanner',
    nav: 'data-guru',
    title: 'Data Guru',
    description: 'Kelola data guru, mata pelajaran, jabatan, dan beban mengajar.',
  },
  {
    role: 'admin',
    slug: 'data-kelas',
    src: 'data_kelas_admin_schoolplanner',
    nav: 'data-kelas',
    title: 'Data Kelas',
    description: 'Kelola rombongan belajar, wali kelas, ruang, dan kapasitas kelas.',
  },
  {
    role: 'admin',
    slug: 'data-jurusan',
    src: 'data_jurusan_admin_schoolplanner',
    nav: 'data-jurusan',
    title: 'Data Jurusan',
    description: 'Kelola program keahlian, konsentrasi, dan rombongan belajar.',
  },
  {
    role: 'admin',
    slug: 'mata-pelajaran',
    src: 'mata_pelajaran_admin_schoolplanner',
    nav: 'mata-pelajaran',
    title: 'Mata Pelajaran',
    description: 'Kelola mata pelajaran, guru pengampu, kelas, dan beban jam.',
  },
  {
    role: 'admin',
    slug: 'jadwal',
    src: 'jadwal_mengajar_guru_schoolplanner',
    nav: 'jadwal',
    title: 'Jadwal Sekolah',
    description: 'Jadwal pelajaran mingguan beserta ruang dan guru pengampu.',
  },
  {
    role: 'admin',
    slug: 'data-ujian',
    src: 'data_ujian_admin_schoolplanner',
    nav: 'ujian',
    title: 'Data Ujian',
    description: 'Kelola jadwal ujian, jenis asesmen, ruang, dan pengawas.',
  },
  {
    role: 'admin',
    slug: 'kegiatan',
    src: 'kegiatan_sekolah_admin_schoolplanner',
    nav: 'kegiatan',
    title: 'Kegiatan Sekolah',
    description: 'Kelola agenda, workshop, seminar, dan kegiatan sekolah.',
  },
  {
    role: 'admin',
    slug: 'profil',
    src: 'profil_admin_schoolplanner',
    nav: 'profil',
    title: 'Profil Administrator',
    description: 'Kelola profil, keamanan akun, dan preferensi administrator.',
  },

  // ------------------------------------------------------------------- guru
  {
    role: 'guru',
    slug: 'dashboard',
    src: 'dashboard_guru_schoolplanner',
    nav: 'dashboard',
    title: 'Dashboard Guru',
    description: 'Ringkasan jadwal mengajar, tugas, ulangan, dan agenda guru.',
  },
  {
    role: 'guru',
    slug: 'jadwal',
    src: 'jadwal_mengajar_guru_schoolplanner',
    nav: 'jadwal-mengajar',
    title: 'Jadwal Mengajar',
    description: 'Jadwal mengajar mingguan dalam tampilan tabel dan kalender.',
  },
  {
    role: 'guru',
    slug: 'tugas',
    src: 'tugas_guru_schoolplanner',
    nav: 'tugas',
    title: 'Tugas',
    description: 'Kelola tugas, tenggat, kelas, dan status pengumpulan siswa.',
  },
  {
    role: 'guru',
    slug: 'ulangan-harian',
    src: 'ulangan_harian_guru_schoolplanner',
    nav: 'ulangan-harian',
    title: 'Ulangan Harian',
    description: 'Kelola jadwal ulangan harian, kelas, dan status asesmen.',
  },
  {
    role: 'guru',
    slug: 'kegiatan',
    src: 'kegiatan_sekolah_guru_schoolplanner',
    nav: 'kegiatan',
    title: 'Kegiatan Sekolah',
    description: 'Agenda dan kegiatan sekolah yang relevan untuk guru.',
  },
  {
    role: 'guru',
    slug: 'profil',
    src: 'profil_guru_schoolplanner',
    nav: 'profil',
    title: 'Profil Guru',
    description: 'Kelola profil, data kepegawaian, dan keamanan akun guru.',
  },

  // ------------------------------------------------------------------ siswa
  {
    role: 'siswa',
    slug: 'dashboard',
    src: 'dashboard_siswa_schoolplanner',
    nav: 'dashboard',
    title: 'Dashboard Siswa',
    description: 'Ringkasan jadwal, tugas, ujian, dan kegiatan siswa.',
  },
  {
    role: 'siswa',
    slug: 'jadwal',
    src: 'jadwal_pelajaran_siswa_schoolplanner',
    nav: 'jadwal-pelajaran',
    title: 'Jadwal Pelajaran',
    description: 'Jadwal pelajaran mingguan dalam tampilan tabel dan mingguan.',
  },
  {
    role: 'siswa',
    slug: 'tugas',
    src: 'tugas_siswa_schoolplanner',
    nav: 'tugas',
    title: 'Tugas',
    description: 'Daftar tugas, tenggat, status pengumpulan, dan detail tugas.',
  },
  {
    role: 'siswa',
    slug: 'ujian',
    src: 'ujian_siswa_schoolplanner',
    nav: 'ujian',
    title: 'Ujian',
    description: 'Jadwal ujian, ruang, pengawas, dan informasi asesmen.',
  },
  {
    role: 'siswa',
    slug: 'kegiatan',
    src: 'kegiatan_sekolah_siswa_schoolplanner',
    nav: 'kegiatan',
    title: 'Kegiatan Sekolah',
    description: 'Agenda, kegiatan, dan arsip kegiatan sekolah untuk siswa.',
  },
  {
    role: 'siswa',
    slug: 'profil',
    src: 'profil_siswa_schoolplanner',
    nav: 'profil',
    title: 'Profil Siswa',
    description: 'Kelola profil siswa, data akademik, dan keamanan akun.',
  },
];

const BODY_CLASS = {
  admin: 'bg-surface text-on-surface antialiased min-h-screen',
  guru: 'bg-surface text-on-surface antialiased min-h-screen',
  siswa: 'bg-background font-body-md text-on-surface antialiased min-h-screen',
  login: 'bg-background text-on-surface antialiased min-h-screen',
};

function readPart(name) {
  return fs.readFileSync(path.join(PARTS, name), 'utf8');
}

function addClass(attrs, className) {
  const re = /\bclass="([^"]*)"/;
  if (re.test(attrs)) {
    return attrs.replace(re, (m, existing) => {
      const classes = existing.split(/\s+/).filter(Boolean);
      if (!classes.includes(className)) classes.push(className);
      return `class="${classes.join(' ')}"`;
    });
  }
  return `${attrs} class="${className}"`;
}

function setAttr(attrs, name, value) {
  const re = new RegExp(`(\\s${name}=")([^"]*)(")`);
  if (re.test(attrs)) {
    return attrs.replace(re, (m, p1, old, p3) => `${p1}${value}${p3}`);
  }
  return `${attrs} ${name}="${value}"`;
}

function localizeAssets(html, isLogin) {
  const base = isLogin ? 'assets/img/' : '../../assets/img/';
  return html.replace(/https:\/\/lh3\.googleusercontent\.com\/[^"'\s>]+/g, (url) => {
    if (url === TEACHER_AVATAR_URL) return `${base}avatar-teacher.jpg`;
    if (imageMap[url]) return `${base}${imageMap[url]}`;
    return `${base}logo.svg`;
  });
}

function extractMain(src) {
  const html = readPart(`${src}.body.html`);
  const start = html.indexOf('<main');
  if (start === -1) throw new Error(`No <main> found in ${src}`);
  const end = html.lastIndexOf('</main>');
  if (end === -1) throw new Error(`No closing </main> found in ${src}`);
  return html
    .slice(start, end + '</main>'.length)
    .replace(/<script\b[\s\S]*?<\/script>/gi, '');
}

function contentLinkTarget(text, role) {
  const t = text.replace(/\s+/g, ' ').trim().toLowerCase();
  const isAdmin = role === 'admin';
  if (t.includes('beranda')) return 'dashboard.html';
  if (t.includes('jadwal lengkap') || t.includes('seluruh jadwal') || t.includes('kalender jadwal')) {
    return 'jadwal.html';
  }
  if (t.includes('semua tugas') || t === 'tugas') return 'tugas.html';
  if (t.includes('semua ujian') || t.includes('kelola semua ujian')) {
    return isAdmin ? 'data-ujian.html' : 'ujian.html';
  }
  if (t.includes('agenda lengkap') || t.includes('kalender kegiatan') || t.includes('semua kegiatan')) {
    return 'kegiatan.html';
  }
  if (t.includes('arsip')) return 'kegiatan.html?filter=arsip';
  if (t.includes('matriks kompetensi')) return 'data-jurusan.html';
  if (t.includes('data siswa')) return isAdmin ? 'data-siswa.html' : null;
  if (t.includes('data guru')) return isAdmin ? 'data-guru.html' : null;
  if (t.includes('buku panduan')) return 'javascript:void(0)';
  return null;
}

function fixContentAnchors(html, role) {
  return html.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (full, attrs, inner) => {
    if (!/\bhref="#"/.test(attrs) && !/\bhref="javascript:void\(0\)"/.test(attrs)) return full;
    const text = inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const target = contentLinkTarget(text, role);
    if (!target) return full;
    let next = setAttr(attrs, 'href', target);
    if (target === 'javascript:void(0)') {
      next = setAttr(next, 'data-app-guide', 'panduan-guru');
    }
    return `<a${next}>${inner}</a>`;
  });
}

function processShell(role, activeNav) {
  let shell = readPart(`shell-${role}.html`);
  shell = shell.replace(/<!DOCTYPE[\s\S]*?<body>/, '').replace(/<\/body><\/html>\s*$/, '');

  // Work out the shell's own active/inactive nav treatments so every page keeps
  // the exact visual states from the export.
  let activeClass = '';
  let inactiveClass = '';
  const anchorRe = /<a\b([^>]*\bdata-path="([^"]+)"[^>]*)>/g;
  let match;
  while ((match = anchorRe.exec(shell))) {
    const attrs = match[1];
    const navKey = match[2];
    const classMatch = attrs.match(/\bclass="([^"]*)"/);
    if (!classMatch) continue;
    if (/\baria-current="page"/.test(attrs)) activeClass = classMatch[1];
    else if (!inactiveClass && navKey !== 'keluar' && navKey !== 'login') inactiveClass = classMatch[1];
  }

  shell = shell.replace(anchorRe, (full, attrs, navKey) => {
    let next = attrs.replace(/\s*aria-current="page"/g, '');
    const target = ROLE_NAV[role][navKey];

    if (navKey === 'keluar' || navKey === 'login') {
      if (target) next = setAttr(next, 'href', target);
      return `<a${next}>`;
    }

    if (target) next = setAttr(next, 'href', target);

    const classes = navKey === activeNav ? activeClass : inactiveClass;
    if (classes) next = setAttr(next, 'class', classes);
    if (navKey === activeNav) next = `${next} aria-current="page"`;

    return `<a${next}>`;
  });

  shell = shell.replace(/<aside\b([^>]*)>/, (m, attrs) => `<aside${addClass(attrs, 'app-sidebar')}>`);
  shell = shell.replace(/<header\b([^>]*)>/, (m, attrs) => {
    return `<header${addClass(attrs, 'app-header')}>\n` +
      `<button type="button" class="app-menu-toggle" data-menu-toggle aria-label="Buka menu navigasi" aria-expanded="false" aria-controls="app-sidebar">` +
      `<span class="material-symbols-outlined text-[23px]">menu</span></button>` +
      `<a class="app-mobile-brand" href="dashboard.html" aria-label="SchoolPlanner — Dashboard">` +
      `<img src="../../assets/img/logo.svg" alt=""><span>SchoolPlanner</span></a>`;
  });

  // Identify the header profile block for the shared profile menu.
  const headerAt = shell.indexOf('<header');
  if (headerAt !== -1) {
    let head = shell.slice(headerAt);
    const profileClasses = [
      'flex items-center gap-space-sm',
      'flex items-center gap-3 pl-2',
      'flex items-center gap-3 pl-space-sm',
    ];
    for (const cls of profileClasses) {
      const needle = `class="${cls}"`;
      if (head.includes(needle)) {
        head = head.replace(needle, `class="${cls} app-profile"`);
        break;
      }
    }
    shell = shell.slice(0, headerAt) + head;
  }

  shell = shell.replace(/<\/aside>/, '</aside>\n<div class="app-backdrop" data-app-backdrop aria-hidden="true"></div>');
  shell = shell.replace(/(<aside\b[^>]*>)/, '$1').replace(/<aside\b([^>]*)>/, (m, attrs) => {
    const withId = /\bid="/.test(attrs) ? attrs : `${attrs} id="app-sidebar"`;
    return `<aside${withId}>`;
  });

  return localizeAssets(shell, false);
}

function processMain(html, role, page) {
  let main = html;
  main = localizeAssets(main, false);
  main = fixContentAnchors(main, role);
  main = main.replace(/<main\b([^>]*)>/, (m, attrs) => `<main${addClass(attrs, 'app-main')} id="main-content" tabindex="-1">`);
  main = main.replace(/<img\b([^>]*?)\salt="([^"]*)"/gi, (m, attrs, alt) => {
    if (/loading=/.test(attrs)) return m;
    return `<img${attrs} alt="${alt}" loading="lazy" decoding="async"`;
  });

  // Admin has a Jadwal menu but the export only ships the teacher timetable.
  // Reuse the layout while adapting the teacher-specific copy to admin duties.
  if (page && page.role === 'admin' && page.slug === 'jadwal') {
    main = main
      .replace(/Jadwal Mengajar/g, 'Jadwal Sekolah')
      .replace(
        'Lihat jadwal pembelajaran yang harus dilakukan oleh Guru secara akurat dan terstruktur.',
        'Pantau jadwal pembelajaran seluruh kelas, guru, dan ruang secara terpusat dan akurat.'
      )
      .replace('Beban Mengajar Aktif', 'Beban Jadwal Aktif')
      .replace('Hak akses Guru bersifat', 'Akses admin bersifat')
      .replace('Hanya Lihat (Read-Only)', 'Kelola Penuh')
      .replace(
        'Penyesuaian shift, tukar jam, atau dispensasi ruang dikoordinasikan terpusat via Bidang Kurikulum.',
        'Penyesuaian shift, tukar jam, atau dispensasi ruang dapat dilakukan melalui panel Data Jadwal.'
      )
      .replace('Detail Sesi Mengajar', 'Detail Sesi Jadwal')
      .replace('Perhatian Guru:', 'Perhatian Admin:')
      .replace(
        'Pengaturan jam mengajar dikunci oleh sistem kurikulum. Guru tidak diizinkan mengubah waktu atau memindahkan kelas secara mandiri tanpa persetujuan Admin Kurikulum.',
        'Perubahan jadwal harus mempertimbangkan ketersediaan ruang dan guru pengampu agar tidak terjadi bentrok.'
      );
  }

  // Repair a dropped separator in the exported student detail modal.
  main = main.replace('TA 2024/2025 Genap  Terverifikasi Dapodik', 'TA 2024/2025 Genap • Terverifikasi Dapodik');

  return main;
}

function cleanScript(src, file) {
  let script = readPart(file);

  if (src === 'data_ujian_admin_schoolplanner') {
    const start = script.indexOf('// Ensure the Ujian menu');
    const end = script.indexOf('// Modal open & close handlers');
    if (start !== -1 && end > start) script = script.slice(0, start) + script.slice(end);
  }
  if (src === 'kegiatan_sekolah_admin_schoolplanner') {
    const start = script.indexOf('// Active Sidebar highlight enforcement');
    const end = script.indexOf('// Sample data store for Detail & Edit actions');
    if (start !== -1 && end > start) script = script.slice(0, start) + script.slice(end);
  }
  if (src === 'data_siswa_admin_schoolplanner') {
    // The detail modal has no separate "detailKelas" node; the badge already
    // displays the class. Drop the stale lookup that aborted the handler.
    script = script.replace(/\s*document\.getElementById\('detailKelas'\)\.textContent = kelas;/g, '');
  }
  return script;
}

function pageScriptNames(src) {
  const names = fs
    .readdirSync(PARTS)
    .filter((f) => f.startsWith(`${src}.script`) && f.endsWith('.js'))
    .sort();

  // The first data-guru script only re-highlights the old sidebar and would
  // override the shared shell navigation.
  if (src === 'data_guru_admin_schoolplanner') {
    return names.filter((f) => f !== 'data_guru_admin_schoolplanner.script1.js');
  }
  // script2 for data-siswa belongs to an older quick-add layout that is not
  // part of this export (missing formSection/studentQuickForm nodes).
  if (src === 'data_siswa_admin_schoolplanner') {
    return names.filter((f) => f !== 'data_siswa_admin_schoolplanner.script2.js');
  }
  return names;
}

function loginScript() {
  let script = readPart('halaman_login_schoolplanner.script1.js');
  script = script.replace(
    /setTimeout\(\(\) => \{[\s\S]*?\}, 900\);/,
    `setTimeout(() => {
        sessionStorage.setItem('sp_role', currentRole);
        sessionStorage.setItem('sp_user', identifier || 'Pengguna SchoolPlanner');
        if (document.getElementById('rememberMeCheckbox')?.checked) {
          localStorage.setItem('sp_role', currentRole);
        }
        window.location.href = 'pages/' + currentRole + '/dashboard.html';
      }, 750);`
  );
  return script;
}

function headTags(prefix, title, description, isLogin) {
  const p = isLogin ? '' : '../../';
  return `<meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="${description}">
  <meta name="theme-color" content="#004ac6">
  <title>${title} — SchoolPlanner</title>
  <link rel="icon" type="image/svg+xml" href="${p}assets/img/logo.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="${p}assets/css/styles.css">
  <link rel="stylesheet" href="${p}assets/css/app.css">`;
}

function writePage(def) {
  const main = processMain(extractMain(def.src), def.role, def);
  const shell = processShell(def.role, def.nav);
  const scripts = pageScriptNames(def.src);

  const pageJsFile = `${def.role}-${def.slug}.js`;
  if (scripts.length) {
    const combined = scripts.map((f) => `/* ${f} */\n${cleanScript(def.src, f)}`).join('\n\n');
    fs.writeFileSync(path.join(PAGE_JS_DIR, pageJsFile), combined);
  } else {
    try { fs.unlinkSync(path.join(PAGE_JS_DIR, pageJsFile)); } catch (_) {}
  }

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  ${headTags('', def.title, def.description, false)}
</head>
<body class="${BODY_CLASS[def.role]}" data-role="${def.role}" data-page="${def.slug}">
  <a class="app-skip-link" href="#main-content">Lewati ke konten</a>
  ${shell}
  ${main}
  <div id="app-toast-stack" aria-live="polite" aria-atomic="false"></div>
  ${scripts.length ? `<script src="../../assets/js/pages/${pageJsFile}"></script>` : ''}
  <script src="../../assets/js/app.js"></script>
</body>
</html>
`;

  const dir = path.join(PAGES_DIR, def.role);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${def.slug}.html`), html);
  return { def, scriptCount: scripts.length };
}

function writeLogin() {
  const body = readPart('halaman_login_schoolplanner.body.html');
  const start = body.indexOf('<main');
  const end = body.lastIndexOf('</main>');
  let main = body.slice(start, end + '</main>'.length).replace(/<script\b[\s\S]*?<\/script>/gi, '');
  main = localizeAssets(main, true);
  main = main.replace(/<main\b([^>]*)>/, (m, attrs) => `<main${attrs} id="main-content" tabindex="-1">`);
  main = main.replace(/<img\b([^>]*?)\salt="([^"]*)"/gi, (m, attrs, alt) => {
    if (/loading=/.test(attrs)) return m;
    return `<img${attrs} alt="${alt}" decoding="async"`;
  });

  fs.writeFileSync(path.join(PAGE_JS_DIR, 'login.js'), loginScript());

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  ${headTags('', 'Masuk', 'Masuk ke portal SchoolPlanner untuk administrator, guru, dan siswa.', true)}
</head>
<body class="${BODY_CLASS.login}" data-role="login" data-page="login">
  <a class="app-skip-link" href="#main-content">Lewati ke konten</a>
  ${main}
  <div id="app-toast-stack" aria-live="polite" aria-atomic="false"></div>
  <script src="assets/js/pages/login.js"></script>
  <script src="assets/js/app.js"></script>
</body>
</html>
`;
  fs.writeFileSync(path.join(ROOT, 'index.html'), html);
}

function main() {
  fs.mkdirSync(PAGES_DIR, { recursive: true });
  fs.mkdirSync(PAGE_JS_DIR, { recursive: true });

  writeLogin();
  const results = PAGES.map(writePage);
  console.log(`Built index.html + ${results.length} role pages.`);
  for (const r of results) {
    console.log(`  pages/${r.def.role}/${r.def.slug}.html  (${r.scriptCount} page script file(s))`);
  }
}

main();
