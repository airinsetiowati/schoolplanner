'use strict';

let kegiatanList = [];
let currentDetailKegiatanId = null;
let pendingDeleteKegiatanId = null;
let currentPage = 1;
const PAGE_SIZE = 9;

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

function getMonthKey(isoDate) {
  return /^\d{4}-\d{2}/.test(isoDate || '') ? isoDate.slice(0, 7) : '';
}

function formatMonthLabel(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return `${MONTHS_ID[m - 1] || monthKey} ${y}`;
}

function typeBadgeClass(jenis) {
  switch (jenis) {
    case 'Workshop':
      return 'bg-secondary-fixed text-on-secondary-fixed';
    case 'Seminar':
      return 'bg-primary-fixed text-on-primary-fixed';
    case 'Perlombaan':
      return 'bg-tertiary-fixed text-on-tertiary-fixed';
    case 'Kegiatan Akademik':
      return 'bg-surface-container-high text-primary';
    default:
      return 'bg-error-container text-on-error-container';
  }
}

function statusBadgeClass(status) {
  if (status === 'Sedang Berlangsung') return 'bg-tertiary-fixed text-on-tertiary-fixed';
  if (status === 'Selesai') return 'bg-surface-container-low text-outline';
  return 'bg-surface-container-high text-primary';
}

function statusDotClass(status) {
  if (status === 'Sedang Berlangsung') return 'bg-tertiary animate-pulse';
  if (status === 'Selesai') return 'bg-outline';
  return 'bg-primary';
}

function setViewMode(mode) {
  const grid = document.getElementById('activities-grid');
  const list = document.getElementById('activities-list');
  const btnGrid = document.getElementById('btn-view-grid');
  const btnList = document.getElementById('btn-view-list');

  if (mode === 'grid') {
    grid?.classList.remove('hidden');
    list?.classList.add('hidden');
    if (btnGrid) btnGrid.className = 'p-1.5 rounded-md bg-surface-container-lowest text-primary shadow-sm';
    if (btnList) btnList.className = 'p-1.5 rounded-md text-on-surface-variant hover:text-on-surface';
  } else {
    grid?.classList.add('hidden');
    list?.classList.remove('hidden');
    if (btnList) btnList.className = 'p-1.5 rounded-md bg-surface-container-lowest text-primary shadow-sm';
    if (btnGrid) btnGrid.className = 'p-1.5 rounded-md text-on-surface-variant hover:text-on-surface';
  }
}

function openModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.add('hidden');
    document.body.style.overflow = '';
  }
}

function openAddModal() {
  const form = document.getElementById('formTambahKegiatan');
  if (form) form.reset();
  const today = new Date().toISOString().slice(0, 10);
  const tglMulai = document.getElementById('addTanggalMulai');
  const tglSelesai = document.getElementById('addTanggalSelesai');
  if (tglMulai) tglMulai.value = today;
  if (tglSelesai) tglSelesai.value = today;
  const wMulai = document.getElementById('addWaktuMulai');
  const wSelesai = document.getElementById('addWaktuSelesai');
  if (wMulai) wMulai.value = '08:00';
  if (wSelesai) wSelesai.value = '15:30';
  const target = document.getElementById('addTargetPeserta');
  if (target) target.value = 'Seluruh Warga Sekolah';
  const peny = document.getElementById('addPenyelenggara');
  if (peny) peny.value = 'Panitia Sekolah';
  openModal('modal-tambah');
  document.getElementById('addJudul')?.focus();
}

