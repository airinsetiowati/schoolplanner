const backdrop = document.getElementById('modal-backdrop');
    const modalCreate = document.getElementById('modal-create');
    const modalDetail = document.getElementById('modal-detail');
    const modalEdit = document.getElementById('modal-edit');
    const modalDelete = document.getElementById('modal-delete');

    function closeAllModals() {
      if (backdrop) backdrop.classList.add('hidden');
      if (modalCreate) modalCreate.classList.add('hidden');
      if (modalDetail) modalDetail.classList.add('hidden');
      if (modalEdit) modalEdit.classList.add('hidden');
      if (modalDelete) modalDelete.classList.add('hidden');
    }

    if (backdrop) {
      backdrop.addEventListener('click', closeAllModals);
    }

    // Modal Create Open
    const btnOpenCreate = document.getElementById('btn-open-create-modal');
    if (btnOpenCreate) {
      btnOpenCreate.addEventListener('click', () => {
        closeAllModals();
        backdrop.classList.remove('hidden');
        modalCreate.classList.remove('hidden');
      });
    }

    // Modal Detail
    function openDetailModal(nama, tingkat, jurusan, wali, siswa, ruang) {
      closeAllModals();
      document.getElementById('detail-modal-title').textContent = 'Detail Rombongan Belajar - ' + nama;
      document.getElementById('detail-tingkat').textContent = tingkat;
      document.getElementById('detail-jurusan').textContent = jurusan;
      document.getElementById('detail-siswa').textContent = siswa;
      document.getElementById('detail-ruang').textContent = ruang;
      document.getElementById('detail-wali').textContent = wali;

      backdrop.classList.remove('hidden');
      modalDetail.classList.remove('hidden');
    }

    // Modal Edit
    function openEditModal(nama, tingkat, jurusan, wali, ruang, kapasitas) {
      closeAllModals();
      document.getElementById('edit-input-nama').value = nama;
      document.getElementById('edit-select-tingkat').value = tingkat;
      document.getElementById('edit-select-jurusan').value = jurusan;
      document.getElementById('edit-select-wali').value = wali;
      document.getElementById('edit-input-ruang').value = ruang;
      document.getElementById('edit-input-kapasitas').value = kapasitas;

      backdrop.classList.remove('hidden');
      modalEdit.classList.remove('hidden');
    }

    // Modal Delete
    let pendingDeleteTarget = '';
    function openDeleteModal(nama, siswaCount) {
      closeAllModals();
      pendingDeleteTarget = nama;
      document.getElementById('delete-modal-subtitle').textContent = 'Kelas: ' + nama;
      document.getElementById('delete-modal-text').textContent = 'Apakah Anda yakin ingin menghapus kelas ' + nama + '? Tindakan ini akan melepas asosiasi ' + siswaCount + ' siswa dari rombel.';
      
      backdrop.classList.remove('hidden');
      modalDelete.classList.remove('hidden');
    }

    function confirmDeleteAction() {
      alert('Kelas ' + pendingDeleteTarget + ' berhasil dihapus dari sistem!');
      closeAllModals();
    }

    function handleFormSubmit(event, message) {
      event.preventDefault();
      alert(message);
      closeAllModals();
    }

    // Simple search filter simulation
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      searchInput.addEventListener('input', function(e) {
        const query = e.target.value.toLowerCase();
        const rows = document.querySelectorAll('tbody tr');
        rows.forEach(row => {
          const text = row.innerText.toLowerCase();
          row.style.display = text.includes(query) ? '' : 'none';
        });
      });
    }