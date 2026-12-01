(function initScheduleInteractions() {
    const tableToggleBtn = document.getElementById('viewToggleTable');
    const weeklyToggleBtn = document.getElementById('viewToggleWeekly');
    const viewTable = document.getElementById('viewTableSection');
    const viewWeekly = document.getElementById('viewWeeklySection');
    const dayFilterBtns = document.querySelectorAll('.day-filter-btn');
    const scheduleRows = document.querySelectorAll('.schedule-row');
    const weeklyDayCards = document.querySelectorAll('.weekly-day-card');
    const badgeWeekText = document.getElementById('badgeWeekText');
    const btnPrevWeek = document.getElementById('btnPrevWeek');
    const btnNextWeek = document.getElementById('btnNextWeek');

    // Switch View Handling
    function setViewMode(mode) {
      if (mode === 'table') {
        viewTable.classList.remove('hidden');
        viewWeekly.classList.add('hidden');
        tableToggleBtn.className = "flex items-center gap-1.5 px-space-md py-1.5 rounded-lg bg-surface-container-lowest text-primary font-label-md text-label-md shadow-sm transition-all";
        weeklyToggleBtn.className = "flex items-center gap-1.5 px-space-md py-1.5 rounded-lg text-on-surface-variant hover:text-on-surface font-label-md text-label-md transition-all";
      } else {
        viewTable.classList.add('hidden');
        viewWeekly.classList.remove('hidden');
        weeklyToggleBtn.className = "flex items-center gap-1.5 px-space-md py-1.5 rounded-lg bg-surface-container-lowest text-primary font-label-md text-label-md shadow-sm transition-all";
        tableToggleBtn.className = "flex items-center gap-1.5 px-space-md py-1.5 rounded-lg text-on-surface-variant hover:text-on-surface font-label-md text-label-md transition-all";
      }
    }

    tableToggleBtn.addEventListener('click', () => setViewMode('table'));
    weeklyToggleBtn.addEventListener('click', () => setViewMode('weekly'));

    // Day Filter Handling
    dayFilterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const selectedDay = btn.getAttribute('data-day-filter');

        // Update Button Styles
        dayFilterBtns.forEach(b => {
          b.className = "day-filter-btn px-space-md py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface-variant font-label-md text-label-md transition-all";
        });
        btn.className = "day-filter-btn px-space-md py-1.5 rounded-lg bg-primary text-on-primary font-label-md text-label-md transition-all shadow-sm";

        // Filter Table Rows
        scheduleRows.forEach(row => {
          const rowDay = row.getAttribute('data-day');
          if (selectedDay === 'all' || rowDay === selectedDay) {
            row.style.display = '';
          } else {
            row.style.display = 'none';
          }
        });

        // Filter/Highlight Weekly Grid Columns
        weeklyDayCards.forEach(card => {
          const cardDay = card.getAttribute('data-grid-day');
          if (selectedDay === 'all') {
            card.style.opacity = '1';
            card.classList.remove('scale-95');
          } else if (cardDay === selectedDay) {
            card.style.opacity = '1';
            card.classList.add('scale-100');
          } else {
            card.style.opacity = '0.35';
          }
        });
      });
    });

    // Week Navigation Simulation
    let weekOffset = 0;
    const weekLabels = [
      "Minggu Lalu (03 - 07 Maret 2025)",
      "Minggu Ini (10 - 14 Maret 2025)",
      "Minggu Depan (17 - 21 Maret 2025)"
    ];

    function updateWeekLabel() {
      const idx = weekOffset + 1; // 0, 1, 2
      badgeWeekText.innerHTML = `
        <span class="material-symbols-outlined text-[18px]">calendar_today</span>
        <span class="font-semibold">${weekLabels[idx]}</span>
      `;
    }

    btnPrevWeek.addEventListener('click', () => {
      if (weekOffset > -1) {
        weekOffset--;
        updateWeekLabel();
      }
    });

    btnNextWeek.addEventListener('click', () => {
      if (weekOffset < 1) {
        weekOffset++;
        updateWeekLabel();
      }
    });
  })();