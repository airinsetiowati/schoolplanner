'use strict';

let mapelList = [];
let guruOptions = [];
let kelasOptions = [];
let jurusanOptions = [];
let pendingDeleteMapelId = null;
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

function getInitials(name) {
  return (
    String(name || 'GP')
      .trim()
      .split(/\s+/)
      .map((part) => part[0] || '')
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'GP'
  );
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
    modal.classList.add('flex');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    document.body.style.overflow = '';
  }
}

function syncMapelOptions() {
  // Kategori Kurikulum (dynamic from jurusans + standard defaults)
  const kategoriSet = new Set(['Wajib Umum', 'Muatan Lokal']);
  jurusanOptions.forEach((j) => {
    if (j.kode) kategoriSet.add(`Kejuruan ${j.kode}`);
  });
  mapelList.forEach((m) => {
    if (m.kategori) kategoriSet.add(m.kategori);
  });
  const kategoris = Array.from(kategoriSet);

  ['addKategori', 'editKategori'].forEach((selId) => {
    const sel = document.getElementById(selId);
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = kategoris
      .map((kat) => `<option value="${escapeHtml(kat)}">${escapeHtml(kat)}</option>`)
      .join('');
    if (prev && kategoris.includes(prev)) sel.value = prev;
  });

  // Guru Pengampu dropdowns (filter & forms)
  const filterGuru = document.getElementById('filterGuru');
  if (filterGuru) {
    const prev = filterGuru.value;
    const guruNames = new Set();
    guruOptions.forEach((g) => g.full_name && guruNames.add(g.full_name));
    mapelList.forEach((m) => m.guru_nama && guruNames.add(m.guru_nama));
    filterGuru.innerHTML =
      '<option value="">Semua Guru</option>' +
      Array.from(guruNames)
        .sort((a, b) => a.localeCompare(b, 'id'))
        .map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`)
        .join('');
    if (prev && Array.from(filterGuru.options).some((o) => o.value === prev)) filterGuru.value = prev;
  }

  ['addGuru', 'editGuru'].forEach((selId) => {
    const sel = document.getElementById(selId);
    if (!sel) return;
    const prev = sel.value;
    const emptyMsg = guruOptions.length ? 'Belum ditentukan (opsional)' : 'Belum ada guru terdaftar';
    sel.innerHTML =
      `<option value="">${emptyMsg}</option>` +
      guruOptions
        .map(
          (g) =>
            `<option value="${g.id}">${escapeHtml(g.full_name)}${g.status === 'Nonaktif' ? ' [Nonaktif]' : ''}</option>`
        )
        .join('');
    if (prev && Array.from(sel.options).some((o) => o.value === prev)) sel.value = prev;
  });

  // Filter Kelas dropdown
  const filterKelas = document.getElementById('filterKelas');
  if (filterKelas) {
    const prev = filterKelas.value;
    const kelasNames = kelasOptions.map((k) => k.nama).filter(Boolean);
    filterKelas.innerHTML =
      '<option value="">Semua Tingkat/Kelas</option>' +
      '<option value="X">Tingkat X</option>' +
      '<option value="XI">Tingkat XI</option>' +
      '<option value="XII">Tingkat XII</option>' +
      kelasNames.map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
    if (prev && Array.from(filterKelas.options).some((o) => o.value === prev)) filterKelas.value = prev;
  }

  // Kelas checkboxes in Add/Edit modals
  renderKelasCheckboxes('addKelasContainer', []);
  renderKelasCheckboxes('editKelasContainer', []);
}

function renderKelasCheckboxes(containerId, selectedNames = []) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const selectedSet = new Set(
    selectedNames.map((x) => String(x || '').trim().toLowerCase()).filter(Boolean)
  );
  const allKelasNames = Array.from(
    new Set([...kelasOptions.map((k) => k.nama), ...selectedNames].filter(Boolean))
  );

  if (allKelasNames.length === 0) {
    container.innerHTML =
      '<span class="col-span-full text-xs text-outline">Belum ada kelas terdaftar. Anda dapat menambahkan kelas di menu Data Kelas terlebih dahulu.</span>';
    return;
  }

  container.innerHTML = allKelasNames
    .map((nama) => {
      const checked = selectedSet.has(nama.toLowerCase()) ? 'checked' : '';
      return `
        <label class="flex items-center gap-2 cursor-pointer text-xs font-label-md">
          <input ${checked} class="rounded text-primary focus:ring-primary h-4 w-4" type="checkbox" value="${escapeHtml(nama)}"/>
          <span>${escapeHtml(nama)}</span>
        </label>
      `;
    })
    .join('');
}

function getCheckedKelas(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return [];
  return Array.from(container.querySelectorAll('input[type="checkbox"]:checked'))
    .map((chk) => chk.value.trim())
    .filter(Boolean);
}

function parseKelasList(raw) {
  return String(raw || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function getFilteredMapels() {
  const q = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
  const g = (document.getElementById('filterGuru')?.value || '').toLowerCase().trim();
  const k = (document.getElementById('filterKelas')?.value || '').toLowerCase().trim();
  const s = document.getElementById('filterStatus')?.value || '';

  return mapelList.filter((m) => {
    const matchSearch =
      !q ||
      (m.kode || '').toLowerCase().includes(q) ||
      (m.nama || '').toLowerCase().includes(q) ||
      (m.guru_nama || '').toLowerCase().includes(q) ||
      (m.kategori || '').toLowerCase().includes(q);
    const matchGuru = !g || (m.guru_nama || '').toLowerCase() === g;
    const kelasArr = parseKelasList(m.kelas_list);
    const matchKelas =
      !k ||
      kelasArr.some((item) => {
        const low = item.toLowerCase();
        if (k === 'x' || k === 'xi' || k === 'xii') {
          return low === k || low.startsWith(`${k} `);
        }
        return low === k;
      });
    const matchStatus = !s || m.status === s;
    return matchSearch && matchGuru && matchKelas && matchStatus;
  });
}

function renderPagination(totalFiltered) {
  const summary = document.getElementById('mapelPaginationSummary');
  const controls = document.getElementById('mapelPaginationControls');
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;

  if (summary) {
    const start = totalFiltered === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
    const end = Math.min(totalFiltered, currentPage * PAGE_SIZE);
    summary.innerHTML = `Menampilkan <span class="font-semibold text-on-surface">${start} - ${end}</span> dari <span class="font-semibold text-on-surface">${totalFiltered}</span> mata pelajaran`;
  }

  if (!controls) return;
  let html = `
    <button type="button" onclick="goMapelPage(${currentPage - 1})" class="px-3 py-1.5 rounded-lg text-body-sm font-label-md ${currentPage <= 1 ? 'text-outline-variant cursor-not-allowed' : 'text-on-surface hover:bg-surface-container'} transition-colors flex items-center gap-1" ${currentPage <= 1 ? 'disabled' : ''}>
      <span class="material-symbols-outlined text-[16px]">chevron_left</span>
      <span>Sebelumnya</span>
    </button>
  `;
  for (let p = 1; p <= totalPages; p += 1) {
    const cls =
      p === currentPage
        ? 'bg-primary-container text-on-primary font-bold'
        : 'text-on-surface-variant hover:bg-surface-container';
    html += `<button type="button" onclick="goMapelPage(${p})" class="w-8 h-8 rounded-lg ${cls} font-label-sm text-label-sm flex items-center justify-center transition-colors">${p}</button>`;
  }
  html += `
    <button type="button" onclick="goMapelPage(${currentPage + 1})" class="px-3 py-1.5 rounded-lg text-body-sm font-label-md ${currentPage >= totalPages ? 'text-outline-variant cursor-not-allowed' : 'text-on-surface hover:bg-surface-container'} transition-colors flex items-center gap-1" ${currentPage >= totalPages ? 'disabled' : ''}>
      <span>Berikutnya</span>
      <span class="material-symbols-outlined text-[16px]">chevron_right</span>
    </button>
  `;
  controls.innerHTML = html;
}

function goMapelPage(page) {
  currentPage = Math.max(1, page);
  renderMapelTable();
}

function renderMapelTable() {
  const tbody = document.getElementById('mapelTableBody');
  if (!tbody) return;

  const filtered = getFilteredMapels();
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  if (pageItems.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="py-10 px-space-md text-center text-outline">
          ${mapelList.length === 0 ? 'Belum ada data mata pelajaran. Klik <strong>Tambah Mata Pelajaran</strong> untuk menambahkan.' : 'Tidak ada mata pelajaran yang sesuai dengan filter pencarian.'}
        </td>
      </tr>
    `;
  } else {
    tbody.innerHTML = pageItems
      .map((m, idx) => {
        const num = String(startIdx + idx + 1).padStart(2, '0');
        const guruName = m.guru_nama || 'Belum ditentukan';
        const guruObj = guruOptions.find((g) => g.id === m.guru_id || g.full_name === m.guru_nama);
        const guruSub = guruObj?.nuptk ? `NUPTK. ${guruObj.nuptk}` : m.guru_id ? 'Pengajar Terdaftar' : 'Silakan pilih guru';
        const kelasArr = parseKelasList(m.kelas_list);
        const kelasBadges = kelasArr.length
          ? kelasArr
              .map(
                (k) =>
                  `<span class="px-2 py-0.5 bg-surface-container text-on-surface-variant font-label-sm text-label-sm rounded-md">${escapeHtml(k)}</span>`
              )
              .join('')
          : '<span class="text-xs text-outline">Belum diatur</span>';
        const statusBadge =
          m.status === 'Aktif'
            ? '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700"><span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>Aktif</span>'
            : '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700"><span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>Nonaktif</span>';

        return `
          <tr class="hover:bg-surface-container-low/60 transition-colors">
            <td class="py-space-md px-space-md text-center font-label-md text-outline">${num}</td>
            <td class="py-space-md px-space-md">
              <span class="inline-block px-2.5 py-1 rounded bg-surface-container text-primary font-mono font-semibold text-[12px]">${escapeHtml(m.kode)}</span>
            </td>
            <td class="py-space-md px-space-md">
              <div class="flex flex-col">
                <span class="font-headline-sm text-headline-sm text-on-surface">${escapeHtml(m.nama)}</span>
                <div class="flex items-center gap-2 mt-0.5">
                  <span class="text-xs px-2 py-0.5 rounded bg-primary-fixed text-on-primary-fixed-variant font-medium">${escapeHtml(m.kategori)}</span>
                  <span class="text-xs text-outline">• ${Number(m.jp_per_minggu || 0)} JP / Pekan</span>
                </div>
              </div>
            </td>
            <td class="py-space-md px-space-md">
              <div class="flex items-center gap-space-sm">
                <div class="w-8 h-8 rounded-full bg-primary-container text-on-primary font-label-sm text-label-sm flex items-center justify-center font-bold">${escapeHtml(getInitials(guruName))}</div>
                <div class="flex flex-col">
                  <span class="font-label-md text-label-md text-on-surface">${escapeHtml(guruName)}</span>
                  <span class="font-body-sm text-body-sm text-outline">${escapeHtml(guruSub)}</span>
                </div>
              </div>
            </td>
            <td class="py-space-md px-space-md">
              <div class="flex flex-wrap gap-1">${kelasBadges}</div>
            </td>
            <td class="py-space-md px-space-md text-center">${statusBadge}</td>
            <td class="py-space-md px-space-md text-center">
              <div class="flex items-center justify-center gap-1">
                <button type="button" class="p-1.5 text-on-surface-variant hover:text-primary hover:bg-surface-container rounded-lg transition-colors" onclick="viewDetail(${m.id})" title="Lihat Detail">
                  <span class="material-symbols-outlined text-[18px]">visibility</span>
                </button>
                <button type="button" class="p-1.5 text-on-surface-variant hover:text-secondary hover:bg-surface-container rounded-lg transition-colors" onclick="editSubject(${m.id})" title="Edit Mata Pelajaran">
                  <span class="material-symbols-outlined text-[18px]">edit</span>
                </button>
                <button type="button" class="p-1.5 text-error hover:bg-error-container rounded-lg transition-colors" onclick="confirmDelete(${m.id})" title="Hapus Data">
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

function updateMapelStats(stats) {
  const totalEl = document.getElementById('statTotalMapel');
  const breakdownEl = document.getElementById('statMapelBreakdown');
  const avgEl = document.getElementById('statAvgJp');
  if (totalEl) totalEl.textContent = String(stats.total || 0);
  if (breakdownEl) breakdownEl.textContent = `${stats.wajib || 0} Wajib/Peminatan • ${stats.mulok || 0} Mulok`;
  if (avgEl) avgEl.textContent = String(stats.avgJp || 0);
}

async function loadMapels() {
  try {
    const data = await window.SchoolPlanner.apiFetch('/api/admin/mapel');
    mapelList = data.mapels || [];
    guruOptions = data.options?.gurus || [];
    kelasOptions = data.options?.kelas || [];
    jurusanOptions = data.options?.jurusans || [];
    updateMapelStats(data.stats || { total: mapelList.length, wajib: 0, mulok: 0, avgJp: 0 });
    syncMapelOptions();
    renderMapelTable();
  } catch (err) {
    notify(err.message || 'Gagal memuat daftar mata pelajaran.', 'error', 'Gagal Memuat');
  }
}

function openAddMapelModal() {
  const form = document.getElementById('formAddMapel');
  if (form) form.reset();
  syncMapelOptions();
  const jp = document.getElementById('addJP');
  if (jp) jp.value = '4';
  const statusChk = document.getElementById('addStatus');
  if (statusChk) statusChk.checked = true;
  openModal('modalAddMapel');
  document.getElementById('addKode')?.focus();
}

async function submitAddForm(event) {
  if (event) event.preventDefault();
  const kode = (document.getElementById('addKode')?.value || '').trim().toUpperCase();
  const kategori = document.getElementById('addKategori')?.value || 'Wajib Umum';
  const nama = (document.getElementById('addNama')?.value || '').trim();
  const guruVal = document.getElementById('addGuru')?.value || '';
  const guruId = guruVal ? Number(guruVal) : null;
  const jpPerMinggu = Number(document.getElementById('addJP')?.value || 4);
  const kelasList = getCheckedKelas('addKelasContainer');
  const deskripsi = (document.getElementById('addDeskripsi')?.value || '').trim();
  const status = document.getElementById('addStatus')?.checked ? 'Aktif' : 'Nonaktif';

  if (!kode || !nama) {
    notify('Kode dan nama mata pelajaran wajib diisi.', 'error', 'Validasi Gagal');
    return;
  }

  try {
    await window.SchoolPlanner.apiFetch('/api/admin/mapel', {
      method: 'POST',
      body: JSON.stringify({
        kode,
        nama,
        kategori,
        guru_id: guruId,
        jp_per_minggu: jpPerMinggu,
        kelas_list: kelasList,
        deskripsi,
        status,
      }),
    });
    closeModal('modalAddMapel');
    notify(`Mata pelajaran "${nama}" berhasil ditambahkan.`, 'success', 'Mapel Ditambahkan');
    currentPage = 1;
    await loadMapels();
  } catch (err) {
    notify(err.message || 'Gagal menambahkan mata pelajaran.', 'error', 'Validasi Gagal');
  }
}

function viewDetail(id) {
  const m = mapelList.find((item) => item.id === id);
  if (!m) return;

  document.getElementById('detailKodeMapel').textContent = m.kode || '-';
  document.getElementById('detailNamaMapel').textContent = m.nama || '-';
  document.getElementById('detailBadgeCategory').textContent = m.kategori || 'Umum';
  document.getElementById('detailGuru').textContent = m.guru_nama || 'Belum ditentukan';
  const initEl = document.getElementById('detailGuruInitial');
  if (initEl) initEl.textContent = getInitials(m.guru_nama || 'GP');
  document.getElementById('detailBeban').textContent = `${Number(m.jp_per_minggu || 0)} JP / Pekan`;
  const statusEl = document.getElementById('detailStatus');
  if (statusEl) {
    statusEl.textContent = m.status;
    statusEl.className = `font-label-lg text-label-lg font-semibold mt-0.5 ${
      m.status === 'Aktif' ? 'text-emerald-600' : 'text-error'
    }`;
  }
  document.getElementById('detailDeskripsi').textContent =
    m.deskripsi || 'Belum ada ringkasan capaian pembelajaran / silabus.';

  const kelasContainer = document.getElementById('detailDaftarKelas');
  const kelasArr = parseKelasList(m.kelas_list);
  if (kelasArr.length === 0) {
    kelasContainer.innerHTML =
      '<span class="px-2.5 py-1 bg-surface-container font-label-sm text-label-sm text-outline rounded-md">Belum ada kelas terdaftar</span>';
  } else {
    kelasContainer.innerHTML = kelasArr
      .map(
        (k) =>
          `<span class="px-2.5 py-1 bg-surface-container font-label-sm text-label-sm text-on-surface-variant font-medium rounded-md">${escapeHtml(k)}</span>`
      )
      .join('');
  }

  openModal('modalDetailMapel');
}

function editSubject(id) {
  const m = mapelList.find((item) => item.id === id);
  if (!m) return;

  syncMapelOptions();
  document.getElementById('editMapelId').value = String(m.id);
  document.getElementById('editKode').value = m.kode || '';
  document.getElementById('editNama').value = m.nama || '';
  document.getElementById('editJP').value = String(m.jp_per_minggu || 4);
  document.getElementById('editDeskripsi').value = m.deskripsi || '';

  const katSel = document.getElementById('editKategori');
  if (katSel) {
    if (m.kategori && !Array.from(katSel.options).some((o) => o.value === m.kategori)) {
      const opt = document.createElement('option');
      opt.value = m.kategori;
      opt.textContent = m.kategori;
      katSel.appendChild(opt);
    }
    katSel.value = m.kategori || 'Wajib Umum';
  }

  const guruSel = document.getElementById('editGuru');
  if (guruSel) {
    let targetGuru = m.guru_id ? String(m.guru_id) : '';
    if (!targetGuru && m.guru_nama) {
      const matched = guruOptions.find((g) => g.full_name.toLowerCase() === m.guru_nama.toLowerCase());
      if (matched) targetGuru = String(matched.id);
    }
    guruSel.value = targetGuru;
  }

  renderKelasCheckboxes('editKelasContainer', parseKelasList(m.kelas_list));

  if (m.status === 'Nonaktif') {
    document.getElementById('statusNonaktif').checked = true;
  } else {
    document.getElementById('statusAktif').checked = true;
  }

  openModal('modalEditMapel');
}

async function submitEditForm(event) {
  if (event) event.preventDefault();
  const id = Number(document.getElementById('editMapelId')?.value || 0);
  if (!id) return;

  const kategori = document.getElementById('editKategori')?.value || 'Wajib Umum';
  const nama = (document.getElementById('editNama')?.value || '').trim();
  const guruVal = document.getElementById('editGuru')?.value || '';
  const guruId = guruVal ? Number(guruVal) : '';
  const jpPerMinggu = Number(document.getElementById('editJP')?.value || 4);
  const kelasList = getCheckedKelas('editKelasContainer');
  const deskripsi = (document.getElementById('editDeskripsi')?.value || '').trim();
  const status = document.getElementById('statusNonaktif')?.checked ? 'Nonaktif' : 'Aktif';

  if (!nama) {
    notify('Nama mata pelajaran wajib diisi.', 'error', 'Validasi Gagal');
    return;
  }

  try {
    await window.SchoolPlanner.apiFetch(`/api/admin/mapel/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        nama,
        kategori,
        guru_id: guruId,
        guru_nama: '',
        jp_per_minggu: jpPerMinggu,
        kelas_list: kelasList,
        deskripsi,
        status,
      }),
    });
    closeModal('modalEditMapel');
    notify('Perubahan data mata pelajaran berhasil disimpan.', 'success', 'Berhasil Disimpan');
    await loadMapels();
  } catch (err) {
    notify(err.message || 'Gagal memperbarui mata pelajaran.', 'error', 'Validasi Gagal');
  }
}

