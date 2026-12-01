'use strict';

let jadwalList = [];
let mapelOptions = [];
let kelasOptions = [];
let guruOptions = [];
let pendingDeleteJadwalId = null;

const DAYS_ORDER = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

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

function switchView(mode) {
  const tableContainer = document.getElementById('tableViewContainer');
  const gridContainer = document.getElementById('gridViewContainer');
  const tabTableBtn = document.getElementById('tabTableBtn');
  const tabGridBtn = document.getElementById('tabGridBtn');

  if (mode === 'table') {
    tableContainer?.classList.remove('hidden');
    gridContainer?.classList.add('hidden');
    if (tabTableBtn) {
      tabTableBtn.className =
        'flex items-center gap-2 px-3.5 py-2 rounded-md font-semibold text-label-md transition-all bg-primary text-on-primary shadow-xs';
    }
    if (tabGridBtn) {
      tabGridBtn.className =
        'flex items-center gap-2 px-3.5 py-2 rounded-md font-semibold text-label-md transition-all text-on-surface-variant hover:text-on-surface hover:bg-surface-container-lowest';
    }
  } else {
    tableContainer?.classList.add('hidden');
    gridContainer?.classList.remove('hidden');
    if (tabGridBtn) {
      tabGridBtn.className =
        'flex items-center gap-2 px-3.5 py-2 rounded-md font-semibold text-label-md transition-all bg-primary text-on-primary shadow-xs';
    }
    if (tabTableBtn) {
      tabTableBtn.className =
        'flex items-center gap-2 px-3.5 py-2 rounded-md font-semibold text-label-md transition-all text-on-surface-variant hover:text-on-surface hover:bg-surface-container-lowest';
    }
  }
}

function syncJadwalOptions() {
  const filterClass = document.getElementById('filterClass');
  if (filterClass) {
    const prev = filterClass.value;
    const names = Array.from(new Set([...kelasOptions.map((k) => k.nama), ...jadwalList.map((j) => j.kelas_nama)].filter(Boolean)));
    filterClass.innerHTML =
      '<option value="all">Semua Kelas</option>' +
      names.sort((a, b) => a.localeCompare(b, 'id')).map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
    if (prev && Array.from(filterClass.options).some((o) => o.value === prev)) filterClass.value = prev;
  }

  const filterSubject = document.getElementById('filterSubject');
  if (filterSubject) {
    const prev = filterSubject.value;
    const names = Array.from(new Set([...mapelOptions.map((m) => m.nama), ...jadwalList.map((j) => j.mapel_nama)].filter(Boolean)));
    filterSubject.innerHTML =
      '<option value="all">Semua Mata Pelajaran</option>' +
      names.sort((a, b) => a.localeCompare(b, 'id')).map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
    if (prev && Array.from(filterSubject.options).some((o) => o.value === prev)) filterSubject.value = prev;
  }

  const mapelSel = document.getElementById('jadwalMapel');
  if (mapelSel) {
    const prev = mapelSel.value;
    const emptyMsg = mapelOptions.length ? 'Pilih Mata Pelajaran...' : 'Belum ada mapel (buat di Mata Pelajaran)';
    mapelSel.innerHTML =
      `<option value="">${emptyMsg}</option>` +
      mapelOptions
        .map(
          (m) =>
            `<option value="${m.id}" data-guru-id="${m.guru_id || ''}" data-jp="${m.jp_per_minggu || 2}">${escapeHtml(m.kode)} — ${escapeHtml(m.nama)}</option>`
        )
        .join('');
    if (prev && Array.from(mapelSel.options).some((o) => o.value === prev)) mapelSel.value = prev;
  }

  const kelasSel = document.getElementById('jadwalKelas');
  if (kelasSel) {
    const prev = kelasSel.value;
    const emptyMsg = kelasOptions.length ? 'Pilih Kelas...' : 'Belum ada kelas (buat di Data Kelas)';
    kelasSel.innerHTML =
      `<option value="">${emptyMsg}</option>` +
      kelasOptions
        .map(
          (k) =>
            `<option value="${k.id}" data-ruang="${escapeHtml(k.ruang || '')}">${escapeHtml(k.nama)} (${escapeHtml(k.jurusan_kode || k.tingkat)})</option>`
        )
        .join('');
    if (prev && Array.from(kelasSel.options).some((o) => o.value === prev)) kelasSel.value = prev;
  }

  const guruSel = document.getElementById('jadwalGuru');
  if (guruSel) {
    const prev = guruSel.value;
    guruSel.innerHTML =
      '<option value="">Sesuai Mapel / Opsional</option>' +
      guruOptions.map((g) => `<option value="${g.id}">${escapeHtml(g.full_name)}</option>`).join('');
    if (prev && Array.from(guruSel.options).some((o) => o.value === prev)) guruSel.value = prev;
  }
}

