(function initTugasPortal() {
    // Modal Elements
    const modalTambah = document.getElementById('modalTambahTugas');
    const modalDetail = document.getElementById('modalDetailTugas');
    const modalEdit = document.getElementById('modalEditTugas');
    const modalHapus = document.getElementById('modalHapusTugas');

    // Action Triggers
    const btnOpenTambah = document.getElementById('btnOpenTambahTugas');
    const formTambah = document.getElementById('formTambahTugas');
    const formEdit = document.getElementById('formEditTugas');

    let currentRowToDelete = null;

    // Open Tambah Tugas
    if (btnOpenTambah) {
      btnOpenTambah.addEventListener('click', () => {
        modalTambah.classList.remove('hidden');
      });
    }

    // Generic Close Buttons
    document.querySelectorAll('.closeModalTambah').forEach(btn => {
      btn.addEventListener('click', () => modalTambah.classList.add('hidden'));
    });
    document.querySelectorAll('.closeModalDetail').forEach(btn => {
      btn.addEventListener('click', () => modalDetail.classList.add('hidden'));
    });
    document.querySelectorAll('.closeModalEdit').forEach(btn => {
      btn.addEventListener('click', () => modalEdit.classList.add('hidden'));
    });
    document.querySelectorAll('.closeModalHapus').forEach(btn => {
      btn.addEventListener('click', () => {
        modalHapus.classList.add('hidden');
        currentRowToDelete = null;
      });
    });

    // Form Tambah submit simulation
    formTambah.addEventListener('submit', (e) => {
      e.preventDefault();
      modalTambah.classList.add('hidden');
      formTambah.reset();
    });

    // Form Edit submit simulation
    formEdit.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('editTaskId').value;
      const targetRow = document.querySelector(`tr[data-id="${id}"]`);
      if (targetRow) {
        const newTitle = document.getElementById('editJudul').value;
        const newMapel = document.getElementById('editMapel').value;
        const newKelas = document.getElementById('editKelas').value;
        const newDeadline = document.getElementById('editDeadline').value;
        const newStatus = document.getElementById('editStatus').value;

        targetRow.setAttribute('data-nama', newTitle);
        targetRow.setAttribute('data-mapel', newMapel);
        targetRow.setAttribute('data-kelas', newKelas);
        targetRow.setAttribute('data-deadline', newDeadline);
        targetRow.setAttribute('data-status', newStatus);

        targetRow.querySelector('.font-headline-sm').textContent = newTitle;
        targetRow.querySelector('td:nth-child(3) .font-label-lg').textContent = newMapel;
        targetRow.querySelector('td:nth-child(4) span').textContent = newKelas;
        targetRow.querySelector('td:nth-child(5) span:nth-child(2)').textContent = newDeadline;
      }
      modalEdit.classList.add('hidden');
    });

    // Row Actions Delegator (Lihat, Edit, Hapus)
    const tableBody = document.getElementById('tugasTableBody');
    tableBody.addEventListener('click', (e) => {
      const btnLihat = e.target.closest('.btnLihat');
      const btnEdit = e.target.closest('.btnEdit');
      const btnHapus = e.target.closest('.btnHapus');
      const row = e.target.closest('tr');

      if (!row) return;

      // 1. LIHAT MODAL
      if (btnLihat) {
        const nama = row.getAttribute('data-nama');
        const mapel = row.getAttribute('data-mapel');
        const kelas = row.getAttribute('data-kelas');
        const deadline = row.getAttribute('data-deadline');
        const total = row.getAttribute('data-total');

        document.getElementById('detailNamaTugas').textContent = nama;
        document.getElementById('detailMapel').textContent = mapel;
        document.getElementById('detailKelas').textContent = kelas;
        document.getElementById('detailDeadline').textContent = deadline;
        document.getElementById('detailTotalSiswa').textContent = total;

        modalDetail.classList.remove('hidden');
      }

      // 2. EDIT MODAL
      if (btnEdit) {
        const id = row.getAttribute('data-id');
        const nama = row.getAttribute('data-nama');
        const desc = row.getAttribute('data-desc');
        const mapel = row.getAttribute('data-mapel');
        const kelas = row.getAttribute('data-kelas');
        const deadline = row.getAttribute('data-deadline');
        const status = row.getAttribute('data-status');

        document.getElementById('editTaskId').value = id;
        document.getElementById('editJudul').value = nama;
        document.getElementById('editDeskripsi').value = desc || '';
        document.getElementById('editMapel').value = mapel;
        document.getElementById('editKelas').value = kelas;
        document.getElementById('editDeadline').value = deadline;
        document.getElementById('editStatus').value = status;

        modalEdit.classList.remove('hidden');
      }

      // 3. HAPUS MODAL
      if (btnHapus) {
        currentRowToDelete = row;
        const nama = row.getAttribute('data-nama');
        document.getElementById('hapusTugasNama').textContent = `"${nama}"`;
        modalHapus.classList.remove('hidden');
      }
    });

    // Delete Confirmation
    document.getElementById('btnConfirmDelete').addEventListener('click', () => {
      if (currentRowToDelete) {
        currentRowToDelete.remove();
        currentRowToDelete = null;
      }
      modalHapus.classList.add('hidden');
    });

    // Student Status Toggle inside Detail Modal
    const studentListContainer = document.getElementById('studentDetailList');
    function updateDetailStats() {
      let tuntas = 0;
      let belum = 0;
      studentListContainer.querySelectorAll('.status-badge').forEach(badge => {
        if (badge.textContent.includes('Tuntas') && !badge.textContent.includes('Belum')) {
          tuntas++;
        } else {
          belum++;
        }
      });
      document.getElementById('detailStatTuntas').textContent = tuntas;
      document.getElementById('detailStatBelum').textContent = belum;
    }

    studentListContainer.addEventListener('click', (e) => {
      const toggleBtn = e.target.closest('.btnToggleStatus');
      const badgeElem = e.target.closest('.status-badge');
      const row = e.target.closest('tr');

      if ((toggleBtn || badgeElem) && row) {
        const currentBadge = row.querySelector('.status-badge');
        const isCurrentlyTuntas = currentBadge.textContent.includes('Tuntas') && !currentBadge.textContent.includes('Belum');

        if (isCurrentlyTuntas) {
          // Switch to Belum Tuntas
          currentBadge.className = 'status-badge inline-flex items-center gap-1.5 px-space-md py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant font-label-sm text-label-sm font-semibold cursor-pointer';
          currentBadge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-secondary"></span><span>Belum Tuntas</span>';
        } else {
          // Switch to Tuntas
          currentBadge.className = 'status-badge inline-flex items-center gap-1.5 px-space-md py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-sm text-label-sm font-semibold cursor-pointer';
          currentBadge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-tertiary"></span><span>Tuntas</span>';
        }
        updateDetailStats();
      }
    });

    // Filter and Search in Main Assignment Table
    const searchInput = document.getElementById('searchInput');
    const filterMapel = document.getElementById('filterMapel');
    const filterKelas = document.getElementById('filterKelas');
    const filterStatus = document.getElementById('filterStatus');

    function applyFilters() {
      const q = searchInput.value.toLowerCase().trim();
      const mapel = filterMapel.value;
      const kelas = filterKelas.value;
      const status = filterStatus.value;

      const rows = tableBody.querySelectorAll('tr');
      rows.forEach(row => {
        const rowNama = row.getAttribute('data-nama').toLowerCase();
        const rowMapel = row.getAttribute('data-mapel');
        const rowKelas = row.getAttribute('data-kelas');
        const rowStatus = row.getAttribute('data-status');

        const matchSearch = rowNama.includes(q) || rowMapel.toLowerCase().includes(q) || rowKelas.toLowerCase().includes(q);
        const matchMapel = (mapel === 'all') || (rowMapel === mapel);
        const matchKelas = (kelas === 'all') || (rowKelas === kelas);
        const matchStatus = (status === 'all') || (rowStatus === status);

        if (matchSearch && matchMapel && matchKelas && matchStatus) {
          row.style.display = '';
        } else {
          row.style.display = 'none';
        }
      });
    }

    searchInput.addEventListener('input', applyFilters);
    filterMapel.addEventListener('change', applyFilters);
    filterKelas.addEventListener('change', applyFilters);
    filterStatus.addEventListener('change', applyFilters);

    // Search inside Detail Modal
    const searchSiswaInput = document.getElementById('searchSiswaInput');
    searchSiswaInput.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      studentListContainer.querySelectorAll('.student-row').forEach(row => {
        const name = row.querySelector('.student-name').textContent.toLowerCase();
        const nisn = row.querySelector('.student-nisn').textContent.toLowerCase();
        if (name.includes(q) || nisn.includes(q)) {
          row.style.display = '';
        } else {
          row.style.display = 'none';
        }
      });
    });

  })();