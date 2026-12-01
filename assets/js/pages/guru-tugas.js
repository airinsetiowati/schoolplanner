/* Tugas Guru — terintegrasi penuh dengan API /api/guru/tugas */
'use strict';

(function initTugasPortal() {
  let tugasList = [];
  let mapelOptions = [];
  let kelasOptions = [];
  let currentRowToDelete = null;
  let activeDetailId = null;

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

  function formatDeadline(value) {
    const str = String(value || '').trim();
    if (!str) return '-';
    return str.replace('T', ' ').replace(/:00$/, '').replace(/(\d{4})-(\d{2})-(\d{2})/, '$3/$2/$1') + ' WIB';
  }

  function statusBadge(status) {
    if (status === 'Selesai') {
      return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-highest text-on-surface-variant font-label-sm text-label-sm"><span class="w-1.5 h-1.5 rounded-full bg-outline"></span>Selesai</span>';
    }
    if (status === 'Mendekati Deadline') {
      return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant font-label-sm text-label-sm"><span class="w-1.5 h-1.5 rounded-full bg-secondary"></span>Mendekati Deadline</span>';
    }
    if (status === 'Draft') {
      return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container text-on-surface-variant font-label-sm text-label-sm"><span class="w-1.5 h-1.5 rounded-full bg-outline"></span>Draft</span>';
    }
    return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-high text-primary font-label-sm text-label-sm"><span class="w-1.5 h-1.5 rounded-full bg-primary"></span>Aktif</span>';
  }

  function syncOptions() {
    const filterMapel = document.getElementById('filterMapel');
    if (filterMapel) {
      const prev = filterMapel.value;
      const names = Array.from(
        new Set([...mapelOptions.map((m) => m.nama), ...tugasList.map((t) => t.mapel_nama)].filter(Boolean))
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
        new Set([...kelasOptions.map((k) => k.nama), ...tugasList.map((t) => t.kelas_nama)].filter(Boolean))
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
    const total = document.getElementById('guruTugasStatTotal');
    const berlangsung = document.getElementById('guruTugasStatBerlangsung');
    const selesai = document.getElementById('guruTugasStatSelesai');
    const data = stats || {};
    if (total) total.textContent = `${data.total || 0} Tugas`;
    if (berlangsung) berlangsung.textContent = `${data.berlangsung || 0} Tugas`;
    if (selesai) selesai.textContent = `${data.selesai || 0} Tugas`;
  }

  function getFilteredTugas() {
    const q = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
    const mapel = document.getElementById('filterMapel')?.value || 'all';
    const kelas = document.getElementById('filterKelas')?.value || 'all';
    const status = document.getElementById('filterStatus')?.value || 'all';
    return tugasList.filter((t) => {
      const matchSearch =
        !q ||
        (t.judul || '').toLowerCase().includes(q) ||
        (t.mapel_nama || '').toLowerCase().includes(q) ||
        (t.kelas_nama || '').toLowerCase().includes(q);
      const matchMapel = mapel === 'all' || t.mapel_nama === mapel;
      const matchKelas = kelas === 'all' || t.kelas_nama === kelas;
      const matchStatus = status === 'all' || t.status === status;
      return matchSearch && matchMapel && matchKelas && matchStatus;
    });
  }

  function renderTugas() {
    const tbody = document.getElementById('tugasTableBody');
    if (!tbody) return;
    const filtered = getFilteredTugas();

    if (filtered.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" class="py-12 px-6 text-center text-on-surface-variant">
            <span class="material-symbols-outlined text-[40px] text-outline">assignment</span>
            <p class="font-label-lg text-label-lg text-on-surface font-semibold mt-2">${
              tugasList.length === 0 ? 'Belum ada tugas yang dibuat.' : 'Tidak ada tugas yang sesuai filter.'
            }</p>
            <p class="font-body-sm text-body-sm text-outline mt-1">${
              tugasList.length === 0
                ? 'Klik + Berikan Tugas untuk membuat tugas baru.'
                : 'Ubah kata kunci atau pilihan filter.'
            }</p>
          </td>
        </tr>`;
    } else {
      tbody.innerHTML = filtered
        .map((t, idx) => {
          const nomor = String(idx + 1).padStart(2, '0');
          return `
            <tr class="hover:bg-surface-container-low/60 transition-colors" data-id="${t.id}">
              <td class="py-space-md px-space-md text-center text-outline font-label-md">${nomor}</td>
              <td class="py-space-md px-space-lg">
                <div class="flex flex-col min-w-0">
                  <span class="font-headline-sm text-headline-sm text-on-surface">${escapeHtml(t.judul)}</span>
                  <span class="font-body-sm text-body-sm text-on-surface-variant truncate max-w-sm">${escapeHtml(
                    t.deskripsi || '-'
                  )}</span>
                </div>
              </td>
              <td class="py-space-md px-space-md">
                <div class="inline-flex flex-col">
                  <span class="font-label-lg text-label-lg text-on-surface">${escapeHtml(t.mapel_nama || '-')}</span>
                  <span class="font-label-sm text-label-sm text-outline">${escapeHtml(t.mapel_kode || '-')}</span>
                </div>
              </td>
              <td class="py-space-md px-space-md">
                <span class="px-space-sm py-0.5 rounded bg-surface-container font-label-md text-label-md text-on-surface">${escapeHtml(
                  t.kelas_nama || '-'
                )}</span>
              </td>
              <td class="py-space-md px-space-md">
                <div class="flex items-center gap-space-xs text-on-surface-variant font-body-sm text-body-sm">
                  <span class="material-symbols-outlined text-[16px] text-outline">event</span>
                  <span>${escapeHtml(formatDeadline(t.deadline))}</span>
                </div>
              </td>
              <td class="py-space-md px-space-md text-center">
                <span class="font-label-md text-label-md text-on-surface">${Number(t.total_siswa || 0)} Siswa</span>
              </td>
              <td class="py-space-md px-space-md">${statusBadge(t.status)}</td>
              <td class="py-space-md px-space-lg text-right">
                <div class="inline-flex items-center gap-space-xs">
                  <button class="btnLihat p-1.5 rounded-lg text-primary hover:bg-surface-container transition-colors" data-action="detail" data-id="${
                    t.id
                  }" title="Lihat Status Siswa" type="button">
                    <span class="material-symbols-outlined text-[19px]">visibility</span>
                  </button>
                  <button class="btnEdit p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors" data-action="edit" data-id="${
                    t.id
                  }" title="Edit Tugas" type="button">
                    <span class="material-symbols-outlined text-[19px]">edit</span>
                  </button>
                  <button class="btnHapus p-1.5 rounded-lg text-error hover:bg-error-container/40 transition-colors" data-action="delete" data-id="${
                    t.id
                  }" title="Hapus Tugas" type="button">
                    <span class="material-symbols-outlined text-[19px]">delete</span>
                  </button>
                </div>
              </td>
            </tr>`;
        })
        .join('');
    }

    const summary = document.getElementById('tugasTableSummary');
    if (summary) {
      summary.textContent = `Menampilkan ${filtered.length} dari ${tugasList.length} tugas tersimpan`;
    }
  }

  async function loadTugas() {
    try {
      const data = await apiFetch('/api/guru/tugas');
      tugasList = data.tugas || [];
      mapelOptions = data.options?.mapels || [];
      kelasOptions = data.options?.kelas || [];
      syncOptions();
      updateStats(data.stats || {});
      renderTugas();
    } catch (err) {
      notify(err.message || 'Gagal memuat daftar tugas.', 'error', 'Gagal Memuat');
    }
  }

  async function openDetail(id) {
    const task = tugasList.find((t) => Number(t.id) === Number(id));
    if (!task) return;
    activeDetailId = task.id;

    document.getElementById('detailNamaTugas').textContent = task.judul || '-';
    document.getElementById('detailMapel').textContent = task.mapel_nama || '-';
    document.getElementById('detailKelas').textContent = task.kelas_nama || '-';
    document.getElementById('detailDeadline').textContent = formatDeadline(task.deadline);
    document.getElementById('detailTotalSiswa').textContent = Number(task.total_siswa || 0);
    document.getElementById('detailStatTuntas').textContent = Number(task.total_tuntas || 0);
    document.getElementById('detailStatBelum').textContent = Math.max(
      0,
      Number(task.total_siswa || 0) - Number(task.total_tuntas || 0)
    );

    const list = document.getElementById('studentDetailList');
    if (list) {
      list.innerHTML =
        '<tr><td colspan="6" class="py-8 text-center text-outline font-body-sm text-body-sm">Memuat data siswa...</td></tr>';
    }
    openModal('modalDetailTugas');

    try {
      const data = await apiFetch(`/api/guru/tugas/${task.id}/submissions`);
      const students = data.students || [];
      if (list) {
        list.innerHTML = students.length
          ? students
              .map((s, idx) => {
                const tuntas = s.status === 'Tuntas';
                return `
                  <tr class="student-row hover:bg-surface-container-low/50 transition-colors">
                    <td class="py-space-sm px-space-sm text-center text-outline font-label-sm">${String(idx + 1).padStart(
                      2,
                      '0'
                    )}</td>
                    <td class="py-space-sm px-space-md font-label-lg text-label-lg student-name">${escapeHtml(
                      s.full_name
                    )}</td>
                    <td class="py-space-sm px-space-md font-body-sm text-body-sm text-on-surface-variant student-nisn">${escapeHtml(
                      s.nisn || '-'
                    )}</td>
                    <td class="py-space-sm px-space-md font-body-sm text-body-sm text-outline">-</td>
                    <td class="py-space-sm px-space-md status-cell">
                      <span class="status-badge inline-flex items-center gap-1.5 px-space-md py-1 rounded-full ${
                        tuntas
                          ? 'bg-tertiary-fixed text-on-tertiary-fixed-variant'
                          : 'bg-secondary-fixed text-on-secondary-fixed-variant'
                      } font-label-sm text-label-sm font-semibold cursor-pointer">
                        <span class="w-1.5 h-1.5 rounded-full ${tuntas ? 'bg-tertiary' : 'bg-secondary'}"></span>
                        <span>${tuntas ? 'Tuntas' : 'Belum Tuntas'}</span>
                      </span>
                    </td>
                    <td class="py-space-sm px-space-md text-right">
                      <button class="btnToggleStatus px-space-sm py-1 rounded-md bg-surface-container hover:bg-surface-container-high text-on-surface font-label-sm text-label-sm transition-colors" data-siswa-id="${
                        s.siswa_id
                      }" data-status="${tuntas ? 'Tuntas' : 'Belum Tuntas'}" type="button">Ubah Status</button>
                    </td>
                  </tr>`;
              })
              .join('')
          : '<tr><td colspan="6" class="py-8 text-center text-outline font-body-sm text-body-sm">Belum ada siswa aktif pada kelas ini.</td></tr>';
      }
      document.getElementById('detailTotalSiswa').textContent = students.length;
      document.getElementById('detailStatTuntas').textContent = students.filter((s) => s.status === 'Tuntas').length;
      document.getElementById('detailStatBelum').textContent = students.filter((s) => s.status !== 'Tuntas').length;
    } catch (err) {
      if (list) {
        list.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-error font-body-sm text-body-sm">${escapeHtml(
          err.message || 'Gagal memuat siswa.'
        )}</td></tr>`;
      }
    }
  }

  function openEdit(id) {
    const task = tugasList.find((t) => Number(t.id) === Number(id));
    if (!task) return;
    syncOptions();
    document.getElementById('editTaskId').value = task.id;
    document.getElementById('editJudul').value = task.judul || '';
    document.getElementById('editDeskripsi').value = task.deskripsi || '';
    document.getElementById('editMapel').value = task.mapel_id ? String(task.mapel_id) : '';
    document.getElementById('editKelas').value = task.kelas_nama || '';
    document.getElementById('editDeadline').value = String(task.deadline || '').slice(0, 16);
    document.getElementById('editStatus').value = task.status || 'Aktif';
    openModal('modalEditTugas');
  }

  function openDelete(id) {
    const task = tugasList.find((t) => Number(t.id) === Number(id));
    if (!task) return;
    currentRowToDelete = task.id;
    const nameEl = document.getElementById('hapusTugasNama');
    if (nameEl) nameEl.textContent = `"${task.judul}"`;
    openModal('modalHapusTugas');
  }

  async function confirmDelete() {
    if (!currentRowToDelete) return;
    const id = currentRowToDelete;
    const btn = document.getElementById('btnConfirmDelete');
    if (btn) btn.disabled = true;
    try {
      await apiFetch(`/api/guru/tugas/${id}`, { method: 'DELETE' });
      currentRowToDelete = null;
      closeModal('modalHapusTugas');
      notify('Data tugas berhasil dihapus dari database.', 'success', 'Tugas Dihapus');
      await loadTugas();
    } catch (err) {
      notify(err.message || 'Gagal menghapus tugas.', 'error', 'Gagal Menghapus');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async function handleTambah(e) {
    e.preventDefault();
    const payload = {
      judul: (document.getElementById('addJudul')?.value || '').trim(),
      mapel_id: document.getElementById('addMapel')?.value
        ? Number(document.getElementById('addMapel').value)
        : null,
      kelas_nama: (document.getElementById('addKelas')?.value || '').trim(),
      deskripsi: (document.getElementById('addDeskripsi')?.value || '').trim(),
      deadline: (document.getElementById('addDeadline')?.value || '').trim(),
      status: document.getElementById('addStatus')?.value || 'Aktif',
    };
    if (!payload.judul || !payload.mapel_id || !payload.kelas_nama || !payload.deadline) {
      notify('Judul tugas, mata pelajaran, kelas, dan deadline wajib diisi.', 'error', 'Validasi Gagal');
      return;
    }
    try {
      await apiFetch('/api/guru/tugas', { method: 'POST', body: JSON.stringify(payload) });
      closeModal('modalTambahTugas');
      document.getElementById('formTambahTugas')?.reset();
      notify('Tugas baru berhasil disimpan dan akan tampil pada siswa.', 'success', 'Tugas Ditambahkan');
      await loadTugas();
    } catch (err) {
      notify(err.message || 'Gagal menambahkan tugas.', 'error', 'Gagal Menyimpan');
    }
  }

  async function handleEdit(e) {
    e.preventDefault();
    const id = Number(document.getElementById('editTaskId')?.value || 0);
    if (!id) return;
    const payload = {
      judul: (document.getElementById('editJudul')?.value || '').trim(),
      mapel_id: document.getElementById('editMapel')?.value
        ? Number(document.getElementById('editMapel').value)
        : null,
      kelas_nama: (document.getElementById('editKelas')?.value || '').trim(),
      deskripsi: (document.getElementById('editDeskripsi')?.value || '').trim(),
      deadline: (document.getElementById('editDeadline')?.value || '').trim(),
      status: document.getElementById('editStatus')?.value || 'Aktif',
    };
    if (!payload.judul || !payload.mapel_id || !payload.kelas_nama || !payload.deadline) {
      notify('Judul tugas, mata pelajaran, kelas, dan deadline wajib diisi.', 'error', 'Validasi Gagal');
      return;
    }
    try {
      await apiFetch(`/api/guru/tugas/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      closeModal('modalEditTugas');
      notify('Perubahan tugas berhasil disimpan.', 'success', 'Tugas Diperbarui');
      await loadTugas();
    } catch (err) {
      notify(err.message || 'Gagal memperbarui tugas.', 'error', 'Gagal Menyimpan');
    }
  }

  async function toggleStudentStatus(siswaId, currentStatus) {
    if (!activeDetailId) return;
    const nextStatus = currentStatus === 'Tuntas' ? 'Belum Tuntas' : 'Tuntas';
    try {
      await apiFetch(`/api/guru/tugas/${activeDetailId}/submissions/${siswaId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      notify(`Status ketuntasan siswa diubah menjadi ${nextStatus}.`, 'success', 'Status Diperbarui');
      await openDetail(activeDetailId);
      await loadTugas();
    } catch (err) {
      notify(err.message || 'Gagal memperbarui status siswa.', 'error', 'Gagal');
    }
  }

  function bindEvents() {
    const modalTambah = document.getElementById('modalTambahTugas');
    const modalDetail = document.getElementById('modalDetailTugas');
    const modalEdit = document.getElementById('modalEditTugas');
    const modalHapus = document.getElementById('modalHapusTugas');
    if (!modalTambah || !modalDetail || !modalEdit || !modalHapus) return;

    document.getElementById('btnOpenTambahTugas')?.addEventListener('click', () => {
      syncOptions();
      document.getElementById('formTambahTugas')?.reset();
      const deadline = document.getElementById('addDeadline');
      if (deadline && !deadline.value) {
        const now = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        const pad = (n) => String(n).padStart(2, '0');
        deadline.value = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T23:59`;
      }
      openModal('modalTambahTugas');
    });

    document.querySelectorAll('.closeModalTambah').forEach((btn) =>
      btn.addEventListener('click', () => closeModal('modalTambahTugas'))
    );
    document.querySelectorAll('.closeModalDetail').forEach((btn) =>
      btn.addEventListener('click', () => closeModal('modalDetailTugas'))
    );
    document.querySelectorAll('.closeModalEdit').forEach((btn) =>
      btn.addEventListener('click', () => closeModal('modalEditTugas'))
    );
    document.querySelectorAll('.closeModalHapus').forEach((btn) =>
      btn.addEventListener('click', () => {
        closeModal('modalHapusTugas');
        currentRowToDelete = null;
      })
    );

    document.getElementById('formTambahTugas')?.addEventListener('submit', handleTambah);
    document.getElementById('formEditTugas')?.addEventListener('submit', handleEdit);
    document.getElementById('btnConfirmDelete')?.addEventListener('click', confirmDelete);

    const tbody = document.getElementById('tugasTableBody');
    tbody?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const id = btn.getAttribute('data-id');
      const action = btn.getAttribute('data-action');
      if (action === 'detail') openDetail(id);
      else if (action === 'edit') openEdit(id);
      else if (action === 'delete') openDelete(id);
    });

    document.getElementById('studentDetailList')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.btnToggleStatus');
      if (!btn) return;
      toggleStudentStatus(btn.getAttribute('data-siswa-id'), btn.getAttribute('data-status'));
    });

    const applyFilters = () => renderTugas();
    ['searchInput', 'filterMapel', 'filterKelas', 'filterStatus'].forEach((id) => {
      document.getElementById(id)?.addEventListener(id === 'searchInput' ? 'input' : 'change', applyFilters);
    });

    document.getElementById('searchSiswaInput')?.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      document.querySelectorAll('#studentDetailList .student-row').forEach((row) => {
        const name = (row.querySelector('.student-name')?.textContent || '').toLowerCase();
        const nisn = (row.querySelector('.student-nisn')?.textContent || '').toLowerCase();
        row.style.display = !q || name.includes(q) || nisn.includes(q) ? '' : 'none';
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!document.getElementById('tugasTableBody')) return;
    bindEvents();
    loadTugas();
  });
})();