function getFilteredJadwals() {
  const searchVal = (document.getElementById('scheduleSearch')?.value || '').toLowerCase().trim();
  const dayVal = document.getElementById('filterDay')?.value || 'all';
  const classVal = document.getElementById('filterClass')?.value || 'all';
  const subjectVal = document.getElementById('filterSubject')?.value || 'all';

  return jadwalList.filter((j) => {
    const matchSearch =
      !searchVal ||
      (j.hari || '').toLowerCase().includes(searchVal) ||
      (j.mapel_nama || '').toLowerCase().includes(searchVal) ||
      (j.mapel_kode || '').toLowerCase().includes(searchVal) ||
      (j.kelas_nama || '').toLowerCase().includes(searchVal) ||
      (j.guru_nama || '').toLowerCase().includes(searchVal) ||
      (j.ruang || '').toLowerCase().includes(searchVal);
    const matchDay = dayVal === 'all' || j.hari === dayVal;
    const matchClass = classVal === 'all' || j.kelas_nama === classVal;
    const matchSubject = subjectVal === 'all' || j.mapel_nama === subjectVal;
    return matchSearch && matchDay && matchClass && matchSubject;
  });
}

function statusPillHtml(status) {
  if (status === 'Berlangsung') {
    return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-label-sm text-label-sm font-semibold"><span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>Berlangsung</span>';
  }
  if (status === 'Akan Datang') {
    return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-blue-500"></span>Akan Datang</span>';
  }
  if (status === 'Selesai') {
    return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-tertiary-container/20 text-tertiary font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-tertiary"></span>Selesai</span>';
  }
  return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-slate-400"></span>Terjadwal</span>';
}

