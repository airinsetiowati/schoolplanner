// Ensure the Ujian menu in the shell sidebar is highlighted as active
  document.addEventListener('DOMContentLoaded', () => {
    const sidebarLinks = document.querySelectorAll('aside nav a');
    sidebarLinks.forEach(link => {
      const path = link.getAttribute('data-path');
      if (path === 'ujian') {
        link.className = 'flex items-center gap-space-sm px-space-md py-space-sm rounded-xl font-label-lg text-label-lg bg-primary-container text-on-primary shadow-[0_1px_3px_0_rgba(15,23,42,0.05)] transition-all';
      } else if (path) {
        link.className = 'flex items-center gap-space-sm px-space-md py-space-sm rounded-xl font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-all';
      }
    });
  });

  // Modal open & close handlers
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

  // Toast Handler
  function showToast(message, isError = false) {
    const toast = document.getElementById('toastNotification');
    const toastMsg = document.getElementById('toastMessage');
    const toastIcon = document.getElementById('toastIcon');

    toastMsg.textContent = message;
    if (isError) {
      toastIcon.textContent = 'error';
      toastIcon.className = 'material-symbols-outlined text-error text-[20px]';
    } else {
      toastIcon.textContent = 'check_circle';
      toastIcon.className = 'material-symbols-outlined text-tertiary-fixed text-[20px]';
    }

    toast.classList.remove('translate-y-24', 'opacity-0');
    toast.classList.add('translate-y-0', 'opacity-100');

    setTimeout(() => {
      toast.classList.remove('translate-y-0', 'opacity-100');
      toast.classList.add('translate-y-24', 'opacity-0');
    }, 3200);
  }

  // Data Store for Details
  const dummyUjianData = {
    1: {
      nama: 'PTS Genap - Pemrograman Web & Bergerak',
      jenis: 'PTS',
      mapel: 'Pemrograman Web & Bergerak (MP-RPL-01)',
      kelas: 'XII RPL 1, XII RPL 2',
      jadwal: '17 Mar 2025 · 07.30 - 09.30 WIB',
      ruang: 'Lab Komputer 1',
      pengawas: 'Ahmad Fauzi, S.Kom., M.T.',
      status: 'Terjadwal',
      deskripsi: 'Evaluasi Penilaian Tengah Semester Gasal teori arsitektur MVC & implementasi REST API.'
    },
    2: {
      nama: 'Ulangan Harian 2 - Administrasi Server',
      jenis: 'Ulangan Harian',
      mapel: 'Administrasi Server (MP-TKJ-04)',
      kelas: 'XI TKJ 1, XI TKJ 2',
      jadwal: '18 Mar 2025 · 09.45 - 11.45 WIB',
      ruang: 'Lab Jaringan',
      pengawas: 'Budi Santoso, S.T.',
      status: 'Berlangsung',
      deskripsi: 'Praktikum setup routing static, DNS BIND9, dan NGINX reverse proxy di Linux.'
    },
    3: {
      nama: 'PAS Gasal - Desain UI/UX',
      jenis: 'PAS',
      mapel: 'Desain UI/UX Terpadu (MP-DKV-02)',
      kelas: 'X DKV 1, X DKV 2',
      jadwal: '19 Mar 2025 · 10.00 - 12.00 WIB',
      ruang: 'Lab Multimedia',
      pengawas: 'Siti Rahmawati, S.Sn.',
      status: 'Terjadwal',
      deskripsi: 'Ujian Akhir Semester pembuatan High Fidelity Prototype serta Design Token.'
    },
    4: {
      nama: 'Ujian Semester - Matematika Terapan',
      jenis: 'Ujian Semester',
      mapel: 'Matematika Terapan (MP-UMUM-03)',
      kelas: 'XII RPL 1, XII TKJ 1',
      jadwal: '20 Mar 2025 · 07.30 - 09.30 WIB',
      ruang: 'R. Teori 2A',
      pengawas: 'Hendri Kurniawan, M.Pd.',
      status: 'Selesai',
      deskripsi: 'Pengujian pemahaman matriks transformasi dan diferensial terapan rekayasa.'
    },
    5: {
      nama: 'Ulangan Harian 1 - Bahasa Inggris Bisnis',
      jenis: 'Ulangan Harian',
      mapel: 'Bahasa Inggris Bisnis (MP-UMUM-05)',
      kelas: 'XI RPL 1, XI DKV 1',
      jadwal: '21 Mar 2025 · 08.00 - 09.30 WIB',
      ruang: 'R. Teori 1B',
      pengawas: 'Dewi Lestari, S.Pd., M.Hum.',
      status: 'Terjadwal',
      deskripsi: 'Oral presentation & formal project pitch email evaluation.'
    },
    6: {
      nama: 'PTS Genap - Basis Data & OOP',
      jenis: 'PTS',
      mapel: 'Basis Data & OOP (MP-RPL-03)',
      kelas: 'XI RPL 1, XI RPL 2',
      jadwal: '21 Mar 2025 · 10.00 - 12.00 WIB',
      ruang: 'Lab Komputer 2',
      pengawas: 'Ahmad Fauzi, S.Kom., M.T.',
      status: 'Terjadwal',
      deskripsi: 'Normalisasi 3NF, pembuatan stored procedure, dan implementasi OOP Class.'
    },
    7: {
      nama: 'PAS - Bahasa Daerah Muatan Lokal',
      jenis: 'PAS',
      mapel: 'Bahasa Jawa (Mulok) (MP-MULOK-01)',
      kelas: 'X RPL 1, X TKJ 1',
      jadwal: '24 Mar 2025 · 07.30 - 09.00 WIB',
      ruang: 'R. Teori 3C',
      pengawas: 'Tri Wahyuni, S.Pd.',
      status: 'Selesai',
      deskripsi: 'Apresiasi naskah drama aksara jawa dan tata krama krama inggil.'
    }
  };

  // Trigger Detail
  function lihatDetail(id) {
    const data = dummyUjianData[id];
    if (data) {
      document.getElementById('detailNama').textContent = data.nama;
      document.getElementById('detailBadgeJenis').textContent = data.jenis;
      document.getElementById('detailDeskripsi').textContent = data.deskripsi;
      document.getElementById('detailMapel').textContent = data.mapel;
      document.getElementById('detailKelas').textContent = data.kelas;
      document.getElementById('detailJadwal').textContent = data.jadwal;
      document.getElementById('detailRuang').textContent = data.ruang;
      document.getElementById('detailPengawas').textContent = data.pengawas;
      document.getElementById('detailStatus').innerHTML = `
        <span class="w-1.5 h-1.5 rounded-full ${data.status === 'Berlangsung' ? 'bg-primary animate-pulse' : data.status === 'Selesai' ? 'bg-outline' : 'bg-primary'}"></span>
        ${data.status}
      `;
      openModal('modalDetail');
    }
  }

  // Trigger Edit
  function editUjian(id) {
    const data = dummyUjianData[id];
    if (data) {
      document.getElementById('editNama').value = data.nama;
      document.getElementById('editKelas').value = data.kelas;
      openModal('modalEdit');
    }
  }

  // Trigger Hapus
  let targetHapusId = null;
  function hapusUjian(id, nama) {
    targetHapusId = id;
    document.getElementById('hapusNamaUjian').textContent = nama;
    openModal('modalHapus');
  }

  function confirmHapusAction() {
    if (targetHapusId) {
      const row = document.querySelector(`tr[data-id="${targetHapusId}"]`);
      if (row) {
        row.remove();
        showToast('Jadwal ujian berhasil dihapus.');
      }
      closeModal('modalHapus');
      targetHapusId = null;
    }
  }

  // Handle Tambah
  function handleTambahUjian(e) {
    e.preventDefault();
    closeModal('modalTambah');
    showToast('Jadwal ujian baru berhasil ditambahkan!');
    document.getElementById('formTambahUjian').reset();
  }

  // Handle Edit
  function handleEditUjian(e) {
    e.preventDefault();
    closeModal('modalEdit');
    showToast('Perubahan jadwal ujian berhasil disimpan!');
  }

  // Add Button Event
  document.getElementById('btnTambahUjian').addEventListener('click', () => {
    openModal('modalTambah');
  });

  // Print & Export notifications
  document.getElementById('btnPrint').addEventListener('click', () => {
    window.print();
  });
  document.getElementById('btnExport').addEventListener('click', () => {
    showToast('Mengekspor jadwal ujian ke file Excel...');
  });

  // Client-side quick filter
  const searchInput = document.getElementById('searchInput');
  const filterJenis = document.getElementById('filterJenis');
  const filterStatus = document.getElementById('filterStatus');

  function applyFilters() {
    const term = searchInput.value.toLowerCase();
    const jenis = filterJenis.value.toLowerCase();
    const status = filterStatus.value.toLowerCase();

    const rows = document.querySelectorAll('#tableUjianBody tr');
    rows.forEach(row => {
      const text = row.textContent.toLowerCase();
      const matchSearch = term === '' || text.includes(term);
      const matchJenis = jenis === 'all' || text.includes(jenis);
      const matchStatus = status === 'all' || text.includes(status);

      if (matchSearch && matchJenis && matchStatus) {
        row.style.display = '';
      } else {
        row.style.display = 'none';
      }
    });
  }

  searchInput.addEventListener('input', applyFilters);
  filterJenis.addEventListener('change', applyFilters);
  filterStatus.addEventListener('change', applyFilters);
  document.getElementById('filterKelas').addEventListener('change', applyFilters);
  document.getElementById('filterMapel').addEventListener('change', applyFilters);