function syncMonthFilter() {
  const sel = document.getElementById('filterBulanKegiatan');
  if (!sel) return;
  const prev = sel.value;
  const months = Array.from(new Set(kegiatanList.map((k) => getMonthKey(k.tanggal_mulai)).filter(Boolean))).sort();
  sel.innerHTML =
    '<option value="all">Semua Bulan</option>' +
    months.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(formatMonthLabel(m))}</option>`).join('');
  if (prev && Array.from(sel.options).some((o) => o.value === prev)) {
    sel.value = prev;
  }
}

function getFilteredKegiatans() {
  const q = (document.getElementById('searchKegiatan')?.value || '').toLowerCase().trim();
  const bulan = document.getElementById('filterBulanKegiatan')?.value || 'all';
  const jenis = document.getElementById('filterJenisKegiatan')?.value || 'all';
  const status = document.getElementById('filterStatusKegiatan')?.value || 'all';

  return kegiatanList.filter((k) => {
    const matchSearch =
      !q ||
      (k.judul || '').toLowerCase().includes(q) ||
      (k.lokasi || '').toLowerCase().includes(q) ||
      (k.penyelenggara || '').toLowerCase().includes(q) ||
      (k.target_peserta || '').toLowerCase().includes(q) ||
      (k.deskripsi || '').toLowerCase().includes(q);
    const matchBulan = bulan === 'all' || getMonthKey(k.tanggal_mulai) === bulan;
    const matchJenis = jenis === 'all' || k.jenis === jenis;
    const matchStatus = status === 'all' || k.status === status;
    return matchSearch && matchBulan && matchJenis && matchStatus;
  });
}

function renderPagination(totalFiltered) {
  const summary = document.getElementById('kegiatanPaginationSummary');
  const controls = document.getElementById('kegiatanPaginationControls');
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;

  if (summary) {
    const start = totalFiltered === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
    const end = Math.min(totalFiltered, currentPage * PAGE_SIZE);
    summary.innerHTML = `Menampilkan <span class="font-semibold text-on-surface">${start} - ${end}</span> dari <span class="font-semibold text-on-surface">${totalFiltered}</span> kegiatan terdaftar`;
  }

  if (!controls) return;
  let html = `
    <button type="button" onclick="goKegiatanPage(${currentPage - 1})" class="px-3 py-1.5 rounded-lg bg-surface-container-low ${currentPage <= 1 ? 'text-outline-variant cursor-not-allowed opacity-50' : 'text-on-surface hover:bg-surface-container'} font-medium transition-colors" ${currentPage <= 1 ? 'disabled' : ''}>
      Sebelumnya
    </button>
  `;
  for (let p = 1; p <= totalPages; p += 1) {
    const cls = p === currentPage ? 'bg-primary-container text-on-primary font-bold shadow-sm' : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container';
    html += `<button type="button" onclick="goKegiatanPage(${p})" class="w-8 h-8 rounded-lg ${cls} flex items-center justify-center">${p}</button>`;
  }
  html += `
    <button type="button" onclick="goKegiatanPage(${currentPage + 1})" class="px-3 py-1.5 rounded-lg bg-surface-container-low ${currentPage >= totalPages ? 'text-outline-variant cursor-not-allowed opacity-50' : 'text-on-surface hover:bg-surface-container'} font-medium transition-colors" ${currentPage >= totalPages ? 'disabled' : ''}>
      Berikutnya
    </button>
  `;
  controls.innerHTML = html;
}

function goKegiatanPage(page) {
  currentPage = Math.max(1, page);
  renderKegiatanViews();
}

function renderKegiatanViews() {
  const grid = document.getElementById('activities-grid');
  const tbody = document.getElementById('kegiatanListBody');
  const filtered = getFilteredKegiatans();
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  if (grid) {
    if (pageItems.length === 0) {
      grid.innerHTML = `
        <div class="col-span-full p-10 rounded-xl bg-surface-container-lowest text-center text-outline">
          ${kegiatanList.length === 0 ? 'Belum ada data kegiatan sekolah. Klik <strong>Tambah Kegiatan</strong> untuk membuat agenda baru.' : 'Tidak ada kegiatan yang sesuai dengan pencarian atau filter.'}
        </div>
      `;
    } else {
      grid.innerHTML = pageItems
        .map((k) => {
          const dateLabel = formatDateRange(k.tanggal_mulai, k.tanggal_selesai);
          const timeLabel = `${k.waktu_mulai || '08:00'} - ${k.waktu_selesai || '15:00'} WIB`;
          return `
            <article class="bg-surface-container-lowest rounded-xl shadow-sm hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group">
              <div class="p-space-lg space-y-space-sm">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <span class="px-2.5 py-0.5 rounded-md font-label-sm text-label-sm font-semibold ${typeBadgeClass(k.jenis)}">${escapeHtml(k.jenis)}</span>
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label-sm text-label-sm font-semibold ${statusBadgeClass(k.status)}">
                    <span class="w-1.5 h-1.5 rounded-full ${statusDotClass(k.status)}"></span>
                    ${escapeHtml(k.status)}
                  </span>
                </div>
                <h3 class="font-headline-sm text-headline-sm text-on-surface font-bold leading-snug group-hover:text-primary transition-colors cursor-pointer" onclick="openDetail(${k.id})">
                  ${escapeHtml(k.judul)}
                </h3>
                <p class="font-body-sm text-body-sm text-on-surface-variant line-clamp-2">
                  ${escapeHtml(k.deskripsi || 'Agenda resmi sekolah yang dikelola oleh admin.')}
                </p>
                <div class="pt-2 space-y-1.5 text-body-sm font-body-sm text-on-surface-variant">
                  <div class="flex items-center gap-2">
                    <span class="material-symbols-outlined text-[17px] text-primary shrink-0">calendar_today</span>
                    <span class="font-medium text-on-surface">${escapeHtml(dateLabel)}</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="material-symbols-outlined text-[17px] text-outline shrink-0">schedule</span>
                    <span>${escapeHtml(timeLabel)}</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="material-symbols-outlined text-[17px] text-outline shrink-0">location_on</span>
                    <span class="truncate">${escapeHtml(k.lokasi || '-')}</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="material-symbols-outlined text-[17px] text-outline shrink-0">group</span>
                    <span class="truncate">${escapeHtml(k.target_peserta || 'Seluruh Warga Sekolah')}</span>
                  </div>
                </div>
              </div>
              <div class="px-space-lg py-space-sm bg-surface-container-low flex items-center justify-between gap-2">
                <button type="button" onclick="openDetail(${k.id})" class="font-label-md text-label-md text-primary font-semibold hover:underline flex items-center gap-1">
                  <span>Lihat Detail</span>
                  <span class="material-symbols-outlined text-[16px]">arrow_forward</span>
                </button>
                <div class="flex items-center gap-1">
                  <button type="button" onclick="openEditModal(${k.id})" class="p-1.5 rounded-lg text-on-surface-variant hover:text-secondary hover:bg-surface-container transition-colors" title="Edit Kegiatan">
                    <span class="material-symbols-outlined text-[18px]">edit</span>
                  </button>
                  <button type="button" onclick="openDeleteModal(${k.id})" class="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container transition-colors" title="Hapus Kegiatan">
                    <span class="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              </div>
            </article>
          `;
        })
        .join('');
    }
  }

  if (tbody) {
    if (pageItems.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td class="py-10 px-space-md text-center text-outline" colspan="6">
            ${kegiatanList.length === 0 ? 'Belum ada data kegiatan sekolah.' : 'Tidak ada kegiatan yang sesuai dengan filter.'}
          </td>
        </tr>
      `;
    } else {
      tbody.innerHTML = pageItems
        .map((k) => {
          const dateLabel = formatDateRange(k.tanggal_mulai, k.tanggal_selesai);
          const timeLabel = `${k.waktu_mulai || '08:00'} - ${k.waktu_selesai || '15:00'} WIB`;
          return `
            <tr class="hover:bg-surface-container-low/50 transition-colors">
              <td class="py-3 px-space-md">
                <div class="font-semibold text-on-surface">${escapeHtml(k.judul)}</div>
                <div class="text-xs text-outline truncate max-w-xs">${escapeHtml(k.penyelenggara || 'Panitia Sekolah')} • ${escapeHtml(k.target_peserta || 'Seluruh Warga Sekolah')}</div>
              </td>
              <td class="py-3 px-space-md">
                <span class="px-2.5 py-0.5 rounded-md font-label-sm text-label-sm font-semibold ${typeBadgeClass(k.jenis)}">${escapeHtml(k.jenis)}</span>
              </td>
              <td class="py-3 px-space-md">
                <div class="font-medium text-on-surface">${escapeHtml(dateLabel)}</div>
                <div class="text-xs text-outline">${escapeHtml(timeLabel)}</div>
              </td>
              <td class="py-3 px-space-md text-on-surface-variant">${escapeHtml(k.lokasi || '-')}</td>
              <td class="py-3 px-space-md">
                <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label-sm text-label-sm font-semibold ${statusBadgeClass(k.status)}">
                  <span class="w-1.5 h-1.5 rounded-full ${statusDotClass(k.status)}"></span>
                  ${escapeHtml(k.status)}
                </span>
              </td>
              <td class="py-3 px-space-md text-right">
                <div class="inline-flex items-center justify-end gap-1">
                  <button type="button" onclick="openDetail(${k.id})" class="p-1.5 rounded-lg text-outline hover:text-primary hover:bg-surface-container transition-colors" title="Detail">
                    <span class="material-symbols-outlined text-[18px]">visibility</span>
                  </button>
                  <button type="button" onclick="openEditModal(${k.id})" class="p-1.5 rounded-lg text-outline hover:text-secondary hover:bg-surface-container transition-colors" title="Edit">
                    <span class="material-symbols-outlined text-[18px]">edit</span>
                  </button>
                  <button type="button" onclick="openDeleteModal(${k.id})" class="p-1.5 rounded-lg text-outline hover:text-error hover:bg-error-container transition-colors" title="Hapus">
                    <span class="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              </td>
            </tr>
          `;
        })
        .join('');
    }
  }

  renderPagination(filtered.length);
}

