'use strict';

let jurusanList = [];
let pendingDeleteJurusanId = null;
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

function openAddModal() {
  const form = document.getElementById('formTambahJurusan');
  if (form) form.reset();
  const statusSel = document.getElementById('addStatus');
  if (statusSel) statusSel.value = 'Aktif';
  openModal('modal-tambah');
  document.getElementById('addKode')?.focus();
}

function getFilteredJurusans() {
  const q = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
  const status = document.getElementById('statusFilter')?.value || 'all';
  return jurusanList.filter((j) => {
    const matchSearch =
      !q ||
      (j.kode || '').toLowerCase().includes(q) ||
      (j.nama || '').toLowerCase().includes(q) ||
      (j.rumpun || '').toLowerCase().includes(q) ||
      (j.deskripsi || '').toLowerCase().includes(q);
    const matchStatus = status === 'all' || j.status === status;
    return matchSearch && matchStatus;
  });
}

function renderPagination(totalFiltered) {
  const summary = document.getElementById('jurusanPaginationSummary');
  const controls = document.getElementById('jurusanPaginationControls');
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;

  if (summary) {
    const start = totalFiltered === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
    const end = Math.min(totalFiltered, currentPage * PAGE_SIZE);
    summary.innerHTML = `Menampilkan <strong class="text-on-surface font-semibold">${start} - ${end}</strong> dari <strong class="text-on-surface font-semibold">${totalFiltered}</strong> jurusan terdaftar`;
  }

  if (!controls) return;
  let html = `
    <button type="button" onclick="goJurusanPage(${currentPage - 1})" class="p-1.5 rounded-lg ${currentPage <= 1 ? 'text-outline-variant cursor-not-allowed' : 'text-on-surface hover:bg-surface-container'} flex items-center justify-center" ${currentPage <= 1 ? 'disabled' : ''}>
      <span class="material-symbols-outlined text-[18px]">chevron_left</span>
    </button>
  `;
  for (let p = 1; p <= totalPages; p += 1) {
    const activeClass =
      p === currentPage
        ? 'bg-primary-container text-on-primary font-bold shadow-sm'
        : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container';
    html += `<button type="button" onclick="goJurusanPage(${p})" class="w-8 h-8 rounded-lg ${activeClass} font-label-md text-label-md flex items-center justify-center">${p}</button>`;
  }
  html += `
    <button type="button" onclick="goJurusanPage(${currentPage + 1})" class="p-1.5 rounded-lg ${currentPage >= totalPages ? 'text-outline-variant cursor-not-allowed' : 'text-on-surface hover:bg-surface-container'} flex items-center justify-center" ${currentPage >= totalPages ? 'disabled' : ''}>
      <span class="material-symbols-outlined text-[18px]">chevron_right</span>
    </button>
  `;
  controls.innerHTML = html;
}

function goJurusanPage(page) {
  currentPage = Math.max(1, page);
  renderJurusanTable();
}

