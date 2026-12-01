'use strict';

let siswaKegiatans = [];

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

function mapStatusCode(status) {
  if (status === 'Sedang Berlangsung') return 'ongoing';
  if (status === 'Selesai') return 'completed';
  return 'upcoming';
}

function typeBadgeColor(jenis) {
  switch (jenis) {
    case 'Workshop':
      return 'bg-surface-container text-primary';
    case 'Perlombaan':
      return 'bg-surface-container text-secondary';
    case 'Seminar':
      return 'bg-surface-container text-tertiary';
    case 'Kegiatan Akademik':
      return 'bg-surface-container text-primary';
    default:
      return 'bg-surface-container text-secondary';
  }
}

function statusPillClass(status) {
  if (status === 'Sedang Berlangsung') return 'bg-surface-container-high text-tertiary font-bold';
  if (status === 'Selesai') return 'bg-surface-container-high text-on-surface-variant';
  return 'bg-primary-container text-on-primary-container font-semibold';
}

function syncSiswaFilters() {
  const monthFilter = document.getElementById('monthFilter');
  if (monthFilter) {
    const prev = monthFilter.value;
    const months = Array.from(
      new Set(siswaKegiatans.map((k) => (/^\d{4}-\d{2}/.test(k.tanggal_mulai || '') ? k.tanggal_mulai.slice(0, 7) : '')).filter(Boolean))
    ).sort();
    monthFilter.innerHTML =
      '<option value="all">Semua Bulan</option>' +
      months
        .map((mk) => {
          const [y, m] = mk.split('-').map(Number);
          return `<option value="${escapeHtml(mk)}">${escapeHtml(`${MONTHS_ID[m - 1] || mk} ${y}`)}</option>`;
        })
        .join('');
    if (prev && Array.from(monthFilter.options).some((o) => o.value === prev)) monthFilter.value = prev;
  }

  const typeFilter = document.getElementById('typeFilter');
  if (typeFilter) {
    const prev = typeFilter.value;
    const types = Array.from(
      new Set(['Workshop', 'Kegiatan Sekolah', 'Seminar', 'Perlombaan', 'Kegiatan Akademik', ...siswaKegiatans.map((k) => k.jenis).filter(Boolean)])
    );
    typeFilter.innerHTML =
      '<option value="all">Semua Jenis Kegiatan</option>' +
      types.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
    if (prev && Array.from(typeFilter.options).some((o) => o.value === prev)) typeFilter.value = prev;
  }
}

function updateSiswaStats(stats) {
  const elTotal = document.getElementById('siswaKegiatanStatTotal');
  const elUpcoming = document.getElementById('siswaKegiatanStatUpcoming');
  const elUpcomingSub = document.getElementById('siswaKegiatanStatUpcomingSub');
  const elOngoing = document.getElementById('siswaKegiatanStatOngoing');
  const elOngoingSub = document.getElementById('siswaKegiatanStatOngoingSub');

  if (elTotal) elTotal.textContent = String(stats.total || 0);
  if (elUpcoming) elUpcoming.textContent = String(stats.akan_datang || 0);
  if (elOngoing) elOngoing.textContent = String(stats.berlangsung || 0);

  const firstUpcoming = siswaKegiatans.find((k) => k.status === 'Akan Datang');
  if (elUpcomingSub) {
    elUpcomingSub.textContent = firstUpcoming ? `Terdekat: ${formatDateId(firstUpcoming.tanggal_mulai)}` : 'Belum ada agenda mendatang';
  }

  const firstOngoing = siswaKegiatans.find((k) => k.status === 'Sedang Berlangsung');
  if (elOngoingSub) {
    elOngoingSub.textContent = firstOngoing ? firstOngoing.judul : 'Belum ada kegiatan aktif';
  }
}

