function switchView(mode) {
    const tableContainer = document.getElementById('tableViewContainer');
    const gridContainer = document.getElementById('gridViewContainer');
    const tabTableBtn = document.getElementById('tabTableBtn');
    const tabGridBtn = document.getElementById('tabGridBtn');

    if (mode === 'table') {
      tableContainer.classList.remove('hidden');
      gridContainer.classList.add('hidden');

      tabTableBtn.className = "flex items-center gap-2 px-3.5 py-2 rounded-md font-semibold text-label-md transition-all bg-primary text-on-primary shadow-xs";
      tabGridBtn.className = "flex items-center gap-2 px-3.5 py-2 rounded-md font-semibold text-label-md transition-all text-on-surface-variant hover:text-on-surface hover:bg-surface-container-lowest";
    } else {
      tableContainer.classList.add('hidden');
      gridContainer.classList.remove('hidden');

      tabGridBtn.className = "flex items-center gap-2 px-3.5 py-2 rounded-md font-semibold text-label-md transition-all bg-primary text-on-primary shadow-xs";
      tabTableBtn.className = "flex items-center gap-2 px-3.5 py-2 rounded-md font-semibold text-label-md transition-all text-on-surface-variant hover:text-on-surface hover:bg-surface-container-lowest";
    }
  }

  function filterSchedule() {
    const searchVal = document.getElementById('scheduleSearch').value.toLowerCase();
    const dayVal = document.getElementById('filterDay').value.toLowerCase();
    const classVal = document.getElementById('filterClass').value.toLowerCase();
    const subjectVal = document.getElementById('filterSubject').value.toLowerCase();

    const rows = document.querySelectorAll('#scheduleTableBody tr');

    rows.forEach(row => {
      const rowText = row.innerText.toLowerCase();
      const matchSearch = searchVal === '' || rowText.includes(searchVal);
      const matchDay = dayVal === 'all' || rowText.includes(dayVal);
      const matchClass = classVal === 'all' || rowText.includes(classVal);
      const matchSubject = subjectVal === 'all' || rowText.includes(subjectVal);

      if (matchSearch && matchDay && matchClass && matchSubject) {
        row.style.display = '';
      } else {
        row.style.display = 'none';
      }
    });
  }

  document.getElementById('scheduleSearch').addEventListener('input', filterSchedule);

  function resetFilters() {
    document.getElementById('scheduleSearch').value = '';
    document.getElementById('filterDay').value = 'all';
    document.getElementById('filterClass').value = 'all';
    document.getElementById('filterSubject').value = 'all';
    filterSchedule();
  }

  function openDetailModal(hari, waktu, mapel, kode, kelas, ruang, status, materi) {
    document.getElementById('modalSubjectTitle').innerText = mapel;
    document.getElementById('modalSubjectCode').innerText = kode;
    document.getElementById('modalTime').innerText = hari + ', ' + waktu;
    document.getElementById('modalClass').innerText = kelas;
    document.getElementById('modalRoom').innerText = ruang;
    document.getElementById('modalTopic').innerText = materi;

    const badgeEl = document.getElementById('modalStatusBadge');
    if (status === 'Berlangsung') {
      badgeEl.className = "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-label-sm text-label-sm font-semibold";
      badgeEl.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>' + status;
    } else if (status === 'Akan Datang') {
      badgeEl.className = "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-label-sm text-label-sm font-semibold";
      badgeEl.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-blue-500"></span>' + status;
    } else {
      badgeEl.className = "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-label-sm text-label-sm font-semibold";
      badgeEl.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-slate-400"></span>' + status;
    }

    const modal = document.getElementById('detailModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function closeDetailModal() {
    const modal = document.getElementById('detailModal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }