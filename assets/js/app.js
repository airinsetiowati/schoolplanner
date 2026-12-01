/* ==========================================================================
   SchoolPlanner shared application behaviour
   - responsive sidebar drawer
   - notifications + profile menus
   - command palette (global search)
   - toast notifications
   - working utility buttons (export, print, pagination, quick actions)
   ========================================================================== */
(function () {
  'use strict';

  const body = document.body;
  const role = body.getAttribute('data-role') || 'guest';
  const page = body.getAttribute('data-page') || '';
  const isLoginPage = role === 'login';
  const isDashboard = page === 'dashboard';

  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));

  const ICONS = {
    dashboard: 'grid_view',
    profile: 'manage_accounts',
    task: 'assignment',
    exam: 'school',
    schedule: 'calendar_month',
    activity: 'event_upcoming',
    class: 'meeting_room',
    student: 'school',
    teacher: 'person_apron',
    subject: 'auto_stories',
    department: 'account_tree',
    logout: 'logout',
    settings: 'settings',
    help: 'help',
    check: 'check_circle',
    info: 'info',
    warning: 'warning',
    download: 'download',
    add: 'add',
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ------------------------------------------------------------------ toast */

  function toastStack() {
    let stack = $('#app-toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'app-toast-stack';
      stack.setAttribute('aria-live', 'polite');
      stack.setAttribute('aria-atomic', 'false');
      document.body.appendChild(stack);
    }
    return stack;
  }

  function toast(message, options) {
    const opts = options || {};
    const stack = toastStack();
    const node = document.createElement('div');
    const type = opts.type || 'info';
    node.className = 'app-toast' + (type !== 'info' ? ` is-${type}` : '');
    node.setAttribute('role', type === 'error' ? 'alert' : 'status');

    const icon = type === 'error' ? 'error' : type === 'success' ? 'check_circle' : 'info';
    node.innerHTML =
      `<span class="material-symbols-outlined" aria-hidden="true">${icon}</span>` +
      `<div>${opts.title ? `<strong>${escapeHtml(opts.title)}</strong>` : ''}<span>${escapeHtml(message)}</span></div>` +
      `<button type="button" aria-label="Tutup notifikasi" data-toast-close>` +
      `<span class="material-symbols-outlined" aria-hidden="true" style="font-size:1.05rem">close</span></button>`;

    stack.appendChild(node);
    const remove = () => {
      if (!node.isConnected) return;
      node.classList.add('is-leaving');
      window.setTimeout(() => node.remove(), 200);
    };
    node.querySelector('[data-toast-close]').addEventListener('click', remove);
    window.setTimeout(remove, opts.duration || 4200);
    return node;
  }

  // Page scripts use native alert() for lightweight feedback. Replace it with
  // the design-system toast so the experience stays consistent.
  window.alert = function (message) {
    toast(String(message == null ? '' : message), { title: 'Informasi', duration: 4800 });
  };
  window.SchoolPlanner = window.SchoolPlanner || {};
  window.SchoolPlanner.apiBase = (window.SCHOOLPLANNER_API_BASE || '').replace(/\/+$/, '');
  window.SchoolPlanner.apiUrl = function (path) {
    const value = String(path || '');
    if (/^https?:\/\//i.test(value)) return value;
    const base = window.SchoolPlanner.apiBase || '';
    if (!base) return value;
    return base + (value.startsWith('/') ? value : '/' + value);
  };
  window.SchoolPlanner.toast = toast;

  /* --------------------------------------------------------------- drawer */

  const sidebar = $('.app-sidebar');
  const backdrop = $('[data-app-backdrop]');
  const menuToggle = $('[data-menu-toggle]');
  const mobileQuery = window.matchMedia('(max-width: 1023.98px)');

  function setDrawer(open) {
    if (!sidebar) return;
    sidebar.classList.toggle('is-open', open);
    if (backdrop) backdrop.classList.toggle('is-visible', open);
    body.classList.toggle('app-drawer-open', open);
    if (menuToggle) menuToggle.setAttribute('aria-expanded', String(open));
  }

  if (menuToggle) {
    menuToggle.addEventListener('click', () => {
      setDrawer(!sidebar.classList.contains('is-open'));
    });
  }
  if (backdrop) backdrop.addEventListener('click', () => setDrawer(false));
  if (sidebar) {
    $$('a', sidebar).forEach((link) => {
      link.addEventListener('click', () => {
        if (mobileQuery.matches) setDrawer(false);
      });
    });
  }
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setDrawer(false);
  });
  if (mobileQuery.addEventListener) {
    mobileQuery.addEventListener('change', (event) => {
      if (!event.matches) setDrawer(false);
    });
  }

  /* ------------------------------------------------------- header controls */

  const header = $('.app-header');
  const profile = $('.app-profile');
  const notificationButton = header
    ? $('button[aria-label="Notifikasi"]', header) ||
      $$('button', header).find((btn) => btn.querySelector('.material-symbols-outlined')?.textContent.trim() === 'notifications')
    : null;

  let openPopover = null;

  function closePopover() {
    if (!openPopover) return;
    openPopover.hidden = true;
    if (openPopover._trigger) openPopover._trigger.setAttribute('aria-expanded', 'false');
    openPopover = null;
  }

  function togglePopover(popover, trigger) {
    if (openPopover === popover) {
      closePopover();
      return;
    }
    closePopover();
    popover.hidden = false;
    popover._trigger = trigger;
    if (trigger) trigger.setAttribute('aria-expanded', 'true');
    openPopover = popover;
  }

  function buildNotificationPopover() {
    const pop = document.createElement('div');
    pop.className = 'app-popover';
    pop.id = 'app-notification-popover';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'Notifikasi');
    pop.hidden = true;
    pop.innerHTML =
      `<div class="app-popover-title">` +
      `<div><strong class="text-[13px] font-semibold text-on-surface">Notifikasi</strong>` +
      `<p class="font-label-sm text-label-sm text-on-surface-variant">Belum ada pembaruan terbaru</p></div>` +
      `<span class="px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-label-sm text-label-sm font-semibold">0 baru</span>` +
      `</div>` +
      `<div class="app-popover-list">` +
      `<div class="p-4 text-center text-outline font-body-sm text-body-sm">Belum ada notifikasi baru.</div>` +
      `</div>`;
    document.body.appendChild(pop);
    return pop;
  }

  let notificationPopover = null;

  if (notificationButton) {
    if (!notificationButton.hasAttribute('aria-haspopup')) {
      notificationButton.setAttribute('aria-haspopup', 'dialog');
      notificationButton.setAttribute('aria-expanded', 'false');
    }
    notificationButton.addEventListener('click', (event) => {
      event.stopPropagation();
      if (!notificationPopover) notificationPopover = buildNotificationPopover();
      togglePopover(notificationPopover, notificationButton);
    });

    // On phones the inline header search field is hidden, so expose the same
    // command palette through a compact search button next to notifications.
    const mobileSearch = document.createElement('button');
    mobileSearch.type = 'button';
    mobileSearch.className = 'app-mobile-search';
    mobileSearch.setAttribute('aria-label', 'Pencarian');
    mobileSearch.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">search</span>';
    mobileSearch.addEventListener('click', (event) => {
      event.stopPropagation();
      openPalette('');
    });
    notificationButton.parentNode.insertBefore(mobileSearch, notificationButton);
  }

  function buildProfilePopover() {
    const pop = document.createElement('div');
    pop.className = 'app-popover';
    pop.id = 'app-profile-popover';
    pop.setAttribute('role', 'menu');
    pop.hidden = true;

    const nameNode = profile?.querySelector('.flex-col span');
    const roleNode = profile?.querySelector('.flex-col span + span');
    const name = nameNode ? nameNode.textContent.trim() : 'Pengguna SchoolPlanner';
    const roleLabel = roleNode ? roleNode.textContent.trim() : 'Akun Sekolah';

    const profileHref = role === 'login' ? '#' : 'profil.html';
    const logoutHref = role === 'login' ? '#' : 'index.html?logout=1';

    pop.innerHTML =
      `<div class="app-popover-title">` +
      `<div class="min-w-0"><strong class="block text-[13px] font-semibold text-on-surface truncate">${escapeHtml(name)}</strong>` +
      `<p class="font-label-sm text-label-sm text-on-surface-variant truncate">${escapeHtml(roleLabel)}</p></div>` +
      `<span class="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0">` +
      `<span class="material-symbols-outlined text-on-primary text-[18px]">person</span></span></div>` +
      `<div class="app-popover-list" role="none">` +
      `<a class="app-popover-item" href="${profileHref}" role="menuitem"><span class="material-symbols-outlined">manage_accounts</span>` +
      `<span><span class="font-label-lg text-label-lg">Profil Saya</span><small>Data pribadi dan informasi akun</small></span></a>` +
      `<a class="app-popover-item" href="${profileHref}#keamanan" role="menuitem"><span class="material-symbols-outlined">lock</span>` +
      `<span><span class="font-label-lg text-label-lg">Keamanan Akun</span><small>Ubah kata sandi dan verifikasi</small></span></a>` +
      `<button type="button" class="app-popover-item" role="menuitem" data-profile-help>` +
      `<span class="material-symbols-outlined">help</span>` +
      `<span><span class="font-label-lg text-label-lg">Bantuan</span><small>Hubungi tim IT sekolah</small></span></button>` +
      `</div>` +
      `<div class="app-popover-footer">` +
      `<a class="app-popover-item is-danger" href="${logoutHref}" role="menuitem" data-logout>` +
      `<span class="material-symbols-outlined">logout</span><span class="font-label-lg text-label-lg">Keluar dari Portal</span></a>` +
      `</div>`;

    pop.addEventListener('click', (event) => {
      if (event.target.closest('[data-profile-help]')) {
        closePopover();
        showInfoModal(
          'Bantuan SchoolPlanner',
          '<p>Hubungi tim IT sekolah pada jam kerja (07.00–15.00 WIB) melalui ekstensi <strong>401</strong> atau surel <strong>it@smkn-unggul.sch.id</strong>.</p><p class="mt-2">Sertakan tangkapan layar dan jelaskan halaman yang bermasalah agar penanganan lebih cepat.</p>'
        );
      }
    });
    document.body.appendChild(pop);
    return pop;
  }

  let profilePopover = null;

  if (profile) {
    profile.setAttribute('tabindex', '0');
    profile.setAttribute('role', 'button');
    profile.setAttribute('aria-haspopup', 'menu');
    profile.setAttribute('aria-expanded', 'false');
    const openProfile = (event) => {
      event.stopPropagation();
      if (!profilePopover) profilePopover = buildProfilePopover();
      togglePopover(profilePopover, profile);
    };
    profile.addEventListener('click', openProfile);
    profile.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openProfile(event);
      }
    });
  }

  document.addEventListener('click', (event) => {
    if (openPopover && !openPopover.contains(event.target)) closePopover();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closePopover();
  });

  /* -------------------------------------------------------- info/help modal */

  function showInfoModal(title, html) {
    let modal = document.getElementById('app-info-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'app-info-modal';
      modal.className = 'fixed inset-0 z-[110] hidden items-center justify-center p-space-md bg-inverse-surface/50 backdrop-blur-sm';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.innerHTML =
        `<div class="w-full max-w-lg rounded-xl bg-surface-container-lowest shadow-xl overflow-hidden">` +
        `<div class="flex items-center justify-between gap-space-md px-space-lg py-space-md border-b border-surface-container">` +
        `<h2 class="font-headline-sm text-headline-sm font-semibold text-on-surface" data-info-title></h2>` +
        `<button type="button" class="p-1.5 rounded-lg text-outline hover:text-on-surface hover:bg-surface-container transition-colors" data-info-close aria-label="Tutup">` +
        `<span class="material-symbols-outlined">close</span></button></div>` +
        `<div class="p-space-lg font-body-md text-body-md text-on-surface-variant leading-relaxed" data-info-body></div>` +
        `<div class="px-space-lg pb-space-lg flex justify-end">` +
        `<button type="button" class="h-10 px-5 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg shadow-sm hover:opacity-90 transition-all" data-info-close>Tutup</button>` +
        `</div></div>`;
      document.body.appendChild(modal);
      modal.addEventListener('click', (event) => {
        if (event.target === modal || event.target.closest('[data-info-close]')) {
          modal.classList.add('hidden');
          modal.classList.remove('flex');
          document.body.style.overflow = '';
        }
      });
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !modal.classList.contains('hidden')) {
          modal.classList.add('hidden');
          modal.classList.remove('flex');
          document.body.style.overflow = '';
        }
      });
    }
    modal.querySelector('[data-info-title]').textContent = title;
    modal.querySelector('[data-info-body]').innerHTML = html;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.style.overflow = 'hidden';
    modal.querySelector('[data-info-close]').focus();
  }

  /* --------------------------------------------------------- command palette */

  function navItems() {
    const items = [];
    $$('.app-sidebar nav a').forEach((link) => {
      const path = link.getAttribute('data-path');
      if (path === 'keluar' || path === 'login') return;
      const label = link.textContent.replace(/\s+/g, ' ').trim();
      const href = link.getAttribute('href');
      if (!label || !href || href === '#') return;
      const icon = link.querySelector('.material-symbols-outlined')?.textContent.trim() || ICONS.dashboard;
      items.push({ label, href, icon, hint: 'Buka halaman' });
    });
    return items;
  }

  function quickActions() {
    if (!isDashboard) return [];
    if (role === 'admin') {
      return [
        { label: 'Tambah Siswa', href: 'data-siswa.html?action=add', icon: 'person_add', hint: 'Aksi cepat dashboard' },
        { label: 'Tambah Guru', href: 'data-guru.html?action=add', icon: 'person_add', hint: 'Aksi cepat dashboard' },
        { label: 'Buat Kegiatan', href: 'kegiatan.html?action=add', icon: 'add_circle', hint: 'Aksi cepat dashboard' },
      ];
    }
    if (role === 'guru') {
      return [
        { label: 'Berikan Tugas', href: 'tugas.html?action=add', icon: 'add_task', hint: 'Aksi cepat dashboard' },
        { label: 'Buat Ulangan', href: 'ulangan-harian.html?action=add', icon: 'quiz', hint: 'Aksi cepat dashboard' },
      ];
    }
    if (role === 'siswa') {
      return [
        { label: 'Lihat Tugas', href: 'tugas.html', icon: 'assignment', hint: 'Aksi cepat dashboard' },
        { label: 'Lihat Ujian', href: 'ujian.html', icon: 'school', hint: 'Aksi cepat dashboard' },
      ];
    }
    return [];
  }

  let palette = null;
  let paletteInput = null;
  let paletteResults = null;
  let paletteActiveIndex = 0;
  let paletteItems = [];

  function ensurePalette() {
    if (palette) return palette;
    palette = document.createElement('div');
    palette.className = 'app-palette';
    palette.id = 'app-search-palette';
    palette.setAttribute('role', 'dialog');
    palette.setAttribute('aria-modal', 'true');
    palette.setAttribute('aria-label', 'Pencarian global');
    palette.innerHTML =
      `<div class="app-palette-panel">` +
      `<div class="app-palette-search">` +
      `<span class="material-symbols-outlined">search</span>` +
      `<input type="text" placeholder="Cari halaman, jadwal, tugas, atau kegiatan..." autocomplete="off" aria-label="Kata kunci pencarian" aria-controls="app-palette-results">` +
      `<span class="app-palette-hint">Esc</span></div>` +
      `<div class="app-palette-results" id="app-palette-results" role="listbox"></div>` +
      `<div class="app-palette-footer"><span>↑ ↓ untuk memilih · Enter untuk membuka</span><span class="hidden sm:inline">Ctrl / ⌘ + K</span></div>` +
      `</div>`;
    document.body.appendChild(palette);

    paletteInput = palette.querySelector('input');
    paletteResults = palette.querySelector('#app-palette-results');

    palette.addEventListener('click', (event) => {
      if (event.target === palette) closePalette();
    });

    paletteInput.addEventListener('input', () => {
      paletteActiveIndex = 0;
      renderPalette(paletteInput.value);
    });

    paletteInput.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closePalette();
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        paletteActiveIndex = Math.min(paletteActiveIndex + 1, paletteItems.length - 1);
        paintPaletteActive();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        paletteActiveIndex = Math.max(paletteActiveIndex - 1, 0);
        paintPaletteActive();
      } else if (event.key === 'Enter') {
        event.preventDefault();
        const item = paletteItems[paletteActiveIndex];
        if (item) {
          window.location.href = item.href;
        }
      }
    });

    return palette;
  }

  function renderPalette(query) {
    const normalized = (query || '').toLowerCase().trim();
    const pageItems = navItems().filter((item) => {
      if (!normalized) return true;
      return (item.label + ' ' + item.hint).toLowerCase().includes(normalized);
    });
    const actions = quickActions().filter((item) => {
      if (!normalized) return true;
      return (item.label + ' ' + item.hint).toLowerCase().includes(normalized);
    });

    paletteItems = actions.concat(pageItems);
    paletteActiveIndex = Math.min(paletteActiveIndex, Math.max(paletteItems.length - 1, 0));

    if (!paletteItems.length) {
      paletteResults.innerHTML = `<div class="app-palette-empty">Tidak ada hasil untuk “${escapeHtml(query)}”. Coba kata kunci lain.</div>`;
      return;
    }

    let html = '';
    let index = 0;
    if (actions.length) {
      html += `<div class="app-palette-section">Aksi cepat</div>`;
      actions.forEach((item) => {
        html += paletteItemHtml(item, index++);
      });
    }
    if (pageItems.length) {
      html += `<div class="app-palette-section">Halaman ${role === 'admin' ? 'Admin' : role === 'guru' ? 'Guru' : role === 'siswa' ? 'Siswa' : ''}</div>`;
      pageItems.forEach((item) => {
        html += paletteItemHtml(item, index++);
      });
    }
    paletteResults.innerHTML = html;
    paintPaletteActive();
  }

  function paletteItemHtml(item, index) {
    return `<button type="button" class="app-palette-result${index === paletteActiveIndex ? ' is-active' : ''}" role="option" data-index="${index}" data-href="${escapeHtml(item.href)}">` +
      `<span class="app-palette-icon"><span class="material-symbols-outlined">${escapeHtml(item.icon)}</span></span>` +
      `<span class="min-w-0"><span class="block font-label-lg text-label-lg truncate">${escapeHtml(item.label)}</span>` +
      `<small>${escapeHtml(item.hint)}</small></span>` +
      `<span class="material-symbols-outlined ml-auto text-outline text-[18px]">arrow_forward</span></button>`;
  }

  function paintPaletteActive() {
    if (!paletteResults) return;
    $$('.app-palette-result', paletteResults).forEach((node, index) => {
      node.classList.toggle('is-active', index === paletteActiveIndex);
      if (index === paletteActiveIndex) node.setAttribute('aria-selected', 'true');
      else node.removeAttribute('aria-selected');
    });
    const active = paletteResults.querySelector('.app-palette-result.is-active');
    if (active) active.scrollIntoView({ block: 'nearest' });
  }

  function openPalette(query) {
    ensurePalette();
    palette.classList.add('is-open');
    palette.setAttribute('aria-hidden', 'false');
    paletteInput.value = query || '';
    paletteActiveIndex = 0;
    renderPalette(paletteInput.value);
    window.setTimeout(() => paletteInput.focus(), 30);
  }

  function closePalette() {
    if (!palette) return;
    palette.classList.remove('is-open');
    palette.setAttribute('aria-hidden', 'true');
    if (document.activeElement && palette.contains(document.activeElement)) document.activeElement.blur();
  }

  ensurePalette();
  palette.addEventListener('click', (event) => {
    const result = event.target.closest('[data-href]');
    if (result) window.location.href = result.getAttribute('data-href');
  });

  $$('.app-header input[type="text"]').forEach((input) => {
    input.setAttribute('autocomplete', 'off');
    input.addEventListener('focus', () => openPalette(input.value));
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        openPalette(input.value);
      }
    });
  });

  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openPalette('');
    }
  });

  /* ------------------------------------------------------- utility buttons */

  function downloadBlob(filename, content, mime) {
    const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  function csvEscape(value) {
    const text = String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
    return `"${text.replace(/"/g, '""')}"`;
  }

  function exportNearestData(trigger) {
    const scope = trigger.closest('section') || trigger.closest('.app-main') || document;
    const table = scope.querySelector('table') || document.querySelector('.app-main table');
    if (table) {
      const rows = $$('tr', table);
      const csv = rows
        .map((row) =>
          $$('th, td', row)
            .map((cell) => csvEscape(cell.innerText))
            .join(',')
        )
        .join('\r\n');
      const name = `${role}-${page}-${new Date().toISOString().slice(0, 10)}.csv`;
      downloadBlob(name, '\ufeff' + csv, 'text/csv;charset=utf-8');
      toast('Data berhasil diekspor ke berkas CSV.', { title: 'Ekspor selesai', type: 'success' });
      return;
    }

    const title = document.querySelector('.app-main h1')?.innerText || 'SchoolPlanner';
    const text = `${title}\n${new Date().toLocaleString('id-ID')}\n\nRingkasan halaman ${page} (${role}).\n`;
    downloadBlob(`${role}-${page}-ringkasan.txt`, text, 'text/plain;charset=utf-8');
    toast('Ringkasan halaman berhasil diunduh.', { title: 'Unduhan siap', type: 'success' });
  }

  function isPrintControl(trigger) {
    const text = (trigger.innerText || '') + ' ' + (trigger.getAttribute('title') || '');
    return /cetak|print/i.test(text);
  }

  function isExportControl(trigger) {
    const text = (trigger.innerText || '') + ' ' + (trigger.getAttribute('title') || '');
    return /ekspor|export|unduh|download/i.test(text);
  }

  function setupUtilityButtons() {
    $$('.app-main button').forEach((button) => {
      if (button.dataset.appUtility === 'off') return;
      const print = isPrintControl(button);
      const exportAction = isExportControl(button);
      if (!print && !exportAction) return;

      const inline = button.getAttribute('onclick') || '';

      // Buttons with their own real handlers can keep them. Intercept older
      // export handlers that only display an alert, so a file is really made.
      if (print) {
        if (inline.includes('window.print')) return;
        button.addEventListener('click', (event) => {
          event.preventDefault();
          window.print();
        });
        return;
      }

      if (exportAction) {
        if (inline && !/alert\s*\(/.test(inline)) return;
        if (inline) {
          button.addEventListener(
            'click',
            (event) => {
              event.preventDefault();
              event.stopImmediatePropagation();
              exportNearestData(button);
            },
            true
          );
        } else {
          button.addEventListener('click', (event) => {
            event.preventDefault();
            exportNearestData(button);
          });
        }
      }
    });
  }

  /* ------------------------------------------------------------- pagination */

  function looksLikePagination(group) {
    if (!group) return false;
    const buttons = $$('button', group);
    if (buttons.length < 2) return false;
    // Some exports render the active page as a <span>, so look for numeric
    // labels on both buttons and spans inside the pagination group.
    const hasNumber = $$('button, span', group).some((node) => /^\d+$/.test(node.innerText.trim()));
    const hasNav = buttons.some((button) => /prev|next|sebelumnya|berikutnya/i.test(button.innerText));
    const hasChevron = buttons.some((button) => {
      const icon = button.querySelector('.material-symbols-outlined');
      return icon && /chevron_(left|right)/.test(icon.textContent);
    });
    return hasNumber && (hasNav || hasChevron);
  }

  function setPageButtonActive(button) {
    if (!button) return;
    const group = button.parentElement;
    $$('button', group).forEach((node) => {
      if (!/^\d+$/.test(node.innerText.trim())) return;
      node.classList.remove('bg-primary-container', 'text-on-primary', 'font-bold', 'shadow-sm');
      node.classList.add('bg-surface-container-low', 'text-on-surface-variant');
    });
    button.classList.remove('bg-surface-container-low', 'text-on-surface-variant');
    button.classList.add('bg-primary-container', 'text-on-primary', 'font-bold', 'shadow-sm');
  }

  function handlePaginationClick(button) {
    const group = button.parentElement;
    const label = button.innerText.trim();
    const numeric = $$('button', group).filter((node) => /^\d+$/.test(node.innerText.trim()));
    const current = numeric.find((node) => node.classList.contains('bg-primary-container')) || numeric[0];

    if (/^\d+$/.test(label)) {
      setPageButtonActive(button);
      toast(`Menampilkan halaman ${label}.`, { duration: 2000 });
      return;
    }

    const direction = /prev|sebelumnya|chevron_left/i.test(label + ' ' + button.innerHTML) ? -1 : 1;
    const currentIndex = numeric.indexOf(current);
    const next = numeric[currentIndex + direction];
    if (next) {
      setPageButtonActive(next);
      toast(`Menampilkan halaman ${next.innerText.trim()}.`, { duration: 2000 });
    } else {
      toast(direction < 0 ? 'Anda sudah berada di halaman pertama.' : 'Anda sudah berada di halaman terakhir.', {
        duration: 2200,
      });
    }
  }

  function setupPagination() {
    $$('.app-main button').forEach((button) => {
      if (button.closest('[data-custom-pagination]')) return;
      const label = button.innerText.replace(/\s+/g, ' ').trim();
      if (!/^\d+$/.test(label) && !/prev|next|sebelumnya|berikutnya|chevron_(left|right)/i.test(label)) return;
      button.addEventListener('click', (event) => {
        const group = button.parentElement;
        if (!looksLikePagination(group)) return;
        event.preventDefault();
        handlePaginationClick(button);
      });
    });
  }

  /* ------------------------------------------------------------- more_vert */

  function buildActionMenu() {
    const menu = document.createElement('div');
    menu.className = 'app-popover';
    menu.id = 'app-action-menu';
    menu.setAttribute('role', 'menu');
    menu.hidden = true;
    menu.style.width = '15rem';
    menu.innerHTML =
      `<div class="app-popover-title"><strong class="text-[13px] font-semibold text-on-surface">Aksi cepat</strong></div>` +
      `<div class="app-popover-list">` +
      `<button type="button" class="app-popover-item" data-action="copy"><span class="material-symbols-outlined">content_copy</span><span class="font-label-lg text-label-lg">Salin ringkasan</span></button>` +
      `<button type="button" class="app-popover-item" data-action="export"><span class="material-symbols-outlined">download</span><span class="font-label-lg text-label-lg">Ekspor data</span></button>` +
      `<button type="button" class="app-popover-item" data-action="refresh"><span class="material-symbols-outlined">refresh</span><span class="font-label-lg text-label-lg">Segarkan tampilan</span></button>` +
      `</div>`;
    document.body.appendChild(menu);
    return menu;
  }

  let actionMenu = null;
  let actionTrigger = null;

  function setupMoreButtons() {
    $$('.app-main button').forEach((button) => {
      const icon = button.querySelector('.material-symbols-outlined');
      if (!icon || icon.textContent.trim() !== 'more_vert') return;
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        if (!actionMenu) actionMenu = buildActionMenu();
        actionTrigger = button;
        if (!actionMenu.hidden) {
          actionMenu.hidden = true;
          return;
        }
        closePopover();
        const rect = button.getBoundingClientRect();
        actionMenu.hidden = false;
        actionMenu.style.top = `${Math.min(rect.bottom + 8, window.innerHeight - 190)}px`;
        actionMenu.style.left = `${Math.min(rect.left, window.innerWidth - 260)}px`;
        actionMenu.style.right = 'auto';
      });
    });

    document.addEventListener('click', (event) => {
      if (!actionMenu || actionMenu.hidden) return;
      if (actionMenu.contains(event.target)) return;
      actionMenu.hidden = true;
    });

    // actionMenu may be created lazily, so listen on the document for its items
    document.addEventListener('click', (event) => {
      const item = event.target.closest('#app-action-menu [data-action]');
      if (!item) return;
      const action = item.getAttribute('data-action');
      if (action === 'copy') {
        const text = actionTrigger?.closest('.rounded-xl, section')?.innerText || document.querySelector('.app-main h1')?.innerText || '';
        navigator.clipboard?.writeText(text).then(
          () => toast('Ringkasan berhasil disalin ke papan klip.', { type: 'success' }),
          () => toast('Browser menolak akses papan klip. Salin teks secara manual.', { type: 'error' })
        );
      } else if (action === 'export') {
        if (actionTrigger) exportNearestData(actionTrigger);
      } else if (action === 'refresh') {
        window.location.reload();
      }
      if (actionMenu) actionMenu.hidden = true;
    });
  }

  /* -------------------------------------------------------- dashboard actions */

  function navigate(href) {
    if (href) window.location.href = href;
  }

  function setupDashboardActions() {
    if (!isDashboard) return;
    $$('.app-main button').forEach((button) => {
      if (button.hasAttribute('onclick')) return;
      if (isExportControl(button) || isPrintControl(button)) return;
      const text = button.innerText.replace(/\s+/g, ' ').trim().toLowerCase();
      const icon = button.querySelector('.material-symbols-outlined')?.textContent.trim() || '';
      if (icon === 'more_vert') return;

      let target = null;
      if (role === 'admin') {
        if (text.includes('tambah siswa')) target = 'data-siswa.html?action=add';
        else if (text.includes('tambah guru')) target = 'data-guru.html?action=add';
        else if (text.includes('atur jadwal') || text.includes('seluruh jadwal')) target = 'jadwal.html';
        else if (text.includes('buat kegiatan')) target = 'kegiatan.html?action=add';
        else if (text.includes('kelola semua ujian')) target = 'data-ujian.html';
        else if (text.includes('unduh berita acara')) target = 'export';
        else if (text.includes('detail skema')) target = 'scheme';
      } else if (role === 'guru') {
        if (text.includes('berikan tugas')) target = 'tugas.html?action=add';
        else if (text.includes('buat ulangan') || text.includes('jadwalkan ulangan')) {
          target = 'ulangan-harian.html?action=add';
        }
      }

      if (!target) return;
      button.addEventListener('click', () => {
        if (target === 'export') {
          exportNearestData(button);
        } else if (target === 'scheme') {
          showInfoModal(
            'Skema Asesmen Terstandar',
            '<p>Skema ujian mengikuti struktur <strong>PTS</strong>, <strong>PAS</strong>, dan <strong>Ujian Semester</strong> dengan verifikasi LSP-P1.</p>' +
              '<ul class="mt-3 space-y-1 list-disc pl-5"><li>Bobot pilihan ganda 40% dan uraian 60%.</li><li>Ruang ujian tersinkron otomatis dengan jadwal.</li><li>Pengawas dan berita acara tersedia pada menu Data Ujian.</li></ul>'
          );
        } else {
          navigate(target);
        }
      });
    });
  }

  /* ------------------------------------------------------- add/action query */

  function openModalFromQuery() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('action') !== 'add') return;

    let button = null;
    if (role === 'admin' && page === 'data-siswa') {
      button = document.querySelector('[onclick*="openAddModal"]');
    } else if (role === 'admin' && page === 'data-guru') {
      button = document.getElementById('btnOpenModal');
    } else if (role === 'admin' && page === 'data-jurusan') {
      button = document.querySelector('[onclick*="openAddModal"], [onclick*="modal-tambah"]');
    } else if (role === 'admin' && page === 'data-kelas') {
      button = document.getElementById('btn-open-create-modal');
    } else if (role === 'admin' && page === 'mata-pelajaran') {
      button = document.querySelector('[onclick*="openAddModal"], [onclick*="modalAddMapel"]');
    } else if (role === 'admin' && page === 'jadwal') {
      button = document.getElementById('btnOpenTambahJadwal');
    } else if (role === 'admin' && page === 'data-ujian') {
      button = document.getElementById('btnTambahUjian');
    } else if (role === 'admin' && page === 'kegiatan') {
      button = document.querySelector('[onclick*="openAddModal"], [onclick*="modal-tambah"]');
    } else if (role === 'guru' && page === 'tugas') {
      button = document.getElementById('btnOpenTambahTugas');
    } else if (role === 'guru' && page === 'ulangan-harian') {
      button = document.querySelector('[onclick*="openModal(\'modalTambah\')"]');
    }

    if (button) {
      window.setTimeout(() => {
        button.click();
        toast('Formulir tambah data sudah dibuka.', { duration: 2200 });
      }, 140);
    }
  }

  /* ------------------------------------------------- guru activity calendar */

  function setupGuruActivityCalendar() {
    if (role !== 'guru' || page !== 'kegiatan') return;

    const MONTHS = [
      'Januari',
      'Februari',
      'Maret',
      'April',
      'Mei',
      'Juni',
      'Juli',
      'Agustus',
      'September',
      'Oktober',
      'November',
      'Desember',
    ];
    const MONTHS_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];
    const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    const TODAY = (() => {
      const d = new Date();
      return { year: d.getFullYear(), month: d.getMonth(), day: d.getDate() };
    })();
    const CATEGORY_CLASS = {
      Workshop: 'cat-workshop',
      'Workshop & Pelatihan': 'cat-workshop',
      'Kegiatan Akademik': 'cat-akademik',
      Seminar: 'cat-seminar',
      Perlombaan: 'cat-akademik',
      'Kegiatan Sekolah': 'cat-sekolah',
    };

    const activityGrid = document.getElementById('activity-grid');
    const noResultsState = document.getElementById('no-results-state');
    const viewGridBtn = document.getElementById('view-grid-btn');
    const viewCalendarBtn = document.getElementById('view-calendar-btn');
    const searchInput = document.getElementById('search-input');
    const categoryFilter = document.getElementById('filter-kategori');
    const statusFilter = document.getElementById('filter-status');
    const timeFilter = document.getElementById('filter-waktu');

    if (!activityGrid || !viewGridBtn || !viewCalendarBtn) return;

    const pad = (value) => String(value).padStart(2, '0');
    const monthKey = (year, month) => `${year}-${pad(month + 1)}`;
    const dateKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

    function parseIsoRange(startStr, endStr) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(startStr || '')) return null;
      const [sy, sm, sd] = startStr.split('-').map(Number);
      const keys = [];
      const cursor = new Date(sy, sm - 1, sd);
      let end = cursor;
      if (/^\d{4}-\d{2}-\d{2}$/.test(endStr || '')) {
        const [ey, em, ed] = endStr.split('-').map(Number);
        const cand = new Date(ey, em - 1, ed);
        if (cand >= cursor) end = cand;
      }
      while (cursor <= end && keys.length < 366) {
        keys.push(dateKey(cursor));
        cursor.setDate(cursor.getDate() + 1);
      }
      return {
        date: { year: sy, month: sm - 1, start: sd, end: end.getDate() },
        dateKeys: keys,
      };
    }

    function parseActivityDate(raw) {
      const monthPattern = MONTHS.join('|');
      const match = String(raw || '').match(
        new RegExp(`(\\d{1,2})(?:\\s*[-–]\\s*(\\d{1,2}))?\\s+(${monthPattern})\\s+(\\d{4})`, 'i')
      );
      if (!match) return null;
      const month = MONTHS.findIndex((name) => name.toLowerCase() === match[3].toLowerCase());
      if (month < 0) return null;
      const year = Number(match[4]);
      const start = Number(match[1]);
      const end = match[2] ? Number(match[2]) : start;
      return { year, month, start: Math.min(start, end), end: Math.max(start, end) };
    }

    function dateKeysFor(dateInfo) {
      if (!dateInfo) return [];
      const keys = [];
      const cursor = new Date(dateInfo.year, dateInfo.month, dateInfo.start);
      const end = new Date(dateInfo.year, dateInfo.month, dateInfo.end);
      while (cursor <= end && keys.length < 366) {
        keys.push(dateKey(cursor));
        cursor.setDate(cursor.getDate() + 1);
      }
      return keys;
    }

    function textAfterIcon(card, iconName) {
      const icon = $$('.material-symbols-outlined', card).find((node) => node.textContent.trim() === iconName);
      return icon?.parentElement?.innerText.replace(/\s+/g, ' ').trim() || '';
    }

    let events = [];
    let calendarMonth = new Date(TODAY.year, TODAY.month, 1);
    let calendarActive = false;
    let renderQueued = false;
    let cardObserver = null;

    function collectEventsFromCards() {
      const cards = $$('.activity-card', activityGrid);
      events = cards
        .map((card, index) => {
          const trigger = card.querySelector('[onclick*="openDetailModal"]');
          const idMatch = (trigger?.getAttribute('onclick') || '').match(/openDetailModal\((\d+)\)/);
          const isoStart = card.getAttribute('data-tanggal-mulai');
          const isoEnd = card.getAttribute('data-tanggal-selesai');
          const isoParsed = parseIsoRange(isoStart, isoEnd);
          const dateIconText = textAfterIcon(card, 'event');
          const fallbackInfo = isoParsed ? null : parseActivityDate(dateIconText) || parseActivityDate(card.innerText);
          if (!isoParsed && !fallbackInfo) return null;

          const category = card.getAttribute('data-kategori') || 'Agenda Sekolah';
          return {
            el: card,
            id: idMatch ? Number(idMatch[1]) : Number(card.getAttribute('data-id')) || index + 1,
            title: card.getAttribute('data-title') || trigger?.innerText.trim() || 'Kegiatan sekolah',
            category,
            categoryClass: CATEGORY_CLASS[category] || 'cat-lain',
            status: card.getAttribute('data-status') || '',
            dateText: (dateIconText || card.innerText).replace(/\s*Hari ini\s*$/i, '').trim(),
            time: textAfterIcon(card, 'schedule') || 'Waktu menyusul',
            location: textAfterIcon(card, 'location_on') || 'Lokasi menyusul',
            date: isoParsed ? isoParsed.date : fallbackInfo,
            dateKeys: isoParsed ? isoParsed.dateKeys : dateKeysFor(fallbackInfo),
          };
        })
        .filter(Boolean);

      if (cardObserver) cardObserver.disconnect();
      if (cards.length) {
        cardObserver = new MutationObserver(scheduleCalendarRender);
        cards.forEach((card) => cardObserver.observe(card, { attributes: true, attributeFilter: ['style'] }));
      }
      if (events.length) {
        calendarMonth = new Date(events[0].date.year, events[0].date.month, 1);
      }
    }

    const calendar = document.createElement('section');
    calendar.className = 'app-calendar hidden';
    calendar.id = 'activity-calendar';
    calendar.setAttribute('aria-labelledby', 'activity-calendar-title');
    calendar.innerHTML =
      `<div class="app-calendar-header">` +
      `<div class="app-calendar-heading">` +
      `<div class="app-calendar-icon" aria-hidden="true"><span class="material-symbols-outlined">calendar_month</span></div>` +
      `<div class="min-w-0">` +
      `<span class="app-calendar-eyebrow"><span class="material-symbols-outlined" aria-hidden="true">event_available</span> Agenda terverifikasi</span>` +
      `<h2 class="font-headline-lg text-headline-lg text-on-surface" id="activity-calendar-title">Kalender Kegiatan Sekolah</h2>` +
      `<p class="font-body-sm text-body-sm text-on-surface-variant">Pantau agenda bulanan berdasarkan hasil pencarian dan filter yang aktif.</p>` +
      `</div></div>` +
      `<div class="app-calendar-monthbar" role="group" aria-label="Navigasi bulan kalender">` +
      `<button type="button" class="app-calendar-navbtn" data-calendar-prev aria-label="Bulan sebelumnya"><span class="material-symbols-outlined" aria-hidden="true">chevron_left</span></button>` +
      `<div class="app-calendar-monthlabel"><strong data-calendar-month>-</strong><span data-calendar-count aria-live="polite">0 agenda</span></div>` +
      `<button type="button" class="app-calendar-navbtn" data-calendar-next aria-label="Bulan berikutnya"><span class="material-symbols-outlined" aria-hidden="true">chevron_right</span></button>` +
      `</div></div>` +
      `<div class="app-calendar-legend" data-calendar-legend></div>` +
      `<div class="app-calendar-view" data-calendar-view></div>` +
      `<div class="app-calendar-list" data-calendar-list></div>`;
    activityGrid.parentNode.insertBefore(calendar, activityGrid.nextSibling);

    function visibleEvents() {
      return events.filter((event) => event.el.style.display !== 'none');
    }

    function buildLegend() {
      const legend = calendar.querySelector('[data-calendar-legend]');
      const categories = Array.from(new Set(events.map((event) => event.category)));
      const label = document.createElement('span');
      label.className = 'app-calendar-legend-label';
      label.textContent = 'Keterangan:';
      legend.replaceChildren(label);

      categories.forEach((category) => {
        const item = document.createElement('span');
        item.className = 'app-calendar-legend-item';
        const dot = document.createElement('span');
        dot.className = `app-calendar-legend-dot ${CATEGORY_CLASS[category] || 'cat-lain'}`;
        const text = document.createElement('span');
        text.textContent = category;
        item.append(dot, text);
        legend.append(item);
      });
    }

    function renderCalendarList(monthEvents) {
      const list = calendar.querySelector('[data-calendar-list]');
      if (!monthEvents.length) {
        list.replaceChildren();
        return;
      }

      const heading = document.createElement('h3');
      heading.className = 'app-calendar-list-title';
      heading.textContent = 'Agenda pada bulan ini';
      list.replaceChildren(heading);

      const sorted = monthEvents.slice().sort((a, b) => {
        if (a.date.start !== b.date.start) return a.date.start - b.date.start;
        return a.title.localeCompare(b.title, 'id');
      });

      sorted.forEach((event) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'app-calendar-list-item';
        item.setAttribute('data-calendar-event', String(event.id));
        item.setAttribute('aria-label', `${event.title}. ${event.dateText}, ${event.time}. Buka detail kegiatan.`);

        const date = document.createElement('span');
        date.className = 'app-calendar-list-date';
        const day = document.createElement('strong');
        day.textContent =
          event.date.start === event.date.end
            ? pad(event.date.start)
            : `${pad(event.date.start)}–${pad(event.date.end)}`;
        const month = document.createElement('span');
        month.textContent = MONTHS_SHORT[event.date.month];
        date.append(day, month);

        const content = document.createElement('span');
        content.className = 'app-calendar-list-content';
        const tag = document.createElement('span');
        tag.className = `app-calendar-list-tag ${event.categoryClass}`;
        tag.textContent = event.category;
        const title = document.createElement('strong');
        title.textContent = event.title;
        const meta = document.createElement('small');
        meta.textContent = `${event.time} · ${event.location}`;
        content.append(tag, title, meta);

        const chevron = document.createElement('span');
        chevron.className = 'material-symbols-outlined app-calendar-list-chevron';
        chevron.setAttribute('aria-hidden', 'true');
        chevron.textContent = 'chevron_right';

        item.append(date, content, chevron);
        list.append(item);
      });
    }

    function renderCalendar() {
      const year = calendarMonth.getFullYear();
      const month = calendarMonth.getMonth();
      const currentKey = monthKey(year, month);
      const label = `${MONTHS[month]} ${year}`;

      const monthEvents = visibleEvents().filter((event) =>
        event.dateKeys.some((key) => key.startsWith(currentKey))
      );
      const otherMonthEvents = events.filter((event) => event.dateKeys.some((key) => key.startsWith(currentKey)));

      calendar.querySelector('[data-calendar-month]').textContent = label;
      calendar.querySelector('[data-calendar-count]').textContent = `${monthEvents.length} agenda`;

      const view = calendar.querySelector('[data-calendar-view]');
      view.replaceChildren();

      const grid = document.createElement('div');
      grid.className = 'app-calendar-grid';
      grid.setAttribute('role', 'grid');
      grid.setAttribute('aria-label', `Kalender ${label}`);

      WEEKDAYS.forEach((weekday, index) => {
        const head = document.createElement('div');
        head.className = 'app-calendar-weekday' + (index > 4 ? ' is-weekend' : '');
        head.setAttribute('role', 'columnheader');
        head.textContent = weekday;
        grid.append(head);
      });

      const firstDay = new Date(year, month, 1);
      const offset = (firstDay.getDay() + 6) % 7;
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const totalCells = Math.ceil((offset + daysInMonth) / 7) * 7;
      const byDate = new Map();

      monthEvents.forEach((event) => {
        event.dateKeys.forEach((key) => {
          if (!key.startsWith(currentKey)) return;
          if (!byDate.has(key)) byDate.set(key, []);
          byDate.get(key).push(event);
        });
      });

      byDate.forEach((dayEvents) => {
        dayEvents.sort((a, b) => a.title.localeCompare(b.title, 'id'));
      });

      for (let index = 0; index < totalCells; index += 1) {
        const dayNumber = index - offset + 1;
        const inMonth = dayNumber >= 1 && dayNumber <= daysInMonth;
        const cell = document.createElement('div');
        cell.className = 'app-calendar-day' + (inMonth ? '' : ' is-outside');
        cell.setAttribute('role', 'gridcell');

        const head = document.createElement('div');
        head.className = 'app-calendar-dayhead';
        const number = document.createElement('span');
        number.className = 'app-calendar-daynum';
        number.textContent = inMonth ? String(dayNumber) : '';
        head.append(number);

        if (inMonth) {
          const weekdayIndex = index % 7;
          if (weekdayIndex > 4) cell.classList.add('is-weekend');
          if (year === TODAY.year && month === TODAY.month && dayNumber === TODAY.day) {
            cell.classList.add('is-today');
            const today = document.createElement('span');
            today.className = 'app-calendar-today';
            today.textContent = 'Hari ini';
            head.append(today);
          }
        }

        cell.append(head);

        if (inMonth) {
          const key = `${currentKey}-${pad(dayNumber)}`;
          const dayEvents = byDate.get(key) || [];
          dayEvents.slice(0, 3).forEach((event) => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = `app-calendar-event ${event.categoryClass}`;
            chip.setAttribute('data-calendar-event', String(event.id));
            chip.setAttribute('aria-label', `${event.title}. ${event.dateText}, ${event.time}. Buka detail kegiatan.`);
            chip.title = `${event.title} · ${event.time}`;

            const dot = document.createElement('span');
            dot.className = 'app-calendar-event-dot';
            dot.setAttribute('aria-hidden', 'true');
            const text = document.createElement('span');
            text.className = 'app-calendar-event-label';
            text.textContent = event.title;
            chip.append(dot, text);
            cell.append(chip);
          });

          if (dayEvents.length > 3) {
            const more = document.createElement('span');
            more.className = 'app-calendar-more';
            more.textContent = `+${dayEvents.length - 3} agenda`;
            cell.append(more);
          }
        }

        grid.append(cell);
      }

      view.append(grid);

      if (!monthEvents.length) {
        const empty = document.createElement('div');
        empty.className = 'app-calendar-empty';

        const icon = document.createElement('span');
        icon.className = 'material-symbols-outlined';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = otherMonthEvents.length ? 'filter_alt_off' : 'event_busy';

        const title = document.createElement('strong');
        const copy = document.createElement('p');
        if (otherMonthEvents.length) {
          title.textContent = 'Tidak ada agenda yang cocok';
          copy.textContent = 'Agenda pada bulan ini sedang disembunyikan oleh filter atau pencarian Anda.';
        } else {
        title.textContent = 'Belum ada agenda pada bulan ini';
        copy.textContent = 'Gunakan navigasi bulan untuk melihat agenda yang tersedia.';
      }

      empty.append(icon, title, copy);

      if (otherMonthEvents.length) {
        const reset = document.createElement('button');
        reset.type = 'button';
        reset.className = 'app-calendar-empty-btn';
        reset.setAttribute('data-calendar-reset', '');
        reset.textContent = 'Reset Filter';
        empty.append(reset);
      } else if (events.length) {
        const back = document.createElement('button');
        back.type = 'button';
        back.className = 'app-calendar-empty-btn';
        back.setAttribute('data-calendar-return', '');
        back.textContent = 'Lihat Bulan Agenda';
        empty.append(back);
      }

        view.append(empty);
      }

      renderCalendarList(monthEvents);
    }

    function scheduleCalendarRender() {
      if (renderQueued) return;
      renderQueued = true;
      window.setTimeout(() => {
        renderQueued = false;
        renderCalendar();
        if (calendarActive && noResultsState) noResultsState.classList.add('hidden');
      }, 0);
    }

    function setCalendarMode(active) {
      calendarActive = active;
      calendar.classList.toggle('hidden', !active);
      activityGrid.classList.toggle('hidden', active);
      viewCalendarBtn.setAttribute('aria-pressed', String(active));
      viewGridBtn.setAttribute('aria-pressed', String(!active));

      if (active) {
        if (noResultsState) noResultsState.classList.add('hidden');
        renderCalendar();
      } else if (typeof window.applyFilters === 'function') {
        window.applyFilters();
      }
    }

    function setTimeFilter(value) {
      if (!timeFilter) return;
      const hasOption = Array.from(timeFilter.options).some((o) => o.value === value);
      const targetVal = hasOption ? value : 'semua';
      if (timeFilter.value === targetVal) {
        scheduleCalendarRender();
        return;
      }
      timeFilter.value = targetVal;
      timeFilter.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function syncTimeFilterToMonth() {
      const key = monthKey(calendarMonth.getFullYear(), calendarMonth.getMonth());
      setTimeFilter(key);
    }

    function shiftCalendarMonth(delta) {
      calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + delta, 1);
      syncTimeFilterToMonth();
      scheduleCalendarRender();
    }

    viewCalendarBtn.addEventListener('click', () => setCalendarMode(true));
    viewGridBtn.addEventListener('click', () => setCalendarMode(false));

    calendar.addEventListener('click', (event) => {
      const eventButton = event.target.closest('[data-calendar-event]');
      if (eventButton) {
        const id = Number(eventButton.getAttribute('data-calendar-event'));
        if (id && typeof window.openDetailModal === 'function') window.openDetailModal(id);
        return;
      }

      if (event.target.closest('[data-calendar-prev]')) {
        shiftCalendarMonth(-1);
        return;
      }
      if (event.target.closest('[data-calendar-next]')) {
        shiftCalendarMonth(1);
        return;
      }
      if (event.target.closest('[data-calendar-return]')) {
        calendarMonth = events.length
          ? new Date(events[0].date.year, events[0].date.month, 1)
          : new Date(TODAY.year, TODAY.month, 1);
        setTimeFilter('semua');
        scheduleCalendarRender();
        return;
      }
      if (event.target.closest('[data-calendar-reset]')) {
        if (typeof window.resetAllFilters === 'function') window.resetAllFilters();
        if (timeFilter) {
          timeFilter.value = 'semua';
          timeFilter.dispatchEvent(new Event('change', { bubbles: true }));
        }
        calendarMonth = events.length
          ? new Date(events[0].date.year, events[0].date.month, 1)
          : new Date(TODAY.year, TODAY.month, 1);
        scheduleCalendarRender();
      }
    });

    [searchInput, categoryFilter, statusFilter, timeFilter].forEach((input) => {
      if (!input) return;
      input.addEventListener('input', scheduleCalendarRender);
      input.addEventListener('change', scheduleCalendarRender);
    });

    document.addEventListener('click', (event) => {
      if (event.target.closest('.category-pill')) {
        scheduleCalendarRender();
      }
    });

    if (timeFilter) {
      timeFilter.addEventListener('change', () => {
        if (/^\d{4}-\d{2}$/.test(timeFilter.value)) {
          const [y, m] = timeFilter.value.split('-').map(Number);
          calendarMonth = new Date(y, m - 1, 1);
        }
        scheduleCalendarRender();
      });
    }

    function refreshCalendar() {
      collectEventsFromCards();
      buildLegend();
      renderCalendar();
    }

    document.addEventListener('schoolplanner:guru-kegiatan-rendered', refreshCalendar);

    collectEventsFromCards();
    buildLegend();
    viewCalendarBtn.setAttribute('aria-pressed', 'false');
    viewGridBtn.setAttribute('aria-pressed', 'true');
    renderCalendar();
  }

  /* ------------------------------------------------------ page choreography */

  function setupStudentActivityCards() {
    if (role !== 'siswa' || page !== 'kegiatan') return;
    const cards = $$('.event-card');
    cards.forEach((card, index) => {
      const detail = $$('button', card).find((button) => /lihat detail/i.test(button.innerText));
      if (detail && typeof window.openEventModal === 'function') {
        detail.addEventListener('click', () => window.openEventModal(index + 1));
      }
      const archive = $$('button', card).find((button) => /lihat arsip/i.test(button.innerText));
      if (archive) {
        archive.addEventListener('click', () => {
          const status = document.getElementById('statusFilter');
          if (status) {
            status.value = 'completed';
            status.dispatchEvent(new Event('change', { bubbles: true }));
            toast('Menampilkan arsip kegiatan yang telah selesai.', { duration: 2400 });
            document.getElementById('eventsGrid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
      }
    });

    if (new URLSearchParams(window.location.search).get('filter') === 'arsip') {
      const status = document.getElementById('statusFilter');
      if (status) {
        status.value = 'completed';
        status.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
  }

  function setupGuideLinks() {
    $$('[data-app-guide]').forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        showInfoModal(
          'Buku Panduan Guru',
          '<p>Panduan singkat penggunaan portal guru:</p>' +
            '<ol class="mt-3 space-y-1.5 list-decimal pl-5"><li>Buka menu <strong>Tugas</strong> untuk memberi tugas baru dan memantau pengumpulan.</li>' +
            '<li>Gunakan menu <strong>Ulangan Harian</strong> untuk menyusun jadwal asesmen.</li>' +
            '<li>Periksa menu <strong>Jadwal Mengajar</strong> untuk melihat ruang dan kelas.</li>' +
            '<li>Perbarui data akun melalui halaman <strong>Profil</strong>.</li></ol>'
        );
      });
    });
  }

  function setupTableScrolling() {
    $$('.app-main table').forEach((table) => {
      if (table.closest('.overflow-x-auto, .overflow-auto, .app-table-scroll')) return;
      const wrapper = document.createElement('div');
      wrapper.className = 'app-table-scroll';
      table.parentNode.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    });
  }

  function setupModalScrollLock() {
    const modals = $$('.app-main .fixed.inset-0');
    if (!modals.length) return;

    const sync = () => {
      const open = modals.some((modal) => {
        const style = window.getComputedStyle(modal);
        return style.display !== 'none' && style.visibility !== 'hidden' && style.pointerEvents !== 'none';
      });
      body.classList.toggle('app-modal-open', open);
    };

    const observer = new MutationObserver(sync);
    modals.forEach((modal) => {
      observer.observe(modal, { attributes: true, attributeFilter: ['class', 'style'] });
    });
    sync();
  }

  function setupDeadLinks() {
    $$('.app-main a[href="#"]').forEach((link) => {
      if (link.hasAttribute('onclick') || link.hasAttribute('data-app-guide')) return;
      link.addEventListener('click', (event) => {
        event.preventDefault();
        const text = link.innerText.replace(/\s+/g, ' ').trim().toLowerCase();
        let target = null;
        if (text.includes('jadwal')) target = 'jadwal.html';
        else if (text.includes('tugas')) target = 'tugas.html';
        else if (text.includes('ujian')) target = role === 'admin' ? 'data-ujian.html' : 'ujian.html';
        else if (text.includes('kegiatan') || text.includes('agenda')) target = 'kegiatan.html';
        else if (text.includes('beranda') || text.includes('dashboard')) target = 'dashboard.html';
        if (target) {
          navigate(target);
        } else {
          toast('Tautan ini belum memiliki tujuan pada desain asli.', { duration: 2600 });
        }
      });
    });
  }

  function setupLogoutLinks() {
    $$('a[href*="logout=1"], [data-logout]').forEach((link) => {
      if (link.dataset.logoutBound === '1') return;
      link.dataset.logoutBound = '1';
      link.addEventListener('click', async (event) => {
        event.preventDefault();
        try {
          sessionStorage.removeItem('sp_role');
          sessionStorage.removeItem('sp_user');
          await fetch(window.SchoolPlanner.apiUrl('/api/auth/logout'), { method: 'POST', credentials: 'include' });
        } catch (_) {}
        window.location.href = 'index.html?logout=1';
      });
    });
  }

  async function apiFetch(url, options = {}) {
    const opts = {
      credentials: 'include',
      ...options,
      headers: {
        ...(options.body && !(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
    };
    const response = await fetch(window.SchoolPlanner.apiUrl(url), opts);
    if (response.status === 401 && !isLoginPage) {
      window.location.replace('index.html?auth=required');
      throw new Error('Sesi berakhir. Mengalihkan ke halaman masuk...');
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || 'Terjadi kesalahan pada server.');
    }
    return data;
  }

  // --- Konfigurasi Waktu Global ---
  // Gunakan Asia/Jakarta (WIB / UTC+7) untuk seluruh aplikasi
  window.SchoolPlanner.waktu = {
    zone: 'Asia/Jakarta',
    offset: 7, // UTC+7
    formatWIB: function(date) {
      const d = date || new Date();
      const hari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      const bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
      const h = d.getHours();
      const m = d.getMinutes();
      const s = d.getSeconds();
      const hariIndex = d.getDay();
      const tanggal = d.getDate();
      const bln = bulan[d.getMonth()];
      return {
        full: hari[hariIndex] + ', ' + tanggal + ' ' + bln + ' ' + d.getFullYear(),
        time: ('0' + h).slice(-2) + '.' + ('0' + m).slice(-2) + '.' + ('0' + s).slice(-2) + ' WIB',
        timestamp: d.getTime()
      };
    },
    sekarang: function() {
      return this.formatWIB(new Date());
    },
    tambahDetik: function(menit) {
      const d = new Date();
      d.setSeconds(d.getSeconds() + (menit || 0) * 60);
      return this.formatWIB(d);
    }
  };

  window.SchoolPlanner.emailDomain = 'schoolplanner.sch.id';

  function suggestLocalPart(fullName) {
    const raw = String(fullName || '').split(',')[0].trim();
    const cleaned = raw
      .replace(/^(prof|dr|drs|dra|ir|h|hj)\.?\s+/gi, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.+|\.+$/g, '');
    return cleaned;
  }

  function normalizeEmailInput(rawValue, options = {}) {
    const domain = options.domain || window.SchoolPlanner.emailDomain || 'schoolplanner.sch.id';
    const allowEmpty = Boolean(options.allowEmpty);
    const raw = String(rawValue == null ? '' : rawValue).trim().toLowerCase();

    if (!raw) {
      return { email: '', error: allowEmpty ? null : 'Surel resmi wajib diisi.' };
    }

    const atCount = (raw.match(/@/g) || []).length;
    if (atCount > 1) {
      return { email: '', error: "Format surel tidak valid: tidak boleh mengandung lebih dari satu karakter '@'." };
    }

    let normalized = '';
    if (atCount === 0) {
      const localPart = raw.replace(/\s+/g, '.').replace(/^\.+|\.+$/g, '');
      if (!localPart) {
        return { email: '', error: 'Bagian nama akun surel tidak boleh kosong.' };
      }
      normalized = `${localPart}@${domain}`;
    } else {
      const parts = raw.split('@');
      const localPart = parts[0].replace(/\s+/g, '.').replace(/^\.+|\.+$/g, '');
      const domainPart = (parts[1] || '').trim();
      if (!localPart) {
        return { email: '', error: "Bagian nama akun sebelum '@' tidak boleh kosong." };
      }
      normalized = domainPart ? `${localPart}@${domainPart}` : `${localPart}@${domain}`;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      return { email: '', error: 'Format alamat surel tidak valid.' };
    }

    return { email: normalized, error: null };
  }

  function attachEmailAutoComplete(inputEl, options = {}) {
    if (!inputEl || inputEl.dataset.emailAutocomplete === '1') return;
    inputEl.dataset.emailAutocomplete = '1';

    const getDomain = () =>
      (typeof options.getDomain === 'function' ? options.getDomain() : options.domain) ||
      window.SchoolPlanner.emailDomain ||
      'schoolplanner.sch.id';

    const syncPlaceholder = () => {
      if (options.placeholderPrefix) {
        inputEl.placeholder = `${options.placeholderPrefix}@${getDomain()}`;
      }
    };
    syncPlaceholder();
    document.addEventListener('schoolplanner:config-loaded', syncPlaceholder);

    let lastValue = inputEl.value || '';

    inputEl.addEventListener('input', (event) => {
      const val = inputEl.value;
      const domain = getDomain();
      const cursor = inputEl.selectionStart;
      const addedAt =
        (event.inputType === 'insertText' && event.data === '@') ||
        (val.length === lastValue.length + 1 && val.endsWith('@') && !lastValue.includes('@'));

      if (addedAt && cursor === val.length) {
        const atCount = (val.match(/@/g) || []).length;
        const atIdx = val.indexOf('@');
        const localPart = atIdx > 0 ? val.slice(0, atIdx).trim() : '';
        if (atCount === 1 && localPart) {
          const completed = `${localPart}@${domain}`;
          inputEl.value = completed;
          try {
            inputEl.setSelectionRange(localPart.length + 1, completed.length);
          } catch (_) {}
          lastValue = completed;
          if (typeof options.onAutoComplete === 'function') {
            options.onAutoComplete(completed);
          }
          return;
        }
      }

      lastValue = val;
    });

    inputEl.addEventListener('blur', () => {
      const raw = inputEl.value.trim();
      lastValue = raw;
      if (!raw) return;
      const norm = normalizeEmailInput(raw, { allowEmpty: Boolean(options.allowEmpty), domain: getDomain() });
      if (!norm.error && norm.email) {
        inputEl.value = norm.email;
        lastValue = norm.email;
      }
    });
  }

  function syncHeaderChrome() {
    if (!header) return;
    if (notificationButton) {
      const badge = notificationButton.querySelector('.bg-error');
      if (badge) {
        badge.classList.add('hidden');
      }
    }
    const now = new Date();
    const formattedDate = new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(now);
    const shortDate = new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(now);

    $$('span', header).forEach((span) => {
      const txt = span.textContent.trim();
      if (txt === 'Senin, 10 Maret 2025') {
        span.textContent = formattedDate;
      } else if (txt.includes('10 Maret 2025')) {
        span.textContent = txt.replace('10 Maret 2025', shortDate);
      }
    });
  }

  function renderDashboardEmptyBox(icon, title, subtitle) {
    return (
      `<div class="p-6 rounded-xl bg-surface-container-low/60 border border-dashed border-outline-variant/40 text-center flex flex-col items-center justify-center gap-1.5">` +
      `<span class="material-symbols-outlined text-[28px] text-outline">${escapeHtml(icon)}</span>` +
      `<p class="font-label-lg text-label-lg text-on-surface font-semibold">${escapeHtml(title)}</p>` +
      `<p class="font-body-sm text-body-sm text-outline">${escapeHtml(subtitle)}</p>` +
      `</div>`
    );
  }

  function renderAdminDashboard(data) {
    const statCards = $$('.app-main .font-display-lg');
    if (statCards[0]) {
      statCards[0].innerHTML = `${data.siswa?.total || 0} <span class="text-body-lg font-normal text-on-surface-variant">Siswa</span>`;
      const foot = statCards[0].closest('.rounded-xl')?.querySelector('.bg-surface-container-low\\/60');
      if (foot) {
        foot.innerHTML = `<span class="inline-flex items-center gap-1 font-label-sm text-label-sm text-tertiary-container font-semibold">${data.siswa?.aktif || 0} Aktif</span><span class="text-outline">${data.siswa?.nonaktif || 0} Nonaktif</span>`;
      }
    }
    if (statCards[1]) {
      statCards[1].innerHTML = `${data.guru?.total || 0} <span class="text-body-lg font-normal text-on-surface-variant">Guru</span>`;
      const foot = statCards[1].closest('.rounded-xl')?.querySelector('.bg-surface-container-low\\/60');
      if (foot) {
        foot.innerHTML = `<span class="inline-flex items-center gap-1.5 font-label-sm text-label-sm text-secondary font-semibold"><span class="w-2 h-2 rounded-full bg-secondary"></span> ${data.guru?.aktif || 0} Pengajar Aktif</span><span class="text-outline">${data.guru?.nonaktif || 0} Nonaktif</span>`;
      }
    }
    if (statCards[2]) {
      statCards[2].innerHTML = `${data.kelas?.total || 0} <span class="text-body-lg font-normal text-on-surface-variant">Kelas</span>`;
      const foot = statCards[2].closest('.rounded-xl')?.querySelector('.bg-surface-container-low\\/60');
      if (foot) {
        foot.innerHTML = `<span class="inline-flex items-center gap-1 font-label-sm text-label-sm text-primary font-semibold">${data.kelas?.aktif || 0} Rombel Aktif</span><span class="text-outline">${data.jurusan?.total || 0} Jurusan</span>`;
      }
    }
    if (statCards[3]) {
      statCards[3].innerHTML = `${data.mapel?.total || 0} <span class="text-body-lg font-normal text-on-surface-variant">Mapel</span>`;
      const foot = statCards[3].closest('.rounded-xl')?.querySelector('.bg-surface-container-low\\/60');
      if (foot) {
        foot.innerHTML = `<span class="inline-flex items-center gap-1.5 font-label-sm text-label-sm text-tertiary font-semibold"><span class="w-2 h-2 rounded-full bg-tertiary"></span> ${data.mapel?.kejuruan || 0} Kejuruan</span><span class="text-outline">${data.mapel?.umum || 0} Umum & Mulok</span>`;
      }
    }

    const jadwalContainer = document.getElementById('adminDashboardJadwalList');
    if (jadwalContainer) {
      const allItems = data.recentJadwals || [];
      const hariSel = document.getElementById('adminDashFilterHari');
      const kelasSel = document.getElementById('adminDashFilterKelas');
      const guruSel = document.getElementById('adminDashFilterGuru');
      const mapelSel = document.getElementById('adminDashFilterMapel');

      const fillFilterOpts = (sel, allLabel, values) => {
        if (!sel) return;
        const prev = sel.value;
        const uniq = Array.from(new Set(values.filter(Boolean))).sort((a, b) => a.localeCompare(b, 'id'));
        sel.innerHTML =
          `<option value="">${escapeHtml(allLabel)}</option>` +
          uniq.map((v) => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join('');
        if (prev && uniq.includes(prev)) sel.value = prev;
      };

      fillFilterOpts(kelasSel, 'Semua Kelas', allItems.map((j) => j.kelas_nama));
      fillFilterOpts(guruSel, 'Semua Guru', allItems.map((j) => j.guru_nama));
      fillFilterOpts(mapelSel, 'Semua Mapel', allItems.map((j) => j.mapel_nama));

      const paintAdminJadwal = () => {
        const fh = hariSel?.value || '';
        const fk = kelasSel?.value || '';
        const fg = guruSel?.value || '';
        const fm = mapelSel?.value || '';
        const items = allItems.filter(
          (j) =>
            (!fh || j.hari === fh) &&
            (!fk || j.kelas_nama === fk) &&
            (!fg || j.guru_nama === fg) &&
            (!fm || j.mapel_nama === fm)
        );
        jadwalContainer.innerHTML = items.length
          ? items
              .map(
                (j) =>
                  `<div class="flex items-center justify-between p-3 rounded-lg bg-surface-container-low border border-surface-container-high/40">` +
                  `<div class="flex items-center gap-3 min-w-0">` +
                  `<div class="w-16 h-12 rounded-md bg-primary-container text-on-primary flex flex-col items-center justify-center font-label-sm text-label-sm leading-tight shrink-0 shadow-sm"><span class="font-bold">${escapeHtml(j.jam_mulai)}</span><span class="opacity-80 text-[10px]">${escapeHtml(j.jam_selesai)}</span></div>` +
                  `<div class="flex flex-col min-w-0"><div class="flex items-center gap-2"><span class="font-headline-sm text-headline-sm text-on-surface truncate">${escapeHtml(j.mapel_nama)}</span><span class="px-2 py-0.5 rounded-full bg-surface-variant text-primary font-label-sm text-label-sm font-semibold">${escapeHtml(j.kelas_nama)}</span></div>` +
                  `<div class="flex items-center gap-3 text-body-sm font-body-sm text-outline mt-0.5"><span>${escapeHtml(j.hari)}</span><span>•</span><span>${escapeHtml(j.ruang || '-')}</span><span>•</span><span>${escapeHtml(j.guru_nama || '-')}</span></div></div></div>` +
                  `<span class="shrink-0 px-2.5 py-1 rounded-full bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm font-medium">${escapeHtml(j.status)}</span></div>`
              )
              .join('')
          : renderDashboardEmptyBox(
              'calendar_month',
              allItems.length ? 'Tidak ada jadwal yang sesuai filter.' : 'Belum ada jadwal pelajaran.',
              allItems.length ? 'Ubah pilihan filter untuk melihat jadwal lainnya.' : 'Tambahkan jadwal pelajaran melalui menu Jadwal.'
            );
      };

      [hariSel, kelasSel, guruSel, mapelSel].forEach((sel) => {
        if (sel && !sel.dataset.bound) {
          sel.dataset.bound = '1';
          sel.addEventListener('change', paintAdminJadwal);
        }
      });
      paintAdminJadwal();
    }

    const summaryBox = document.getElementById('adminDashboardSystemSummary');
    if (summaryBox) {
      const rows = [
        { icon: 'account_tree', label: 'Program Jurusan', val: `${data.jurusan?.total || 0} Jurusan`, href: 'data-jurusan.html' },
        { icon: 'calendar_month', label: 'Jadwal Pelajaran', val: `${data.jadwal?.total || 0} Sesi`, href: 'jadwal.html' },
        { icon: 'assignment_turned_in', label: 'Jadwal Ujian', val: `${data.ujian?.total || 0} Ujian`, href: 'data-ujian.html' },
        { icon: 'event_upcoming', label: 'Kegiatan Sekolah', val: `${data.kegiatan?.total || 0} Agenda`, href: 'kegiatan.html' },
      ];
      summaryBox.innerHTML = rows
        .map(
          (r) =>
            `<a href="${r.href}" class="flex items-center justify-between p-3 rounded-lg bg-surface-container-low/70 hover:bg-surface-container transition-all">` +
            `<div class="flex items-center gap-3"><div class="w-8 h-8 rounded-lg bg-primary-fixed text-primary flex items-center justify-center"><span class="material-symbols-outlined text-[18px]">${r.icon}</span></div>` +
            `<span class="font-label-lg text-label-lg text-on-surface">${escapeHtml(r.label)}</span></div>` +
            `<span class="px-2.5 py-0.5 rounded-full bg-surface-container-high font-label-sm text-label-sm font-semibold text-primary">${escapeHtml(r.val)}</span></a>`
        )
        .join('');
    }

    const kegiatanContainer = document.getElementById('adminDashboardKegiatanList');
    if (kegiatanContainer) {
      const items = data.recentKegiatans || [];
      kegiatanContainer.innerHTML = items.length
        ? items
            .map(
              (k) =>
                `<div class="p-3.5 rounded-lg bg-surface-container-low border border-surface-container-high/40 flex flex-col gap-2">` +
                `<div class="flex items-center justify-between"><span class="px-2 py-0.5 rounded-full bg-primary-fixed text-primary font-label-sm text-label-sm font-semibold">${escapeHtml(k.jenis)}</span><span class="px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm font-semibold">${escapeHtml(k.status)}</span></div>` +
                `<h4 class="font-headline-sm text-headline-sm text-on-surface leading-snug font-semibold">${escapeHtml(k.judul)}</h4>` +
                `<div class="flex flex-wrap items-center gap-3 text-body-sm font-body-sm text-outline pt-1"><span>${escapeHtml(k.tanggal_mulai)}</span><span>•</span><span>${escapeHtml(k.lokasi || '-')}</span></div></div>`
            )
            .join('')
        : renderDashboardEmptyBox('event_upcoming', 'Belum ada data kegiatan.', 'Buat agenda kegiatan sekolah melalui menu Kegiatan.');
    }

    const ujianContainer = document.getElementById('adminDashboardUjianList');
    if (ujianContainer) {
      const items = data.recentUjians || [];
      ujianContainer.innerHTML = items.length
        ? items
            .map(
              (u) =>
                `<div class="p-space-md rounded-lg bg-surface-container-low flex flex-col justify-between border border-surface-container-high/40">` +
                `<div class="flex flex-col gap-2">` +
                `<div class="flex items-center justify-between"><span class="px-2 py-0.5 rounded-md bg-primary-container text-on-primary font-label-sm text-label-sm font-semibold">${escapeHtml(u.jenis)}</span><span class="font-label-sm text-label-sm font-semibold text-primary">${escapeHtml(u.status)}</span></div>` +
                `<h3 class="font-headline-sm text-headline-sm text-on-surface font-semibold leading-snug">${escapeHtml(u.nama)}</h3>` +
                `<p class="text-body-sm font-body-sm text-primary font-medium">Kelas: ${escapeHtml(u.kelas_nama)}</p>` +
                `<p class="text-body-sm font-body-sm text-outline">${escapeHtml(u.tanggal)} • ${escapeHtml(u.jam_mulai)} - ${escapeHtml(u.jam_selesai)} WIB</p>` +
                `</div></div>`
            )
            .join('')
        : `<div class="md:col-span-2">${renderDashboardEmptyBox('assignment_turned_in', 'Belum ada data ujian.', 'Tambahkan jadwal ujian melalui menu Data Ujian.')}</div>`;
    }
  }

  function renderGuruDashboard(data) {
    const stats = data.stats || {};
    const elJadwal = document.getElementById('guruStatJadwal');
    const elTugas = document.getElementById('guruStatTugas');
    const elPeriksa = document.getElementById('guruStatPeriksa');
    const elUlangan = document.getElementById('guruStatUlangan');
    if (elJadwal) elJadwal.textContent = `${stats.jadwalCount || 0} Sesi Mengajar`;
    if (elTugas) elTugas.textContent = `${stats.tugasAktif || 0} Tugas Aktif`;
    if (elPeriksa) elPeriksa.textContent = `${stats.perluDiperiksa || 0} Siswa`;
    if (elUlangan) elUlangan.textContent = stats.nearestUlangan ? stats.nearestUlangan.nama : 'Belum Ada';

    const elJadwalMeta = document.getElementById('guruStatJadwalMeta');
    if (elJadwalMeta) elJadwalMeta.textContent = `Total ${stats.totalJp || 0} JP terdaftar`;
    const elUlanganMeta = document.getElementById('guruStatUlanganMeta');
    if (elUlanganMeta) {
      elUlanganMeta.textContent = stats.nearestUlangan
        ? `${stats.nearestUlangan.tanggal} • ${stats.nearestUlangan.kelas_nama}`
        : 'Belum ada jadwal ulangan';
    }

    const jadwalBox = document.getElementById('guruDashboardJadwalList');
    if (jadwalBox) {
      const items = data.jadwals || [];
      jadwalBox.innerHTML = items.length
        ? items
            .map(
              (j) =>
                `<div class="p-4 rounded-xl bg-surface-container-low flex flex-col gap-2">` +
                `<div class="flex items-center justify-between"><span class="font-label-lg text-label-lg text-primary font-bold">${escapeHtml(j.hari)}, ${escapeHtml(j.jam_mulai)} - ${escapeHtml(j.jam_selesai)}</span><span class="px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm">${escapeHtml(j.status)}</span></div>` +
                `<h3 class="font-headline-sm text-headline-sm text-on-surface">${escapeHtml(j.mapel_nama)}</h3>` +
                `<p class="font-body-sm text-body-sm text-outline">Kelas: ${escapeHtml(j.kelas_nama)} • Ruang: ${escapeHtml(j.ruang || '-')}</p></div>`
            )
            .join('')
        : renderDashboardEmptyBox(
            'calendar_month',
            'Belum ada jadwal mengajar yang ditetapkan oleh Admin.',
            'Jadwal mengajar akan tampil setelah Admin menetapkannya.'
          );
    }

    const tugasBox = document.getElementById('guruDashboardTugasList');
    if (tugasBox) {
      const items = data.tugas || [];
      tugasBox.innerHTML = items.length
        ? items
            .map(
              (t) =>
                `<div class="p-4 rounded-xl bg-surface-container-low flex flex-col gap-2">` +
                `<div class="flex items-center justify-between gap-2"><span class="px-2 py-0.5 rounded bg-primary-fixed text-primary font-label-sm text-label-sm font-semibold">${escapeHtml(t.kelas_nama)}</span><span class="font-label-sm text-label-sm text-outline">${escapeHtml(t.status)}</span></div>` +
                `<h3 class="font-headline-sm text-headline-sm text-on-surface">${escapeHtml(t.judul)}</h3>` +
                `<p class="font-body-sm text-body-sm text-outline">${escapeHtml(t.mapel_nama)} • Deadline: ${escapeHtml(t.deadline)}</p></div>`
            )
            .join('')
        : renderDashboardEmptyBox('assignment', 'Belum ada tugas yang dibuat.', 'Klik + Berikan Tugas untuk membuat tugas baru.');
    }

    const ulanganBox = document.getElementById('guruDashboardUlanganList');
    if (ulanganBox) {
      const items = data.ulangans || [];
      ulanganBox.innerHTML = items.length
        ? items
            .map(
              (u) =>
                `<div class="p-4 rounded-xl bg-surface-container-low flex flex-col gap-2">` +
                `<div class="flex items-center justify-between gap-2"><span class="px-2 py-0.5 rounded bg-primary-fixed text-primary font-label-sm text-label-sm font-semibold">${escapeHtml(u.kelas_nama)}</span><span class="font-label-sm text-label-sm text-outline">${escapeHtml(u.status)}</span></div>` +
                `<h3 class="font-headline-sm text-headline-sm text-on-surface">${escapeHtml(u.nama)}</h3>` +
                `<p class="font-body-sm text-body-sm text-outline">${escapeHtml(u.tanggal)} • ${escapeHtml(u.jam_mulai)} - ${escapeHtml(u.jam_selesai)}</p></div>`
            )
            .join('')
        : renderDashboardEmptyBox('quiz', 'Belum ada informasi ujian yang tersedia.', 'Jadwal ujian akan tampil setelah dibuat oleh Admin atau Guru.');
    }

    const kegiatanBox = document.getElementById('guruDashboardKegiatanList');
    if (kegiatanBox) {
      const items = data.kegiatans || [];
      kegiatanBox.innerHTML = items.length
        ? items
            .map(
              (k) =>
                `<div class="p-4 rounded-xl bg-surface-container-low flex flex-col gap-2">` +
                `<div class="flex items-center justify-between gap-2"><h3 class="font-headline-sm text-headline-sm text-on-surface">${escapeHtml(k.judul)}</h3><span class="px-2 py-0.5 rounded-full bg-surface-container-high font-label-sm text-label-sm font-semibold">${escapeHtml(k.status)}</span></div>` +
                `<p class="font-body-sm text-body-sm text-outline">${escapeHtml(k.tanggal_mulai)} • ${escapeHtml(k.lokasi || '-')}</p></div>`
            )
            .join('')
        : renderDashboardEmptyBox('event_upcoming', 'Belum ada data kegiatan.', 'Agenda kegiatan sekolah akan tampil di sini.');
    }
  }

  function renderSiswaDashboard(data) {
    const stats = data.stats || {};
    const sJadwal = document.getElementById('siswaStatJadwal');
    const sTugas = document.getElementById('siswaStatTugas');
    const sUjian = document.getElementById('siswaStatUjian');
    const sKegiatan = document.getElementById('siswaStatKegiatan');
    if (sJadwal) sJadwal.textContent = `${stats.jadwalCount || 0} Sesi`;
    if (sTugas) sTugas.textContent = `${stats.tugasBelumSelesai || 0} Tugas`;
    if (sUjian) sUjian.textContent = `${stats.ujianCount || 0} Ujian`;
    if (sKegiatan) sKegiatan.textContent = `${stats.kegiatanCount || 0} Agenda`;
    const sJadwalMeta = document.getElementById('siswaStatJadwalMeta');
    if (sJadwalMeta) {
      sJadwalMeta.innerHTML = `<span class="material-symbols-outlined text-[15px] text-primary">schedule</span> ${stats.totalJp || 0} Jam Pelajaran`;
    }
    const sTugasFooter = document.getElementById('siswaTugasFooterBadge');
    if (sTugasFooter) {
      sTugasFooter.textContent = `${stats.tugasBelumSelesai || 0} Belum Selesai`;
    }

    const jadwalBox = document.getElementById('siswaDashboardJadwalList');
    if (jadwalBox) {
      const items = data.jadwals || [];
      jadwalBox.innerHTML = items.length
        ? items
            .map(
              (j) =>
                `<div class="rounded-xl p-space-md bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-3">` +
                `<div class="space-y-1"><span class="font-label-md text-label-md font-bold text-on-surface">${escapeHtml(j.hari)} • ${escapeHtml(j.jam_mulai)} - ${escapeHtml(j.jam_selesai)}</span>` +
                `<h3 class="font-headline-sm text-headline-sm font-semibold text-on-surface">${escapeHtml(j.mapel_nama)}</h3>` +
                `<p class="font-body-sm text-body-sm text-outline">${escapeHtml(j.guru_nama || '-')} • ${escapeHtml(j.ruang || '-')}</p></div>` +
                `<span class="px-2.5 py-1 rounded bg-surface-container font-label-sm text-label-sm text-primary font-bold">${escapeHtml(j.jp)} JP</span></div>`
            )
            .join('')
        : renderDashboardEmptyBox(
            'calendar_month',
            'Belum ada jadwal pelajaran yang tersedia.',
            'Jadwal pelajaran akan tampil setelah Admin menetapkannya.'
          );
    }

    const tugasBox = document.getElementById('siswaDashboardTugasList');
    if (tugasBox) {
      const items = data.tugas || [];
      tugasBox.innerHTML = items.length
        ? items
            .map(
              (t) =>
                `<div class="p-space-md rounded-xl bg-surface-container-low flex flex-col gap-2">` +
                `<div class="flex items-start justify-between gap-2"><span class="px-2 py-0.5 rounded font-label-sm text-label-sm bg-primary-fixed text-on-primary-fixed font-semibold">${escapeHtml(t.mapel_nama)}</span><span class="px-2 py-0.5 rounded-full font-label-sm text-label-sm bg-surface-container font-semibold">${escapeHtml(t.submission_status)}</span></div>` +
                `<h4 class="font-label-lg text-label-lg font-bold text-on-surface">${escapeHtml(t.judul)}</h4>` +
                `<p class="font-body-sm text-body-sm text-outline">Deadline: ${escapeHtml(t.deadline)}</p></div>`
            )
            .join('')
        : renderDashboardEmptyBox('assignment', 'Belum ada tugas yang diberikan oleh Guru.', 'Tugas yang dipublikasikan Guru akan tampil di sini.');
    }

    const ujianBox = document.getElementById('siswaDashboardUjianList');
    if (ujianBox) {
      const items = data.ujians || [];
      ujianBox.innerHTML = items.length
        ? items
            .map(
              (u) =>
                `<div class="p-space-md rounded-xl bg-surface-container-low flex flex-col gap-2">` +
                `<div class="flex items-center justify-between"><span class="px-2.5 py-0.5 rounded font-label-sm text-label-sm bg-primary-fixed text-on-primary-fixed font-bold">${escapeHtml(u.mapel_nama)}</span><span class="font-label-sm text-label-sm text-outline">${escapeHtml(u.status)}</span></div>` +
                `<h3 class="font-headline-sm text-headline-sm font-semibold text-on-surface">${escapeHtml(u.nama)}</h3>` +
                `<p class="font-body-sm text-body-sm text-outline">${escapeHtml(u.tanggal)} • ${escapeHtml(u.jam_mulai)} - ${escapeHtml(u.jam_selesai)} • ${escapeHtml(u.ruang || '-')}</p></div>`
            )
            .join('')
        : renderDashboardEmptyBox('school', 'Belum ada informasi ujian yang tersedia.', 'Jadwal ujian untuk kelas Anda akan tampil setelah dipublikasikan.');
    }

    const kegiatanBox = document.getElementById('siswaDashboardKegiatanList');
    if (kegiatanBox) {
      const items = data.kegiatans || [];
      kegiatanBox.innerHTML = items.length
        ? items
            .map(
              (k) =>
                `<div class="p-space-md rounded-xl bg-surface-container-low flex flex-col gap-2">` +
                `<div class="flex items-center justify-between"><span class="px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant font-label-sm text-label-sm font-semibold">${escapeHtml(k.status)}</span><span class="font-label-sm text-label-sm text-outline">${escapeHtml(k.tanggal_mulai)}</span></div>` +
                `<h3 class="font-headline-sm text-headline-sm font-semibold text-on-surface">${escapeHtml(k.judul)}</h3>` +
                `<p class="font-body-sm text-body-sm text-outline">${escapeHtml(k.lokasi || '-')}</p></div>`
            )
            .join('')
        : renderDashboardEmptyBox('event_upcoming', 'Belum ada data kegiatan.', 'Agenda kegiatan sekolah akan tampil di sini.');
    }
  }

  function syncAuthenticatedUserUI(user) {
    if (!user) return;
    window.SchoolPlanner.currentUser = user;

    // Update header profile chip for admin & guru
    const headerProfile = header ? header.querySelector('.app-profile') : null;
    if (headerProfile && (user.role === 'admin' || user.role === 'guru')) {
      const nameSpan = headerProfile.querySelector('.flex-col span:first-child');
      const subSpan = headerProfile.querySelector('.flex-col span:last-child');
      if (nameSpan) nameSpan.textContent = user.full_name || 'Pengguna';
      if (subSpan) {
        subSpan.textContent =
          user.role === 'admin'
            ? `Administrator (${user.username || user.nip || 'Admin'})`
            : user.mata_pelajaran
            ? `Guru • ${user.mata_pelajaran}`
            : 'Tenaga Pendidik';
      }
    }

    // Update siswa header profile block (right side of header)
    if (header && user.role === 'siswa') {
      const rightProfile = header.querySelector('.flex.items-center.gap-3.pl-space-sm');
      if (rightProfile) {
        const nameSpan = rightProfile.querySelector('.flex-col span:first-child');
        const subSpan = rightProfile.querySelector('.flex-col span:last-child');
        if (nameSpan) nameSpan.textContent = user.full_name || 'Siswa';
        if (subSpan) {
          subSpan.textContent = `${user.kelas || '-'} • NISN: ${user.nisn || '-'}`;
        }
      }
      const sidebarClassBadge = $('.app-sidebar .bg-primary-fixed');
      if (sidebarClassBadge && user.kelas) {
        sidebarClassBadge.textContent = user.kelas;
      }
    }

    // Update profile popover title if already built
    const popTitle = $('#app-profile-popover .app-popover-title strong');
    if (popTitle) popTitle.textContent = user.full_name || 'Pengguna';

    // Update dashboard greeting & live stats if present
    if (isDashboard) {
      if (user.role === 'guru') {
        const greeting = $('.app-main h1');
        if (greeting && greeting.textContent.includes('Selamat Datang')) {
          greeting.textContent = `Selamat Datang, ${user.full_name}! 👋`;
        }
        apiFetch('/api/guru/dashboard').then(renderGuruDashboard).catch(() => {});
      } else if (user.role === 'siswa') {
        const card = $('.app-main .min-w-\\[280px\\]');
        if (card) {
          const nameEl = card.querySelector('.font-label-lg');
          if (nameEl) nameEl.textContent = user.full_name || 'Siswa';
          const rows = card.querySelectorAll('.flex.items-center.justify-between');
          if (rows[0]?.lastElementChild) rows[0].lastElementChild.textContent = user.nisn || '-';
          if (rows[1]?.lastElementChild) rows[1].lastElementChild.textContent = user.kelas || '-';
          if (rows[2]?.lastElementChild) rows[2].lastElementChild.textContent = user.jurusan || '-';
        }
        apiFetch('/api/siswa/dashboard').then(renderSiswaDashboard).catch(() => {});
      } else if (user.role === 'admin') {
        apiFetch('/api/admin/dashboard-stats').then(renderAdminDashboard).catch(() => {});
      }
    }

    document.dispatchEvent(new CustomEvent('schoolplanner:user-loaded', { detail: user }));
  }

  let authCheckPromise = null;
  function verifySession() {
    if (isLoginPage || !['admin', 'guru', 'siswa'].includes(role)) {
      return Promise.resolve(null);
    }
    authCheckPromise = fetch(window.SchoolPlanner.apiUrl('/api/auth/me'), { credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) {
          window.location.replace('index.html?auth=required');
          return null;
        }
        const data = await res.json();
        if (data.emailDomain) {
          window.SchoolPlanner.emailDomain = data.emailDomain;
          document.dispatchEvent(new CustomEvent('schoolplanner:config-loaded', { detail: { emailDomain: data.emailDomain } }));
        }
        const user = data.user;
        if (!user || user.role !== role) {
          const target = user?.role ? `${user.role}/dashboard.html?denied=1` : 'index.html?auth=required';
          window.location.replace(target);
          return null;
        }
        syncAuthenticatedUserUI(user);
        return user;
      })
      .catch(() => null);
    return authCheckPromise;
  }

  window.SchoolPlanner.apiFetch = apiFetch;
  window.SchoolPlanner.syncUserUI = syncAuthenticatedUserUI;
  window.SchoolPlanner.getAuthUser = () => authCheckPromise || verifySession();
  window.SchoolPlanner.normalizeEmailInput = normalizeEmailInput;
  window.SchoolPlanner.suggestLocalPart = suggestLocalPart;
  window.SchoolPlanner.attachEmailAutoComplete = attachEmailAutoComplete;
  window.SchoolPlanner.escapeHtml = escapeHtml;

  function handleLogoutState() {
    if (isLoginPage) {
      const params = new URLSearchParams(window.location.search);
      if (params.get('logout') === '1') {
        try {
          sessionStorage.clear();
        } catch (_) {}
        window.setTimeout(() => {
          toast('Anda telah keluar dari SchoolPlanner. Sampai jumpa!', {
            title: 'Sesi berakhir',
            type: 'success',
            duration: 4200,
          });
        }, 250);
        history.replaceState(null, '', window.location.pathname);
      }
      const remembered = (() => {
        try {
          return localStorage.getItem('sp_role');
        } catch (_) {
          return null;
        }
      })();
      if (['admin', 'guru', 'siswa'].includes(remembered) && typeof window.setRole === 'function') {
        window.setRole(remembered);
      }
      return;
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('denied') === '1') {
      toast('Anda tidak memiliki izin untuk mengakses halaman peran lain.', {
        title: 'Akses dibatasi',
        type: 'error',
        duration: 4500,
      });
      history.replaceState(null, '', window.location.pathname);
    }
  }

  window.addEventListener('pageshow', (event) => {
    if (event.persisted && !isLoginPage) {
      verifySession();
    }
  });

  /* -------------------------------------------------------------------- init */

  function init() {
    syncHeaderChrome();
    // Initialize WIB Clock
    function updateWIBClock() {
      const now = new Date();
      const wib = SchoolPlanner.waktu.formatWIB(now);
      // Update dashboard header date
      const dateEl = $('.app-header .text-on-surface-variant.font-label-md.text-label-md');
      if (dateEl) {
        dateEl.textContent = wib.full;
      }
      // Update any element with data-wib attribute
      const wibElements = document.querySelectorAll('[data-wib]');
      wibElements.forEach(el => {
        el.textContent = wib.time;
      });
    }
    // Update clock immediately, then every second
    updateWIBClock();
    setInterval(updateWIBClock, 1000);
    
    verifySession();
    setupUtilityButtons();
    setupPagination();
    setupMoreButtons();
    setupDashboardActions();
    setupGuruActivityCalendar();
    setupStudentActivityCards();
    setupGuideLinks();
    setupDeadLinks();
    setupLogoutLinks();
    setupTableScrolling();
    setupModalScrollLock();
    openModalFromQuery();
    handleLogoutState();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
