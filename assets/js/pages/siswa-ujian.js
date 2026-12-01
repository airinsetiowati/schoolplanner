/* Ujian Siswa — terintegrasi dengan API /api/siswa/ujians */
'use strict';

(function initUjianSiswa() {
  let ujianList = [];
  let activeType = 'ALL';

  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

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

  function parseDate(value) {
    const m = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function formatTanggal(value) {
    const d = parseDate(value);
    if (!d) return String(value || '-');
    return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
  }

  function monthKey(value) {
    const m = String(value || '').match(/^(\d{4})-(\d{2})/);
    return m ? `${m[1]}-${m[2]}` : '';
  }

  function monthLabel(key) {
    const m = String(key || '').match(/^(\d{4})-(\d{2})$/);
    if (!m) return '-';
    return `${BULAN[Number(m[2]) - 1]} ${m[1]}`;
  }

  function statusBadge(status) {
    const s = String(status || 'Terjadwal');
    if (s === 'Selesai') {
      return '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-outline"></span>Selesai</span>';
    }
    if (s === 'Berlangsung' || s === 'Sedang Berlangsung') {
      return '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-tertiary"></span>Berlangsung</span>';
    }
    return '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-primary"></span>Terjadwal</span>';
  }

  function syncFilters() {
    const monthSel = document.getElementById('filterMonth');
    if (monthSel) {
      const prev = monthSel.value;
      const keys = Array.from(new Set(ujianList.map((u) => monthKey(u.tanggal)).filter(Boolean))).sort();
      monthSel.innerHTML =
        '<option value="ALL">Semua Bulan</option>' +
        keys.map((k) => `<option value="${escapeHtml(k)}">${escapeHtml(monthLabel(k))}</option>`).join('');
      if (prev && Array.from(monthSel.options).some((o) => o.value === prev)) monthSel.value = prev;
    }

    const subjectSel = document.getElementById('filterSubject');
    if (subjectSel) {
      const prev = subjectSel.value;
      const names = Array.from(new Set(ujianList.map((u) => u.mapel_nama).filter(Boolean))).sort((a, b) =>
        a.localeCompare(b, 'id')
      );
      subjectSel.innerHTML =
        '<option value="ALL">Semua Mapel</option>' +
        names.map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
      if (prev && Array.from(subjectSel.options).some((o) => o.value === prev)) subjectSel.value = prev;
    }
  }

  function getFiltered() {
    const searchVal = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
    const typeVal = document.getElementById('filterTypeSelect')?.value || 'ALL';
    const statusVal = document.getElementById('filterStatusSelect')?.value || 'ALL';

    let filtered = ujianList.filter((u) => {
      const matchSearch =
        !searchVal ||
        (u.nama || '').toLowerCase().includes(searchVal) ||
        (u.mapel_nama || '').toLowerCase().includes(searchVal) ||
        (u.ruang || '').toLowerCase().includes(searchVal) ||
        (u.pengawas || '').toLowerCase().includes(searchVal) ||
        (u.guru_nama || '').toLowerCase().includes(searchVal);
      const matchType = typeVal === 'ALL' || (u.jenis || '') === typeVal;
      const matchStatus = statusVal === 'ALL' || (u.status || 'Terjadwal') === statusVal;
      return matchSearch && matchType && matchStatus;
    });

    const sortOrder = document.getElementById('sortOrderSelect')?.value || 'asc';
    filtered = filtered.slice().sort((a, b) => {
      const left = `${a.tanggal || ''} ${a.jam_mulai || ''}`;
      const right = `${b.tanggal || ''} ${b.jam_mulai || ''}`;
      return sortOrder === 'desc' ? right.localeCompare(left) : left.localeCompare(right);
    });

    return filtered;
  }

  function renderSummary() {
    const total = ujianList.length;
    const setText = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    };

    setText('siswaUjianTotal', total);
    setText('siswaUjianJenisUlangan', ujianList.filter((u) => (u.jenis || '') === 'Ulangan Harian').length);
    setText('siswaUjianJenisPts', ujianList.filter((u) => (u.jenis || '') === 'PTS').length);
    setText('siswaUjianJenisPas', ujianList.filter((u) => (u.jenis || '') === 'PAS').length);
    setText('siswaUjianJenisPraktik', ujianList.filter((u) => /praktik|kejuruan|semester/i.test(u.jenis || '')).length);

    const now = new Date();
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const sorted = [...ujianList].sort((a, b) =>
      `${a.tanggal || ''} ${a.jam_mulai || ''}`.localeCompare(`${b.tanggal || ''} ${b.jam_mulai || ''}`)
    );
    const upcoming = sorted.find((u) => String(u.tanggal || '') >= todayKey) || sorted[0] || null;

    setText('siswaUjianTerdekatNama', upcoming ? upcoming.nama || '-' : 'Belum ada ujian terjadwal');
    setText('siswaUjianTerdekatMapel', upcoming ? upcoming.mapel_nama || '-' : '-');
    setText('siswaUjianTerdekatTanggal', upcoming ? formatTanggal(upcoming.tanggal) : '-');
    setText(
      'siswaUjianTerdekatWaktu',
      upcoming ? `${upcoming.jam_mulai || '-'} - ${upcoming.jam_selesai || '-'} WIB` : '-'
    );
    setText('siswaUjianTerdekatRuang', upcoming ? upcoming.ruang || 'Belum ditentukan' : '-');
    setText('siswaUjianTerdekatJenis', upcoming ? `Kategori: ${upcoming.jenis || 'Ujian'}` : 'Kategori: -');
    setText('siswaUjianTerdekatStatus', upcoming ? `Status: ${upcoming.status || 'Terjadwal'}` : 'Status: -');

    const badge = document.getElementById('siswaUjianTerdekatBadge');
    if (badge) {
      if (!upcoming) {
        badge.textContent = '-';
      } else {
        const d = parseDate(upcoming.tanggal);
        const diffDays = d ? Math.ceil((d.getTime() - new Date(todayKey).getTime()) / 86400000) : null;
        badge.textContent = diffDays == null ? 'Terjadwal' : diffDays <= 0 ? 'Hari ini' : `${diffDays} Hari Lagi`;
      }
    }

    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const monthly = ujianList.filter((u) => monthKey(u.tanggal) === currentMonth);
    const finished = monthly.filter((u) => u.status === 'Selesai').length;
    const persen = monthly.length ? Math.round((finished / monthly.length) * 100) : 0;

    setText('siswaUjianBulanLabel', monthLabel(currentMonth));
    setText('siswaUjianBulanIni', monthly.length);
    setText('siswaUjianProgresText', `${finished} dari ${monthly.length} Selesai (${persen}%)`);
    setText('siswaUjianSelesai', finished);
    setText('siswaUjianBelum', monthly.length - finished);
    const bar = document.getElementById('siswaUjianProgresBar');
    if (bar) bar.style.width = `${persen}%`;
    setText('siswaUjianSaran', upcoming ? upcoming.mapel_nama || '-' : '-');

    const empty = document.getElementById('siswaUjianEmpty');
    if (empty) empty.classList.toggle('hidden', total > 0);
  }

  function renderTable() {
    const tbody = document.getElementById('examTableBody');
    const noFound = document.getElementById('noExamFound');
    const countLabel = document.getElementById('resultCount');
    if (!tbody) return;

    const filtered = getFiltered();

    if (filtered.length === 0) {
      tbody.innerHTML = '';
      if (noFound) noFound.classList.toggle('hidden', ujianList.length === 0);
      if (countLabel) countLabel.textContent = 'Menampilkan 0 Ujian';
      return;
    }

    if (noFound) noFound.classList.add('hidden');
    if (countLabel) countLabel.textContent = `Menampilkan ${filtered.length} Ujian`;

    tbody.innerHTML = filtered
      .map(
        (u, index) => `
        <tr class="exam-row hover:bg-surface-container-low/60 transition-colors cursor-pointer" data-id="${u.id}">
          <td class="py-3 px-4 text-on-surface-variant">${index + 1}</td>
          <td class="py-3 px-4">
            <div class="flex flex-col min-w-0">
              <span class="font-label-lg text-label-lg text-on-surface font-semibold">${escapeHtml(u.nama || '-')}</span>
              <span class="font-body-sm text-body-sm text-on-surface-variant">${escapeHtml(u.mapel_nama || '-')}${u.mapel_kode ? ` • ${escapeHtml(u.mapel_kode)}` : ''}</span>
            </div>
          </td>
          <td class="py-3 px-4">
            <span class="inline-block px-2 py-0.5 rounded bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm">${escapeHtml(u.jenis || 'Ujian')}</span>
          </td>
          <td class="py-3 px-4 text-on-surface">${escapeHtml(formatTanggal(u.tanggal))}</td>
          <td class="py-3 px-4 text-on-surface-variant">${escapeHtml(u.jam_mulai || '-')} - ${escapeHtml(u.jam_selesai || '-')} WIB</td>
          <td class="py-3 px-4 text-on-surface-variant">${escapeHtml(u.guru_nama || u.pengawas || '-')}</td>
          <td class="py-3 px-4">${statusBadge(u.status)}</td>
        </tr>`
      )
      .join('');
  }

  function openExamModal(id) {
    const u = ujianList.find((x) => Number(x.id) === Number(id));
    if (!u) return;
    document.getElementById('modalExamName').textContent = u.nama || '-';
    document.getElementById('modalExamSubject').textContent = u.mapel_nama || '-';
    document.getElementById('modalSubjectCode').textContent = u.mapel_kode || '';
    document.getElementById('modalExamTypeBadge').textContent = u.jenis || 'Ujian';
    document.getElementById('modalExamStatusBadge').textContent = u.status || 'Terjadwal';
    document.getElementById('modalExamDate').textContent = formatTanggal(u.tanggal);
    document.getElementById('modalExamTime').textContent = `${u.jam_mulai || '-'} - ${u.jam_selesai || '-'} WIB`;
    document.getElementById('modalExamRoom').textContent = u.ruang || 'Belum ditentukan';
    document.getElementById('modalExamSeat').textContent = 'Sesuai Kartu Peserta';
    document.getElementById('modalExamProctor').textContent = u.pengawas || 'Panitia Ujian';
    document.getElementById('modalExamFormat').textContent = u.jenis === 'Ulangan Harian' ? 'Pilihan Ganda & Praktik' : 'Pilihan Ganda & Analisis';
    document.getElementById('modalExamNotes').textContent =
      u.deskripsi || 'Patuhi seluruh tata tertib ujian sekolah.';

    const modal = document.getElementById('examModal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeExamModal() {
    const modal = document.getElementById('examModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      document.body.style.overflow = '';
    }
  }

  function resetFilters() {
    const search = document.getElementById('searchInput');
    const type = document.getElementById('filterTypeSelect');
    const status = document.getElementById('filterStatusSelect');
    const sort = document.getElementById('sortOrderSelect');
    if (search) search.value = '';
    if (type) type.value = 'ALL';
    if (status) status.value = 'ALL';
    if (sort) sort.value = 'asc';
    renderTable();
  }

  async function loadUjians() {
    try {
      const data = await apiFetch('/api/siswa/ujians');
      ujianList = data.ujians || [];
      syncFilters();
      renderSummary();
      renderTable();
    } catch (err) {
      notify(err.message || 'Gagal memuat data ujian.', 'error', 'Gagal Memuat');
      const empty = document.getElementById('siswaUjianEmpty');
      if (empty) {
        empty.classList.remove('hidden');
        empty.innerHTML = `
          <span class="material-symbols-outlined text-[48px] text-outline mb-4">error</span>
          <h2 class="font-headline-sm text-headline-sm font-bold mb-2">Gagal memuat data ujian.</h2>
          <p class="font-body-sm text-body-sm text-on-surface-variant max-w-sm mb-4">${escapeHtml(err.message || 'Silakan muat ulang halaman.')}</p>`;
      }
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!document.getElementById('examTableBody')) return;

    document.getElementById('searchInput')?.addEventListener('input', renderTable);
    document.getElementById('filterTypeSelect')?.addEventListener('change', renderTable);
    document.getElementById('filterStatusSelect')?.addEventListener('change', renderTable);
    document.getElementById('sortOrderSelect')?.addEventListener('change', renderTable);
    document.getElementById('btnResetExamFilters')?.addEventListener('click', resetFilters);
    document.querySelectorAll('.closeExamModal').forEach((btn) => btn.addEventListener('click', closeExamModal));

    document.getElementById('examTableBody')?.addEventListener('click', (e) => {
      const row = e.target.closest('tr[data-id]');
      if (!row) return;
      openExamModal(row.getAttribute('data-id'));
    });

    document.getElementById('examModal')?.addEventListener('click', function (e) {
      if (e.target === this) closeExamModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeExamModal();
    });

    loadUjians();
  });
})();
