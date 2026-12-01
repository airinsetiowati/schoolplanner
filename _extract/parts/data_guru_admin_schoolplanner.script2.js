function openDetailModal(nama, nip, mapel, email, status, jabatan, beban) {
      document.getElementById('detailNama').textContent = nama;
      document.getElementById('detailNip').textContent = nip;
      document.getElementById('detailMapel').textContent = mapel;
      document.getElementById('detailEmail').textContent = email;
      document.getElementById('detailStatus').textContent = status;
      document.getElementById('detailJabatan').textContent = jabatan;
      document.getElementById('detailBeban').textContent = beban;

      // Inisial avatar dua huruf
      const initials = nama.split(' ').map(n => n[0]).slice(0, 2).join('');
      document.getElementById('detailInitial').textContent = initials;

      document.getElementById('modalDetailGuru').classList.remove('hidden');
    }

    function openDeleteModal(nama) {
      document.getElementById('deleteTargetNama').textContent = nama;
      document.getElementById('modalHapusGuru').classList.remove('hidden');
    }

    // Filter baris tabel saat mengetik pada Search Bar
    document.getElementById('searchInput').addEventListener('input', function(e) {
      const term = e.target.value.toLowerCase();
      const rows = document.querySelectorAll('tbody tr');
      rows.forEach(row => {
        const text = row.innerText.toLowerCase();
        row.style.display = text.includes(term) ? '' : 'none';
      });
    });