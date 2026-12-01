/* Jadwal Mengajar Guru — terintegrasi dengan API /api/guru/jadwals */
'use strict';

(function initJadwalGuru() {
  let jadwalList = [];
  let kelasOptions = [];
  let mapelOptions = [];

  const HARI_ORDER = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const HARI_LABEL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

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
      return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>Berlangsung</span>';
    }
    if (s === 'Selesai') {
      return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-slate-400"></span>Selesai</span>';
    }
    if (s === 'Akan Datang') {
      return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-blue-500"></span>Akan Datang</span>';
    }
    return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-high text-primary font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-primary"></span>Terjadwal</span>';
  }

  function sortedJadwals() {
    return [...jadwalList].sort((a, b) => {
      const dayA = HARI_ORDER.indexOf(a.hari);
      const dayB = HARI_ORDER.indexOf(b.hari);
      if (dayA !== dayB) return dayA - dayB;
      return String(a.jam_mulai || '').localeCompare(String(b.jam_mulai || ''));
    });
  }

  function syncFilters() {
    const classSel = document.getElementById('filterClass');
    if (classSel) {
      const prev = classSel.value;
      const names = Array.from(
        new Set([...kelasOptions.map((k) => k.nama), ...jadwalList.map((j) => j.kelas_nama)].filter(Boolean))
      ).sort((a, b) => a.localeCompare(b, 'id'));
      classSel.innerHTML =
        '<option value="all">Semua Kelas</option>' +
        names.map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
      if (prev && Array.from(classSel.options).some((o) => o.value === prev)) classSel.value = prev;
    }

    const subjectSel = document.getElementById('filterSubject');
    if (subjectSel) {
      const prev = subjectSel.value;
      const names = Array.from(
        new Set([...mapelOptions.map((m) => m.nama), ...jadwalList.map((j) => j.mapel_nama)].filter(Boolean))
      ).sort((a, b) => a.localeCompare(b, 'id'));
      subjectSel.innerHTML =
        '<option value="all">Semua Mata Pelajaran</option>' +
        names.map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
      if (prev && Array.from(subjectSel.options).some((o) => o.value === prev)) subjectSel.value = prev;
    }
  }

  function getFiltered() {
    const q = (document.getElementById('scheduleSearch')?.value || '').toLowerCase().trim();
    const day = document.getElementById('filterDay')?.value || 'all';
    const kelas = document.getElementById('filterClass')?.value || 'all';
    const mapel = document.getElementById('filterSubject')?.value || 'all';
    return jadwalList.filter((j) => {
      const matchSearch =
        !q ||
        (j.mapel_nama || '').toLowerCase().includes(q) ||
        (j.kelas_nama || '').toLowerCase().includes(q) ||
        (j.ruang || '').toLowerCase().includes(q) ||
        (j.hari || '').toLowerCase().includes(q) ||
        (j.materi || '').toLowerCase().includes(q);
      const matchDay = day === 'all' || j.hari === day;
      const matchKelas = kelas === 'all' || j.kelas_nama === kelas;
      const matchMapel = mapel === 'all' || j.mapel_nama === mapel;
      return matchSearch && matchDay && matchKelas && matchMapel;
    });
  }

  function updateStats(stats) {
    const data = stats || {};
    const totalJp = Number(data.totalJp || 0);
    const totalSesi = Number(data.total || 0);
    const hariCount = Number(data.hariCount || 0);

    const elJp = document.getElementById('guruJadwalStatJp');
    const elSesi = document.getElementById('guruJadwalStatSesi');
    const elHari = document.getElementById('guruJadwalStatHari');
    if (elJp) elJp.textContent = `${totalJp} JP`;
    if (elSesi) elSesi.textContent = `${totalSesi} Sesi Pertemuan`;
    if (elHari) elHari.textContent = `Tersebar di ${hariCount} Hari Kerja`;

    const todayName = HARI_LABEL[new Date().getDay()];
    const todayRows = jadwalList.filter((j) => j.hari === todayName);
    const todayJp = todayRows.reduce((sum, j) => sum + Number(j.jp || 0), 0);

    const label = document.getElementById('guruJadwalHariIniLabel');
    const todaySesi = document.getElementById('guruJadwalHariIniSesi');
    const todayJpEl = document.getElementById('guruJadwalHariIniJp');
    if (label) label.textContent = todayName.toUpperCase();
    if (todaySesi) todaySesi.textContent = `${todayRows.length} Sesi`;
    if (todayJpEl) todayJpEl.textContent = `(${todayJp} Jam Pelajaran)`;

    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const remaining = todayRows
      .map((j) => {
        const [h, m] = String(j.jam_selesai || '00:00').split(':').map(Number);
        return { j, end: h * 60 + m, start: Number(String(j.jam_mulai || '00:00').split(':')[0]) * 60 + Number(String(j.jam_mulai || '00:00').split(':')[1] || 0) };
      })
      .filter((x) => x.end >= nowMinutes)
      .sort((a, b) => a.start - b.start)[0];

    const next = document.getElementById('guruJadwalNext');
    const nextRoom = document.getElementById('guruJadwalNextRoom');
    if (next) {
      next.textContent = remaining ? `Sesi Berikutnya: ${remaining.j.jam_mulai || '-'} WIB` : 'Tidak ada sesi tersisa hari ini';
    }
    if (nextRoom) nextRoom.textContent = remaining && remaining.j.ruang ? remaining.j.ruang : '-';
  }

  function renderTable() {
    const tbody = document.getElementById('scheduleTableBody');
    if (!tbody) return;
    const filtered = getFiltered();

    if (filtered.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="9" class="py-12 px-6 text-center text-on-surface-variant">
            <span class="material-symbols-outlined text-[40px] text-outline">calendar_month</span>
            <p class="font-label-lg text-label-lg text-on-surface font-semibold mt-2">${
              jadwalList.length === 0
                ? 'Belum ada jadwal mengajar yang ditetapkan oleh Admin.'
                : 'Tidak ada jadwal yang sesuai filter.'
            }</p>
            <p class="font-body-sm text-body-sm text-outline mt-1">${
              jadwalList.length === 0
                ? 'Jadwal akan tampil di sini setelah Admin menetapkan jadwal mengajar Anda.'
                : 'Ubah kata kunci atau pilihan filter.'
            }</p>
          </td>
        </tr>`;
    } else {
      tbody.innerHTML = filtered
        .map((j, idx) => `
          <tr class="hover:bg-surface-container-low/50 transition-colors cursor-pointer group" data-id="${j.id}">
            <td class="py-4 px-4 text-center text-outline font-label-sm">${String(idx + 1).padStart(2, '0')}</td>
            <td class="py-4 px-4 font-label-lg text-label-lg font-semibold text-on-surface">${escapeHtml(j.hari || '-')}</td>
            <td class="py-4 px-4">
              <div class="flex flex-col">
                <span class="text-on-surface font-semibold">${escapeHtml(j.jam_mulai || '-')} - ${escapeHtml(j.jam_selesai || '-')}</span>
                <span class="font-label-sm text-label-sm text-outline">${Number(j.jp || 0)} JP</span>
              </div>
            </td>
            <td class="py-4 px-6">
              <div class="flex flex-col">
                <span class="font-label-lg text-label-lg text-on-surface">${escapeHtml(j.mapel_nama || '-')}</span>
                <span class="font-label-sm text-label-sm text-outline">${escapeHtml(j.mapel_kode || '-')}</span>
              </div>
            </td>
            <td class="py-4 px-4"><span class="px-2 py-0.5 rounded bg-surface-container font-label-md text-label-md text-on-surface">${escapeHtml(j.kelas_nama || '-')}</span></td>
            <td class="py-4 px-4 text-on-surface-variant">${escapeHtml(j.ruang || '-')}</td>
            <td class="py-4 px-4">${statusBadge(j.status)}</td>
            <td class="py-4 px-4 text-on-surface-variant text-body-sm font-body-sm max-w-xs truncate">${escapeHtml(j.materi || '-')}</td>
            <td class="py-4 px-4 text-center">
              <button class="p-1.5 rounded-lg text-outline hover:text-primary hover:bg-surface-container transition-colors" data-action="detail" data-id="${j.id}" type="button" title="Lihat Detail">
                <span class="material-symbols-outlined text-[20px]">visibility</span>
              </button>
            </td>
          </tr>`)
        .join('');
    }

    const summary = document.getElementById('guruJadwalTableSummary');
    if (summary) {
      const totalJp = filtered.reduce((sum, j) => sum + Number(j.jp || 0), 0);
      summary.innerHTML = `Menampilkan <strong>${filtered.length} sesi jadwal</strong> (Total akumulasi <strong>${totalJp} Jam Pelajaran</strong>)`;
    }
  }

  function openDetail(id) {
    const j = jadwalList.find((x) => Number(x.id) === Number(id));
    if (!j) return;
    document.getElementById('modalSubjectTitle').textContent = j.mapel_nama || '-';
    document.getElementById('modalSubjectCode').textContent = j.mapel_kode || '-';
    document.getElementById('modalTime').textContent = `${j.hari || '-'}, ${j.jam_mulai || '-'} - ${j.jam_selesai || '-'} (${Number(
      j.jp || 0
    )} JP)`;
    document.getElementById('modalClass').textContent = j.kelas_nama || '-';
    document.getElementById('modalRoom').textContent = j.ruang || '-';
    document.getElementById('modalTopic').textContent = j.materi || 'Belum ada keterangan materi.';

    const badgeEl = document.getElementById('modalStatusBadge');
    if (badgeEl) {
      const s = j.status || 'Terjadwal';
      if (s === 'Berlangsung') {
        badgeEl.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-label-sm text-label-sm font-semibold';
      } else if (s === 'Akan Datang') {
        badgeEl.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-label-sm text-label-sm font-semibold';
      } else {
        badgeEl.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-label-sm text-label-sm font-semibold';
      }
      badgeEl.innerHTML = `<span class="w-1.5 h-1.5 rounded-full ${s === 'Berlangsung' ? 'bg-emerald-500 animate-pulse' : s === 'Akan Datang' ? 'bg-blue-500' : 'bg-slate-400'}"></span>${escapeHtml(s)}`;
    }

    const modal = document.getElementById('detailModal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeDetailModal() {
    const modal = document.getElementById('detailModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      document.body.style.overflow = '';
    }
  }

  function resetFilters() {
    const search = document.getElementById('scheduleSearch');
    const day = document.getElementById('filterDay');
    const kelas = document.getElementById('filterClass');
    const mapel = document.getElementById('filterSubject');
    if (search) search.value = '';
    if (day) day.value = 'all';
    if (kelas) kelas.value = 'all';
    if (mapel) mapel.value = 'all';
    renderTable();
  }

  async function loadJadwal() {
    try {
      const data = await apiFetch('/api/guru/jadwals');
      jadwalList = data.jadwals || [];
      kelasOptions = data.options?.kelas || [];
      mapelOptions = data.options?.mapels || [];
      syncFilters();
      updateStats(data.stats || {});
      renderTable();
    } catch (err) {
      notify(err.message || 'Gagal memuat jadwal mengajar.', 'error', 'Gagal Memuat');
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!document.getElementById('scheduleTableBody')) return;

    document.getElementById('scheduleSearch')?.addEventListener('input', renderTable);
    document.getElementById('filterDay')?.addEventListener('change', renderTable);
    document.getElementById('filterClass')?.addEventListener('change', renderTable);
    document.getElementById('filterSubject')?.addEventListener('change', renderTable);
    document.getElementById('btnResetJadwalFilters')?.addEventListener('click', resetFilters);
    document.querySelectorAll('.closeDetailModal').forEach((el) => el.addEventListener('click', closeDetailModal));

    document.getElementById('scheduleTableBody')?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action="detail"]');
      if (!btn) return;
      openDetail(btn.getAttribute('data-id'));
    });

    document.getElementById('detailModal')?.addEventListener('click', function (e) {
      if (e.target === this) closeDetailModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeDetailModal();
    });

    loadJadwal();
  });
})();
