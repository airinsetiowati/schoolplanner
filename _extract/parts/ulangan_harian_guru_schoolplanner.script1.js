function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  }

  function openDetailModal(nama, mapel, kelas, waktu, info) {
    document.getElementById('detNama').innerText = nama;
    document.getElementById('detMapel').innerText = mapel;
    document.getElementById('detKelas').innerText = kelas;
    document.getElementById('detWaktu').innerText = waktu;
    document.getElementById('detInfo').innerText = info;
    openModal('modalDetail');
  }

  function openEditModal(nama, mapel, kelas, tgl, mulai, selesai, deskripsi) {
    document.getElementById('editNama').value = nama;
    document.getElementById('editMapel').value = mapel;
    document.getElementById('editKelas').value = kelas;
    document.getElementById('editTanggal').value = tgl;
    document.getElementById('editMulai').value = mulai;
    document.getElementById('editSelesai').value = selesai;
    document.getElementById('editDeskripsi').value = deskripsi;
    openModal('modalEdit');
  }

  let itemNameToDelete = '';
  function openDeleteModal(nama) {
    itemNameToDelete = nama;
    document.getElementById('hapusNamaTarget').innerText = '"' + nama + '"';
    openModal('modalHapus');
  }

  function confirmDeleteAction() {
    closeModal('modalHapus');
    alert('Jadwal ulangan ' + itemNameToDelete + ' berhasil dihapus dari sistem.');
  }

  function handleFormSubmit(e, message) {
    e.preventDefault();
    alert(message);
    closeModal('modalTambah');
    closeModal('modalEdit');
  }

  function resetFilters() {
    document.getElementById('filterMapel').value = 'all';
    document.getElementById('filterKelas').value = 'all';
    document.getElementById('filterStatus').value = 'all';
    document.getElementById('searchInput').value = '';
    filterTable();
  }

  // Filter & Search table handler
  function filterTable() {
    const searchVal = document.getElementById('searchInput').value.toLowerCase();
    const mapelVal = document.getElementById('filterMapel').value.toLowerCase();
    const kelasVal = document.getElementById('filterKelas').value.toLowerCase();
    const statusVal = document.getElementById('filterStatus').value.toLowerCase();

    const rows = document.querySelectorAll('#examTableBody tr');
    rows.forEach(row => {
      const text = row.innerText.toLowerCase();
      const matchSearch = text.includes(searchVal);
      const matchMapel = mapelVal === 'all' || text.includes(mapelVal);
      const matchKelas = kelasVal === 'all' || text.includes(kelasVal);
      const matchStatus = statusVal === 'all' || text.includes(statusVal);

      if (matchSearch && matchMapel && matchKelas && matchStatus) {
        row.style.display = '';
      } else {
        row.style.display = 'none';
      }
    });
  }

  document.getElementById('searchInput')?.addEventListener('input', filterTable);
  document.getElementById('filterMapel')?.addEventListener('change', filterTable);
  document.getElementById('filterKelas')?.addEventListener('change', filterTable);
  document.getElementById('filterStatus')?.addEventListener('change', filterTable);