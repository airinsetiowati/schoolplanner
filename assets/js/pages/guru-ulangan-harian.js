/* Ulangan Harian Guru — terintegrasi penuh dengan API /api/guru/ulangans */
'use strict';

(function initUlanganPortal() {
  let ulanganList = [];
  let mapelOptions = [];
  let kelasOptions = [];
  let currentDeleteId = null;

  function escapeHtml(value) {
    if (window.SchoolPlanner && typeof window.SchoolPlanner.escapeHtml === 'function') {
      return window.SchoolPlanner.escapeHtml(value);
    }
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function apiFetch(url, options) {
    if (!window.SchoolPlanner || typeof window.SchoolPlanner.apiFetch !== 'function') {
      return Promise.reject(new Error('Layanan API belum siap. Muat ulang halaman.'));
    }
    return window.SchoolPlanner.apiFetch(url, options);
  }

  function notify(message, type, title) {
    if (window.SchoolPlanner && typeof window.SchoolPlanner.toast === 'function') {
      window.SchoolPlanner.toast(message, { type: type || 'info', title: title || undefined });
    } else {
      alert(message);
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

  const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  function formatTanggal(value) {
    const str = String(value || '').trim();
    const m = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return str || '-';
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return `${String(d.getDate()).padStart(2, '0')} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
  }

  function formatWaktu(u) {
    return `${formatTanggal(u.tanggal)} • ${u.jam_mulai || '-'} - ${u.jam_selesai || '-'} WIB`;
  }

  function statusBadge(status) {
    const s = String(status || 'Terjadwal');
    if (s === 'Selesai') {
      return '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-outline"></span> Selesai</span>';
    }
    if (s === 'Berlangsung' || s === 'Sedang Berlangsung') {
      return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-sm text-label-sm font-bold"><span class="w-2 h-2 rounded-full bg-tertiary"></span> Sedang Berlangsung</span>';
    }
    return '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-primary"></span> Terjadwal</span>';
  }

  function syncOptions() {
    const filterMapel = document.getElementById('filterMapel');
    if (filterMapel) {
      const prev = filterMapel.value;
      const names = Array.from(
        new Set([...mapelOptions.map((m) => m.nama), ...ulanganList.map((u) => u.mapel_nama)].filter(Boolean))
      ).sort((a, b) => a.localeCompare(b, 'id'));
      filterMapel.innerHTML =
        '<option value="all">Semua Mata Pelajaran</option>' +
        names.map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
      if (prev && Array.from(filterMapel.options).some((o) => o.value === prev)) filterMapel.value = prev;
    }

    const filterKelas = document.getElementById('filterKelas');
    if (filterKelas) {
      const prev = filterKelas.value;
      const names = Array.from(
        new Set([...kelasOptions.map((k) => k.nama), ...ulanganList.map((u) => u.kelas_nama)].filter(Boolean))
      ).sort((a, b) => a.localeCompare(b, 'id'));
      filterKelas.innerHTML =
        '<option value="all">Semua Kelas</option>' +
        names.map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
      if (prev && Array.from(filterKelas.options).some((o) => o.value === prev)) filterKelas.value = prev;
    }

    ['addMapel', 'editMapel'].forEach((id) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      const prev = sel.value;
      const empty = mapelOptions.length ? 'Pilih Mata Pelajaran' : 'Belum ada mata pelajaran dari Admin';
      sel.innerHTML =
        `<option value="">${empty}</option>` +
        mapelOptions
          .map((m) => `<option value="${m.id}">${escapeHtml(m.kode ? `${m.kode} — ${m.nama}` : m.nama)}</option>`)
          .join('');
      if (prev && Array.from(sel.options).some((o) => o.value === prev)) sel.value = prev;
    });

    ['addKelas', 'editKelas'].forEach((id) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      const prev = sel.value;
      const empty = kelasOptions.length ? 'Pilih Kelas' : 'Belum ada data kelas dari Admin';
      sel.innerHTML =
        `<option value="">${empty}</option>` +
        kelasOptions
          .map((k) => `<option value="${escapeHtml(k.nama)}">${escapeHtml(k.nama)}</option>`)
          .join('');
      if (prev && Array.from(sel.options).some((o) => o.value === prev)) sel.value = prev;
    });
  }

  function updateStats(stats) {
    const data = stats || {};
    const total = document.getElementById('guruUlanganStatTotal');
    const terjadwal = document.getElementById('guruUlanganStatTerjadwal');
    const selesai = document.getElementById('guruUlanganStatSelesai');
    if (total) total.textContent = String(data.total || 0);
    if (terjadwal) terjadwal.textContent = String(data.terjadwal || 0);
    if (selesai) selesai.textContent = String(data.selesai || 0);
  }

  function getFiltered() {
    const q = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
    const mapel = document.getElementById('filterMapel')?.value || 'all';
    const kelas = document.getElementById('filterKelas')?.value || 'all';
    const status = document.getElementById('filterStatus')?.value || 'all';
    return ulanganList.filter((u) => {
      const matchSearch =
        !q ||
        (u.nama || '').toLowerCase().includes(q) ||
        (u.mapel_nama || '').toLowerCase().includes(q) ||
        (u.kelas_nama || '').toLowerCase().includes(q) ||
        (u.deskripsi || '').toLowerCase().includes(q);
      const matchMapel = mapel === 'all' || u.mapel_nama === mapel;
      const matchKelas = kelas === 'all' || u.kelas_nama === kelas;
      let matchStatus = true;
      if (status !== 'all') {
        matchStatus = status === 'Sedang Berlangsung'
          ? u.status === 'Berlangsung' || u.status === 'Sedang Berlangsung'
          : u.status === status;
      }
      return matchSearch && matchMapel && matchKelas && matchStatus;
    });
  }

  function renderTable() {
    const tbody = document.getElementById('examTableBody');
    if (!tbody) return;
    const filtered = getFiltered();

    if (filtered.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" class="py-12 px-6 text-center text-on-surface-variant">
            <span class="material-symbols-outlined text-[40px] text-outline">quiz</span>
            <p class="font-label-lg text-label-lg text-on-surface font-semibold mt-2">${
              ulanganList.length === 0 ? 'Belum ada informasi ujian yang tersedia.' : 'Tidak ada ulangan yang sesuai filter.'
            }</p>
            <p class="font-body-sm text-body-sm text-outline mt-1">${
              ulanganList.length === 0
                ? 'Klik Tambah Ulangan untuk menjadwalkan ulangan harian.'
                : 'Ubah kata kunci atau pilihan filter.'
            }</p>
          </td>
        </tr>`;
    } else {
      tbody.innerHTML = filtered
        .map((u, idx) => {
          const nomor = String(idx + 1).padStart(2, '0');
          return `
            <tr class="hover:bg-surface-container-low/60 transition-colors" data-id="${u.id}">
              <td class="py-space-md px-space-md text-center font-label-sm text-label-sm text-on-surface-variant font-semibold">${nomor}</td>
              <td class="py-space-md px-space-md">
                <div class="font-label-lg text-label-lg font-semibold text-on-surface">${escapeHtml(u.nama || '-')}</div>
                <div class="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1 mt-0.5">
                  <span class="material-symbols-outlined text-[14px] text-primary">topic</span>
                  ${escapeHtml(u.deskripsi || 'Tidak ada kisi-kisi tambahan.')}
                </div>
              </td>
              <td class="py-space-md px-space-md">
                <div class="font-label-md text-label-md text-on-surface">${escapeHtml(u.mapel_nama || '-')}</div>
                <span class="inline-block px-1.5 py-0.5 mt-1 rounded bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm">${escapeHtml(u.mapel_kode || '-')}</span>
              </td>
              <td class="py-space-md px-space-md">
                <span class="inline-flex items-center px-2 py-0.5 rounded-full font-label-sm text-label-sm font-semibold bg-surface-container-high text-on-surface">${escapeHtml(u.kelas_nama || '-')}</span>
              </td>
              <td class="py-space-md px-space-md">
                <div class="flex items-center gap-1.5 font-label-md text-label-md">
                  <span class="material-symbols-outlined text-[16px] text-primary">calendar_today</span>
                  <span>${escapeHtml(formatTanggal(u.tanggal))}</span>
                </div>
              </td>
              <td class="py-space-md px-space-md">
                <div class="font-body-sm text-body-sm font-medium">${escapeHtml(u.jam_mulai || '-')} - ${escapeHtml(u.jam_selesai || '-')} WIB</div>
                <div class="font-label-sm text-label-sm text-outline">${escapeHtml(u.ruang || 'Ruang belum ditentukan')}</div>
              </td>
              <td class="py-space-md px-space-md text-center">${statusBadge(u.status)}</td>
              <td class="py-space-md px-space-md text-right">
                <div class="inline-flex items-center gap-1">
                  <button class="w-8 h-8 rounded-lg bg-surface-container-low hover:bg-surface-container-high text-on-surface-variant hover:text-primary flex items-center justify-center transition-colors" data-action="detail" data-id="${u.id}" title="Lihat Detail" type="button">
                    <span class="material-symbols-outlined text-[18px]">visibility</span>
                  </button>
                  <button class="w-8 h-8 rounded-lg bg-surface-container-low hover:bg-surface-container-high text-on-surface-variant hover:text-secondary flex items-center justify-center transition-colors" data-action="edit" data-id="${u.id}" title="Edit Ulangan" type="button">
                    <span class="material-symbols-outlined text-[18px]">edit</span>
                  </button>
                  <button class="w-8 h-8 rounded-lg bg-surface-container-low hover:bg-error-container text-on-surface-variant hover:text-error flex items-center justify-center transition-colors" data-action="delete" data-id="${u.id}" title="Hapus Ulangan" type="button">
                    <span class="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              </td>
            </tr>`;
        })
        .join('');
    }

    const summary = document.getElementById('ulanganTableSummary');
    if (summary) {
      summary.innerHTML = `Menampilkan <strong class="text-on-surface font-semibold">${filtered.length}</strong> dari <strong class="text-on-surface font-semibold">${ulanganList.length}</strong> ulangan terdaftar`;
    }
  }

  async function loadUlangan() {
    try {
      const data = await apiFetch('/api/guru/ulangans');
      ulanganList = data.ulangans || [];
      mapelOptions = data.options?.mapels || [];
      kelasOptions = data.options?.kelas || [];
      syncOptions();
      updateStats(data.stats || {});
      renderTable();
    } catch (err) {
      notify(err.message || 'Gagal memuat daftar ulangan.', 'error', 'Gagal Memuat');
    }
  }

  function openDetail(id) {
    const u = ulanganList.find((x) => Number(x.id) === Number(id));
    if (!u) return;
    document.getElementById('detNama').textContent = u.nama || '-';
    document.getElementById('detMapel').textContent = u.mapel_nama
      ? `${u.mapel_nama}${u.mapel_kode ? ` (${u.mapel_kode})` : ''}`
      : '-';
    document.getElementById('detKelas').textContent = u.kelas_nama || '-';
    document.getElementById('detWaktu').textContent = formatWaktu(u);
    document.getElementById('detInfo').textContent = u.deskripsi || 'Tidak ada kisi-kisi atau petunjuk tambahan.';
    openModal('modalDetail');
  }

  function openEdit(id) {
    const u = ulanganList.find((x) => Number(x.id) === Number(id));
    if (!u) return;
    syncOptions();
    document.getElementById('editUlanganId').value = u.id;
    document.getElementById('editNama').value = u.nama || '';
    document.getElementById('editMapel').value = u.mapel_id ? String(u.mapel_id) : '';
    document.getElementById('editKelas').value = u.kelas_nama || '';
    document.getElementById('editTanggal').value = String(u.tanggal || '').slice(0, 10);
    document.getElementById('editMulai').value = String(u.jam_mulai || '').slice(0, 5);
    document.getElementById('editSelesai').value = String(u.jam_selesai || '').slice(0, 5);
    document.getElementById('editDeskripsi').value = u.deskripsi || '';
    const status = document.getElementById('editStatus');
    if (status) status.value = u.status === 'Berlangsung' ? 'Sedang Berlangsung' : u.status || 'Terjadwal';
    openModal('modalEdit');
  }

  function openDelete(id) {
    const u = ulanganList.find((x) => Number(x.id) === Number(id));
    if (!u) return;
    currentDeleteId = u.id;
    const target = document.getElementById('hapusNamaTarget');
    if (target) target.textContent = `"${u.nama}"`;
    openModal('modalHapus');
  }

  async function confirmDelete() {
    if (!currentDeleteId) return;
    const id = currentDeleteId;
    const btn = document.getElementById('btnConfirmDeleteUlangan');
    if (btn) btn.disabled = true;
    try {
      await apiFetch(`/api/guru/ulangans/${id}`, { method: 'DELETE' });
      currentDeleteId = null;
      closeModal('modalHapus');
      notify('Data ulangan berhasil dihapus dari database.', 'success', 'Ulangan Dihapus');
      await loadUlangan();
    } catch (err) {
      notify(err.message || 'Gagal menghapus ulangan.', 'error', 'Gagal Menghapus');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async function handleTambah(e) {
    e.preventDefault();
    const payload = {
      nama: (document.getElementById('addNama')?.value || '').trim(),
      mapel_id: document.getElementById('addMapel')?.value ? Number(document.getElementById('addMapel').value) : null,
      kelas_nama: (document.getElementById('addKelas')?.value || '').trim(),
      tanggal: (document.getElementById('addTanggal')?.value || '').trim(),
      jam_mulai: (document.getElementById('addMulai')?.value || '').trim(),
      jam_selesai: (document.getElementById('addSelesai')?.value || '').trim(),
      deskripsi: (document.getElementById('addDeskripsi')?.value || '').trim(),
      status: document.getElementById('addStatus')?.value || 'Terjadwal',
    };
    if (!payload.nama || !payload.mapel_id || !payload.kelas_nama || !payload.tanggal || !payload.jam_mulai || !payload.jam_selesai) {
      notify('Nama ulangan, mata pelajaran, kelas, tanggal, dan jam wajib diisi.', 'error', 'Validasi Gagal');
      return;
    }
    try {
      await apiFetch('/api/guru/ulangans', { method: 'POST', body: JSON.stringify(payload) });
      closeModal('modalTambah');
      document.getElementById('formTambahUlangan')?.reset();
      notify('Ulangan baru berhasil dijadwalkan.', 'success', 'Ulangan Ditambahkan');
      await loadUlangan();
    } catch (err) {
      notify(err.message || 'Gagal menambahkan ulangan.', 'error', 'Gagal Menyimpan');
    }
  }

  async function handleEdit(e) {
    e.preventDefault();
    const id = Number(document.getElementById('editUlanganId')?.value || 0);
    if (!id) return;
    const payload = {
      nama: (document.getElementById('editNama')?.value || '').trim(),
      mapel_id: document.getElementById('editMapel')?.value ? Number(document.getElementById('editMapel').value) : null,
      kelas_nama: (document.getElementById('editKelas')?.value || '').trim(),
      tanggal: (document.getElementById('editTanggal')?.value || '').trim(),
      jam_mulai: (document.getElementById('editMulai')?.value || '').trim(),
      jam_selesai: (document.getElementById('editSelesai')?.value || '').trim(),
      deskripsi: (document.getElementById('editDeskripsi')?.value || '').trim(),
      status: document.getElementById('editStatus')?.value || 'Terjadwal',
    };
    if (!payload.nama || !payload.mapel_id || !payload.kelas_nama || !payload.tanggal || !payload.jam_mulai || !payload.jam_selesai) {
      notify('Nama ulangan, mata pelajaran, kelas, tanggal, dan jam wajib diisi.', 'error', 'Validasi Gagal');
      return;
    }
    try {
      await apiFetch(`/api/guru/ulangans/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      closeModal('modalEdit');
      notify('Perubahan ulangan berhasil disimpan.', 'success', 'Ulangan Diperbarui');
      await loadUlangan();
    } catch (err) {
      notify(err.message || 'Gagal memperbarui ulangan.', 'error', 'Gagal Menyimpan');
    }
  }

  function resetFilters() {
    const mapel = document.getElementById('filterMapel');
    const kelas = document.getElementById('filterKelas');
    const status = document.getElementById('filterStatus');
    const search = document.getElementById('searchInput');
    if (mapel) mapel.value = 'all';
    if (kelas) kelas.value = 'all';
    if (status) status.value = 'all';
    if (search) search.value = '';
    renderTable();
  }

  function bindEvents() {
    const modalTambah = document.getElementById('modalTambah');
    const modalDetail = document.getElementById('modalDetail');
    const modalEdit = document.getElementById('modalEdit');
    const modalHapus = document.getElementById('modalHapus');
    if (!modalTambah || !modalDetail || !modalEdit || !modalHapus) return;

    document.getElementById('btnOpenTambahUlangan')?.addEventListener('click', () => {
      syncOptions();
      document.getElementById('formTambahUlangan')?.reset();
      const tanggal = document.getElementById('addTanggal');
      if (tanggal && !tanggal.value) tanggal.value = new Date().toISOString().slice(0, 10);
      openModal('modalTambah');
    });

    document.querySelectorAll('.closeModalTambah').forEach((btn) =>
      btn.addEventListener('click', () => closeModal('modalTambah'))
    );
    document.querySelectorAll('.closeModalDetail').forEach((btn) =>
      btn.addEventListener('click', () => closeModal('modalDetail'))
    );
    document.querySelectorAll('.closeModalEdit').forEach((btn) =>
      btn.addEventListener('click', () => closeModal('modalEdit'))
    );
    document.querySelectorAll('.closeModalHapus').forEach((btn) =>
      btn.addEventListener('click', () => {
        closeModal('modalHapus');
        currentDeleteId = null;
      })
    );

    document.getElementById('formTambahUlangan')?.addEventListener('submit', handleTambah);
    document.getElementById('formEditUlangan')?.addEventListener('submit', handleEdit);
    document.getElementById('btnConfirmDeleteUlangan')?.addEventListener('click', confirmDelete);
    document.getElementById('btnResetFilter')?.addEventListener('click', resetFilters);

    const tbody = document.getElementById('examTableBody');
    tbody?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const id = btn.getAttribute('data-id');
      const action = btn.getAttribute('data-action');
      if (action === 'detail') openDetail(id);
      else if (action === 'edit') openEdit(id);
      else if (action === 'delete') openDelete(id);
    });

    ['searchInput', 'filterMapel', 'filterKelas', 'filterStatus'].forEach((id) => {
      document.getElementById(id)?.addEventListener(id === 'searchInput' ? 'input' : 'change', renderTable);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!document.getElementById('examTableBody')) return;
    bindEvents();
    loadUlangan();
  });
})();