function renderJurusanTable() {
  const tbody = document.getElementById('jurusanTableBody');
  if (!tbody) return;

  const filtered = getFilteredJurusans();
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  if (pageItems.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="py-10 px-4 text-center text-outline">
          ${jurusanList.length === 0 ? 'Belum ada data program keahlian / jurusan. Klik <strong>Tambah Jurusan</strong> untuk menambahkan.' : 'Tidak ada jurusan yang sesuai dengan pencarian atau filter.'}
        </td>
      </tr>
    `;
  } else {
    tbody.innerHTML = pageItems
      .map((j, idx) => {
        const num = String(startIdx + idx + 1).padStart(2, '0');
        const tingkatLabel = Array.isArray(j.tingkat_list) && j.tingkat_list.length ? `(${j.tingkat_list.join(', ')})` : '';
        const statusBadge =
          j.status === 'Aktif'
            ? '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-tertiary-container/15 text-tertiary-container font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-tertiary-container"></span>Aktif</span>'
            : '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-error-container text-error font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-error"></span>Nonaktif</span>';

        return `
          <tr class="hover:bg-surface-container-low/40 transition-colors group">
            <td class="py-3.5 px-4 text-center font-label-md text-outline">${num}</td>
            <td class="py-3.5 px-4">
              <span class="inline-flex items-center px-2.5 py-1 rounded-md bg-surface-container text-primary font-headline-sm text-[13px] font-bold tracking-tight">${escapeHtml(j.kode)}</span>
            </td>
            <td class="py-3.5 px-4">
              <div class="flex flex-col">
                <span class="font-label-lg text-label-lg text-on-surface font-semibold group-hover:text-primary transition-colors">${escapeHtml(j.nama)}</span>
                <span class="font-body-sm text-body-sm text-outline mt-0.5">${escapeHtml(j.deskripsi || j.rumpun || '-')}</span>
              </div>
            </td>
            <td class="py-3.5 px-4">
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-[18px] text-outline">meeting_room</span>
                <span class="font-medium text-on-surface">${Number(j.kelas_count || 0)} Rombel</span>
                ${tingkatLabel ? `<span class="font-label-sm text-label-sm text-outline">${escapeHtml(tingkatLabel)}</span>` : ''}
              </div>
            </td>
            <td class="py-3.5 px-4">
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-[18px] text-outline">badge</span>
                <span class="font-semibold text-on-surface">${Number(j.siswa_count || 0)}</span>
                <span class="text-on-surface-variant font-body-sm text-body-sm">Siswa</span>
              </div>
            </td>
            <td class="py-3.5 px-4 text-center">${statusBadge}</td>
            <td class="py-3.5 px-4 text-center">
              <div class="inline-flex items-center justify-center gap-1">
                <button type="button" class="p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors" onclick="viewJurusan(${j.id})" title="Lihat Detail">
                  <span class="material-symbols-outlined text-[19px]">visibility</span>
                </button>
                <button type="button" class="p-1.5 rounded-lg text-on-surface-variant hover:text-secondary hover:bg-surface-container transition-colors" onclick="editJurusan(${j.id})" title="Edit Data">
                  <span class="material-symbols-outlined text-[19px]">edit</span>
                </button>
                <button type="button" class="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container transition-colors" onclick="deleteJurusan(${j.id})" title="Hapus Jurusan">
                  <span class="material-symbols-outlined text-[19px]">delete</span>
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

function updateJurusanStats(stats) {
  const totalEl = document.getElementById('statTotalJurusan');
  const aktifBadge = document.getElementById('statAktifJurusanBadge');
  const rombelEl = document.getElementById('statTotalRombel');
  const siswaEl = document.getElementById('statTotalSiswa');

  if (totalEl) totalEl.textContent = `${stats.total || 0} Jurusan`;
  if (aktifBadge) aktifBadge.textContent = `${stats.aktif || 0} Aktif`;
  if (rombelEl) rombelEl.textContent = `${stats.totalKelas || 0} Rombel`;
  if (siswaEl) siswaEl.textContent = `${stats.totalSiswa || 0} Siswa`;
}

async function loadJurusans() {
  try {
    const data = await window.SchoolPlanner.apiFetch('/api/admin/jurusans');
    jurusanList = data.jurusans || [];
    updateJurusanStats(data.stats || { total: jurusanList.length, aktif: 0, totalKelas: 0, totalSiswa: 0 });
    renderJurusanTable();
  } catch (err) {
    notify(err.message || 'Gagal memuat data jurusan.', 'error', 'Gagal Memuat');
  }
}

async function submitAddJurusan(event) {
  event.preventDefault();
  const kode = (document.getElementById('addKode')?.value || '').trim().toUpperCase();
  const nama = (document.getElementById('addNama')?.value || '').trim();
  const status = document.getElementById('addStatus')?.value || 'Aktif';
  const rumpun = document.getElementById('addRumpun')?.value || 'TIK';
  const deskripsi = (document.getElementById('addDeskripsi')?.value || '').trim();

  if (!kode || !nama) {
    notify('Kode singkat dan nama jurusan wajib diisi.', 'error', 'Validasi Gagal');
    return;
  }
  if (kode.length > 12) {
    notify('Kode jurusan maksimal 12 karakter.', 'error', 'Validasi Gagal');
    return;
  }

  try {
    await window.SchoolPlanner.apiFetch('/api/admin/jurusans', {
      method: 'POST',
      body: JSON.stringify({ kode, nama, rumpun, deskripsi, status }),
    });
    closeModal('modal-tambah');
    notify(`Program keahlian "${nama}" berhasil ditambahkan.`, 'success', 'Jurusan Ditambahkan');
    currentPage = 1;
    await loadJurusans();
  } catch (err) {
    notify(err.message || 'Gagal menyimpan data jurusan.', 'error', 'Validasi Gagal');
  }
}

function viewJurusan(id) {
  const j = jurusanList.find((item) => item.id === id);
  if (!j) return;

  document.getElementById('detail-badge').textContent = j.kode || '-';
  document.getElementById('detail-title').textContent = j.nama || '-';
  document.getElementById('detail-sub').textContent = j.deskripsi || 'Belum ada catatan kompetensi.';
  document.getElementById('detail-rumpun').textContent = `Rumpun ${j.rumpun || 'Umum'}`;
  document.getElementById('detail-rombel').textContent = `${Number(j.kelas_count || 0)} Rombel`;
  document.getElementById('detail-siswa').textContent = `${Number(j.siswa_count || 0)} Siswa`;

  const statusEl = document.getElementById('detail-status');
  if (statusEl) {
    const active = j.status === 'Aktif';
    statusEl.className = `inline-flex items-center gap-1.5 font-label-md text-label-md font-bold mt-1.5 ${
      active ? 'text-tertiary-container' : 'text-error'
    }`;
    statusEl.innerHTML = `<span class="w-2 h-2 rounded-full ${active ? 'bg-tertiary-container' : 'bg-error'}"></span>${escapeHtml(j.status)}`;
  }

  const listBox = document.getElementById('detailKelasList');
  if (listBox) {
    const kelasList = Array.isArray(j.kelas_list) ? j.kelas_list : [];
    if (kelasList.length === 0) {
      listBox.innerHTML =
        '<div class="sm:col-span-2 p-4 rounded-lg bg-surface-container-low/40 text-center text-outline font-body-sm text-body-sm">Belum ada rombongan belajar terdaftar pada jurusan ini.</div>';
    } else {
      listBox.innerHTML = kelasList
        .map(
          (k) => `
            <div class="p-3 rounded-lg bg-surface-container-low/40 hover:bg-surface-container-low transition-colors flex items-center justify-between">
              <div class="flex items-center gap-3">
                <span class="w-8 h-8 rounded-md bg-surface-container flex items-center justify-center font-label-md font-bold text-primary">${escapeHtml(k.tingkat)}</span>
                <div class="flex flex-col">
                  <span class="font-label-md text-label-md font-semibold text-on-surface">${escapeHtml(k.nama)}</span>
                  <span class="font-body-sm text-[11px] text-outline">Wali: ${escapeHtml(k.wali_nama || 'Belum ditentukan')}</span>
                </div>
              </div>
              <span class="font-label-sm text-label-sm px-2 py-0.5 rounded bg-surface-container-high text-on-surface-variant font-medium">${Number(k.siswa_count || 0)} Siswa</span>
            </div>
          `
        )
        .join('');
    }
  }

  openModal('modal-detail');
}

function editJurusan(id) {
  const j = jurusanList.find((item) => item.id === id);
  if (!j) return;

  document.getElementById('editJurusanId').value = String(j.id);
  document.getElementById('edit-kode').value = j.kode || '';
  document.getElementById('edit-nama').value = j.nama || '';
  document.getElementById('edit-desc').value = j.deskripsi || '';
  document.getElementById('edit-status').value = j.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';
  const rumpunSel = document.getElementById('edit-rumpun');
  if (rumpunSel) {
    if (j.rumpun && !Array.from(rumpunSel.options).some((o) => o.value === j.rumpun)) {
      const opt = document.createElement('option');
      opt.value = j.rumpun;
      opt.textContent = j.rumpun;
      rumpunSel.appendChild(opt);
    }
    rumpunSel.value = j.rumpun || 'TIK';
  }
  openModal('modal-edit');
}

async function submitEditJurusan(event) {
  event.preventDefault();
  const id = Number(document.getElementById('editJurusanId')?.value || 0);
  if (!id) return;

  const kode = (document.getElementById('edit-kode')?.value || '').trim().toUpperCase();
  const nama = (document.getElementById('edit-nama')?.value || '').trim();
  const deskripsi = (document.getElementById('edit-desc')?.value || '').trim();
  const status = document.getElementById('edit-status')?.value || 'Aktif';
  const rumpun = document.getElementById('edit-rumpun')?.value || 'TIK';

  if (!kode || !nama) {
    notify('Kode singkat dan nama jurusan wajib diisi.', 'error', 'Validasi Gagal');
    return;
  }

  try {
    await window.SchoolPlanner.apiFetch(`/api/admin/jurusans/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ kode, nama, rumpun, deskripsi, status }),
    });
    closeModal('modal-edit');
    notify('Data jurusan berhasil diperbarui dan disinkronkan.', 'success', 'Berhasil Disimpan');
    await loadJurusans();
  } catch (err) {
    notify(err.message || 'Gagal memperbarui data jurusan.', 'error', 'Validasi Gagal');
  }
}

function deleteJurusan(id) {
  const j = jurusanList.find((item) => item.id === id);
  if (!j) return;
  pendingDeleteJurusanId = id;
  document.getElementById('delete-text').textContent = `Apakah Anda yakin ingin menghapus data jurusan "${j.nama} (${j.kode})"?`;
  openModal('modal-delete');
}

async function confirmDelete() {
  if (!pendingDeleteJurusanId) return;
  try {
    await window.SchoolPlanner.apiFetch(`/api/admin/jurusans/${pendingDeleteJurusanId}`, {
      method: 'DELETE',
    });
    pendingDeleteJurusanId = null;
    closeModal('modal-delete');
    notify('Program jurusan berhasil dihapus dari database.', 'success', 'Dihapus');
    await loadJurusans();
  } catch (err) {
    closeModal('modal-delete');
    notify(err.message || 'Jurusan tidak dapat dihapus karena masih terhubung dengan kelas/siswa.', 'error', 'Penghapusan Ditolak');
  }
}

function filterTable() {
  currentPage = 1;
  renderJurusanTable();
}

function resetFilters() {
  const s = document.getElementById('searchInput');
  const f = document.getElementById('statusFilter');
  if (s) s.value = '';
  if (f) f.value = 'all';
  filterTable();
}

function exportJurusanCsv() {
  const filtered = getFilteredJurusans();
  const rows = [['No', 'Kode', 'Nama Jurusan', 'Rumpun', 'Jumlah Rombel', 'Jumlah Siswa', 'Status', 'Deskripsi']];
  filtered.forEach((j, idx) => {
    rows.push([idx + 1, j.kode, j.nama, j.rumpun || '', j.kelas_count || 0, j.siswa_count || 0, j.status, j.deskripsi || '']);
  });
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `data-jurusan-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
  notify('Data jurusan berhasil diekspor ke berkas CSV.', 'success', 'Ekspor Selesai');
}

document.addEventListener('DOMContentLoaded', () => {
  if (window.SchoolPlanner && typeof window.SchoolPlanner.getAuthUser === 'function') {
    window.SchoolPlanner.getAuthUser().then((user) => {
      if (user) loadJurusans();
    });
  } else {
    loadJurusans();
  }
});

window.openModal = openModal;
window.closeModal = closeModal;
window.openAddModal = openAddModal;
window.submitAddJurusan = submitAddJurusan;
window.viewJurusan = viewJurusan;
window.editJurusan = editJurusan;
window.submitEditJurusan = submitEditJurusan;
window.deleteJurusan = deleteJurusan;
window.confirmDelete = confirmDelete;
window.filterTable = filterTable;
window.resetFilters = resetFilters;
window.goJurusanPage = goJurusanPage;
window.exportJurusanCsv = exportJurusanCsv;