function updateKegiatanStats(stats) {
  const totalEl = document.getElementById('statTotalKegiatan');
  const breakEl = document.getElementById('statKegiatanBreakdown');
  const selesaiEl = document.getElementById('statKegiatanSelesai');
  const monthEl = document.getElementById('statKegiatanMonth');

  if (totalEl) totalEl.textContent = `${stats.total || 0} Agenda`;
  if (breakEl) breakEl.textContent = `${stats.akan_datang || 0} Terjadwal • ${stats.berlangsung || 0} Berlangsung`;
  if (selesaiEl) selesaiEl.textContent = `${stats.selesai || 0} Kegiatan`;
  if (monthEl) {
    const activeMonths = new Set(kegiatanList.map((k) => getMonthKey(k.tanggal_mulai)).filter(Boolean)).size;
    monthEl.textContent = activeMonths ? `Tersebar di ${activeMonths} Bulan` : 'Semua Periode';
  }
}

async function loadKegiatans() {
  try {
    const data = await window.SchoolPlanner.apiFetch('/api/admin/kegiatans');
    kegiatanList = data.kegiatans || [];
    updateKegiatanStats(data.stats || { total: kegiatanList.length, akan_datang: 0, berlangsung: 0, selesai: 0 });
    syncMonthFilter();
    renderKegiatanViews();
  } catch (err) {
    notify(err.message || 'Gagal memuat data kegiatan sekolah.', 'error', 'Gagal Memuat');
  }
}