function renderJadwalTable() {
  const tbody = document.getElementById('scheduleTableBody');
  const footer = document.getElementById('jadwalFooterSummary');
  if (!tbody) return;

  const filtered = getFilteredJadwals();
  const totalJp = filtered.reduce((sum, j) => sum + Number(j.jp || 0), 0);

  if (footer) {
    footer.innerHTML = `Menampilkan <strong>${filtered.length} sesi jadwal</strong> (Total akumulasi <strong>${totalJp} Jam Pelajaran</strong>)`;
  }

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" class="py-10 px-4 text-center text-outline">
          ${jadwalList.length === 0 ? 'Belum ada jadwal pelajaran. Klik <strong>Tambah Jadwal</strong> untuk menyusun jadwal.' : 'Tidak ada jadwal yang sesuai dengan filter.'}
        </td>
      </tr>
    `;
  } else {
    tbody.innerHTML = filtered
      .map(
        (j, idx) => `
          <tr class="hover:bg-surface-container-low/50 transition-colors group">
            <td class="py-4 px-4 text-center font-label-md text-outline">${idx + 1}</td>
            <td class="py-4 px-4 font-semibold text-primary">${escapeHtml(j.hari)}</td>
            <td class="py-4 px-4">
              <div class="flex flex-col">
                <span class="font-semibold text-on-surface">${escapeHtml(j.jam_mulai)} - ${escapeHtml(j.jam_selesai)}</span>
                <span class="font-label-sm text-label-sm text-on-surface-variant">${Number(j.jp || 0)} Jam Pelajaran</span>
              </div>
            </td>
            <td class="py-4 px-6">
              <div class="flex flex-col">
                <span class="font-semibold text-on-surface">${escapeHtml(j.mapel_nama)}</span>
                <span class="font-label-sm text-label-sm text-outline">${escapeHtml(j.mapel_kode || '-')}</span>
              </div>
            </td>
            <td class="py-4 px-4">
              <span class="inline-flex items-center px-2.5 py-1 rounded-md font-semibold font-label-sm text-label-sm bg-primary-fixed text-on-primary-fixed">${escapeHtml(j.kelas_nama)}</span>
            </td>
            <td class="py-4 px-4">
              <div class="flex items-center gap-1.5 text-on-surface-variant font-label-md">
                <span class="material-symbols-outlined text-[16px] text-primary">pin_drop</span>
                <span>${escapeHtml(j.ruang || '-')}</span>
              </div>
            </td>
            <td class="py-4 px-4">${statusPillHtml(j.status)}</td>
            <td class="py-4 px-4 text-on-surface-variant text-body-sm font-body-sm max-w-xs truncate">
              <div class="font-medium text-on-surface">${escapeHtml(j.guru_nama || '-')}</div>
              <div class="text-xs text-outline truncate">${escapeHtml(j.materi || '-')}</div>
            </td>
            <td class="py-4 px-4 text-center">
              <div class="inline-flex items-center justify-center gap-1">
                <button type="button" onclick="openDetailModalById(${j.id})" class="p-1.5 rounded-lg text-outline hover:text-primary hover:bg-surface-container transition-colors" title="Detail">
                  <span class="material-symbols-outlined text-[18px]">visibility</span>
                </button>
                <button type="button" onclick="openEditJadwalModal(${j.id})" class="p-1.5 rounded-lg text-outline hover:text-secondary hover:bg-surface-container transition-colors" title="Edit">
                  <span class="material-symbols-outlined text-[18px]">edit</span>
                </button>
                <button type="button" onclick="openDeleteJadwalModal(${j.id})" class="p-1.5 rounded-lg text-outline hover:text-error hover:bg-error-container transition-colors" title="Hapus">
                  <span class="material-symbols-outlined text-[18px]">delete</span>
                </button>
              </div>
            </td>
          </tr>
        `
      )
      .join('');
  }

  renderWeeklyGrid(filtered);
}

function renderWeeklyGrid(items) {
  const container = document.getElementById('weeklyGridBody');
  if (!container) return;

  const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const headerHtml = days
    .map((day) => {
      const dayItems = items
        .filter((j) => j.hari === day)
        .sort((a, b) => (a.jam_mulai || '').localeCompare(b.jam_mulai || ''));
      const jpSum = dayItems.reduce((s, j) => s + Number(j.jp || 0), 0);
      const cardsHtml = dayItems.length
        ? dayItems
            .map(
              (j) => `
                <div onclick="openDetailModalById(${j.id})" class="p-3 rounded-xl bg-surface-container-low hover:bg-surface-container-high border-l-4 border-primary transition-all cursor-pointer flex flex-col gap-1.5 shadow-xs">
                  <div class="flex items-center justify-between gap-1">
                    <span class="px-2 py-0.5 rounded font-label-sm text-label-sm font-bold bg-primary-fixed text-on-primary-fixed">${escapeHtml(j.kelas_nama)}</span>
                    <span class="text-[11px] font-semibold text-outline">${escapeHtml(j.jam_mulai)} - ${escapeHtml(j.jam_selesai)}</span>
                  </div>
                  <h4 class="font-label-lg text-label-lg text-on-surface font-bold leading-tight">${escapeHtml(j.mapel_nama)}</h4>
                  <div class="flex items-center justify-between text-xs text-on-surface-variant">
                    <span class="truncate">${escapeHtml(j.guru_nama || '-')}</span>
                    <span class="shrink-0 font-semibold">${Number(j.jp || 0)} JP</span>
                  </div>
                </div>
              `
            )
            .join('')
        : '<div class="p-4 rounded-xl bg-surface-container-low/40 border border-dashed border-outline-variant/40 text-center text-outline font-label-sm">Tidak ada jadwal</div>';

      return `
        <div class="flex flex-col gap-3">
          <div class="p-2.5 rounded-lg bg-surface-container-low text-on-surface text-center">
            <span class="font-headline-sm text-headline-sm font-bold block">${day}</span>
            <span class="font-label-sm text-label-sm text-on-surface-variant">${dayItems.length} Sesi (${jpSum} JP)</span>
          </div>
          <div class="flex flex-col gap-2.5">${cardsHtml}</div>
        </div>
      `;
    })
    .join('');

  container.innerHTML = `<div class="grid grid-cols-6 gap-3 items-start">${headerHtml}</div>`;
}

function updateJadwalStats(stats) {
  document.getElementById('statTotalJp').textContent = `${stats.totalJp || 0} JP`;
  document.getElementById('statTotalSesi').textContent = `${stats.total || 0} Sesi Pertemuan`;
  document.getElementById('statHariCount').textContent = `Tersebar di ${stats.hariCount || 0} Hari Kerja`;

  const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const todayName = dayNames[new Date().getDay()] || 'Senin';
  const todayItems = jadwalList
    .filter((j) => j.hari === todayName)
    .sort((a, b) => (a.jam_mulai || '').localeCompare(b.jam_mulai || ''));
  const todayJp = todayItems.reduce((s, j) => s + Number(j.jp || 0), 0);

  document.getElementById('statTodayDay').textContent = todayName.toUpperCase();
  document.getElementById('statTodaySesi').textContent = `${todayItems.length} Sesi`;
  document.getElementById('statTodayJp').textContent = `(${todayJp} Jam Pelajaran)`;
  document.getElementById('statNextSesi').textContent = todayItems[0]
    ? `Sesi Pertama: ${todayItems[0].mapel_nama} (${todayItems[0].jam_mulai})`
    : 'Tidak ada jadwal pada hari ini';
  document.getElementById('statNextRuang').textContent = todayItems[0]?.ruang || '-';
}

async function loadJadwals() {
  try {
    const data = await window.SchoolPlanner.apiFetch('/api/admin/jadwals');
    jadwalList = data.jadwals || [];
    mapelOptions = data.options?.mapels || [];
    kelasOptions = data.options?.kelas || [];
    guruOptions = data.options?.gurus || [];
    updateJadwalStats(data.stats || { total: jadwalList.length, totalJp: 0, hariCount: 0 });
    syncJadwalOptions();
    renderJadwalTable();
  } catch (err) {
    notify(err.message || 'Gagal memuat data jadwal.', 'error', 'Gagal Memuat');
  }
}

function filterSchedule() {
  renderJadwalTable();
}

function resetFilters() {
  const s = document.getElementById('scheduleSearch');
  const d = document.getElementById('filterDay');
  const c = document.getElementById('filterClass');
  const sub = document.getElementById('filterSubject');
  if (s) s.value = '';
  if (d) d.value = 'all';
  if (c) c.value = 'all';
  if (sub) sub.value = 'all';
  filterSchedule();
}

function openDetailModalById(id) {
  const j = jadwalList.find((item) => item.id === id);
  if (!j) return;

  document.getElementById('modalSubjectCode').textContent = j.mapel_kode || 'MAPEL';
  document.getElementById('modalSubjectTitle').textContent = j.mapel_nama || '-';
  document.getElementById('modalTime').textContent = `${j.hari}, ${j.jam_mulai} - ${j.jam_selesai} (${j.jp} JP)`;
  document.getElementById('modalClass').textContent = j.kelas_nama || '-';
  document.getElementById('modalRoom').textContent = j.ruang || '-';
  document.getElementById('modalGuru').textContent = j.guru_nama || 'Belum ditentukan';
  document.getElementById('modalTopic').textContent = j.materi || 'Belum ada catatan materi.';

  const badgeEl = document.getElementById('modalStatusBadge');
  if (badgeEl) badgeEl.outerHTML = statusPillHtml(j.status).replace('<span ', '<span id="modalStatusBadge" ');

  const modal = document.getElementById('detailModal');
  modal?.classList.remove('hidden');
  modal?.classList.add('flex');
}

function closeDetailModal() {
  const modal = document.getElementById('detailModal');
  modal?.classList.add('hidden');
  modal?.classList.remove('flex');
}

function openAddJadwalModal() {
  syncJadwalOptions();
  document.getElementById('jadwalEditId').value = '';
  document.getElementById('formJadwal')?.reset();
  document.getElementById('jadwalHari').value = 'Senin';
  document.getElementById('jadwalStatus').value = 'Terjadwal';
  document.getElementById('jadwalJamMulai').value = '07:00';
  document.getElementById('jadwalJamSelesai').value = '08:30';
  document.getElementById('jadwalJp').value = '2';
  document.getElementById('jadwalFormTitle').textContent = 'Tambah Sesi Jadwal';
  document.getElementById('btnSubmitJadwal').textContent = 'Simpan Jadwal';

  const modal = document.getElementById('jadwalFormModal');
  modal?.classList.remove('hidden');
  modal?.classList.add('flex');
}

function openEditJadwalModal(id) {
  const j = jadwalList.find((item) => item.id === id);
  if (!j) return;

  syncJadwalOptions();
  document.getElementById('jadwalEditId').value = String(j.id);
  document.getElementById('jadwalHari').value = j.hari || 'Senin';
  document.getElementById('jadwalStatus').value = j.status || 'Terjadwal';
  document.getElementById('jadwalJamMulai').value = j.jam_mulai || '07:00';
  document.getElementById('jadwalJamSelesai').value = j.jam_selesai || '08:30';
  document.getElementById('jadwalJp').value = String(j.jp || 2);
  document.getElementById('jadwalMapel').value = j.mapel_id ? String(j.mapel_id) : '';
  document.getElementById('jadwalKelas').value = j.kelas_id ? String(j.kelas_id) : '';
  document.getElementById('jadwalGuru').value = j.guru_id ? String(j.guru_id) : '';
  document.getElementById('jadwalRuang').value = j.ruang || '';
  document.getElementById('jadwalMateri').value = j.materi || '';
  document.getElementById('jadwalFormTitle').textContent = 'Edit Sesi Jadwal';
  document.getElementById('btnSubmitJadwal').textContent = 'Simpan Perubahan';

  const modal = document.getElementById('jadwalFormModal');
  modal?.classList.remove('hidden');
  modal?.classList.add('flex');
}

function closeJadwalFormModal() {
  const modal = document.getElementById('jadwalFormModal');
  modal?.classList.add('hidden');
  modal?.classList.remove('flex');
}

async function submitJadwalForm(event) {
  event.preventDefault();
  const editId = document.getElementById('jadwalEditId')?.value || '';
  const payload = {
    hari: document.getElementById('jadwalHari')?.value || '',
    status: document.getElementById('jadwalStatus')?.value || 'Terjadwal',
    jam_mulai: document.getElementById('jadwalJamMulai')?.value || '',
    jam_selesai: document.getElementById('jadwalJamSelesai')?.value || '',
    jp: Number(document.getElementById('jadwalJp')?.value || 2),
    mapel_id: document.getElementById('jadwalMapel')?.value ? Number(document.getElementById('jadwalMapel').value) : null,
    kelas_id: document.getElementById('jadwalKelas')?.value ? Number(document.getElementById('jadwalKelas').value) : null,
    guru_id: document.getElementById('jadwalGuru')?.value ? Number(document.getElementById('jadwalGuru').value) : null,
    ruang: (document.getElementById('jadwalRuang')?.value || '').trim(),
    materi: (document.getElementById('jadwalMateri')?.value || '').trim(),
  };

  if (!payload.mapel_id || !payload.kelas_id) {
    notify('Mata pelajaran dan kelas wajib dipilih.', 'error', 'Validasi Gagal');
    return;
  }
  if (!payload.jam_mulai || !payload.jam_selesai || payload.jam_mulai >= payload.jam_selesai) {
    notify('Jam selesai harus lebih besar dari jam mulai.', 'error', 'Validasi Waktu');
    return;
  }

  try {
    if (editId) {
      await window.SchoolPlanner.apiFetch(`/api/admin/jadwals/${editId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      notify('Jadwal pelajaran berhasil diperbarui.', 'success', 'Berhasil Disimpan');
    } else {
      await window.SchoolPlanner.apiFetch('/api/admin/jadwals', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      notify('Sesi jadwal baru berhasil ditambahkan.', 'success', 'Jadwal Ditambahkan');
    }
    closeJadwalFormModal();
    await loadJadwals();
  } catch (err) {
    notify(err.message || 'Gagal menyimpan jadwal pelajaran.', 'error', 'Validasi Gagal');
  }
}

