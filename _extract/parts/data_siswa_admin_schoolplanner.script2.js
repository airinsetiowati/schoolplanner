function toggleFormHighlight() {
    const formSection = document.getElementById('formSection');
    const inputNama = document.getElementById('inputNama');
    if (formSection) {
      formSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
      inputNama.focus();
    }
  }

  function handleSaveStudent() {
    const nama = document.getElementById('inputNama').value;
    const nis = document.getElementById('inputNIS').value;
    const nisn = document.getElementById('inputNISN').value;
    const kelas = document.getElementById('inputKelas').value;
    const jurusan = document.getElementById('inputJurusan').value;
    const email = document.getElementById('inputEmail').value || `${nama.toLowerCase().replace(/\s+/g, '.')}@student.sch.id`;

    if (!nama || !nis || !kelas || !jurusan) {
      return;
    }

    const tbody = document.getElementById('studentTableBody');
    const newRow = document.createElement('tr');
    newRow.className = "hover:bg-surface-container-low/60 transition-colors animate-pulse";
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
        <span class="block font-body-sm text-body-sm text-outline">${nisn || '-'}</span>
      </td>
      <td class="py-3.5 px-4">
        <span class="px-2 py-1 rounded bg-surface-container-high font-label-sm text-label-sm font-semibold text-on-surface-variant">${kelas}</span>
      </td>
      <td class="py-3.5 px-4">
        <div class="flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-primary-container"></span>
          <span class="font-body-md text-body-md text-on-surface">${jurusan}</span>
        </div>
      </td>
      <td class="py-3.5 px-4 text-center">
        <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-tertiary-fixed/30 text-tertiary font-label-sm text-label-sm font-semibold">
          <span class="w-1.5 h-1.5 rounded-full bg-tertiary"></span>
          Aktif
        </span>
      </td>
      <td class="py-3.5 px-4">
        <div class="flex items-center justify-center gap-1">
          <button title="Lihat Profil" class="p-1.5 rounded-lg text-outline hover:text-primary hover:bg-surface-container transition-all">
            <span class="material-symbols-outlined text-[19px]">visibility</span>
          </button>
          <button title="Edit Siswa" class="p-1.5 rounded-lg text-outline hover:text-secondary hover:bg-surface-container transition-all">
            <span class="material-symbols-outlined text-[19px]">edit_note</span>
          </button>
          <button title="Hapus Data" class="p-1.5 rounded-lg text-outline hover:text-error hover:bg-error-container transition-all" onclick="this.closest('tr').remove()">
            <span class="material-symbols-outlined text-[19px]">delete_outline</span>
          </button>
        </div>
      </td>
    `;

    tbody.insertBefore(newRow, tbody.firstChild);
    document.getElementById('studentQuickForm').reset();
    setTimeout(() => {
      newRow.classList.remove('animate-pulse');
    }, 1500);
  }

  // Quick Client-Side Table Filter Simulation
  document.getElementById('searchInput')?.addEventListener('input', function(e) {
    const val = e.target.value.toLowerCase();
    const rows = document.querySelectorAll('#studentTableBody tr');
    rows.forEach(r => {
      const txt = r.textContent.toLowerCase();
      r.style.display = txt.includes(val) ? '' : 'none';
    });
  });