function renderSiswaKegiatans() {
  const grid = document.getElementById('eventsGrid');
  const noResultsState = document.getElementById('noResultsState');
  const countDisplay = document.getElementById('itemCountDisplay');
  if (!grid) return;

  if (siswaKegiatans.length === 0) {
    grid.classList.remove('hidden');
    noResultsState?.classList.add('hidden');
    if (countDisplay) countDisplay.textContent = '0';
    grid.innerHTML = `
      <div class="col-span-full p-10 rounded-xl bg-surface-container-lowest text-center text-outline">
        Belum ada agenda kegiatan sekolah yang terdaftar. Informasi kegiatan akan muncul setelah ditambahkan oleh Admin.
      </div>
    `;
    return;
  }

  grid.innerHTML = siswaKegiatans
    .map((k) => {
      const dateText = formatDateRange(k.tanggal_mulai, k.tanggal_selesai);
      const timeText = `${k.waktu_mulai || '08:00'} - ${k.waktu_selesai || '15:00'} WIB`;
      const monthKey = /^\d{4}-\d{2}/.test(k.tanggal_mulai || '') ? k.tanggal_mulai.slice(0, 7) : '';
      const statusCode = mapStatusCode(k.status);
      const actionText = k.status === 'Selesai' ? 'Lihat Arsip' : 'Lihat Detail';

      return `
        <div class="event-card flex flex-col justify-between rounded-xl bg-surface-container-lowest shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden cursor-pointer group"
             data-id="${k.id}"
             data-location="${escapeHtml(k.lokasi || '')}"
             data-month="${escapeHtml(monthKey)}"
             data-status="${escapeHtml(statusCode)}"
             data-title="${escapeHtml(k.judul)}"
             data-type="${escapeHtml(k.jenis)}"
             onclick="openEventModal(${k.id})">
          <div class="p-space-lg flex flex-col gap-space-sm">
            <div class="flex items-center justify-between gap-space-xs">
              <span class="px-space-sm py-0.5 rounded-full font-label-sm text-label-sm ${typeBadgeColor(k.jenis)} font-semibold">${escapeHtml(k.jenis)}</span>
              <span class="inline-flex items-center gap-1.5 px-space-sm py-0.5 rounded-full font-label-sm text-label-sm ${statusPillClass(k.status)}">
                ${k.status === 'Sedang Berlangsung' ? '<span class="w-2 h-2 rounded-full bg-tertiary animate-pulse"></span>' : ''}
                ${escapeHtml(k.status)}
              </span>
            </div>
            <h3 class="font-headline-sm text-headline-sm text-on-surface font-semibold group-hover:text-primary transition-colors line-clamp-2">
              ${escapeHtml(k.judul)}
            </h3>
            <div class="flex flex-col gap-1.5 pt-space-xs text-on-surface-variant font-body-sm text-body-sm">
              <div class="flex items-center gap-space-xs">
                <span class="material-symbols-outlined text-[18px] text-primary">calendar_today</span>
                <span>${escapeHtml(dateText)}</span>
              </div>
              <div class="flex items-center gap-space-xs">
                <span class="material-symbols-outlined text-[18px] text-outline">schedule</span>
                <span>${escapeHtml(timeText)}</span>
              </div>
              <div class="flex items-center gap-space-xs">
                <span class="material-symbols-outlined text-[18px] text-outline">location_on</span>
                <span class="truncate">${escapeHtml(k.lokasi || '-')}</span>
              </div>
            </div>
            <p class="font-body-md text-body-md text-on-surface-variant line-clamp-2 pt-1">
              ${escapeHtml(k.deskripsi || 'Agenda resmi sekolah untuk warga sekolah.')}
            </p>
          </div>
          <div class="px-space-lg py-space-sm bg-surface-container-low flex items-center justify-between group-hover:bg-surface-container transition-colors">
            <span class="font-label-sm text-label-sm text-on-surface-variant truncate">Penyelenggara: ${escapeHtml(k.penyelenggara || 'Panitia Sekolah')}</span>
            <button class="inline-flex items-center gap-1 font-label-md text-label-md text-primary font-semibold group-hover:translate-x-0.5 transition-transform shrink-0" type="button">
              ${actionText}
              <span class="material-symbols-outlined text-[18px]">arrow_forward</span>
            </button>
          </div>
        </div>
      `;
    })
    .join('');

  filterEvents();
}

function filterEvents() {
  const searchTerm = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
  const selectedMonth = document.getElementById('monthFilter')?.value || 'all';
  const selectedType = document.getElementById('typeFilter')?.value || 'all';
  const selectedStatus = document.getElementById('statusFilter')?.value || 'all';

  const grid = document.getElementById('eventsGrid');
  const noResultsState = document.getElementById('noResultsState');
  const countDisplay = document.getElementById('itemCountDisplay');

  if (siswaKegiatans.length === 0) return;

  const cards = document.querySelectorAll('#eventsGrid .event-card');
  let visibleCount = 0;

  cards.forEach((card) => {
    const title = (card.getAttribute('data-title') || '').toLowerCase();
    const location = (card.getAttribute('data-location') || '').toLowerCase();
    const cardMonth = card.getAttribute('data-month') || '';
    const cardType = card.getAttribute('data-type') || '';
    const cardStatus = card.getAttribute('data-status') || '';

    const matchSearch = !searchTerm || title.includes(searchTerm) || location.includes(searchTerm);
    const matchMonth = selectedMonth === 'all' || cardMonth === selectedMonth;
    const matchType = selectedType === 'all' || cardType === selectedType;
    const matchStatus = selectedStatus === 'all' || cardStatus === selectedStatus;

    if (matchSearch && matchMonth && matchType && matchStatus) {
      card.classList.remove('hidden');
      card.classList.add('flex');
      visibleCount += 1;
    } else {
      card.classList.remove('flex');
      card.classList.add('hidden');
    }
  });

  if (countDisplay) countDisplay.textContent = String(visibleCount);

  if (visibleCount === 0) {
    grid?.classList.add('hidden');
    noResultsState?.classList.remove('hidden');
  } else {
    grid?.classList.remove('hidden');
    noResultsState?.classList.add('hidden');
  }
}