function openDeleteJadwalModal(id) {
  const j = jadwalList.find((item) => item.id === id);
  if (!j) return;
  pendingDeleteJadwalId = id;
  document.getElementById('deleteJadwalText').textContent =
    `Hapus jadwal ${j.mapel_nama} (${j.kelas_nama}) pada hari ${j.hari}, ${j.jam_mulai} - ${j.jam_selesai}?`;
  const modal = document.getElementById('jadwalDeleteModal');
  modal?.classList.remove('hidden');
  modal?.classList.add('flex');
}

function closeJadwalDeleteModal() {
  const modal = document.getElementById('jadwalDeleteModal');
  modal?.classList.add('hidden');
  modal?.classList.remove('flex');
}

async function confirmDeleteJadwal() {
  if (!pendingDeleteJadwalId) return;
  try {
    await window.SchoolPlanner.apiFetch(`/api/admin/jadwals/${pendingDeleteJadwalId}`, {
      method: 'DELETE',
    });
    pendingDeleteJadwalId = null;
    closeJadwalDeleteModal();
    notify('Sesi jadwal berhasil dihapus.', 'success', 'Dihapus');
    await loadJadwals();
  } catch (err) {
    closeJadwalDeleteModal();
    notify(err.message || 'Gagal menghapus jadwal.', 'error', 'Gagal');
  }
}

