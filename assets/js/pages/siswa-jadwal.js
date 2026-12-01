/* Jadwal Pelajaran Siswa — terintegrasi dengan API /api/siswa/jadwals */
'use strict';

(function initScheduleInteractions() {
  let jadwalList = [];

  const HARI_ORDER = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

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

  function statusBadge(status) {
    const s = String(status || 'Terjadwal');
    if (s === 'Berlangsung') {
      return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-tertiary animate-pulse"></span>Berlangsung</span>';
    }
    if (s === 'Selesai') {
      return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-outline"></span>Selesai</span>';
    }
    return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-primary"></span>Terjadwal</span>';
  }

  function sortedJadwals() {
    return [...jadwalList].sort((a, b) => {
      const dayA = HARI_ORDER.indexOf(a.hari);
      const dayB = HARI_ORDER.indexOf(b.hari);
      if (dayA !== dayB) return dayA - dayB;
      return String(a.jam_mulai || '').localeCompare(String(b.jam_mulai || ''));
    });
  }

  function renderJadwal() {
    const tbody = document.getElementById('siswaJadwalTableBody');
    const empty = document.getElementById('siswaJadwalEmpty');
    const list = document.getElementById('siswaJadwalList');
    if (!tbody) return;

    if (jadwalList.length === 0) {
      tbody.innerHTML = '';
      if (list) list.classList.add('hidden');
      if (list) list.classList.remove('flex');
      if (empty) empty.classList.remove('hidden');
      return;
    }

    if (empty) empty.classList.add('hidden');
    if (list) {
      list.classList.remove('hidden');
      list.classList.add('flex');
    }

    const rows = sortedJadwals();
    tbody.innerHTML = rows
      .map(
        (j) => `
        <tr class="hover:bg-surface-container-low/60 transition-colors">
          <td class="py-space-md px-space-md font-label-lg text-label-lg font-semibold text-on-surface">${escapeHtml(j.hari || '-')}</td>
          <td class="py-space-md px-space-md text-on-surface-variant">${escapeHtml(j.jam_mulai || '-')} - ${escapeHtml(j.jam_selesai || '-')}</td>
          <td class="py-space-md px-space-md">
            <div class="flex flex-col">
              <span class="font-label-lg text-label-lg text-on-surface">${escapeHtml(j.mapel_nama || '-')}</span>
              <span class="font-label-sm text-label-sm text-outline">${escapeHtml(j.mapel_kode || '-')}</span>
            </div>
          </td>
          <td class="py-space-md px-space-md text-on-surface-variant">${escapeHtml(j.guru_nama || '-')}</td>
          <td class="py-space-md px-space-md text-on-surface-variant">${escapeHtml(j.ruang || '-')}</td>
          <td class="py-space-md px-space-md text-center">${statusBadge(j.status)}</td>
        </tr>`
      )
      .join('');

    const summary = document.getElementById('siswaJadwalSummary');
    if (summary) {
      const totalJp = rows.reduce((sum, j) => sum + Number(j.jp || 0), 0);
      summary.textContent = `Menampilkan ${rows.length} sesi jadwal (Total ${totalJp} Jam Pelajaran)`;
    }
  }

  async function loadJadwal() {
    try {
      const data = await apiFetch('/api/siswa/jadwals');
      jadwalList = data.jadwals || [];
      renderJadwal();
    } catch (err) {
      notify(err.message || 'Gagal memuat jadwal pelajaran.', 'error', 'Gagal Memuat');
      const empty = document.getElementById('siswaJadwalEmpty');
      if (empty) {
        empty.classList.remove('hidden');
        empty.innerHTML = `
          <span class="material-symbols-outlined text-[48px] mb-4">error</span>
          <h2 class="font-headline-sm text-headline-sm font-bold mb-2">Gagal memuat jadwal pelajaran.</h2>
          <p class="font-body-sm text-body-sm text-on-surface-variant mb-6">${escapeHtml(err.message || 'Silakan muat ulang halaman.')}</p>`;
      }
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!document.getElementById('siswaJadwalTableBody')) return;
    loadJadwal();
  });
})();
