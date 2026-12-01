function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
      modal.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
      modal.classList.add('hidden');
      document.body.style.overflow = '';
    }
  }

  function handleFormSubmit(event, modalId) {
    event.preventDefault();
    closeModal(modalId);
    // Simple feedback snackbar imitation
    const toast = document.createElement('div');
    toast.className = 'fixed bottom-6 right-6 z-50 bg-inverse-surface text-inverse-on-surface px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 font-label-lg text-label-lg animate-bounce';
    toast.innerHTML = '<span class="material-symbols-outlined text-tertiary-fixed text-[20px]">check_circle</span> Data jurusan berhasil diperbarui.';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  }

  function viewJurusan(kode, nama, sub, rombel, siswa) {
    document.getElementById('detail-badge').innerText = kode;
    document.getElementById('detail-title').innerText = nama;
    document.getElementById('detail-sub').innerText = sub;
    document.getElementById('detail-rombel').innerText = rombel;
    document.getElementById('detail-siswa').innerText = siswa;
    openModal('modal-detail');
  }

  function editJurusan(kode, nama, desc, status) {
    document.getElementById('edit-kode').value = kode;
    document.getElementById('edit-nama').value = nama;
    document.getElementById('edit-desc').value = desc;
    document.getElementById('edit-status').value = status;
    openModal('modal-edit');
  }

  let activeDeleteTarget = '';
  function deleteJurusan(kode, nama) {
    activeDeleteTarget = nama;
    document.getElementById('delete-text').innerText = 'Apakah Anda yakin ingin menghapus data jurusan "' + nama + ' (' + kode + ')"?';
    openModal('modal-delete');
  }

  function confirmDelete() {
    closeModal('modal-delete');
    const toast = document.createElement('div');
    toast.className = 'fixed bottom-6 right-6 z-50 bg-inverse-surface text-inverse-on-surface px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 font-label-lg text-label-lg';
    toast.innerHTML = '<span class="material-symbols-outlined text-error text-[20px]">delete</span> Program jurusan ' + activeDeleteTarget + ' berhasil dihapus.';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  }

  function filterTable() {
    const input = document.getElementById('searchInput').value.toLowerCase();
    const status = document.getElementById('statusFilter').value.toLowerCase();
    const table = document.getElementById('jurusanTable');
    const rows = table.getElementsByTagName('tbody')[0].getElementsByTagName('tr');

    for (let i = 0; i < rows.length; i++) {
      const kode = rows[i].cells[1].textContent.toLowerCase();
      const nama = rows[i].cells[2].textContent.toLowerCase();
      const statusText = rows[i].cells[5].textContent.toLowerCase();

      const matchesSearch = kode.includes(input) || nama.includes(input);
      const matchesStatus = (status === 'all') || statusText.includes(status);

      if (matchesSearch && matchesStatus) {
        rows[i].style.display = '';
      } else {
        rows[i].style.display = 'none';
      }
    }
  }

  function resetFilters() {
    document.getElementById('searchInput').value = '';
    document.getElementById('statusFilter').value = 'all';
    filterTable();
  }