function exportJadwalCsv() {
  const filtered = getFilteredJadwals();
  const rows = [['No', 'Hari', 'Jam Mulai', 'Jam Selesai', 'JP', 'Mata Pelajaran', 'Kelas', 'Guru', 'Ruang', 'Status', 'Materi']];
  filtered.forEach((j, idx) => {
    rows.push([idx + 1, j.hari, j.jam_mulai, j.jam_selesai, j.jp, j.mapel_nama, j.kelas_nama, j.guru_nama || '', j.ruang || '', j.status, j.materi || '']);
  });
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `jadwal-sekolah-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
  notify('Data jadwal berhasil diekspor ke berkas CSV.', 'success', 'Ekspor Selesai');
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('scheduleSearch')?.addEventListener('input', filterSchedule);

  document.getElementById('jadwalMapel')?.addEventListener('change', (e) => {
    const opt = e.target.selectedOptions?.[0];
    const guruId = opt?.getAttribute('data-guru-id');
    const guruSel = document.getElementById('jadwalGuru');
    if (guruSel && (!guruSel.value || guruSel.dataset.autoFilled === '1')) {
      guruSel.value = guruId || '';
      guruSel.dataset.autoFilled = guruId ? '1' : '';
    }
  });

  document.getElementById('jadwalGuru')?.addEventListener('change', (e) => {
    e.target.dataset.autoFilled = '';
  });

  document.getElementById('jadwalKelas')?.addEventListener('change', (e) => {
    const opt = e.target.selectedOptions?.[0];
    const ruangDefault = opt?.getAttribute('data-ruang') || '';
    const ruangInput = document.getElementById('jadwalRuang');
    if (ruangInput && (!ruangInput.value.trim() || ruangInput.dataset.autoFilled === '1')) {
      ruangInput.value = ruangDefault;
      ruangInput.dataset.autoFilled = ruangDefault ? '1' : '';
    }
  });

  document.getElementById('jadwalRuang')?.addEventListener('input', (e) => {
    e.target.dataset.autoFilled = '';
  });

  if (window.SchoolPlanner && typeof window.SchoolPlanner.getAuthUser === 'function') {
    window.SchoolPlanner.getAuthUser().then((user) => {
      if (user) {
        const lbl = document.getElementById('jadwalAdminLabel');
        if (lbl) lbl.textContent = user.full_name || 'Administrator Kurikulum';
        loadJadwals();
      }
    });
  } else {
    loadJadwals();
  }
});

window.switchView = switchView;
window.filterSchedule = filterSchedule;
window.resetFilters = resetFilters;
window.openDetailModalById = openDetailModalById;
window.closeDetailModal = closeDetailModal;
window.openAddJadwalModal = openAddJadwalModal;
window.openEditJadwalModal = openEditJadwalModal;
window.closeJadwalFormModal = closeJadwalFormModal;
window.submitJadwalForm = submitJadwalForm;
window.openDeleteJadwalModal = openDeleteJadwalModal;
window.closeJadwalDeleteModal = closeJadwalDeleteModal;
window.confirmDeleteJadwal = confirmDeleteJadwal;
window.exportJadwalCsv = exportJadwalCsv;
