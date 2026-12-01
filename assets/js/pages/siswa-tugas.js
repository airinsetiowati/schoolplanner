/* Tugas Siswa — terintegrasi dengan API /api/siswa/tugas */
'use strict';

(function initTugasPage() {
  let tugasList = [];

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
    }
  }

  function formatDeadline(value) {
    const str = String(value || '').trim();
    if (!str) return '-';
    return str.replace('T', ' ').replace(/:00$/, '').replace(/(\d{4})-(\d{2})-(\d{2})/, '$3/$2/$1') + ' WIB';
  }

  function statusBadge(status) {
    if (status === 'Tuntas') {
      return '<span class="inline-flex items-center gap-1.5 px-space-md py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-tertiary"></span>Tuntas</span>';
    }
    return '<span class="inline-flex items-center gap-1.5 px-space-md py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-secondary"></span>Belum Tuntas</span>';
  }

  function getFiltered() {
    const q = (document.getElementById('taskSearchInput')?.value || '').toLowerCase().trim();
    const mapel = document.getElementById('filterSubject')?.value || 'all';
    const status = document.getElementById('filterStatus')?.value || 'all';
    const deadline = document.getElementById('filterDeadline')?.value || 'all';
    const now = new Date();

    return tugasList.filter((t) => {
      const matchSearch =
        !q ||
        (t.judul || '').toLowerCase().includes(q) ||
        (t.deskripsi || '').toLowerCase().includes(q) ||
        (t.mapel_nama || '').toLowerCase().includes(q);
      const matchMapel = mapel === 'all' || t.mapel_nama === mapel;
      const matchStatus = status === 'all' || (t.submission_status || 'Belum Tuntas') === status;
      let matchDeadline = true;
      if (deadline === 'lewat') {
        const d = t.deadline ? new Date(String(t.deadline).replace(' ', 'T')) : null;
        matchDeadline = d ? d.getTime() < now.getTime() : false;
      } else if (deadline === 'minggu-ini') {
        const d = t.deadline ? new Date(String(t.deadline).replace(' ', 'T')) : null;
        const diff = d ? d.getTime() - now.getTime() : Infinity;
        matchDeadline = diff >= 0 && diff <= 7 * 24 * 60 * 60 * 1000;
      }
      return matchSearch && matchMapel && matchStatus && matchDeadline;
    });
  }

  function syncFilters() {
    const subject = document.getElementById('filterSubject');
    if (subject) {
      const prev = subject.value;
      const names = Array.from(new Set(tugasList.map((t) => t.mapel_nama).filter(Boolean))).sort((a, b) =>
        a.localeCompare(b, 'id')
      );
      subject.innerHTML =
        '<option value="all">Semua Mata Pelajaran</option>' +
        names.map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
      if (prev && Array.from(subject.options).some((o) => o.value === prev)) subject.value = prev;
    }

    const status = document.getElementById('filterStatus');
    if (status) {
      const prev = status.value;
      status.innerHTML =
        '<option value="all">Semua Status</option><option value="Belum Tuntas">Belum Tuntas</option><option value="Tuntas">Tuntas</option>';
      if (prev && Array.from(status.options).some((o) => o.value === prev)) status.value = prev;
    }

    const deadline = document.getElementById('filterDeadline');
    if (deadline) {
      const prev = deadline.value;
      deadline.innerHTML =
        '<option value="all">Semua Deadline</option><option value="minggu-ini">7 Hari ke Depan</option><option value="lewat">Sudah Lewat</option>';
      if (prev && Array.from(deadline.options).some((o) => o.value === prev)) deadline.value = prev;
    }
  }

  function renderStats() {
    const total = tugasList.length;
    const tuntas = tugasList.filter((t) => t.submission_status === 'Tuntas').length;
    const belum = total - tuntas;
    const persen = total ? Math.round((tuntas / total) * 100) : 0;

    const elTotal = document.getElementById('siswaTugasStatTotal');
    const elBelum = document.getElementById('siswaTugasStatBelum');
    const elTuntas = document.getElementById('siswaTugasStatTuntas');
    const elPersen = document.getElementById('siswaTugasStatPersen');
    if (elTotal) elTotal.innerHTML = `${total} <span class="font-headline-sm text-headline-sm text-on-surface-variant font-normal">Tugas</span>`;
    if (elBelum) elBelum.textContent = `${belum} Tugas`;
    if (elTuntas) elTuntas.textContent = `${tuntas} Tugas`;
    if (elPersen) elPersen.textContent = `${persen}% Selesai`;
  }

  function renderTasks() {
    const tbody = document.getElementById('taskTableBody');
    const empty = document.getElementById('studentTugasEmpty');
    const list = document.getElementById('studentTugasList');
    if (!tbody) return;

    const filtered = getFiltered();

    if (filtered.length === 0) {
      if (list) list.classList.add('hidden');
      if (empty) {
        empty.classList.remove('hidden');
        if (tugasList.length === 0) {
          empty.innerHTML = `
            <span class="material-symbols-outlined text-[48px] mb-4">assignment_off</span>
            <h2 class="font-headline-sm text-headline-sm font-bold mb-2">Belum ada tugas yang diberikan oleh Guru.</h2>
            <p class="font-body-sm text-body-sm text-on-surface-variant mt-2">Tidak ada tugas akademik yang tersedia untuk kelas Anda. Silakan cek lagi nanti ketika Guru mempublikasikan tugas.</p>`;
        } else {
          empty.innerHTML = `
            <span class="material-symbols-outlined text-[48px] mb-4">search_off</span>
            <h2 class="font-headline-sm text-headline-sm font-bold mb-2">Tidak ada tugas yang sesuai filter.</h2>
            <p class="font-body-sm text-body-sm text-on-surface-variant mt-2">Ubah kata kunci atau pilihan filter untuk melihat tugas lainnya.</p>`;
        }
      }
      return;
    }

    if (empty) empty.classList.add('hidden');
    if (list) list.classList.remove('hidden');

    tbody.innerHTML = filtered
      .map((t, idx) => {
        const nomor = String(idx + 1).padStart(2, '0');
        return `
          <tr class="hover:bg-surface-container-low/60 transition-colors">
            <td class="py-space-md px-space-md text-center text-outline font-label-md">${nomor}</td>
            <td class="py-space-md px-space-lg">
              <div class="flex flex-col min-w-0">
                <span class="font-headline-sm text-headline-sm text-on-surface">${escapeHtml(t.judul || '-')}</span>
                <span class="font-body-sm text-body-sm text-on-surface-variant truncate max-w-md">${escapeHtml(t.deskripsi || '-')}</span>
              </div>
            </td>
            <td class="py-space-md px-space-md">
              <div class="inline-flex flex-col">
                <span class="font-label-lg text-label-lg text-on-surface">${escapeHtml(t.mapel_nama || '-')}</span>
                <span class="font-label-sm text-label-sm text-outline">${escapeHtml(t.mapel_kode || '-')}</span>
              </div>
            </td>
            <td class="py-space-md px-space-md">
              <div class="flex items-center gap-space-xs text-on-surface-variant font-body-sm text-body-sm">
                <span class="material-symbols-outlined text-[16px] text-outline">event</span>
                <span>${escapeHtml(formatDeadline(t.deadline))}</span>
              </div>
            </td>
            <td class="py-space-md px-space-md">${statusBadge(t.submission_status || 'Belum Tuntas')}</td>
          </tr>`;
      })
      .join('');

    const summary = document.getElementById('studentTugasSummary');
    if (summary) summary.textContent = `Menampilkan ${filtered.length} dari ${tugasList.length} tugas`;
  }

  async function loadTugas() {
    try {
      const data = await apiFetch('/api/siswa/tugas');
      tugasList = data.tugas || [];
      syncFilters();
      renderStats();
      renderTasks();
    } catch (err) {
      notify(err.message || 'Gagal memuat daftar tugas.', 'error', 'Gagal Memuat');
      const empty = document.getElementById('studentTugasEmpty');
      if (empty) {
        empty.classList.remove('hidden');
        empty.innerHTML = `
          <span class="material-symbols-outlined text-[48px] mb-4">error</span>
          <h2 class="font-headline-sm text-headline-sm font-bold mb-2">Gagal memuat data tugas.</h2>
          <p class="font-body-sm text-body-sm text-on-surface-variant mt-2">${escapeHtml(err.message || 'Silakan muat ulang halaman.')}</p>`;
      }
    }
  }

  function resetFilters() {
    const search = document.getElementById('taskSearchInput');
    const subject = document.getElementById('filterSubject');
    const status = document.getElementById('filterStatus');
    const deadline = document.getElementById('filterDeadline');
    if (search) search.value = '';
    if (subject) subject.value = 'all';
    if (status) status.value = 'all';
    if (deadline) deadline.value = 'all';
    renderTasks();
  }

  function bindViewToggle() {
    const btnViewTable = document.getElementById('btnViewTable');
    const btnViewGrid = document.getElementById('btnViewGrid');
    if (!btnViewTable || !btnViewGrid) return;
    const activate = (on, off) => {
      on.classList.add('bg-surface-container-lowest', 'shadow-sm', 'text-primary');
      on.classList.remove('text-on-surface-variant');
      off.classList.remove('bg-surface-container-lowest', 'shadow-sm', 'text-primary');
      off.classList.add('text-on-surface-variant');
    };
    btnViewTable.addEventListener('click', () => activate(btnViewTable, btnViewGrid));
    btnViewGrid.addEventListener('click', () => activate(btnViewGrid, btnViewTable));
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!document.getElementById('taskTableBody')) return;
    bindViewToggle();
    document.getElementById('taskSearchInput')?.addEventListener('input', renderTasks);
    document.getElementById('filterSubject')?.addEventListener('change', renderTasks);
    document.getElementById('filterStatus')?.addEventListener('change', renderTasks);
    document.getElementById('filterDeadline')?.addEventListener('change', renderTasks);
    document.getElementById('resetFilterBtn')?.addEventListener('click', resetFilters);
    loadTugas();
  });
})();
