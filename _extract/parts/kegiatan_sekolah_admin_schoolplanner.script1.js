// Active Sidebar highlight enforcement
  (function initActiveMenu() {
    const aside = document.querySelector('aside');
    if (aside) {
      const links = aside.querySelectorAll('nav a');
      links.forEach(link => {
        if (link.getAttribute('data-path') === 'kegiatan') {
          link.className = "flex items-center gap-space-sm px-space-sm py-2 rounded-lg bg-primary-container text-on-primary font-bold shadow-sm transition-colors font-body-md text-body-md";
        } else if (link.getAttribute('data-path') !== 'login') {
          link.className = "flex items-center gap-space-sm px-space-sm py-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors font-body-md text-body-md";
        }
      });
    }
  })();

  // Sample data store for Detail & Edit actions
  const activitiesData = [
    {
      title: "Workshop Pengembangan Aplikasi Mobile Flutter & Cloud Firebase",
      type: "Workshop",
      typeClass: "bg-secondary-fixed text-on-secondary-fixed",
      status: "Sedang Berlangsung",
      statusClass: "bg-tertiary-fixed text-on-tertiary-fixed",
      date: "10 - 12 Maret 2025",
      time: "08:00 - 15:30 WIB",
      loc: "Laboratorium Komputer RPL 1 & 2",
      target: "Siswa Tingkat XI & XII RPL",
      desc: "Pelatihan teknis intensif pembuatan aplikasi mobile berbasis Flutter dengan integrasi REST API dan Firebase untuk siswa kelas XI dan XII RPL. Peserta dilatih membangun arsitektur clean-code, manajemen otentikasi pengguna, penyimpanan data cloud real-time, dan tata kelola repository Git."
    },
    {
      title: "Seminar Industri: Peluang Karier Cyber Security & DevOps 2025",
      type: "Seminar",
      typeClass: "bg-primary-fixed text-on-primary-fixed",
      status: "Akan Datang",
      statusClass: "bg-surface-container-high text-primary",
      date: "15 Maret 2025",
      time: "09:00 - 12:30 WIB",
      loc: "Auditorium Utama Lantai 3",
      target: "Seluruh Siswa TKJ & RPL (Tingkat XII)",
      desc: "Menghadirkan narasumber praktisi dari PT Telekomunikasi Indonesia membahas kesiapan kompetensi lulusan IT kejuruan dalam menghadapi era automasi infrastruktur, cloud security, dan sertifikasi internasional."
    },
    {
      title: "Lomba Keterampilan Siswa (LKS) Tingkat Kota Jurusan IT Network",
      type: "Perlombaan",
      typeClass: "bg-secondary-fixed text-on-secondary-fixed",
      status: "Akan Datang",
      statusClass: "bg-surface-container-high text-primary",
      date: "20 - 22 Maret 2025",
      time: "07:30 - 16:00 WIB",
      loc: "Lab Cisco Network & Server Hall",
      target: "Delegasi Terpilih Kelas XI & XII",
      desc: "Seleksi perwakilan sekolah untuk bidang IT Network System Administration dan Graphic Design Technology menuju kompetensi tingkat provinsi Jawa Barat."
    },
    {
      title: "Penilaian Tengah Semester (PTS) Genap TA 2024/2025",
      type: "Kegiatan Akademik",
      typeClass: "bg-tertiary-fixed text-on-tertiary-fixed",
      status: "Akan Datang",
      statusClass: "bg-surface-container-high text-primary",
      date: "24 - 29 Maret 2025",
      time: "07:30 - 13:00 WIB",
      loc: "Seluruh Ruang Kelas X, XI, XII",
      target: "Seluruh Siswa & Dewan Guru",
      desc: "Evaluasi capaian pembelajaran kurikulum merdeka berbasis komputer (CBT) terpusat di server sekolah dengan pemantauan pengawas ruang mandiri."
    },
    {
      title: "Bakti Sosial & Pesantren Ramadhan 1446 H",
      type: "Kegiatan Sekolah",
      typeClass: "bg-error-container text-on-error-container",
      status: "Akan Datang",
      statusClass: "bg-surface-container-high text-primary",
      date: "02 - 04 April 2025",
      time: "08:00 - 14:00 WIB",
      loc: "Masjid Al-Ittihad & Aula Barat",
      target: "Seluruh Warga SMK & Masyarakat Sekitar",
      desc: "Peningkatan karakter spiritual siswa kejuruan melalui kajian keagamaan, tadarus bersama, peringatan Nuzulul Qur'an dan penyaluran sembako warga sekitar kampus sekolah."
    },
    {
      title: "Bootcamp UI/UX Design System dengan Figma untuk DKV",
      type: "Workshop",
      typeClass: "bg-secondary-fixed text-on-secondary-fixed",
      status: "Selesai",
      statusClass: "bg-surface-container-low text-outline",
      date: "03 - 05 Maret 2025",
      time: "08:30 - 15:00 WIB",
      loc: "Studio Multimedia Lantai 2",
      target: "Siswa Jurusan Desain Komunikasi Visual",
      desc: "Workshop perancangan prototipe interaktif modern dan tokens design standar industri digital, portofolio showcase, dan studi kasus landing page produk."
    }
  ];

  let currentActiveIndex = 0;

  function setViewMode(mode) {
    const grid = document.getElementById('activities-grid');
    const list = document.getElementById('activities-list');
    const btnGrid = document.getElementById('btn-view-grid');
    const btnList = document.getElementById('btn-view-list');

    if (mode === 'grid') {
      grid.classList.remove('hidden');
      list.classList.add('hidden');
      btnGrid.className = "p-1.5 rounded-md bg-surface-container-lowest text-primary shadow-sm";
      btnList.className = "p-1.5 rounded-md text-on-surface-variant hover:text-on-surface";
    } else {
      grid.classList.add('hidden');
      list.classList.remove('hidden');
      btnList.className = "p-1.5 rounded-md bg-surface-container-lowest text-primary shadow-sm";
      btnGrid.className = "p-1.5 rounded-md text-on-surface-variant hover:text-on-surface";
    }
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  }

  function openDetail(index) {
    currentActiveIndex = index;
    const item = activitiesData[index];
    if (!item) return;

    document.getElementById('detail-title').innerText = item.title;
    document.getElementById('detail-type-badge').innerText = item.type;
    document.getElementById('detail-type-badge').className = "px-2.5 py-0.5 rounded-md font-label-sm text-label-sm font-semibold " + item.typeClass;
    document.getElementById('detail-status-badge').innerText = item.status;
    document.getElementById('detail-status-badge').className = "px-2.5 py-0.5 rounded-full font-label-sm text-label-sm font-semibold " + item.statusClass;
    document.getElementById('detail-date').innerHTML = `<span class="material-symbols-outlined text-primary text-[18px]">calendar_today</span>` + item.date;
    document.getElementById('detail-time').innerHTML = `<span class="material-symbols-outlined text-primary text-[18px]">schedule</span>` + item.time;
    document.getElementById('detail-loc').innerHTML = `<span class="material-symbols-outlined text-primary text-[18px]">location_on</span>` + item.loc;
    document.getElementById('detail-target').innerHTML = `<span class="material-symbols-outlined text-primary text-[18px]">group</span>` + item.target;
    document.getElementById('detail-desc').innerText = item.desc;

    openModal('modal-detail');
  }

  function switchDetailToEdit() {
    closeModal('modal-detail');
    openEditModal(currentActiveIndex);
  }

  function openEditModal(index) {
    currentActiveIndex = index;
    const item = activitiesData[index] || activitiesData[0];
    document.getElementById('edit-input-title').value = item.title;
    document.getElementById('edit-select-type').value = item.type;
    document.getElementById('edit-select-status').value = item.status;
    document.getElementById('edit-input-loc').value = item.loc;
    document.getElementById('edit-input-desc').value = item.desc;
    openModal('modal-edit');
  }

  function openDeleteModal(name) {
    document.getElementById('delete-activity-name').innerText = `"${name}"`;
    openModal('modal-delete');
  }

  function saveNewActivity() {
    closeModal('modal-tambah');
  }

  function saveEditActivity() {
    closeModal('modal-edit');
  }

  function confirmDeleteActivity() {
    closeModal('modal-delete');
  }