function resetAllFilters() {
  const s = document.getElementById('searchInput');
  const m = document.getElementById('monthFilter');
  const t = document.getElementById('typeFilter');
  const st = document.getElementById('statusFilter');
  if (s) s.value = '';
  if (m) m.value = 'all';
  if (t) t.value = 'all';
  if (st) st.value = 'all';
  filterEvents();
}

function openEventModal(eventId) {
  const data = siswaKegiatans.find((k) => k.id === eventId);
  if (!data) return;

  document.getElementById('modalTitle').textContent = data.judul || '-';
  document.getElementById('modalDate').textContent = formatDateRange(data.tanggal_mulai, data.tanggal_selesai);
  document.getElementById('modalTime').textContent = `${data.waktu_mulai || '08:00'} - ${data.waktu_selesai || '15:00'} WIB`;
  document.getElementById('modalLocation').textContent = data.lokasi || '-';
  document.getElementById('modalAudience').textContent = data.target_peserta || 'Seluruh Warga Sekolah';
  document.getElementById('modalOrganizer').textContent = data.penyelenggara || 'Panitia Sekolah';
  document.getElementById('modalDescription').innerHTML = `<p>${escapeHtml(data.deskripsi || 'Agenda resmi sekolah yang dipublikasikan melalui portal SchoolPlanner.')}</p>`;
  document.getElementById('modalDresscode').textContent = 'Seragam sekolah resmi sesuai ketentuan hari pelaksanaan kegiatan.';

  const typeBadge = document.getElementById('modalTypeBadge');
  if (typeBadge) {
    typeBadge.className = `px-space-sm py-0.5 rounded-full font-label-sm text-label-sm font-semibold ${typeBadgeColor(data.jenis)}`;
    typeBadge.textContent = data.jenis || 'Kegiatan Sekolah';
  }

  const statusBadge = document.getElementById('modalStatusBadge');
  if (statusBadge) {
    statusBadge.className = `px-space-sm py-0.5 rounded-full font-label-sm text-label-sm ${statusPillClass(data.status)}`;
    statusBadge.textContent = data.status || 'Akan Datang';
  }

  const modal = document.getElementById('eventDetailModal');
  if (modal) {
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }
}

function closeEventModal() {
  const modal = document.getElementById('eventDetailModal');
  if (modal) {
    modal.classList.add('hidden');
    document.body.style.overflow = '';
  }
}

async function loadSiswaKegiatans() {
  try {
    const data = await window.SchoolPlanner.apiFetch('/api/siswa/kegiatans');
    siswaKegiatans = data.kegiatans || [];
    updateSiswaStats(
      data.stats || {
        total: siswaKegiatans.length,
        berlangsung: siswaKegiatans.filter((k) => k.status === 'Sedang Berlangsung').length,
        akan_datang: siswaKegiatans.filter((k) => k.status === 'Akan Datang').length,
        selesai: siswaKegiatans.filter((k) => k.status === 'Selesai').length,
      }
    );
    syncSiswaFilters();
    renderSiswaKegiatans();
    if (new URLSearchParams(window.location.search).get('filter') === 'arsip') {
      const status = document.getElementById('statusFilter');
      if (status) {
        status.value = 'completed';
        filterEvents();
      }
    }
  } catch (err) {
    notify(err.message || 'Gagal memuat daftar kegiatan sekolah.', 'error', 'Gagal Memuat');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('searchInput')?.addEventListener('input', filterEvents);
  document.getElementById('monthFilter')?.addEventListener('change', filterEvents);
  document.getElementById('typeFilter')?.addEventListener('change', filterEvents);
  document.getElementById('statusFilter')?.addEventListener('change', filterEvents);
  document.getElementById('btnResetFilter')?.addEventListener('click', resetAllFilters);

  const modal = document.getElementById('eventDetailModal');
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeEventModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.classList.contains('hidden')) {
      closeEventModal();
    }
  });

  if (window.SchoolPlanner && typeof window.SchoolPlanner.getAuthUser === 'function') {
    window.SchoolPlanner.getAuthUser().then((user) => {
      if (user) loadSiswaKegiatans();
    });
  } else {
    loadSiswaKegiatans();
  }
});

window.openEventModal = openEventModal;
window.closeEventModal = closeEventModal;
window.resetAllFilters = resetAllFilters;
window.filterEvents = filterEvents;
