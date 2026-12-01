let currentRowElement = null;

  function openAddModal() {
    document.getElementById('modalTambahSiswa').classList.remove('hidden');
    document.getElementById('addNama').focus();
  }
  function closeAddModal() {
    document.getElementById('modalTambahSiswa').classList.add('hidden');
  }

  function submitAddStudent() {
    const nama = document.getElementById('addNama').value;
    const nis = document.getElementById('addNIS').value;
    const nisn = document.getElementById('addNISN').value;
    const kelas = document.getElementById('addKelas').value;
    const jurusan = document.getElementById('addJurusan').value;
    const email = document.getElementById('addEmail').value || `${nama.toLowerCase().replace(/\s+/g, '.')}@student.sch.id`;
    const status = document.getElementById('addStatus').value;

    const tbody = document.getElementById('studentTableBody');
    const newId = Date.now();
    const newRow = document.createElement('tr');
    newRow.className = 'hover:bg-surface-container-low/60 transition-colors animate-pulse';
    newRow.setAttribute('data-id', newId);
    newRow.setAttribute('data-nama', nama);
    newRow.setAttribute('data-nis', nis);
    newRow.setAttribute('data-nisn', nisn);
    newRow.setAttribute('data-kelas', kelas);
    newRow.setAttribute('data-jurusan', jurusan);
    newRow.setAttribute('data-email', email);
    newRow.setAttribute('data-status', status);

    const statusBadge = status === 'Aktif' 
      ? `<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-tertiary-fixed/30 text-tertiary font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-tertiary"></span>Aktif</span>`
      : `<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-error-container text-error font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-error"></span>Nonaktif</span>`;

    newRow.innerHTML = `
      <td class="py-3.5 px-4 text-center text-outline font-label-md">Baru</td>
      <td class="py-3.5 px-4">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-bold text-label-md">
            ${nama.charAt(0).toUpperCase()}
          </div>
          <div>
            <span class="font-headline-sm text-headline-sm text-on-surface block leading-tight font-semibold">${nama}</span>
            <span class="font-body-sm text-body-sm text-outline">${email}</span>
          </div>
        </div>
      </td>
      <td class="py-3.5 px-4">
        <span class="font-label-md text-label-md font-semibold text-on-surface">${nis}</span>
        <span class="block font-body-sm text-body-sm text-outline">${nisn}</span>
      </td>
      <td class="py-3.5 px-4">
        <span class="px-2.5 py-1 rounded bg-surface-container-high font-label-sm text-label-sm font-semibold text-on-surface-variant">${kelas}</span>
      </td>
      <td class="py-3.5 px-4">
        <div class="flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-primary-container"></span>
          <span class="font-body-md text-body-md text-on-surface">${jurusan}</span>
        </div>
      </td>
      <td class="py-3.5 px-4 text-center">
        ${statusBadge}
      </td>
      <td class="py-3.5 px-4 text-center">
        <div class="inline-flex items-center justify-center gap-1.5">
          <button onclick="openDetailModal(this)" class="p-1.5 rounded-lg text-outline hover:text-primary hover:bg-surface-container transition-all flex items-center justify-center" title="Lihat Detail">
            <span class="material-symbols-outlined text-[19px]">visibility</span>
          </button>
          <button onclick="openEditModal(this)" class="p-1.5 rounded-lg text-outline hover:text-secondary hover:bg-surface-container transition-all flex items-center justify-center" title="Edit Siswa">
            <span class="material-symbols-outlined text-[19px]">edit_note</span>
          </button>
          <button onclick="openDeleteModal(this)" class="p-1.5 rounded-lg text-outline hover:text-error hover:bg-error-container transition-all flex items-center justify-center" title="Hapus Siswa">
            <span class="material-symbols-outlined text-[19px]">delete_outline</span>
          </button>
        </div>
      </td>
    `;

    tbody.insertBefore(newRow, tbody.firstChild);
    closeAddModal();
    setTimeout(() => newRow.classList.remove('animate-pulse'), 1200);
  }

  function openDetailModal(btn) {
    const tr = btn.closest('tr');
    const nama = tr.getAttribute('data-nama');
    const nis = tr.getAttribute('data-nis');
    const nisn = tr.getAttribute('data-nisn');
    const kelas = tr.getAttribute('data-kelas');
    const jurusan = tr.getAttribute('data-jurusan');
    const email = tr.getAttribute('data-email');
    const status = tr.getAttribute('data-status');
    const avatarImg = tr.querySelector('img');

    document.getElementById('detailNama').textContent = nama;
    document.getElementById('detailEmail').textContent = email;
    document.getElementById('detailNIS').textContent = nis;
    document.getElementById('detailNISN').textContent = nisn;
    document.getElementById('detailKelas').textContent = kelas;
    document.getElementById('detailJurusan').textContent = jurusan;
    document.getElementById('detailBadgeKelas').textContent = kelas;
    
    const badgeStatus = document.getElementById('detailBadgeStatus');
    if (status === 'Aktif') {
      badgeStatus.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-tertiary-fixed/30 text-tertiary font-label-sm text-label-sm font-semibold';
      badgeStatus.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-tertiary"></span>Aktif';
    } else {
      badgeStatus.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-error-container text-error font-label-sm text-label-sm font-semibold';
      badgeStatus.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-error"></span>Nonaktif';
    }

    const avatarDiv = document.getElementById('detailAvatar');
    if (avatarImg) {
      avatarDiv.innerHTML = `<img src="${avatarImg.src}" class="w-full h-full object-cover" />`;
    } else {
      avatarDiv.innerHTML = `<span>${nama.charAt(0).toUpperCase()}</span>`;
    }

    document.getElementById('modalDetailSiswa').classList.remove('hidden');
  }
  function closeDetailModal() {
    document.getElementById('modalDetailSiswa').classList.add('hidden');
  }

  function openEditModal(btn) {
    currentRowElement = btn.closest('tr');
    document.getElementById('editNama').value = currentRowElement.getAttribute('data-nama');
    document.getElementById('editNIS').value = currentRowElement.getAttribute('data-nis');
    document.getElementById('editNISN').value = currentRowElement.getAttribute('data-nisn');
    document.getElementById('editKelas').value = currentRowElement.getAttribute('data-kelas');
    document.getElementById('editJurusan').value = currentRowElement.getAttribute('data-jurusan');
    document.getElementById('editEmail').value = currentRowElement.getAttribute('data-email');
    document.getElementById('editStatus').value = currentRowElement.getAttribute('data-status');
    document.getElementById('modalEditSiswa').classList.remove('hidden');
  }
  function closeEditModal() {
    document.getElementById('modalEditSiswa').classList.add('hidden');
  }

  function submitEditStudent() {
    if (!currentRowElement) return;
    const nama = document.getElementById('editNama').value;
    const nis = document.getElementById('editNIS').value;
    const nisn = document.getElementById('editNISN').value;
    const kelas = document.getElementById('editKelas').value;
    const jurusan = document.getElementById('editJurusan').value;
    const email = document.getElementById('editEmail').value;
    const status = document.getElementById('editStatus').value;

    currentRowElement.setAttribute('data-nama', nama);
    currentRowElement.setAttribute('data-nis', nis);
    currentRowElement.setAttribute('data-nisn', nisn);
    currentRowElement.setAttribute('data-kelas', kelas);
    currentRowElement.setAttribute('data-jurusan', jurusan);
    currentRowElement.setAttribute('data-email', email);
    currentRowElement.setAttribute('data-status', status);

    currentRowElement.children[1].querySelector('span.font-headline-sm').textContent = nama;
    currentRowElement.children[1].querySelector('span.font-body-sm').textContent = email;
    currentRowElement.children[2].children[0].textContent = nis;
    currentRowElement.children[2].children[1].textContent = nisn;
    currentRowElement.children[3].children[0].textContent = kelas;
    currentRowElement.children[4].querySelector('span.font-body-md').textContent = jurusan;

    const statusCell = currentRowElement.children[5];
    if (status === 'Aktif') {
      statusCell.innerHTML = `<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-tertiary-fixed/30 text-tertiary font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-tertiary"></span>Aktif</span>`;
    } else {
      statusCell.innerHTML = `<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-error-container text-error font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-error"></span>Nonaktif</span>`;
    }

    closeEditModal();
  }

  function openDeleteModal(btn) {
    currentRowElement = btn.closest('tr');
    const nama = currentRowElement.getAttribute('data-nama');
    document.getElementById('deleteStudentName').textContent = nama;
    document.getElementById('modalHapusSiswa').classList.remove('hidden');
  }
  function closeDeleteModal() {
    document.getElementById('modalHapusSiswa').classList.add('hidden');
  }
  function confirmDeleteStudent() {
    if (currentRowElement) {
      currentRowElement.remove();
      currentRowElement = null;
    }
    closeDeleteModal();
  }

  function filterTable() {
    const search = document.getElementById('tableSearch')?.value.toLowerCase() || '';
    const kelas = document.getElementById('filterKelasSelect')?.value || 'Semua';
    const jurusan = document.getElementById('filterJurusanSelect')?.value || 'Semua';
    const status = document.getElementById('filterStatusSelect')?.value || 'Semua';

    const rows = document.querySelectorAll('#studentTableBody tr');
    rows.forEach(r => {
      const rNama = (r.getAttribute('data-nama') || '').toLowerCase();
      const rNIS = (r.getAttribute('data-nis') || '').toLowerCase();
      const rNISN = (r.getAttribute('data-nisn') || '').toLowerCase();
      const rKelas = r.getAttribute('data-kelas') || '';
      const rJurusan = r.getAttribute('data-jurusan') || '';
      const rStatus = r.getAttribute('data-status') || '';

      const matchSearch = rNama.includes(search) || rNIS.includes(search) || rNISN.includes(search);
      const matchKelas = kelas === 'Semua' || rKelas.startsWith(kelas);
      const matchJurusan = jurusan === 'Semua' || rJurusan.includes(jurusan);
      const matchStatus = status === 'Semua' || rStatus === status;

      r.style.display = (matchSearch && matchKelas && matchJurusan && matchStatus) ? '' : 'none';
    });
  }

  function exportTable() {
    alert('Ekspor data siswa dalam format spreadsheet (.xlsx) siap diunduh.');
  }