let activeType = 'ALL';

    function setExamType(type) {
      activeType = type;
      // Sync pill active classes
      const pills = document.querySelectorAll('.pill-filter');
      pills.forEach(pill => {
        if (pill.dataset.type === type) {
          pill.className = 'pill-filter px-3.5 py-1.5 rounded-full font-label-md text-label-md transition-all whitespace-nowrap bg-primary-container text-on-primary-container font-semibold shadow-sm';
        } else {
          pill.className = 'pill-filter px-3.5 py-1.5 rounded-full font-label-md text-label-md transition-all whitespace-nowrap bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high';
        }
      });

      // Sync the dropdown
      const select = document.getElementById('filterTypeSelect');
      if (select) {
        select.value = type;
      }

      filterExamTable();
    }

    function syncDropdownPill(val) {
      setExamType(val);
    }

    function filterExamTable() {
      const searchVal = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
      const monthVal = document.getElementById('filterMonth')?.value || 'ALL';
      const subjectVal = document.getElementById('filterSubject')?.value || 'ALL';
      const rows = document.querySelectorAll('.exam-row');
      const noFoundState = document.getElementById('noExamFound');
      const countLabel = document.getElementById('resultCount');

      let visibleCount = 0;

      rows.forEach(row => {
        const name = (row.dataset.name || '').toLowerCase();
        const subject = (row.dataset.subject || '').toLowerCase();
        const type = row.dataset.type || '';
        const month = row.dataset.month || '';
        const room = (row.dataset.room || '').toLowerCase();
        const proctor = (row.dataset.proctor || '').toLowerCase();

        // 1. Text Search Filter
        const matchesSearch = !searchVal || 
          name.includes(searchVal) || 
          subject.includes(searchVal) || 
          room.includes(searchVal) || 
          proctor.includes(searchVal);

        // 2. Type Filter (Pills / Dropdown)
        const matchesType = (activeType === 'ALL') || (type === activeType);

        // 3. Month Filter
        const matchesMonth = (monthVal === 'ALL') || (month === monthVal);

        // 4. Subject Filter
        const matchesSubject = (subjectVal === 'ALL') || (row.dataset.subject.toLowerCase().includes(subjectVal.toLowerCase()));

        if (matchesSearch && matchesType && matchesMonth && matchesSubject) {
          row.classList.remove('hidden');
          visibleCount++;
        } else {
          row.classList.add('hidden');
        }
      });

      if (countLabel) {
        countLabel.textContent = `Menampilkan ${visibleCount} Ujian`;
      }

      if (visibleCount === 0) {
        noFoundState?.classList.remove('hidden');
        noFoundState?.classList.add('flex');
      } else {
        noFoundState?.classList.add('hidden');
        noFoundState?.classList.remove('flex');
      }
    }

    function resetFilters() {
      const searchInput = document.getElementById('searchInput');
      const filterMonth = document.getElementById('filterMonth');
      const filterSubject = document.getElementById('filterSubject');
      if (searchInput) searchInput.value = '';
      if (filterMonth) filterMonth.value = 'ALL';
      if (filterSubject) filterSubject.value = 'ALL';
      setExamType('ALL');
    }

    // Modal Control
    function openExamModal(button) {
      const row = button.closest('.exam-row');
      if (!row) return;

      document.getElementById('modalExamName').textContent = row.dataset.name || '-';
      document.getElementById('modalExamSubject').textContent = row.dataset.subject || '-';
      document.getElementById('modalSubjectCode').textContent = row.dataset.code || '';
      document.getElementById('modalExamTypeBadge').textContent = row.dataset.type || 'Ujian';
      document.getElementById('modalExamStatusBadge').textContent = row.dataset.status || 'Terjadwal';
      document.getElementById('modalExamDate').textContent = row.dataset.date || '-';
      document.getElementById('modalExamTime').textContent = row.dataset.time || '-';
      document.getElementById('modalExamRoom').textContent = row.dataset.room || '-';
      document.getElementById('modalExamSeat').textContent = row.dataset.seat || 'Sesuai Kartu Peserta';
      document.getElementById('modalExamProctor').textContent = row.dataset.proctor || 'Panitia Ujian';
      document.getElementById('modalExamFormat').textContent = row.dataset.format || 'Pilihan Ganda & Analisis';
      document.getElementById('modalExamNotes').textContent = row.dataset.notes || 'Patuhi seluruh tata tertib ujian sekolah.';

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

    // Close on backdrop click & ESC key
    document.getElementById('examModal')?.addEventListener('click', function(e) {
      if (e.target === this) {
        closeExamModal();
      }
    });

    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') {
        closeExamModal();
      }
    });

    // Set initial filter view for active current month
    document.addEventListener('DOMContentLoaded', function() {
      filterExamTable();
    });