'use strict';

let ujianList = [];
let mapelOptions = [];
let kelasOptions = [];
let guruOptions = [];
let targetHapusId = null;
let currentPage = 1;
const PAGE_SIZE = 10;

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

function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.add('hidden');
    document.body.style.overflow = '';
  }
}

function syncUjianOptions() {
  const filterMapel = document.getElementById('filterMapel');
  if (filterMapel) {
    const prev = filterMapel.value;
    const names = Array.from(new Set([...mapelOptions.map((m) => m.nama), ...ujianList.map((u) => u.mapel_nama)].filter(Boolean)));
    filterMapel.innerHTML =
      '<option value="all">Semua Mapel</option>' +
      names.sort((a, b) => a.localeCompare(b, 'id')).map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
    if (prev && Array.from(filterMapel.options).some((o) => o.value === prev)) filterMapel.value = prev;
  }

  const filterKelas = document.getElementById('filterKelas');
  if (filterKelas) {
    const prev = filterKelas.value;
    filterKelas.innerHTML =
      '<option value="all">Semua Kelas</option>' +
      '<option value="X">Kelas X</option>' +
      '<option value="XI">Kelas XI</option>' +
      '<option value="XII">Kelas XII</option>' +
      kelasOptions.map((k) => `<option value="${escapeHtml(k.nama)}">${escapeHtml(k.nama)}</option>`).join('');
    if (prev && Array.from(filterKelas.options).some((o) => o.value === prev)) filterKelas.value = prev;
  }

  const kelasDatalist = document.getElementById('kelasDatalist');
  if (kelasDatalist) {
    kelasDatalist.innerHTML = kelasOptions.map((k) => `<option value="${escapeHtml(k.nama)}"></option>`).join('');
  }

  ['addMapel', 'editMapelSelect'].forEach((selId) => {
    const sel = document.getElementById(selId);
    if (!sel) return;
    const prev = sel.value;
    const emptyMsg = mapelOptions.length ? 'Pilih Mata Pelajaran...' : 'Belum ada mapel (buat di Mata Pelajaran)';
    sel.innerHTML =
      `<option value="">${emptyMsg}</option>` +
      mapelOptions.map((m) => `<option value="${m.id}" data-guru-id="${m.guru_id || ''}">${escapeHtml(m.kode)} — ${escapeHtml(m.nama)}</option>`).join('');
    if (prev && Array.from(sel.options).some((o) => o.value === prev)) sel.value = prev;
  });

  ['addPengawas', 'editPengawas'].forEach((selId) => {
    const sel = document.getElementById(selId);
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML =
      '<option value="">Sesuai Mapel / Opsional</option>' +
      guruOptions.map((g) => `<option value="${g.id}">${escapeHtml(g.full_name)}</option>`).join('');
    if (prev && Array.from(sel.options).some((o) => o.value === prev)) sel.value = prev;
  });
}

function getFilteredUjians() {
  const term = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
  const jenis = document.getElementById('filterJenis')?.value || 'all';
  const kelas = (document.getElementById('filterKelas')?.value || 'all').toLowerCase();
  const mapel = (document.getElementById('filterMapel')?.value || 'all').toLowerCase();
  const status = document.getElementById('filterStatus')?.value || 'all';

  return ujianList.filter((u) => {
    const matchSearch =
      !term ||
      (u.nama || '').toLowerCase().includes(term) ||
      (u.mapel_nama || '').toLowerCase().includes(term) ||
      (u.kelas_nama || '').toLowerCase().includes(term) ||
      (u.ruang || '').toLowerCase().includes(term) ||
      (u.pengawas || '').toLowerCase().includes(term);
    const matchJenis = jenis === 'all' || u.jenis === jenis;
    const matchKelas =
      kelas === 'all' ||
      (u.kelas_nama || '')
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .some((item) => (['x', 'xi', 'xii'].includes(kelas) ? item.startsWith(`${kelas} `) || item === kelas : item === kelas));
    const matchMapel = mapel === 'all' || (u.mapel_nama || '').toLowerCase() === mapel;
    const matchStatus =
      status === 'all' ||
      u.status === status ||
      (status === 'Berlangsung' && u.status === 'Sedang Berlangsung');
    return matchSearch && matchJenis && matchKelas && matchMapel && matchStatus;
  });
}

function renderPagination(totalFiltered) {
  const summary = document.getElementById('ujianPaginationSummary');
  const controls = document.getElementById('ujianPaginationControls');
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;

  if (summary) {
    const start = totalFiltered === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
    const end = Math.min(totalFiltered, currentPage * PAGE_SIZE);
    summary.innerHTML = `Menampilkan <span class="font-semibold text-on-surface">${start} - ${end}</span> dari <span class="font-semibold text-on-surface">${totalFiltered}</span> ujian terjadwal`;
  }

  if (!controls) return;
  let html = `
    <button type="button" onclick="goUjianPage(${currentPage - 1})" class="px-3 h-8 rounded-lg bg-surface-container-low ${currentPage <= 1 ? 'text-outline-variant cursor-not-allowed opacity-50' : 'text-on-surface-variant hover:bg-surface-container'} font-label-sm text-label-sm transition-colors" ${currentPage <= 1 ? 'disabled' : ''}>
      Sebelumnya
    </button>
  `;
  for (let p = 1; p <= totalPages; p += 1) {
    const cls = p === currentPage ? 'bg-primary-container text-on-primary font-semibold' : 'hover:bg-surface-container text-on-surface-variant';
    html += `<button type="button" onclick="goUjianPage(${p})" class="w-8 h-8 rounded-lg ${cls} font-label-sm text-label-sm">${p}</button>`;
  }
  html += `
    <button type="button" onclick="goUjianPage(${currentPage + 1})" class="px-3 h-8 rounded-lg bg-surface-container-low ${currentPage >= totalPages ? 'text-outline-variant cursor-not-allowed opacity-50' : 'text-on-surface-variant hover:bg-surface-container'} font-label-sm text-label-sm transition-colors" ${currentPage >= totalPages ? 'disabled' : ''}>
      Berikutnya
    </button>
  `;
  controls.innerHTML = html;
}

function goUjianPage(page) {
  currentPage = Math.max(1, page);
  renderUjianTable();
}

function statusPillHtml(status) {
  if (status === 'Berlangsung' || status === 'Sedang Berlangsung') {
    return '<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label-sm text-label-sm bg-primary-fixed text-on-primary-fixed font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>Berlangsung</span>';
  }
  if (status === 'Selesai') {
    return '<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label-sm text-label-sm bg-surface-container text-outline font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-outline"></span>Selesai</span>';
  }
  return '<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label-sm text-label-sm bg-surface-container text-primary font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-primary"></span>Terjadwal</span>';
}

function renderUjianTable() {
  const tbody = document.getElementById('tableUjianBody');
  if (!tbody) return;

  const filtered = getFilteredUjians();
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  if (pageItems.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="10" class="py-10 px-4 text-center text-outline">
          ${ujianList.length === 0 ? 'Belum ada jadwal ujian terdaftar. Klik <strong>Tambah Ujian</strong> untuk membuat jadwal ujian.' : 'Tidak ada jadwal ujian yang sesuai dengan filter.'}
        </td>
      </tr>
    `;
  } else {
    tbody.innerHTML = pageItems
      .map((u, idx) => {
        const num = String(startIdx + idx + 1).padStart(2, '0');
        return `
          <tr class="hover:bg-surface-container-low/60 transition-colors group" data-id="${u.id}">
            <td class="py-3.5 px-4 text-center font-medium text-outline">${num}</td>
            <td class="py-3.5 px-4">
              <div class="font-headline-sm text-headline-sm text-on-surface font-semibold group-hover:text-primary transition-colors">${escapeHtml(u.nama)}</div>
              <div class="font-label-sm text-label-sm text-outline truncate max-w-xs">${escapeHtml(u.deskripsi || u.pengawas || '-')}</div>
            </td>
            <td class="py-3.5 px-4">
              <span class="inline-flex items-center px-2.5 py-1 rounded-full font-label-sm text-label-sm bg-secondary-fixed text-on-secondary-fixed font-semibold">${escapeHtml(u.jenis)}</span>
            </td>
            <td class="py-3.5 px-4">
              <div class="font-medium text-on-surface">${escapeHtml(u.mapel_nama)}</div>
              <div class="font-label-sm text-label-sm text-outline">${escapeHtml(u.mapel_kode || '-')}</div>
            </td>
            <td class="py-3.5 px-4">
              <span class="inline-block px-2 py-0.5 rounded bg-surface-container text-on-surface-variant font-label-sm text-label-sm">${escapeHtml(u.kelas_nama)}</span>
            </td>
            <td class="py-3.5 px-4 font-medium">${escapeHtml(u.tanggal)}</td>
            <td class="py-3.5 px-4 text-on-surface-variant">${escapeHtml(u.jam_mulai)} - ${escapeHtml(u.jam_selesai)} WIB</td>
            <td class="py-3.5 px-4">
              <div class="flex items-center gap-1.5 text-on-surface">
                <span class="material-symbols-outlined text-[16px] text-outline">meeting_room</span>
                <span>${escapeHtml(u.ruang || '-')}</span>
              </div>
            </td>
            <td class="py-3.5 px-4">${statusPillHtml(u.status)}</td>
            <td class="py-3.5 px-4 text-center">
              <div class="flex items-center justify-center gap-1">
                <button type="button" class="w-8 h-8 rounded-lg hover:bg-surface-container text-on-surface-variant flex items-center justify-center transition-colors" onclick="lihatDetail(${u.id})" title="Lihat Detail">
                  <span class="material-symbols-outlined text-[18px]">visibility</span>
                </button>
                <button type="button" class="w-8 h-8 rounded-lg hover:bg-surface-container text-primary flex items-center justify-center transition-colors" onclick="editUjian(${u.id})" title="Edit Ujian">
                  <span class="material-symbols-outlined text-[18px]">edit</span>
                </button>
                <button type="button" class="w-8 h-8 rounded-lg hover:bg-error-container text-error flex items-center justify-center transition-colors" onclick="hapusUjian(${u.id})" title="Hapus Ujian">
                  <span class="material-symbols-outlined text-[18px]">delete</span>
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  renderPagination(filtered.length);
}

function updateUjianStats(stats) {
  document.getElementById('statTotalUjian').textContent = `${stats.total || 0} Ujian`;
  document.getElementById('statUjianBreakdown').textContent = `${stats.terjadwal || 0} Terjadwal · ${stats.berlangsung || 0} Berlangsung · ${stats.selesai || 0} Selesai`;
  const next = ujianList.find((u) => u.status !== 'Selesai') || ujianList[0];
  document.getElementById('statNextUjianNama').textContent = next ? next.nama : 'Belum Ada';
  document.getElementById('statNextUjianMeta').textContent = next ? `${next.tanggal} • ${next.kelas_nama}` : 'Belum ada jadwal ujian';
}

async function loadUjians() {
  try {
    const data = await window.SchoolPlanner.apiFetch('/api/admin/ujians');
    ujianList = data.ujians || [];
    mapelOptions = data.options?.mapels || [];
    kelasOptions = data.options?.kelas || [];
    guruOptions = data.options?.gurus || [];
    updateUjianStats(data.stats || { total: ujianList.length, terjadwal: 0, berlangsung: 0, selesai: 0 });
    syncUjianOptions();
    renderUjianTable();
  } catch (err) {
    notify(err.message || 'Gagal memuat data ujian.', 'error', 'Gagal Memuat');
  }
}

function lihatDetail(id) {
  const data = ujianList.find((u) => u.id === id);
  if (!data) return;

  document.getElementById('detailNama').textContent = data.nama || '-';
  document.getElementById('detailBadgeJenis').textContent = data.jenis || '-';
  document.getElementById('detailDeskripsi').textContent = data.deskripsi || 'Belum ada keterangan ujian.';
  document.getElementById('detailMapel').textContent = data.mapel_kode ? `${data.mapel_nama} (${data.mapel_kode})` : data.mapel_nama;
  document.getElementById('detailKelas').textContent = data.kelas_nama || '-';
  document.getElementById('detailJadwal').textContent = `${data.tanggal} · ${data.jam_mulai} - ${data.jam_selesai} WIB`;
  document.getElementById('detailRuang').textContent = data.ruang || '-';
  document.getElementById('detailPengawas').textContent = data.pengawas || 'Belum ditentukan';
  document.getElementById('detailStatus').innerHTML = `
    <span class="w-1.5 h-1.5 rounded-full ${data.status === 'Selesai' ? 'bg-outline' : 'bg-primary'}"></span>
    ${escapeHtml(data.status)}
  `;
  openModal('modalDetail');
}

function editUjian(id) {
  const data = ujianList.find((u) => u.id === id);
  if (!data) return;

  syncUjianOptions();
  document.getElementById('editUjianId').value = String(data.id);
  document.getElementById('editNama').value = data.nama || '';
  document.getElementById('editJenis').value = data.jenis || 'Ulangan Harian';
  document.getElementById('editMapelSelect').value = data.mapel_id ? String(data.mapel_id) : '';
  document.getElementById('editKelas').value = data.kelas_nama || '';
  document.getElementById('editPengawas').value = data.guru_id ? String(data.guru_id) : '';
  document.getElementById('editTanggal').value = data.tanggal || '';
  document.getElementById('editJamMulai').value = data.jam_mulai || '07:30';
  document.getElementById('editJamSelesai').value = data.jam_selesai || '09:30';
  document.getElementById('editRuangSelect').value = data.ruang || '';
  document.getElementById('editStatusSelect').value = data.status === 'Sedang Berlangsung' ? 'Berlangsung' : data.status || 'Terjadwal';
  document.getElementById('editDeskripsi').value = data.deskripsi || '';
  openModal('modalEdit');
}

function hapusUjian(id) {
  const data = ujianList.find((u) => u.id === id);
  if (!data) return;
  targetHapusId = id;
  document.getElementById('hapusNamaUjian').textContent = data.nama;
  openModal('modalHapus');
}

async function confirmHapusAction() {
  if (!targetHapusId) return;
  try {
    await window.SchoolPlanner.apiFetch(`/api/admin/ujians/${targetHapusId}`, { method: 'DELETE' });
    targetHapusId = null;
    closeModal('modalHapus');
    notify('Jadwal ujian berhasil dihapus dari database.', 'success', 'Dihapus');
    await loadUjians();
  } catch (err) {
    closeModal('modalHapus');
    notify(err.message || 'Gagal menghapus jadwal ujian.', 'error', 'Gagal');
  }
}

async function handleTambahUjian(e) {
  e.preventDefault();
  const payload = {
    nama: (document.getElementById('addNama')?.value || '').trim(),
    jenis: document.getElementById('addJenis')?.value || '',
    mapel_id: document.getElementById('addMapel')?.value ? Number(document.getElementById('addMapel').value) : null,
    kelas_nama: (document.getElementById('addKelas')?.value || '').trim(),
    guru_id: document.getElementById('addPengawas')?.value ? Number(document.getElementById('addPengawas').value) : null,
    tanggal: document.getElementById('addTanggal')?.value || '',
    jam_mulai: document.getElementById('addJamMulai')?.value || '',
    jam_selesai: document.getElementById('addJamSelesai')?.value || '',
    ruang: (document.getElementById('addRuang')?.value || '').trim(),
    status: document.getElementById('addStatus')?.value || 'Terjadwal',
    deskripsi: (document.getElementById('addDeskripsi')?.value || '').trim(),
  };

  if (!payload.nama || !payload.jenis || !payload.mapel_id || !payload.kelas_nama || !payload.tanggal) {
    notify('Lengkapi seluruh kolom wajib ujian.', 'error', 'Validasi Gagal');
    return;
  }
  if (!payload.jam_mulai || !payload.jam_selesai || payload.jam_mulai >= payload.jam_selesai) {
    notify('Jam selesai ujian harus lebih besar dari jam mulai.', 'error', 'Validasi Waktu');
    return;
  }

  try {
    await window.SchoolPlanner.apiFetch('/api/admin/ujians', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    closeModal('modalTambah');
    document.getElementById('formTambahUjian')?.reset();
    notify('Jadwal ujian baru berhasil disimpan ke database.', 'success', 'Ujian Ditambahkan');
    currentPage = 1;
    await loadUjians();
  } catch (err) {
    notify(err.message || 'Gagal menambahkan jadwal ujian.', 'error', 'Validasi Gagal');
  }
}

async function handleEditUjian(e) {
  e.preventDefault();
  const id = Number(document.getElementById('editUjianId')?.value || 0);
  if (!id) return;

  const payload = {
    nama: (document.getElementById('editNama')?.value || '').trim(),
    jenis: document.getElementById('editJenis')?.value || '',
    mapel_id: document.getElementById('editMapelSelect')?.value ? Number(document.getElementById('editMapelSelect').value) : null,
    kelas_nama: (document.getElementById('editKelas')?.value || '').trim(),
    guru_id: document.getElementById('editPengawas')?.value ? Number(document.getElementById('editPengawas').value) : null,
    tanggal: document.getElementById('editTanggal')?.value || '',
    jam_mulai: document.getElementById('editJamMulai')?.value || '',
    jam_selesai: document.getElementById('editJamSelesai')?.value || '',
    ruang: (document.getElementById('editRuangSelect')?.value || '').trim(),
    status: document.getElementById('editStatusSelect')?.value || 'Terjadwal',
    deskripsi: (document.getElementById('editDeskripsi')?.value || '').trim(),
  };

  if (!payload.nama || !payload.jenis || !payload.mapel_id || !payload.kelas_nama || !payload.tanggal) {
    notify('Lengkapi seluruh kolom wajib ujian.', 'error', 'Validasi Gagal');
    return;
  }
  if (!payload.jam_mulai || !payload.jam_selesai || payload.jam_mulai >= payload.jam_selesai) {
    notify('Jam selesai ujian harus lebih besar dari jam mulai.', 'error', 'Validasi Waktu');
    return;
  }

  try {
    await window.SchoolPlanner.apiFetch(`/api/admin/ujians/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    closeModal('modalEdit');
    notify('Perubahan jadwal ujian berhasil disimpan.', 'success', 'Berhasil Disimpan');
    await loadUjians();
  } catch (err) {
    notify(err.message || 'Gagal memperbarui jadwal ujian.', 'error', 'Validasi Gagal');
  }
}

function applyFilters() {
  currentPage = 1;
  renderUjianTable();
}

function exportUjianCsv() {
  const filtered = getFilteredUjians();
  const rows = [['No', 'Nama Ujian', 'Jenis', 'Mata Pelajaran', 'Kelas', 'Tanggal', 'Jam Mulai', 'Jam Selesai', 'Ruang', 'Pengawas', 'Status']];
  filtered.forEach((u, idx) => {
    rows.push([idx + 1, u.nama, u.jenis, u.mapel_nama, u.kelas_nama, u.tanggal, u.jam_mulai, u.jam_selesai, u.ruang || '', u.pengawas || '', u.status]);
  });
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `data-ujian-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
  notify('Data ujian berhasil diekspor ke berkas CSV.', 'success', 'Ekspor Selesai');
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btnTambahUjian')?.addEventListener('click', () => {
    syncUjianOptions();
    document.getElementById('formTambahUjian')?.reset();
    const tgl = document.getElementById('addTanggal');
    if (tgl && !tgl.value) tgl.value = new Date().toISOString().slice(0, 10);
    document.getElementById('addJamMulai').value = '07:30';
    document.getElementById('addJamSelesai').value = '09:30';
    openModal('modalTambah');
  });

  document.getElementById('addMapel')?.addEventListener('change', (e) => {
    const guruId = e.target.selectedOptions?.[0]?.getAttribute('data-guru-id');
    const pengawasSel = document.getElementById('addPengawas');
    if (guruId && pengawasSel && !pengawasSel.value) pengawasSel.value = guruId;
  });

  document.getElementById('btnPrint')?.addEventListener('click', () => window.print());

  document.getElementById('searchInput')?.addEventListener('input', applyFilters);
  document.getElementById('filterJenis')?.addEventListener('change', applyFilters);
  document.getElementById('filterStatus')?.addEventListener('change', applyFilters);
  document.getElementById('filterKelas')?.addEventListener('change', applyFilters);
  document.getElementById('filterMapel')?.addEventListener('change', applyFilters);

  if (window.SchoolPlanner && typeof window.SchoolPlanner.getAuthUser === 'function') {
    window.SchoolPlanner.getAuthUser().then((user) => {
      if (user) loadUjians();
    });
  } else {
    loadUjians();
  }
});

window.openModal = openModal;
window.closeModal = closeModal;
window.lihatDetail = lihatDetail;
window.editUjian = editUjian;
window.hapusUjian = hapusUjian;
window.confirmHapusAction = confirmHapusAction;
window.handleTambahUjian = handleTambahUjian;
window.handleEditUjian = handleEditUjian;
window.goUjianPage = goUjianPage;
window.exportUjianCsv = exportUjianCsv;