function openDetail(id) {
  const item = kegiatanList.find((k) => k.id === id);
  if (!item) return;
  currentDetailKegiatanId = item.id;

  const typeBadge = document.getElementById('detail-type-badge');
  if (typeBadge) {
    typeBadge.textContent = item.jenis;
    typeBadge.className = `px-2.5 py-0.5 rounded-md font-label-sm text-label-sm font-semibold ${typeBadgeClass(item.jenis)}`;
  }

  const statusBadge = document.getElementById('detail-status-badge');
  if (statusBadge) {
    statusBadge.textContent = item.status;
    statusBadge.className = `px-2.5 py-0.5 rounded-full font-label-sm text-label-sm font-semibold ${statusBadgeClass(item.status)}`;
  }

  document.getElementById('detail-title').textContent = item.judul || '-';
  document.getElementById('detail-date').innerHTML =
    `<span class="material-symbols-outlined text-primary text-[18px]">calendar_today</span>${escapeHtml(formatDateRange(item.tanggal_mulai, item.tanggal_selesai))}`;
  document.getElementById('detail-time').innerHTML =
    `<span class="material-symbols-outlined text-primary text-[18px]">schedule</span>${escapeHtml(item.waktu_mulai || '08:00')} - ${escapeHtml(item.waktu_selesai || '15:00')} WIB`;
  document.getElementById('detail-loc').innerHTML =
    `<span class="material-symbols-outlined text-primary text-[18px]">location_on</span>${escapeHtml(item.lokasi || '-')}`;
  document.getElementById('detail-target').innerHTML =
    `<span class="material-symbols-outlined text-primary text-[18px]">group</span>${escapeHtml(item.target_peserta || 'Seluruh Warga Sekolah')}`;
  const penyEl = document.getElementById('detail-penyelenggara');
  if (penyEl) {
    penyEl.innerHTML =
      `<span class="material-symbols-outlined text-primary text-[18px]">apartment</span>${escapeHtml(item.penyelenggara || 'Panitia Sekolah')}`;
  }
  document.getElementById('detail-desc').textContent = item.deskripsi || 'Belum ada deskripsi kegiatan.';

  openModal('modal-detail');
}

function switchDetailToEdit() {
  const id = currentDetailKegiatanId;
  closeModal('modal-detail');
  if (id) openEditModal(id);
}

