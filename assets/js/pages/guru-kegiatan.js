'use strict';

let guruKegiatans = [];

const MONTHS_ID = [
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

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function notify(message, type = 'info', title = '') {
  if (window.SchoolPlanner && typeof window.SchoolPlanner.toast === 'function') {
    window.SchoolPlanner.toast(message, { type, title: title || undefined });
  } else {
    alert(message);
  }
}

function formatDateId(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '-';
  const [y, m, d] = isoDate.split('-').map(Number);
  return `${String(d).padStart(2, '0')} ${MONTHS_ID[m - 1] || ''} ${y}`;
}

function formatDateRange(start, end) {
  if (!start) return '-';
  if (!end || end === start) return formatDateId(start);
  if (start.slice(0, 7) === end.slice(0, 7)) {
    const [y, m, d1] = start.split('-').map(Number);
    const d2 = Number(end.split('-')[2]);
    return `${String(d1).padStart(2, '0')} - ${String(d2).padStart(2, '0')} ${MONTHS_ID[m - 1] || ''} ${y}`;
  }
  return `${formatDateId(start)} - ${formatDateId(end)}`;
}

function categoryClass(jenis) {
  switch (jenis) {
    case 'Workshop':
    case 'Workshop & Pelatihan':
      return 'bg-primary-fixed text-on-primary-fixed-variant';
    case 'Kegiatan Akademik':
      return 'bg-secondary-fixed text-on-secondary-fixed-variant';
    case 'Seminar':
      return 'bg-secondary-fixed text-secondary';
    case 'Perlombaan':
      return 'bg-tertiary-fixed text-on-tertiary-fixed';
    default:
      return 'bg-surface-container-high text-on-surface';
  }
}

function statusClass(status) {
  if (status === 'Sedang Berlangsung') return 'bg-tertiary-fixed text-on-tertiary-fixed';
  if (status === 'Selesai') return 'bg-surface-container-high text-on-surface-variant';
  return 'bg-surface-container text-on-surface-variant';
}

function statusDot(status) {
  if (status === 'Sedang Berlangsung') return 'bg-tertiary animate-pulse';
  if (status === 'Selesai') return 'bg-outline';
  return 'bg-primary-container';
}

function syncGuruKegiatanFilters() {
  const katSel = document.getElementById('filter-kategori');
  const waktuSel = document.getElementById('filter-waktu');
  const pillsBox = document.getElementById('guruKegiatanQuickPills');

  const categories = Array.from(
    new Set(['Workshop', 'Kegiatan Akademik', 'Seminar', 'Perlombaan', 'Kegiatan Sekolah', ...guruKegiatans.map((k) => k.jenis).filter(Boolean)])
  );

  if (katSel) {
    const prev = katSel.value;
    katSel.innerHTML =
      '<option value="all">Semua Kategori</option>' +
      categories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    if (prev && Array.from(katSel.options).some((o) => o.value === prev)) katSel.value = prev;
  }

  if (waktuSel) {
    const prev = waktuSel.value;
    const months = Array.from(
      new Set(guruKegiatans.map((k) => (/^\d{4}-\d{2}/.test(k.tanggal_mulai || '') ? k.tanggal_mulai.slice(0, 7) : '')).filter(Boolean))
    ).sort();
    waktuSel.innerHTML =
      '<option value="semua">Semua Periode</option>' +
      months
        .map((mk) => {
          const [y, m] = mk.split('-').map(Number);
          return `<option value="${escapeHtml(mk)}">${escapeHtml(`${MONTHS_ID[m - 1] || mk} ${y}`)}</option>`;
        })
        .join('');
    if (prev && Array.from(waktuSel.options).some((o) => o.value === prev)) waktuSel.value = prev;
  }

  if (pillsBox) {
    const counts = new Map();
    guruKegiatans.forEach((k) => {
      counts.set(k.jenis, (counts.get(k.jenis) || 0) + 1);
    });
    const activeCat = katSel?.value || 'all';
    const pills = [
      `<button class="category-pill px-3 py-1 rounded-full ${activeCat === 'all' ? 'bg-primary text-on-primary font-semibold' : 'bg-surface text-on-surface-variant hover:bg-surface-container'} shrink-0 transition-all" onclick="setCategoryFilter('all')">Semua (${guruKegiatans.length})</button>`,
    ];
    categories.forEach((cat) => {
      const cnt = counts.get(cat) || 0;
      if (cnt === 0 && guruKegiatans.length > 0) return;
      const isMatch = activeCat === cat;
      pills.push(
        `<button class="category-pill px-3 py-1 rounded-full ${isMatch ? 'bg-primary text-on-primary font-semibold' : 'bg-surface text-on-surface-variant hover:bg-surface-container'} shrink-0 transition-all" onclick="setCategoryFilter('${escapeHtml(cat)}')">${escapeHtml(cat)} (${cnt})</button>`
      );
    });
    pillsBox.innerHTML = `<span class="text-on-surface-variant font-medium shrink-0">Filter Cepat:</span>${pills.join('')}`;
  }
}

function renderGuruKegiatanCards() {
  const grid = document.getElementById('activity-grid');
  const noResultsState = document.getElementById('no-results-state');
  if (!grid) return;

  if (guruKegiatans.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full p-10 rounded-xl bg-surface-container-lowest text-center text-outline">
        Belum ada agenda kegiatan sekolah yang terdaftar. Informasi kegiatan akan muncul setelah ditambahkan oleh Admin.
      </div>
    `;
    noResultsState?.classList.add('hidden');
    document.dispatchEvent(new CustomEvent('schoolplanner:guru-kegiatan-rendered', { detail: guruKegiatans }));
    return;
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  grid.innerHTML = guruKegiatans
    .map((k) => {
      const dateText = formatDateRange(k.tanggal_mulai, k.tanggal_selesai);
      const timeText = `${k.waktu_mulai || '08:00'} - ${k.waktu_selesai || '15:00'} WIB`;
      const endDate = k.tanggal_selesai || k.tanggal_mulai;
      const isToday = k.tanggal_mulai <= todayIso && endDate >= todayIso;
      const monthKey = /^\d{4}-\d{2}/.test(k.tanggal_mulai || '') ? k.tanggal_mulai.slice(0, 7) : '';

      return `
        <div class="activity-card bg-surface-container-lowest rounded-xl shadow-sm hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
             data-id="${k.id}"
             data-kategori="${escapeHtml(k.jenis)}"
             data-status="${escapeHtml(k.status)}"
             data-month="${escapeHtml(monthKey)}"
             data-tanggal-mulai="${escapeHtml(k.tanggal_mulai)}"
             data-tanggal-selesai="${escapeHtml(endDate)}"
             data-title="${escapeHtml(k.judul)}">
          <div class="p-space-lg flex flex-col flex-1">
            <div class="flex items-center justify-between gap-2 mb-3">
              <span class="px-2.5 py-1 rounded-md text-[11px] font-semibold tracking-wide ${categoryClass(k.jenis)}">${escapeHtml(k.jenis)}</span>
              <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${statusClass(k.status)}">
                <span class="w-2 h-2 rounded-full ${statusDot(k.status)}"></span>
                ${escapeHtml(k.status)}
              </span>
            </div>
            <h3 class="font-headline-sm text-headline-sm text-on-surface hover:text-primary transition-colors cursor-pointer" onclick="openDetailModal(${k.id})">
              ${escapeHtml(k.judul)}
            </h3>
            <p class="font-body-sm text-body-sm text-on-surface-variant mt-2 line-clamp-2">
              ${escapeHtml(k.deskripsi || 'Agenda resmi sekolah yang dipublikasikan oleh Administrator.')}
            </p>
            <div class="mt-4 pt-3 flex flex-col gap-2.5 bg-surface-container-low rounded-lg p-3">
              <div class="flex items-center gap-2 text-on-surface text-body-sm font-body-sm">
                <span class="material-symbols-outlined text-[18px] text-primary shrink-0">event</span>
                <span class="font-medium">${escapeHtml(dateText)}</span>
                ${isToday ? '<span class="text-[10px] px-1.5 py-0.5 rounded bg-primary-container text-on-primary font-semibold uppercase">Hari ini</span>' : ''}
              </div>
              <div class="flex items-center gap-2 text-on-surface-variant text-body-sm font-body-sm">
                <span class="material-symbols-outlined text-[18px] text-outline shrink-0">schedule</span>
                <span>${escapeHtml(timeText)}</span>
              </div>
              <div class="flex items-center gap-2 text-on-surface-variant text-body-sm font-body-sm">
                <span class="material-symbols-outlined text-[18px] text-outline shrink-0">location_on</span>
                <span class="truncate">${escapeHtml(k.lokasi || '-')}</span>
              </div>
              <div class="flex items-center gap-2 text-on-surface-variant text-body-sm font-body-sm">
                <span class="material-symbols-outlined text-[18px] text-outline shrink-0">groups</span>
                <span class="truncate">${escapeHtml(k.target_peserta || 'Seluruh Warga Sekolah')}</span>
              </div>
            </div>
          </div>
          <div class="p-space-md pt-0">
            <button type="button" class="w-full py-2.5 px-4 rounded-lg bg-surface-container hover:bg-primary hover:text-on-primary text-primary font-label-lg text-label-lg font-semibold transition-all flex items-center justify-center gap-2" onclick="openDetailModal(${k.id})">
              <span>Lihat Detail Lengkap</span>
              <span class="material-symbols-outlined text-[18px]">arrow_forward</span>
            </button>
          </div>
        </div>
      `;
    })
    .join('');

  applyFilters();
  document.dispatchEvent(new CustomEvent('schoolplanner:guru-kegiatan-rendered', { detail: guruKegiatans }));
}

function updateGuruStats(stats) {
  const total = stats.total || 0;
  const berlangsung = stats.berlangsung || 0;
  const akanDatang = stats.akan_datang || 0;
  const selesai = stats.selesai || 0;

  const elTotal = document.getElementById('guruKegiatanStatTotal');
  const elAktif = document.getElementById('guruKegiatanStatAktif');
  const elBerlangsung = document.getElementById('guruKegiatanStatBerlangsung');
  const elMendatang = document.getElementById('guruKegiatanStatMendatang');
  const elSelesai = document.getElementById('guruKegiatanStatSelesai');

  if (elTotal) elTotal.textContent = String(total);
  if (elAktif) elAktif.textContent = String(berlangsung + akanDatang);
  if (elBerlangsung) elBerlangsung.textContent = `${berlangsung} sedang berlangsung`;
  if (elMendatang) elMendatang.textContent = `${akanDatang} akan datang`;
  if (elSelesai) elSelesai.textContent = String(selesai);
}

async function loadGuruKegiatans() {
  try {
    const data = await window.SchoolPlanner.apiFetch('/api/guru/kegiatans');
    guruKegiatans = data.kegiatans || [];
    updateGuruStats(
      data.stats || {
        total: guruKegiatans.length,
        berlangsung: guruKegiatans.filter((k) => k.status === 'Sedang Berlangsung').length,
        akan_datang: guruKegiatans.filter((k) => k.status === 'Akan Datang').length,
        selesai: guruKegiatans.filter((k) => k.status === 'Selesai').length,
      }
    );
    syncGuruKegiatanFilters();
    renderGuruKegiatanCards();
  } catch (err) {
    notify(err.message || 'Gagal memuat daftar kegiatan sekolah.', 'error', 'Gagal Memuat');
  }
}

function openDetailModal(id) {
  const data = guruKegiatans.find((k) => k.id === id);
  if (!data) return;

  document.getElementById('modal-title').textContent = data.judul || '-';

  const catBadge = document.getElementById('modal-category-badge');
  if (catBadge) {
    catBadge.textContent = data.jenis || 'Kegiatan Sekolah';
    catBadge.className = `px-2.5 py-0.5 rounded text-[11px] font-semibold ${categoryClass(data.jenis)}`;
  }

  const statBadge = document.getElementById('modal-status-badge');
  if (statBadge) {
    statBadge.textContent = data.status || 'Akan Datang';
    statBadge.className = `px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusClass(data.status)}`;
  }

  document.getElementById('modal-date').textContent = formatDateRange(data.tanggal_mulai, data.tanggal_selesai);
  document.getElementById('modal-time').textContent = `${data.waktu_mulai || '08:00'} - ${data.waktu_selesai || '15:00'} WIB`;
  document.getElementById('modal-location').textContent = data.lokasi || '-';
  document.getElementById('modal-pic').textContent = data.penyelenggara || 'Panitia Sekolah';
  document.getElementById('modal-target').textContent = data.target_peserta || 'Seluruh Warga Sekolah';
  document.getElementById('modal-desc').textContent = data.deskripsi || 'Belum ada deskripsi kegiatan.';

  const rundownContainer = document.getElementById('modal-rundown');
  if (rundownContainer) {
    rundownContainer.innerHTML = `
      <div class="flex items-center justify-between p-2 rounded bg-surface">
        <span class="font-semibold text-primary">${escapeHtml(data.waktu_mulai || '08:00')} - ${escapeHtml(data.waktu_selesai || '15:00')} WIB</span>
        <span class="text-on-surface flex-1 ml-4">${escapeHtml(data.judul)} (${escapeHtml(data.lokasi || '-')})</span>
      </div>
    `;
  }

  const modal = document.getElementById('detail-modal');
  if (modal) {
    modal.classList.remove('hidden');
    setTimeout(() => modal.classList.remove('opacity-0'), 10);
  }
}

function closeDetailModal() {
  const modal = document.getElementById('detail-modal');
  if (!modal) return;
  modal.classList.add('opacity-0');
  setTimeout(() => modal.classList.add('hidden'), 200);
}

function applyFilters() {
  const query = (document.getElementById('search-input')?.value || '').toLowerCase().trim();
  const selectedCategory = document.getElementById('filter-kategori')?.value || 'all';
  const selectedStatus = document.getElementById('filter-status')?.value || 'all';
  const selectedTime = document.getElementById('filter-waktu')?.value || 'semua';

  const activityCards = document.querySelectorAll('#activity-grid .activity-card');
  const noResultsState = document.getElementById('no-results-state');
  if (guruKegiatans.length === 0) {
    noResultsState?.classList.add('hidden');
    return;
  }

  let visibleCount = 0;
  activityCards.forEach((card) => {
    const cardCategory = card.getAttribute('data-kategori') || '';
    const cardStatus = card.getAttribute('data-status') || '';
    const cardMonth = card.getAttribute('data-month') || '';
    const cardTitle = (card.getAttribute('data-title') || '').toLowerCase();
    const cardContent = card.textContent.toLowerCase();

    const matchQuery = !query || cardTitle.includes(query) || cardContent.includes(query);
    const matchCategory = selectedCategory === 'all' || cardCategory === selectedCategory;
    const matchStatus = selectedStatus === 'all' || cardStatus === selectedStatus;
    const matchTime = selectedTime === 'semua' || selectedTime === 'all' || cardMonth === selectedTime;

    if (matchQuery && matchCategory && matchStatus && matchTime) {
      card.style.display = 'flex';
      visibleCount += 1;
    } else {
      card.style.display = 'none';
    }
  });

  if (noResultsState) {
    if (visibleCount === 0) noResultsState.classList.remove('hidden');
    else noResultsState.classList.add('hidden');
  }
}

function setCategoryFilter(cat) {
  const sel = document.getElementById('filter-kategori');
  if (sel) sel.value = cat;
  syncPillButtons(cat);
  applyFilters();
}

function syncPillButtons(activeCat) {
  const pills = document.querySelectorAll('.category-pill');
  pills.forEach((pill) => {
    const txt = pill.textContent.trim();
    const isMatch = (activeCat === 'all' && txt.startsWith('Semua')) || (activeCat !== 'all' && txt.startsWith(activeCat));
    pill.className = isMatch
      ? 'category-pill px-3 py-1 rounded-full bg-primary text-on-primary font-semibold shrink-0 transition-all'
      : 'category-pill px-3 py-1 rounded-full bg-surface text-on-surface-variant hover:bg-surface-container shrink-0 transition-all';
  });
}

function resetAllFilters() {
  const s = document.getElementById('search-input');
  const k = document.getElementById('filter-kategori');
  const st = document.getElementById('filter-status');
  const w = document.getElementById('filter-waktu');
  if (s) s.value = '';
  if (k) k.value = 'all';
  if (st) st.value = 'all';
  if (w) w.value = 'semua';
  syncPillButtons('all');
  applyFilters();
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('detail-modal')?.addEventListener('click', function (e) {
    if (e.target === this) closeDetailModal();
  });

  document.getElementById('search-input')?.addEventListener('input', applyFilters);
  document.getElementById('filter-kategori')?.addEventListener('change', function () {
    syncPillButtons(this.value);
    applyFilters();
  });
  document.getElementById('filter-status')?.addEventListener('change', applyFilters);
  document.getElementById('filter-waktu')?.addEventListener('change', applyFilters);

  const viewGridBtn = document.getElementById('view-grid-btn');
  const viewCalendarBtn = document.getElementById('view-calendar-btn');
  viewCalendarBtn?.addEventListener('click', () => {
    viewCalendarBtn.className = 'px-3 py-1.5 rounded-md bg-surface-container-lowest text-primary shadow-sm font-label-sm text-label-sm flex items-center gap-1 font-semibold transition-all';
    if (viewGridBtn) viewGridBtn.className = 'px-3 py-1.5 rounded-md text-on-surface-variant hover:text-on-surface font-label-sm text-label-sm flex items-center gap-1 transition-all';
  });
  viewGridBtn?.addEventListener('click', () => {
    viewGridBtn.className = 'px-3 py-1.5 rounded-md bg-surface-container-lowest text-primary shadow-sm font-label-sm text-label-sm flex items-center gap-1 font-semibold transition-all';
    if (viewCalendarBtn) viewCalendarBtn.className = 'px-3 py-1.5 rounded-md text-on-surface-variant hover:text-on-surface font-label-sm text-label-sm flex items-center gap-1 transition-all';
  });

  if (window.SchoolPlanner && typeof window.SchoolPlanner.getAuthUser === 'function') {
    window.SchoolPlanner.getAuthUser().then((user) => {
      if (user) loadGuruKegiatans();
    });
  } else {
    loadGuruKegiatans();
  }
});

window.openDetailModal = openDetailModal;
window.closeDetailModal = closeDetailModal;
window.applyFilters = applyFilters;
window.setCategoryFilter = setCategoryFilter;
window.resetAllFilters = resetAllFilters;