function confirmDelete(id) {
  const m = mapelList.find((item) => item.id === id);
  if (!m) return;
  pendingDeleteMapelId = id;
  document.getElementById('deleteSubjectCode').textContent = m.kode || '';
  document.getElementById('deleteSubjectName').textContent = m.nama || '';
  openModal('modalDeleteConfirm');
}

async function executeDelete() {
  if (!pendingDeleteMapelId) return;
  try {
    await window.SchoolPlanner.apiFetch(`/api/admin/mapel/${pendingDeleteMapelId}`, {
      method: 'DELETE',
    });
    pendingDeleteMapelId = null;
    closeModal('modalDeleteConfirm');
    notify('Mata pelajaran berhasil dihapus dari database.', 'success', 'Dihapus');
    await loadMapels();
  } catch (err) {
    closeModal('modalDeleteConfirm');
    notify(err.message || 'Mata pelajaran tidak dapat dihapus karena masih digunakan di jadwal, ujian, atau tugas.', 'error', 'Penghapusan Ditolak');
  }
}

function applyFilters() {
  currentPage = 1;
  renderMapelTable();
}

function exportMapelCsv() {
  const filtered = getFilteredMapels();
  const rows = [['No', 'Kode', 'Nama Mata Pelajaran', 'Kategori', 'Guru Pengampu', 'JP/Minggu', 'Kelas', 'Status']];
  filtered.forEach((m, idx) => {
    rows.push([
      idx + 1,
      m.kode,
      m.nama,
      m.kategori,
      m.guru_nama || '',
      m.jp_per_minggu || 0,
      m.kelas_list || '',
      m.status,
    ]);
  });
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `mata-pelajaran-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
  notify('Data mata pelajaran berhasil diekspor ke berkas CSV.', 'success', 'Ekspor Selesai');
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('searchInput')?.addEventListener('input', applyFilters);
  document.getElementById('filterGuru')?.addEventListener('change', applyFilters);
  document.getElementById('filterKelas')?.addEventListener('change', applyFilters);
  document.getElementById('filterStatus')?.addEventListener('change', applyFilters);

  if (window.SchoolPlanner && typeof window.SchoolPlanner.getAuthUser === 'function') {
    window.SchoolPlanner.getAuthUser().then((user) => {
      if (user) loadMapels();
    });
  } else {
    loadMapels();
  }
});

window.openModal = openModal;
window.closeModal = closeModal;
window.openAddMapelModal = openAddMapelModal;
window.submitAddForm = submitAddForm;
window.viewDetail = viewDetail;
window.editSubject = editSubject;
window.submitEditForm = submitEditForm;
window.confirmDelete = confirmDelete;
window.executeDelete = executeDelete;
window.applyFilters = applyFilters;
window.goMapelPage = goMapelPage;
window.exportMapelCsv = exportMapelCsv;