function openEditModal(id) {
  const item = kegiatanList.find((k) => k.id === id);
  if (!item) return;

  document.getElementById('editKegiatanId').value = String(item.id);
  document.getElementById('edit-input-title').value = item.judul || '';
  document.getElementById('edit-select-type').value = item.jenis || 'Kegiatan Sekolah';
  document.getElementById('edit-select-status').value = item.status || 'Akan Datang';
  document.getElementById('edit-tanggal-mulai').value = item.tanggal_mulai || '';
  document.getElementById('edit-tanggal-selesai').value = item.tanggal_selesai || item.tanggal_mulai || '';
  document.getElementById('edit-waktu-mulai').value = item.waktu_mulai || '08:00';
  document.getElementById('edit-waktu-selesai').value = item.waktu_selesai || '15:00';
  document.getElementById('edit-input-loc').value = item.lokasi || '';
  document.getElementById('edit-input-target').value = item.target_peserta || '';
  const editPeny = document.getElementById('edit-input-penyelenggara');
  if (editPeny) editPeny.value = item.penyelenggara || 'Panitia Sekolah';
  document.getElementById('edit-input-desc').value = item.deskripsi || '';

  openModal('modal-edit');
}

function openDeleteModal(id) {
  const item = kegiatanList.find((k) => k.id === id);
  if (!item) return;
  pendingDeleteKegiatanId = item.id;
  document.getElementById('delete-activity-name').textContent = `"${item.judul}"`;
  openModal('modal-delete');
}

async function saveNewActivity(event) {
  if (event) event.preventDefault();
  const payload = {
    judul: (document.getElementById('addJudul')?.value || '').trim(),
    jenis: document.getElementById('addJenis')?.value || 'Kegiatan Sekolah',
    status: document.getElementById('addStatus')?.value || 'Akan Datang',
    tanggal_mulai: document.getElementById('addTanggalMulai')?.value || '',
    tanggal_selesai: document.getElementById('addTanggalSelesai')?.value || '',
    waktu_mulai: document.getElementById('addWaktuMulai')?.value || '08:00',
    waktu_selesai: document.getElementById('addWaktuSelesai')?.value || '15:30',
    lokasi: (document.getElementById('addLokasi')?.value || '').trim(),
    target_peserta: (document.getElementById('addTargetPeserta')?.value || '').trim() || 'Seluruh Warga Sekolah',
    penyelenggara: (document.getElementById('addPenyelenggara')?.value || '').trim() || 'Panitia Sekolah',
    deskripsi: (document.getElementById('addDeskripsi')?.value || '').trim(),
  };

  if (!payload.judul || !payload.tanggal_mulai || !payload.lokasi) {
    notify('Nama kegiatan, tanggal mulai, dan lokasi wajib diisi.', 'error', 'Validasi Gagal');
    return;
  }
  const endDate = payload.tanggal_selesai || payload.tanggal_mulai;
  if (endDate < payload.tanggal_mulai) {
    notify('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.', 'error', 'Validasi Tanggal');
    return;
  }
  if (endDate === payload.tanggal_mulai && payload.waktu_mulai >= payload.waktu_selesai) {
    notify('Waktu selesai harus lebih besar dari waktu mulai.', 'error', 'Validasi Waktu');
    return;
  }

  try {
    await window.SchoolPlanner.apiFetch('/api/admin/kegiatans', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    closeModal('modal-tambah');
    document.getElementById('formTambahKegiatan')?.reset();
    notify(`Kegiatan "${payload.judul}" berhasil ditambahkan.`, 'success', 'Kegiatan Ditambahkan');
    currentPage = 1;
    await loadKegiatans();
  } catch (err) {
    notify(err.message || 'Gagal menyimpan kegiatan sekolah.', 'error', 'Validasi Gagal');
  }
}

async function saveEditActivity(event) {
  if (event) event.preventDefault();
  const id = Number(document.getElementById('editKegiatanId')?.value || 0);
  if (!id) return;

  const payload = {
    judul: (document.getElementById('edit-input-title')?.value || '').trim(),
    jenis: document.getElementById('edit-select-type')?.value || 'Kegiatan Sekolah',
    status: document.getElementById('edit-select-status')?.value || 'Akan Datang',
    tanggal_mulai: document.getElementById('edit-tanggal-mulai')?.value || '',
    tanggal_selesai: document.getElementById('edit-tanggal-selesai')?.value || '',
    waktu_mulai: document.getElementById('edit-waktu-mulai')?.value || '08:00',
    waktu_selesai: document.getElementById('edit-waktu-selesai')?.value || '15:00',
    lokasi: (document.getElementById('edit-input-loc')?.value || '').trim(),
    target_peserta: (document.getElementById('edit-input-target')?.value || '').trim() || 'Seluruh Warga Sekolah',
    penyelenggara: (document.getElementById('edit-input-penyelenggara')?.value || '').trim() || 'Panitia Sekolah',
    deskripsi: (document.getElementById('edit-input-desc')?.value || '').trim(),
  };

  if (!payload.judul || !payload.tanggal_mulai || !payload.lokasi) {
    notify('Nama kegiatan, tanggal mulai, dan lokasi wajib diisi.', 'error', 'Validasi Gagal');
    return;
  }
  const endDate = payload.tanggal_selesai || payload.tanggal_mulai;
  if (endDate < payload.tanggal_mulai) {
    notify('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.', 'error', 'Validasi Tanggal');
    return;
  }
  if (endDate === payload.tanggal_mulai && payload.waktu_mulai >= payload.waktu_selesai) {
    notify('Waktu selesai harus lebih besar dari waktu mulai.', 'error', 'Validasi Waktu');
    return;
  }

  try {
    await window.SchoolPlanner.apiFetch(`/api/admin/kegiatans/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    closeModal('modal-edit');
    notify('Perubahan data kegiatan berhasil disimpan.', 'success', 'Berhasil Disimpan');
    await loadKegiatans();
  } catch (err) {
    notify(err.message || 'Gagal memperbarui kegiatan sekolah.', 'error', 'Validasi Gagal');
  }
}

async function confirmDeleteActivity() {
  if (!pendingDeleteKegiatanId) return;
  try {
    await window.SchoolPlanner.apiFetch(`/api/admin/kegiatans/${pendingDeleteKegiatanId}`, {
      method: 'DELETE',
    });
    pendingDeleteKegiatanId = null;
    closeModal('modal-delete');
    notify('Agenda kegiatan berhasil dihapus dari database.', 'success', 'Dihapus');
    await loadKegiatans();
  } catch (err) {
    closeModal('modal-delete');
    notify(err.message || 'Gagal menghapus data kegiatan.', 'error', 'Gagal');
  }
}

function applyFilters() {
  currentPage = 1;
  renderKegiatanViews();
}

function exportKegiatanCsv() {
  const filtered = getFilteredKegiatans();
  const rows = [
    ['No', 'Judul Kegiatan', 'Jenis', 'Status', 'Tanggal Mulai', 'Tanggal Selesai', 'Waktu Mulai', 'Waktu Selesai', 'Lokasi', 'Target Peserta', 'Penyelenggara', 'Deskripsi'],
  ];
  filtered.forEach((k, idx) => {
    rows.push([
      idx + 1,
      k.judul,
      k.jenis,
      k.status,
      k.tanggal_mulai,
      k.tanggal_selesai || k.tanggal_mulai,
      k.waktu_mulai || '',
      k.waktu_selesai || '',
      k.lokasi || '',
      k.target_peserta || '',
      k.penyelenggara || '',
      k.deskripsi || '',
    ]);
  });
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `kegiatan-sekolah-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
  notify('Data kegiatan berhasil diekspor ke berkas CSV.', 'success', 'Ekspor Selesai');
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('searchKegiatan')?.addEventListener('input', applyFilters);
  document.getElementById('filterBulanKegiatan')?.addEventListener('change', applyFilters);
  document.getElementById('filterJenisKegiatan')?.addEventListener('change', applyFilters);
  document.getElementById('filterStatusKegiatan')?.addEventListener('change', applyFilters);

  if (window.SchoolPlanner && typeof window.SchoolPlanner.getAuthUser === 'function') {
    window.SchoolPlanner.getAuthUser().then((user) => {
      if (user) loadKegiatans();
    });
  } else {
    loadKegiatans();
  }
});

window.setViewMode = setViewMode;
window.openModal = openModal;
window.closeModal = closeModal;
window.openAddModal = openAddModal;
window.openDetail = openDetail;
window.switchDetailToEdit = switchDetailToEdit;
window.openEditModal = openEditModal;
window.openDeleteModal = openDeleteModal;
window.saveNewActivity = saveNewActivity;
window.saveEditActivity = saveEditActivity;
window.confirmDeleteActivity = confirmDeleteActivity;
window.goKegiatanPage = goKegiatanPage;
window.exportKegiatanCsv = exportKegiatanCsv;
