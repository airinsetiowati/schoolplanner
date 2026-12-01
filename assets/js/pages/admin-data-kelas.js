'use strict';

let kelasList = [];
let jurusanOptions = [];
let guruOptions = [];
let pendingDeleteKelasId = null;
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
    String(name || 'WK')
      .trim()
      .split(/\s+/)
      .map((part) => part[0] || '')
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'WK'
  );
}

function notify(message, type = 'info', title = '') {
  if (window.SchoolPlanner && typeof window.SchoolPlanner.toast === 'function') {
    window.SchoolPlanner.toast(message, { type, title: title || undefined });
  } else {
    alert(message);
  }
}

function closeAllModals() {
  const backdrop = document.getElementById('modal-backdrop');
  if (backdrop) backdrop.classList.add('hidden');
  ['modal-create', 'modal-detail', 'modal-edit', 'modal-delete'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
  document.body.style.overflow = '';
}

function showModal(id) {
  closeAllModals();
  const backdrop = document.getElementById('modal-backdrop');
  const modal = document.getElementById(id);
  if (backdrop) backdrop.classList.remove('hidden');
  if (modal) modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function syncKelasDropdowns() {
  const filterJur = document.getElementById('filterJurusan');
  if (filterJur) {
    const prev = filterJur.value;
    filterJur.innerHTML =
      '<option value="all">Semua Jurusan</option>' +
      jurusanOptions
        .map((j) => `<option value="${escapeHtml(j.kode)}">${escapeHtml(j.kode)} — ${escapeHtml(j.nama)}</option>`)
        .join('');
    if (prev && Array.from(filterJur.options).some((o) => o.value === prev)) {
      filterJur.value = prev;
    }
  }

  ['createJurusan', 'edit-select-jurusan'].forEach((selId) => {
    const sel = document.getElementById(selId);
    if (!sel) return;
    const prev = sel.value;
    const emptyMsg = jurusanOptions.length ? 'Pilih Jurusan...' : 'Belum ada jurusan (buat di Data Jurusan)';
    sel.innerHTML =
      `<option value="">${emptyMsg}</option>` +
      jurusanOptions
        .map(
          (j) =>
            `<option value="${j.id}" data-kode="${escapeHtml(j.kode)}" data-nama="${escapeHtml(j.nama)}">${escapeHtml(j.kode)} — ${escapeHtml(j.nama)}${j.status === 'Nonaktif' ? ' (Nonaktif)' : ''}</option>`
        )
        .join('');
    if (prev && Array.from(sel.options).some((o) => o.value === prev)) {
      sel.value = prev;
    }
  });

  ['createWali', 'edit-select-wali'].forEach((selId) => {
    const sel = document.getElementById(selId);
    if (!sel) return;
    const prev = sel.value;
    const defaultLabel = guruOptions.length ? 'Belum ditentukan (opsional)' : 'Belum ada guru terdaftar';
    sel.innerHTML =
      `<option value="">${defaultLabel}</option>` +
      guruOptions
        .map(
          (g) =>
            `<option value="${g.id}">${escapeHtml(g.full_name)}${g.mata_pelajaran ? ` (${escapeHtml(g.mata_pelajaran)})` : ''}${g.status === 'Nonaktif' ? ' [Nonaktif]' : ''}</option>`
        )
        .join('');
    if (prev && Array.from(sel.options).some((o) => o.value === prev)) {
      sel.value = prev;
    }
  });
}

function getFilteredKelas() {
  const q = (document.getElementById('search-input')?.value || '').toLowerCase().trim();
  const tingkat = document.getElementById('filterTingkat')?.value || 'all';
  const jurusan = document.getElementById('filterJurusan')?.value || 'all';
  const status = document.getElementById('filterStatus')?.value || 'all';

  return kelasList.filter((k) => {
    const matchSearch =
      !q ||
      (k.nama || '').toLowerCase().includes(q) ||
      (k.wali_nama || '').toLowerCase().includes(q) ||
      (k.ruang || '').toLowerCase().includes(q) ||
      (k.jurusan_nama || '').toLowerCase().includes(q) ||
      (k.jurusan_kode || '').toLowerCase().includes(q);
    const matchTingkat = tingkat === 'all' || k.tingkat === tingkat;
    const matchJurusan =
      jurusan === 'all' ||
      (k.jurusan_kode || '').toLowerCase() === jurusan.toLowerCase() ||
      (k.jurusan_nama || '').toLowerCase() === jurusan.toLowerCase();
    const matchStatus = status === 'all' || k.status === status;
    return matchSearch && matchTingkat && matchJurusan && matchStatus;
  });
}

function renderPagination(totalFiltered) {
  const summary = document.getElementById('kelasPaginationSummary');
  const controls = document.getElementById('kelasPaginationControls');
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;

  if (summary) {
    const start = totalFiltered === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
    const end = Math.min(totalFiltered, currentPage * PAGE_SIZE);
    summary.innerHTML = `Menampilkan <strong class="text-on-surface font-semibold">${start} - ${end}</strong> dari <strong class="text-on-surface font-semibold">${totalFiltered}</strong> kelas terdaftar`;
  }

  if (!controls) return;
  let html = `
    <button type="button" onclick="goKelasPage(${currentPage - 1})" class="px-3 py-1.5 rounded-lg bg-surface-container-low ${currentPage <= 1 ? 'text-outline-variant cursor-not-allowed' : 'hover:bg-surface-container text-on-surface-variant'} font-label-md text-label-md flex items-center gap-1 transition-colors" ${currentPage <= 1 ? 'disabled' : ''}>
      <span class="material-symbols-outlined text-[16px]">chevron_left</span>
      <span class="hidden sm:inline">Sebelumnya</span>
    </button>
  `;
  for (let p = 1; p <= totalPages; p += 1) {
    const cls =
      p === currentPage
        ? 'bg-primary-container text-on-primary font-bold shadow-sm'
        : 'bg-surface-container-low hover:bg-surface-container text-on-surface';
    html += `<button type="button" onclick="goKelasPage(${p})" class="w-8 h-8 rounded-lg ${cls} font-label-md text-label-md flex items-center justify-center transition-colors">${p}</button>`;
  }
  html += `
    <button type="button" onclick="goKelasPage(${currentPage + 1})" class="px-3 py-1.5 rounded-lg bg-surface-container-low ${currentPage >= totalPages ? 'text-outline-variant cursor-not-allowed' : 'hover:bg-surface-container text-on-surface-variant'} font-label-md text-label-md flex items-center gap-1 transition-colors" ${currentPage >= totalPages ? 'disabled' : ''}>
      <span class="hidden sm:inline">Berikutnya</span>
      <span class="material-symbols-outlined text-[16px]">chevron_right</span>
    </button>
  `;
  controls.innerHTML = html;
}

function goKelasPage(page) {
  currentPage = Math.max(1, page);
  renderKelasTable();
}

function renderKelasTable() {
  const tbody = document.getElementById('kelasTableBody');
  if (!tbody) return;

  const filtered = getFilteredKelas();
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  if (pageItems.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="py-10 px-space-md text-center text-outline">
          ${kelasList.length === 0 ? 'Belum ada rombongan belajar terdaftar. Klik <strong>Tambah Kelas</strong> untuk membuat rombel baru.' : 'Tidak ada kelas yang sesuai dengan pencarian atau filter.'}
        </td>
      </tr>
    `;
  } else {
    tbody.innerHTML = pageItems
      .map((k, idx) => {
        const num = String(startIdx + idx + 1).padStart(2, '0');
        const siswaCount = Number(k.siswa_count || 0);
        const kapasitas = Math.max(1, Number(k.kapasitas || 36));
        const pct = Math.min(100, Math.round((siswaCount / kapasitas) * 100));
        const capLabel = siswaCount >= kapasitas ? 'Penuh' : pct >= 85 ? 'Ideal' : 'Tersedia';
        const capColor = siswaCount >= kapasitas ? 'text-tertiary-container font-bold uppercase' : 'text-outline font-medium';
        const waliName = k.wali_nama || 'Belum ditentukan';
        const waliSub = k.wali_nuptk ? `NUPTK. ${k.wali_nuptk}` : k.wali_guru_id ? 'Wali Kelas' : 'Silakan pilih wali kelas';
        const statusBadge =
          k.status === 'Aktif'
            ? '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-on-tertiary-container/30 text-tertiary font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-tertiary-container"></span>Aktif</span>'
            : '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-error-container text-error font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-error"></span>Nonaktif</span>';

        return `
          <tr class="hover:bg-surface-container-low/50 transition-colors">
            <td class="py-3 px-space-md text-center text-outline font-label-md text-label-md">${num}</td>
            <td class="py-3 px-space-md">
              <div class="flex items-center gap-space-sm">
                <span class="px-2.5 py-1 rounded-md bg-primary-fixed text-on-primary-fixed font-headline-sm text-headline-sm font-semibold">${escapeHtml(k.nama)}</span>
                ${k.ruang ? `<span class="font-label-sm text-label-sm text-outline hidden xl:inline">${escapeHtml(k.ruang)}</span>` : ''}
              </div>
            </td>
            <td class="py-3 px-space-md">
              <span class="px-2 py-0.5 rounded-full bg-surface-container font-label-sm text-label-sm text-on-surface font-medium">Tingkat ${escapeHtml(k.tingkat)}</span>
            </td>
            <td class="py-3 px-space-md">
              <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-fixed text-on-primary-fixed-variant font-label-sm text-label-sm font-semibold">
                <span class="w-1.5 h-1.5 rounded-full bg-primary-container"></span>
                ${escapeHtml(k.jurusan_nama || k.jurusan_kode || '-')}
              </span>
            </td>
            <td class="py-3 px-space-md">
              <div class="flex items-center gap-space-sm">
                <div class="w-7 h-7 rounded-full bg-primary-fixed flex items-center justify-center font-label-sm text-on-primary-fixed font-bold">${escapeHtml(getInitials(waliName))}</div>
                <div class="flex flex-col">
                  <span class="font-label-lg text-label-lg leading-tight">${escapeHtml(waliName)}</span>
                  <span class="font-label-sm text-label-sm text-outline">${escapeHtml(waliSub)}</span>
                </div>
              </div>
            </td>
            <td class="py-3 px-space-md">
              <div class="flex flex-col gap-1 w-32">
                <div class="flex justify-between items-center font-label-md text-label-md">
                  <span class="font-semibold text-on-surface">${siswaCount}/${kapasitas}</span>
                  <span class="font-label-sm text-[10px] ${capColor}">${capLabel}</span>
                </div>
                <div class="w-full bg-surface-container rounded-full h-1.5 overflow-hidden">
                  <div class="bg-primary-container h-full rounded-full" style="width: ${pct}%"></div>
                </div>
              </div>
            </td>
            <td class="py-3 px-space-md">${statusBadge}</td>
            <td class="py-3 px-space-md">
              <div class="flex items-center justify-center gap-1">
                <button class="w-8 h-8 rounded-lg bg-surface-container-low hover:bg-primary-container hover:text-on-primary text-on-surface-variant flex items-center justify-center transition-colors" onclick="openDetailModal(${k.id})" title="Lihat Rincian" type="button">
                  <span class="material-symbols-outlined text-[18px]">visibility</span>
                </button>
                <button class="w-8 h-8 rounded-lg bg-surface-container-low hover:bg-secondary-container hover:text-on-secondary-container text-on-surface-variant flex items-center justify-center transition-colors" onclick="openEditModal(${k.id})" title="Ubah Kelas" type="button">
                  <span class="material-symbols-outlined text-[18px]">edit</span>
                </button>
                <button class="w-8 h-8 rounded-lg bg-surface-container-low hover:bg-error-container hover:text-on-error-container text-error flex items-center justify-center transition-colors" onclick="openDeleteModal(${k.id})" title="Hapus Kelas" type="button">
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

function updateKelasStats(stats) {
  const totalEl = document.getElementById('statTotalKelas');
  const aktifEl = document.getElementById('statAktifKelas');
  const avgEl = document.getElementById('statAvgKapasitas');
  if (totalEl) totalEl.textContent = String(stats.total || 0);
  if (aktifEl) aktifEl.textContent = `${stats.aktif || 0} Aktif`;
  if (avgEl) avgEl.textContent = String(stats.avgKapasitas || 0);
}

async function loadKelas() {
  try {
    const data = await window.SchoolPlanner.apiFetch('/api/admin/kelas');
    kelasList = data.kelas || [];
    jurusanOptions = data.options?.jurusans || [];
    guruOptions = data.options?.gurus || [];
    updateKelasStats(data.stats || { total: kelasList.length, aktif: 0, avgKapasitas: 0 });
    syncKelasDropdowns();
    renderKelasTable();
  } catch (err) {
    notify(err.message || 'Gagal memuat data kelas.', 'error', 'Gagal Memuat');
  }
}

function openCreateModal() {
  const form = document.getElementById('formCreateKelas');
  if (form) form.reset();
  const kap = document.getElementById('createKapasitas');
  if (kap) kap.value = '36';
  const statusChk = document.getElementById('createStatus');
  if (statusChk) statusChk.checked = true;
  syncKelasDropdowns();
  showModal('modal-create');
  document.getElementById('createNama')?.focus();
}

async function submitCreateKelas(event) {
  event.preventDefault();
  const nama = (document.getElementById('createNama')?.value || '').trim();
  const tingkat = document.getElementById('createTingkat')?.value || '';
  const jurusanSel = document.getElementById('createJurusan');
  const jurusanId = jurusanSel?.value ? Number(jurusanSel.value) : null;
  const selectedJurOpt = jurusanSel?.selectedOptions?.[0];
  const jurusanKode = selectedJurOpt?.getAttribute('data-kode') || '';
  const jurusanNama = selectedJurOpt?.getAttribute('data-nama') || '';
  const waliVal = document.getElementById('createWali')?.value || '';
  const waliGuruId = waliVal ? Number(waliVal) : null;
  const ruang = (document.getElementById('createRuang')?.value || '').trim();
  const kapasitas = Number(document.getElementById('createKapasitas')?.value || 36);
  const status = document.getElementById('createStatus')?.checked ? 'Aktif' : 'Nonaktif';

  if (!nama || !tingkat || !jurusanId) {
    notify('Nama kelas, tingkat, dan jurusan wajib diisi.', 'error', 'Validasi Gagal');
    return;
  }

  try {
    await window.SchoolPlanner.apiFetch('/api/admin/kelas', {
      method: 'POST',
      body: JSON.stringify({
        nama,
        tingkat,
        jurusan_id: jurusanId,
        jurusan_kode: jurusanKode,
        jurusan_nama: jurusanNama,
        wali_guru_id: waliGuruId,
        ruang,
        kapasitas,
        status,
      }),
    });
    closeAllModals();
    notify(`Rombongan belajar "${nama}" berhasil ditambahkan.`, 'success', 'Kelas Dibuat');
    currentPage = 1;
    await loadKelas();
  } catch (err) {
    notify(err.message || 'Gagal menambahkan data kelas.', 'error', 'Validasi Gagal');
  }
}

function openDetailModal(id) {
  const k = kelasList.find((item) => item.id === id);
  if (!k) return;

  document.getElementById('detail-modal-title').textContent = `Detail Rombongan Belajar - ${k.nama}`;
  document.getElementById('detail-tingkat').textContent = `Tingkat ${k.tingkat}`;
  document.getElementById('detail-jurusan').textContent = k.jurusan_nama || k.jurusan_kode || '-';
  document.getElementById('detail-siswa').textContent = `${Number(k.siswa_count || 0)} / ${Number(k.kapasitas || 36)} Siswa`;
  document.getElementById('detail-ruang').textContent = k.ruang || '-';
  document.getElementById('detail-wali').textContent = k.wali_nama || 'Belum ditentukan';
  const waliSubEl = document.getElementById('detail-wali-sub');
  if (waliSubEl) {
    waliSubEl.textContent = k.wali_nuptk
      ? `NUPTK: ${k.wali_nuptk}${k.wali_jabatan ? ` • ${k.wali_jabatan}` : ''}`
      : 'Wali kelas dapat diatur melalui menu Ubah Kelas';
  }

  const students = Array.isArray(k.students) ? k.students : [];
  const noteEl = document.getElementById('detail-siswa-count-note');
  if (noteEl) {
    noteEl.textContent = `Menampilkan ${students.length} dari ${Number(k.siswa_count || 0)} siswa`;
  }

  const tbody = document.getElementById('detailStudentList');
  if (tbody) {
    if (students.length === 0) {
      tbody.innerHTML =
        '<tr><td class="py-4 px-3 text-center text-outline" colspan="4">Belum ada siswa terdaftar di kelas ini.</td></tr>';
    } else {
      tbody.innerHTML = students
        .map(
          (s, idx) => `
            <tr>
              <td class="py-2 px-3 text-center font-bold text-outline">${String(idx + 1).padStart(2, '0')}</td>
              <td class="py-2 px-3">
                <div class="font-semibold text-on-surface">${escapeHtml(s.full_name)}</div>
                <div class="font-label-sm text-[11px] text-outline">NIS: ${escapeHtml(s.nis)}</div>
              </td>
              <td class="py-2 px-3 font-label-md text-label-md text-on-surface-variant">${escapeHtml(s.nisn)}</td>
              <td class="py-2 px-3 text-right">
                <span class="px-2 py-0.5 rounded-full ${s.status === 'Aktif' ? 'bg-on-tertiary-container/30 text-tertiary' : 'bg-error-container text-error'} font-label-sm text-[11px] font-semibold">${escapeHtml(s.status)}</span>
              </td>
            </tr>
          `
        )
        .join('');
    }
  }

  showModal('modal-detail');
}

function openEditModal(id) {
  const k = kelasList.find((item) => item.id === id);
  if (!k) return;

  syncKelasDropdowns();
  document.getElementById('editKelasId').value = String(k.id);
  document.getElementById('edit-input-nama').value = k.nama || '';
  document.getElementById('edit-select-tingkat').value = k.tingkat || 'X';

  const jurSel = document.getElementById('edit-select-jurusan');
  if (jurSel) {
    let targetJur = k.jurusan_id ? String(k.jurusan_id) : '';
    if (!targetJur && (k.jurusan_kode || k.jurusan_nama)) {
      const matched = jurusanOptions.find(
        (j) =>
          j.kode.toLowerCase() === (k.jurusan_kode || '').toLowerCase() ||
          j.nama.toLowerCase() === (k.jurusan_nama || '').toLowerCase()
      );
      if (matched) targetJur = String(matched.id);
    }
    jurSel.value = targetJur;
  }

  const waliSel = document.getElementById('edit-select-wali');
  if (waliSel) {
    let targetWali = k.wali_guru_id ? String(k.wali_guru_id) : '';
    if (!targetWali && k.wali_nama) {
      const matched = guruOptions.find((g) => g.full_name.toLowerCase() === k.wali_nama.toLowerCase());
      if (matched) targetWali = String(matched.id);
    }
    waliSel.value = targetWali;
  }

  document.getElementById('edit-input-ruang').value = k.ruang || '';
  document.getElementById('edit-input-kapasitas').value = String(k.kapasitas || 36);
  const statusSel = document.getElementById('edit-select-status');
  if (statusSel) statusSel.value = k.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';

  showModal('modal-edit');
}

async function submitEditKelas(event) {
  event.preventDefault();
  const id = Number(document.getElementById('editKelasId')?.value || 0);
  if (!id) return;

  const nama = (document.getElementById('edit-input-nama')?.value || '').trim();
  const tingkat = document.getElementById('edit-select-tingkat')?.value || '';
  const jurSel = document.getElementById('edit-select-jurusan');
  const jurusanId = jurSel?.value ? Number(jurSel.value) : null;
  const selectedJurOpt = jurSel?.selectedOptions?.[0];
  const jurusanKode = selectedJurOpt?.getAttribute('data-kode') || '';
  const jurusanNama = selectedJurOpt?.getAttribute('data-nama') || '';
  const waliVal = document.getElementById('edit-select-wali')?.value || '';
  const waliGuruId = waliVal ? Number(waliVal) : '';
  const ruang = (document.getElementById('edit-input-ruang')?.value || '').trim();
  const kapasitas = Number(document.getElementById('edit-input-kapasitas')?.value || 36);
  const status = document.getElementById('edit-select-status')?.value || 'Aktif';

  if (!nama || !tingkat || !jurusanId) {
    notify('Nama kelas, tingkat, dan jurusan wajib diisi.', 'error', 'Validasi Gagal');
    return;
  }

  try {
    await window.SchoolPlanner.apiFetch(`/api/admin/kelas/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        nama,
        tingkat,
        jurusan_id: jurusanId,
        jurusan_kode: jurusanKode,
        jurusan_nama: jurusanNama,
        wali_guru_id: waliGuruId,
        wali_nama: '',
        ruang,
        kapasitas,
        status,
      }),
    });
    closeAllModals();
    notify('Perubahan data kelas berhasil disimpan.', 'success', 'Berhasil Disimpan');
    await loadKelas();
  } catch (err) {
    notify(err.message || 'Gagal memperbarui data kelas.', 'error', 'Validasi Gagal');
  }
}

function openDeleteModal(id) {
  const k = kelasList.find((item) => item.id === id);
  if (!k) return;
  pendingDeleteKelasId = id;
  document.getElementById('delete-modal-subtitle').textContent = `Kelas: ${k.nama}`;
  document.getElementById('delete-modal-text').textContent =
    `Apakah Anda yakin ingin menghapus kelas ${k.nama}? Kelas yang masih memiliki siswa atau jadwal terkait tidak dapat dihapus sampai relasinya dipindahkan.`;
  showModal('modal-delete');
}

async function confirmDeleteAction() {
  if (!pendingDeleteKelasId) return;
  try {
    await window.SchoolPlanner.apiFetch(`/api/admin/kelas/${pendingDeleteKelasId}`, {
      method: 'DELETE',
    });
    pendingDeleteKelasId = null;
    closeAllModals();
    notify('Data kelas berhasil dihapus dari sistem.', 'success', 'Dihapus');
    await loadKelas();
  } catch (err) {
    closeAllModals();
    notify(err.message || 'Kelas tidak dapat dihapus karena masih memiliki siswa atau jadwal.', 'error', 'Penghapusan Ditolak');
  }
}

function filterKelasTable() {
  currentPage = 1;
  renderKelasTable();
}

function exportKelasCsv() {
  const filtered = getFilteredKelas();
  const rows = [['No', 'Nama Kelas', 'Tingkat', 'Jurusan', 'Wali Kelas', 'Ruang', 'Jumlah Siswa', 'Kapasitas', 'Status']];
  filtered.forEach((k, idx) => {
    rows.push([
      idx + 1,
      k.nama,
      k.tingkat,
      k.jurusan_nama || k.jurusan_kode || '',
      k.wali_nama || '',
      k.ruang || '',
      k.siswa_count || 0,
      k.kapasitas || 36,
      k.status,
    ]);
  });
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `data-kelas-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
  notify('Data kelas berhasil diekspor ke berkas CSV.', 'success', 'Ekspor Selesai');
}

document.addEventListener('DOMContentLoaded', () => {
  const backdrop = document.getElementById('modal-backdrop');
  if (backdrop) backdrop.addEventListener('click', closeAllModals);

  const btnOpenCreate = document.getElementById('btn-open-create-modal');
  if (btnOpenCreate) btnOpenCreate.addEventListener('click', openCreateModal);

  const searchInput = document.getElementById('search-input');
  if (searchInput) searchInput.addEventListener('input', filterKelasTable);

  if (window.SchoolPlanner && typeof window.SchoolPlanner.getAuthUser === 'function') {
    window.SchoolPlanner.getAuthUser().then((user) => {
      if (user) loadKelas();
    });
  } else {
    loadKelas();
  }
});

window.closeAllModals = closeAllModals;
window.openCreateModal = openCreateModal;
window.submitCreateKelas = submitCreateKelas;
window.openDetailModal = openDetailModal;
window.openEditModal = openEditModal;
window.submitEditKelas = submitEditKelas;
window.openDeleteModal = openDeleteModal;
window.confirmDeleteAction = confirmDeleteAction;
window.filterKelasTable = filterKelasTable;
window.goKelasPage = goKelasPage;
window.exportKelasCsv = exportKelasCsv;
