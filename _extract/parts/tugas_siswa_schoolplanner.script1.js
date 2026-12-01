(function initTugasPage() {
      // Elements
      const btnViewTable = document.getElementById('btnViewTable');
      const btnViewGrid = document.getElementById('btnViewGrid');
      const tableView = document.getElementById('tableViewContainer');
      const gridView = document.getElementById('cardGridViewContainer');
      const searchInput = document.getElementById('taskSearchInput');
      const filterSubject = document.getElementById('filterSubject');
      const filterStatus = document.getElementById('filterStatus');
      const filterDeadline = document.getElementById('filterDeadline');
      const resetBtn = document.getElementById('resetFilterBtn');

      // Modal Elements
      const modal = document.getElementById('taskDetailModal');
      const modalClose = document.getElementById('modalCloseBtn');
      const modalCloseBottom = document.getElementById('modalCloseBtnBottom');
      const modalTaskTitle = document.getElementById('modalTaskTitle');
      const modalSubject = document.getElementById('modalSubject');
      const modalTeacher = document.getElementById('modalTeacher');
      const modalDeadline = document.getElementById('modalDeadline');
      const modalStatusBanner = document.getElementById('modalStatusBanner');
      const modalStatusBadge = document.getElementById('modalStatusBadge');

      // Task Metadata Store for Read-Only Presentation
      const taskDatabase = {
        '1': {
          title: 'Tugas 04 - Slicing UI Dashboard dengan CSS Flexbox & Grid',
          subject: 'Pemrograman Web & Perangkat Bergerak (MP-RPL-01)',
          teacher: 'Budi Santoso, S.Kom.',
          deadline: 'Rabu, 12 Maret 2025 • 23:59 WIB',
          status: 'Belum Tuntas',
          isUrgent: true
        },
        '2': {
          title: 'Latihan Praktik Query Join & Agregasi SQL',
          subject: 'Basis Data & SQL (MP-RPL-02)',
          teacher: 'Budi Santoso, S.Kom.',
          deadline: 'Jumat, 14 Maret 2025 • 20:00 WIB',
          status: 'Belum Tuntas',
          isUrgent: false
        },
        '3': {
          title: 'Analisis Pola Desain Class Diagram OOP',
          subject: 'Pemodelan Perangkat Lunak (MP-RPL-03)',
          teacher: 'Budi Santoso, S.Kom.',
          deadline: 'Minggu, 16 Maret 2025 • 23:59 WIB',
          status: 'Belum Tuntas',
          isUrgent: false
        },
        '4': {
          title: 'Tugas Mandiri 03 - Konsep Semantic HTML5',
          subject: 'Pemrograman Web & Perangkat Bergerak (MP-RPL-01)',
          teacher: 'Budi Santoso, S.Kom.',
          deadline: 'Rabu, 05 Maret 2025 • 23:59 WIB',
          status: 'Tuntas',
          isUrgent: false
        },
        '5': {
          title: 'Perancangan Entity Relationship Diagram Toko Online',
          subject: 'Basis Data & SQL (MP-RPL-02)',
          teacher: 'Budi Santoso, S.Kom.',
          deadline: 'Jumat, 28 Februari 2025 • 18:00 WIB',
          status: 'Tuntas',
          isUrgent: false
        },
        '6': {
          title: 'Implementasi Prototyping Figma Mobile App',
          subject: 'Dasar Desain Grafis (MP-RPL-04)',
          teacher: 'Hendra Wijaya, S.Pd.',
          deadline: 'Selasa, 25 Februari 2025 • 23:59 WIB',
          status: 'Tuntas',
          isUrgent: false
        },
        '7': {
          title: 'Kalkulus Differensial untuk Grafika Komputer',
          subject: 'Matematika Terapan (MU-RPL-05)',
          teacher: 'Dra. Nurul Hidayati',
          deadline: 'Kamis, 20 Februari 2025 • 15:00 WIB',
          status: 'Tuntas',
          isUrgent: false
        },
        '8': {
          title: 'Struktur Dasar Pemrograman Prosedural ke Objek',
          subject: 'Pemodelan Perangkat Lunak (MP-RPL-03)',
          teacher: 'Budi Santoso, S.Kom.',
          deadline: 'Sabtu, 15 Februari 2025 • 23:59 WIB',
          status: 'Tuntas',
          isUrgent: false
        }
      };

      // Toggle Views (Table vs Grid)
      btnViewTable.addEventListener('click', () => {
        btnViewTable.classList.add('bg-surface-container-lowest', 'shadow-sm', 'text-primary');
        btnViewTable.classList.remove('text-on-surface-variant');
        btnViewGrid.classList.remove('bg-surface-container-lowest', 'shadow-sm', 'text-primary');
        btnViewGrid.classList.add('text-on-surface-variant');

        tableView.classList.remove('hidden');
        gridView.classList.add('hidden');
      });

      btnViewGrid.addEventListener('click', () => {
        btnViewGrid.classList.add('bg-surface-container-lowest', 'shadow-sm', 'text-primary');
        btnViewGrid.classList.remove('text-on-surface-variant');
        btnViewTable.classList.remove('bg-surface-container-lowest', 'shadow-sm', 'text-primary');
        btnViewTable.classList.add('text-on-surface-variant');

        gridView.classList.remove('hidden');
        tableView.classList.add('hidden');
      });

      // Open Modal Handler
      function openModal(taskId) {
        const data = taskDatabase[taskId] || taskDatabase['1'];
        modalTaskTitle.textContent = data.title;
        modalSubject.textContent = data.subject;
        modalTeacher.textContent = data.teacher;
        modalDeadline.innerHTML = `<span class="material-symbols-outlined text-[18px]">alarm</span> ${data.deadline}`;

        if (data.status === 'Tuntas') {
          modalStatusBanner.className = 'p-space-md rounded-xl bg-tertiary-fixed/30 flex items-center justify-between gap-space-md';
          modalStatusBadge.className = 'font-label-md text-label-md font-bold text-tertiary';
          modalStatusBadge.textContent = 'Status: Tuntas (Telah Dinilai)';
        } else {
          modalStatusBanner.className = 'p-space-md rounded-xl bg-amber-50 flex items-center justify-between gap-space-md';
          modalStatusBadge.className = 'font-label-md text-label-md font-bold text-amber-800';
          modalStatusBadge.textContent = 'Status: Belum Tuntas';
        }

        modal.classList.remove('hidden');
        modal.classList.add('flex');
        document.body.style.overflow = 'hidden';
      }

      function closeModal() {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        document.body.style.overflow = '';
      }

      // Attach button clicks to modal
      document.querySelectorAll('.btn-detail').forEach(button => {
        button.addEventListener('click', (e) => {
          e.stopPropagation();
          const taskId = button.getAttribute('data-task-id');
          openModal(taskId);
        });
      });

      // Table row clicks to modal
      document.querySelectorAll('#taskTableBody tr').forEach(row => {
        row.addEventListener('click', (e) => {
          if (e.target.closest('button')) return;
          const taskId = row.getAttribute('data-task-id');
          openModal(taskId);
        });
      });

      modalClose.addEventListener('click', closeModal);
      modalCloseBottom.addEventListener('click', closeModal);
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
      });

      // Filtering Mechanism
      function applyFilters() {
        const query = searchInput.value.toLowerCase().trim();
        const selectedSubject = filterSubject.value;
        const selectedStatus = filterStatus.value;

        const rows = document.querySelectorAll('#taskTableBody tr');
        rows.forEach(row => {
          const title = row.querySelector('.font-headline-sm').textContent.toLowerCase();
          const sub = row.getAttribute('data-subject');
          const status = row.getAttribute('data-status');

          const matchQuery = title.includes(query);
          const matchSub = selectedSubject === 'all' || sub.toLowerCase().includes(selectedSubject.toLowerCase());
          const matchStatus = selectedStatus === 'all' || status === selectedStatus;

          if (matchQuery && matchSub && matchStatus) {
            row.style.display = '';
          } else {
            row.style.display = 'none';
          }
        });
      }

      searchInput.addEventListener('input', applyFilters);
      filterSubject.addEventListener('change', applyFilters);
      filterStatus.addEventListener('change', applyFilters);

      resetBtn.addEventListener('click', () => {
        searchInput.value = '';
        filterSubject.value = 'all';
        filterStatus.value = 'all';
        filterDeadline.value = 'all';
        applyFilters();
      });
    })();