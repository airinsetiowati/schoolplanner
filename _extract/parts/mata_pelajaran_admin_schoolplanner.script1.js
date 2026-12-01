function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }

  // Interactive Detail Viewer
  function viewDetail(kode, nama, kategori, guru, kelas, beban, status, deskripsi) {
    document.getElementById('detailKodeMapel').textContent = kode;
    document.getElementById('detailNamaMapel').textContent = nama;
    document.getElementById('detailBadgeCategory').textContent = kategori;
    document.getElementById('detailGuru').textContent = guru;
    document.getElementById('detailBeban').textContent = beban;
    document.getElementById('detailStatus').textContent = status;
    document.getElementById('detailDeskripsi').textContent = deskripsi;

    // Render classes as badges
    const kelasContainer = document.getElementById('detailDaftarKelas');
    kelasContainer.innerHTML = '';
    const arrKelas = kelas.split(', ');
    arrKelas.forEach(k => {
      const span = document.createElement('span');
      span.className = 'px-2.5 py-1 bg-surface-container font-label-sm text-label-sm text-on-surface-variant font-medium rounded-md';
      span.textContent = k;
      kelasContainer.appendChild(span);
    });

    openModal('modalDetailMapel');
  }

  // Edit Modal Pre-filling
  function editSubject(kode, nama, guruSubstr, kategori, jp, status) {
    document.getElementById('editKode').value = kode;
    document.getElementById('editNama').value = nama;
    document.getElementById('editJP').value = jp;

    const selectGuru = document.getElementById('editGuru');
    for (let i = 0; i < selectGuru.options.length; i++) {
      if (selectGuru.options[i].value.includes(guruSubstr)) {
        selectGuru.selectedIndex = i;
        break;
      }
    }

    const selectKategori = document.getElementById('editKategori');
    for (let i = 0; i < selectKategori.options.length; i++) {
      if (selectKategori.options[i].value === kategori) {
        selectKategori.selectedIndex = i;
        break;
      }
    }

    if (status === 'Aktif') {
      document.getElementById('statusAktif').checked = true;
    } else {
      document.getElementById('statusNonaktif').checked = true;
    }

    openModal('modalEditMapel');
  }

  // Delete Action Confirm
  let activeDeleteCode = '';
  function confirmDelete(kode, nama) {
    activeDeleteCode = kode;
    document.getElementById('deleteSubjectCode').textContent = kode;
    document.getElementById('deleteSubjectName').textContent = nama;
    openModal('modalDeleteConfirm');
  }

  function executeDelete() {
    closeModal('modalDeleteConfirm');
    // Notification feedback simulation
    alert('Mata pelajaran ' + activeDeleteCode + ' berhasil dinonaktifkan/dihapus.');
  }

  function submitAddForm() {
    closeModal('modalAddMapel');
    alert('Data mata pelajaran baru berhasil ditambahkan.');
  }

  function submitEditForm() {
    closeModal('modalEditMapel');
    alert('Perubahan data mata pelajaran berhasil disimpan.');
  }

  // Live filter simulation
  const searchInput = document.getElementById('searchInput');
  const filterGuru = document.getElementById('filterGuru');
  const filterKelas = document.getElementById('filterKelas');
  const filterStatus = document.getElementById('filterStatus');

  function applyFilters() {
    const q = searchInput.value.toLowerCase();
    const g = filterGuru.value.toLowerCase();
    const k = filterKelas.value.toLowerCase();
    const s = filterStatus.value.toLowerCase();

    const rows = document.querySelectorAll('#mapelTable tbody tr');
    rows.forEach(row => {
      const text = row.innerText.toLowerCase();
      const matchSearch = !q || text.includes(q);
      const matchGuru = !g || text.includes(g);
      const matchKelas = !k || text.includes(k.replace('kelas ', ''));
      const matchStatus = !s || text.includes(s);

      if (matchSearch && matchGuru && matchKelas && matchStatus) {
        row.style.display = '';
      } else {
        row.style.display = 'none';
      }
    });
  }

  searchInput.addEventListener('input', applyFilters);
  filterGuru.addEventListener('change', applyFilters);
  filterKelas.addEventListener('change', applyFilters);
  filterStatus.addEventListener('change', applyFilters);