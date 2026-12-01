// Activity Mock Data Dictionary for Detail Modal
  const activityData = {
    1: {
      title: "Workshop Pengembangan Kurikulum Vokasi Flutter & Cloud",
      category: "Workshop & Pelatihan",
      categoryClass: "bg-primary-fixed text-on-primary-fixed-variant",
      status: "Sedang Berlangsung",
      statusClass: "bg-tertiary-fixed text-on-tertiary-fixed",
      date: "10 - 12 Maret 2025",
      time: "08.00 - 15.30 WIB",
      location: "Lab Komputer RPL 1 & 2",
      pic: "Waka Kurikulum & Hubin DUDI (Bp. Irwan, M.T.)",
      target: "Seluruh Guru Produktif Jurusan Rekayasa Perangkat Lunak (RPL) & TKJ",
      desc: "Pelatihan penyusunan silabus berbasis industri bersama mitra dunia usaha dan industri (DUDI) untuk sinkronisasi kurikulum merdeka tahun 2025. Guru mendalami implementasi state management modern dan alur integrasi cloud hosting.",
      rundown: [
        { time: "08.00 - 08.45 WIB", desc: "Pembukaan resmi oleh Kepala Sekolah & Pengantar Kurikulum" },
        { time: "08.45 - 12.00 WIB", desc: "Sesi Praktik Silabus Vokasi Flutter Mobile & Cloud Service" },
        { time: "12.00 - 13.00 WIB", desc: "Istirahat, Sholat, dan Makan Siang" },
        { time: "13.00 - 15.30 WIB", desc: "Review Modul Ajar dan Penyelarasan Capaian Pembelajaran Vokasi" }
      ]
    },
    2: {
      title: "Rapat Pleno Koordinasi Asesmen Tengah Semester (PTS)",
      category: "Kegiatan Akademik",
      categoryClass: "bg-secondary-fixed text-on-secondary-fixed-variant",
      status: "Akan Datang",
      statusClass: "bg-surface-container text-on-surface-variant",
      date: "Kamis, 13 Maret 2025",
      time: "13.30 - 15.00 WIB",
      location: "Ruang Pertemuan Guru Lantai 2",
      pic: "Ketua Panitia PTS Genap (Ibu Nurhayati, M.Pd.)",
      target: "Semua Dewan Guru Pengajar & Wali Kelas X, XI, XII",
      desc: "Penyusunan format kisi-kisi soal, penetapan jadwal pengawasan ujian, standarisasi kriteria ketuntasan minimal (KKM) PTS genap, dan mekanisme pelaporan e-rapor sekolah.",
      rundown: [
        { time: "13.30 - 13.45 WIB", desc: "Pengarahan umum Pelaksanaan PTS Genap 2025" },
        { time: "13.45 - 14.30 WIB", desc: "Penetapan jadwal pengawas silang dan deadline bank soal" },
        { time: "14.30 - 15.00 WIB", desc: "Tanya jawab & penandatanganan pakta integritas asesmen" }
      ]
    },
    3: {
      title: "Seminar Industri Cyber Security & DevOps 2025",
      category: "Seminar",
      categoryClass: "bg-secondary-fixed text-secondary",
      status: "Akan Datang",
      statusClass: "bg-surface-container text-on-surface-variant",
      date: "Sabtu, 15 Maret 2025",
      time: "09.00 - 12.30 WIB",
      location: "Auditorium Utama Lantai 3",
      pic: "Departemen Hubungan Industri (Hubin SMK)",
      target: "Guru Kejuruan IT & Siswa Tingkat Akhir RPL/TKJ/SIJA",
      desc: "Sesi berbagi wawasan keamanan siber modern, penanganan vulnerability infrastruktur server, dan best practice CI/CD pipeline bersama praktisi arsitek dari industri telekomunikasi.",
      rundown: [
        { time: "09.00 - 09.30 WIB", desc: "Registrasi kehadiran & sambutan pembuka" },
        { time: "09.30 - 11.30 WIB", desc: "Pemaparan Materi: Zero-Trust Security Architecture" },
        { time: "11.30 - 12.30 WIB", desc: "Diskusi panel sertifikasi internasional & networking lunch" }
      ]
    },
    4: {
      title: "Upacara Peringatan Hari Pendidikan Nasional & Expo Karya",
      category: "Kegiatan Sekolah",
      categoryClass: "bg-surface-container-high text-on-surface",
      status: "Akan Datang",
      statusClass: "bg-surface-container text-on-surface-variant",
      date: "Senin, 17 Maret 2025",
      time: "07.00 - 11.00 WIB",
      location: "Lapangan Upacara & Hall Gedung Utama",
      pic: "Waka Kesiswaan & Tim Ekstrakurikuler",
      target: "Seluruh Civitas Akademika (Guru, Tenaga Pendidik, Siswa)",
      desc: "Upacara bendera peringatan kedinasan secara khidmat dilanjutkan dengan pameran produk inovasi teknologi buatan siswa lintas kejuruan dan penyerahan penghargaan guru teladan.",
      rundown: [
        { time: "07.00 - 08.00 WIB", desc: "Upacara Bendera Resmi di Lapangan Utama" },
        { time: "08.00 - 08.30 WIB", desc: "Pemberian Piagam Penghargaan dan Apresiasi" },
        { time: "08.30 - 11.00 WIB", desc: "Pembukaan Expo Karya Siswa & Peninjauan Booth Vokasi" }
      ]
    },
    5: {
      title: "Pelatihan Pemanfaatan AI Generatif dalam Media Ajar Interaktif",
      category: "Workshop & Pelatihan",
      categoryClass: "bg-primary-fixed text-on-primary-fixed-variant",
      status: "Akan Datang",
      statusClass: "bg-surface-container text-on-surface-variant",
      date: "Jumat, 21 Maret 2025",
      time: "13.00 - 16.00 WIB",
      location: "Smart Classroom Gedung B",
      pic: "Tim Digitalisasi Sekolah & MGMP Internal",
      target: "Guru Mata Pelajaran Umum (Normatif & Adaptif) serta Produktif",
      desc: "Teknik prompt engineering praktis, pembuatan modul ajar digital interaktif, dan kuis otomatis berbasis AI untuk menunjang keterlibatan dan daya tangkap belajar siswa di kelas.",
      rundown: [
        { time: "13.00 - 13.30 WIB", desc: "Pengenalan tools AI etis untuk pendidik" },
        { time: "13.30 - 15.00 WIB", desc: "Praktik pembuatan lembar interaktif dan asesmen adaptif" },
        { time: "15.00 - 16.00 WIB", desc: "Showcase media ajar terpilih dan feedback mentor" }
      ]
    },
    6: {
      title: "Diseminasi Penyelarasan Bahan Uji Sertifikasi Profesi (LSP)",
      category: "Kegiatan Akademik",
      categoryClass: "bg-secondary-fixed text-on-secondary-fixed-variant",
      status: "Selesai",
      statusClass: "bg-surface-container-high text-on-surface-variant",
      date: "Senin, 03 Maret 2025",
      time: "08.30 - 12.00 WIB",
      location: "Ruang Rapat LSP P-1 Gedung A",
      pic: "Dewan Pengurus LSP P-1 SMK",
      target: "Asesor Kompetensi Internal & Guru Penguji Uji Kompetensi",
      desc: "Review skema sertifikasi Junior Web Developer dan Network Administrator bersama tim asesor perwakilan Badan Nasional Sertifikasi Profesi (BNSP) untuk kelulusan angkatan 2024/2025.",
      rundown: [
        { time: "08.30 - 09.30 WIB", desc: "Evaluasi pelaksanaan pra-asesmen siswa angkatan 2024" },
        { time: "09.30 - 11.30 WIB", desc: "Sinkronisasi bukti materi uji kompetensi (MUK)" },
        { time: "11.30 - 12.00 WIB", desc: "Penyusunan berita acara diseminasi asesmen" }
      ]
    }
  };

  // Open Detail Modal
  function openDetailModal(id) {
    const data = activityData[id];
    if (!data) return;

    document.getElementById('modal-title').textContent = data.title;
    
    // Set category badge
    const catBadge = document.getElementById('modal-category-badge');
    catBadge.textContent = data.category;
    catBadge.className = 'px-2.5 py-0.5 rounded text-[11px] font-semibold ' + data.categoryClass;

    // Set status badge
    const statBadge = document.getElementById('modal-status-badge');
    statBadge.textContent = data.status;
    statBadge.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-semibold ' + data.statusClass;

    document.getElementById('modal-date').textContent = data.date;
    document.getElementById('modal-time').textContent = data.time;
    document.getElementById('modal-location').textContent = data.location;
    document.getElementById('modal-pic').textContent = data.pic;
    document.getElementById('modal-target').textContent = data.target;
    document.getElementById('modal-desc').textContent = data.desc;

    // Rundown render
    const rundownContainer = document.getElementById('modal-rundown');
    rundownContainer.innerHTML = '';
    data.rundown.forEach(item => {
      const row = document.createElement('div');
      row.className = 'flex items-center justify-between p-2 rounded bg-surface';
      row.innerHTML = `<span class="font-semibold text-primary">${item.time}</span><span class="text-on-surface flex-1 ml-4">${item.desc}</span>`;
      rundownContainer.appendChild(row);
    });

    const modal = document.getElementById('detail-modal');
    modal.classList.remove('hidden');
    setTimeout(() => {
      modal.classList.remove('opacity-0');
    }, 10);
  }

  // Close Detail Modal
  function closeDetailModal() {
    const modal = document.getElementById('detail-modal');
    modal.classList.add('opacity-0');
    setTimeout(() => {
      modal.classList.add('hidden');
    }, 200);
  }

  // Close modal when clicking outside box
  document.getElementById('detail-modal').addEventListener('click', function(e) {
    if (e.target === this) {
      closeDetailModal();
    }
  });

  // Filter Logic
  const searchInput = document.getElementById('search-input');
  const filterKategori = document.getElementById('filter-kategori');
  const filterStatus = document.getElementById('filter-status');
  const filterWaktu = document.getElementById('filter-waktu');
  const activityCards = document.querySelectorAll('.activity-card');
  const noResultsState = document.getElementById('no-results-state');

  function matchesTimeFilter(card, selectedTime) {
    if (selectedTime === 'semua') return true;
    if (selectedTime === 'april') return /April\s+2025/i.test(card.textContent);
    // The "all" option is labelled "Bulan Ini (Maret 2025)".
    return /Maret\s+2025/i.test(card.textContent);
  }

  function applyFilters() {
    const query = searchInput.value.toLowerCase().trim();
    const selectedCategory = filterKategori.value;
    const selectedStatus = filterStatus.value;
    const selectedTime = filterWaktu ? filterWaktu.value : 'all';

    let visibleCount = 0;

    activityCards.forEach(card => {
      const cardCategory = card.getAttribute('data-kategori');
      const cardStatus = card.getAttribute('data-status');
      const cardTitle = card.getAttribute('data-title').toLowerCase();
      const cardContent = card.textContent.toLowerCase();

      const matchQuery = !query || cardTitle.includes(query) || cardContent.includes(query);
      const matchCategory = (selectedCategory === 'all') || (cardCategory === selectedCategory);
      const matchStatus = (selectedStatus === 'all') || (cardStatus === selectedStatus);
      const matchTime = matchesTimeFilter(card, selectedTime);

      if (matchQuery && matchCategory && matchStatus && matchTime) {
        card.style.display = 'flex';
        visibleCount++;
      } else {
        card.style.display = 'none';
      }
    });

    if (visibleCount === 0) {
      noResultsState.classList.remove('hidden');
    } else {
      noResultsState.classList.add('hidden');
    }
  }

  searchInput.addEventListener('input', applyFilters);
  filterKategori.addEventListener('change', function() {
    syncPillButtons(this.value);
    applyFilters();
  });
  filterStatus.addEventListener('change', applyFilters);
  if (filterWaktu) filterWaktu.addEventListener('change', applyFilters);

  function setCategoryFilter(cat) {
    filterKategori.value = cat;
    syncPillButtons(cat);
    applyFilters();
  }

  function syncPillButtons(activeCat) {
    const pills = document.querySelectorAll('.category-pill');
    pills.forEach(pill => {
      const txt = pill.textContent.trim();
      const isMatch = (activeCat === 'all' && txt.startsWith('Semua')) || (activeCat !== 'all' && txt.includes(activeCat));
      if (isMatch) {
        pill.className = 'category-pill px-3 py-1 rounded-full bg-primary text-on-primary font-semibold shrink-0 transition-all';
      } else {
        pill.className = 'category-pill px-3 py-1 rounded-full bg-surface text-on-surface-variant hover:bg-surface-container shrink-0 transition-all';
      }
    });
  }

  function resetAllFilters() {
    searchInput.value = '';
    filterKategori.value = 'all';
    filterStatus.value = 'all';
    if (filterWaktu) filterWaktu.value = 'all';
    syncPillButtons('all');
    applyFilters();
  }

  // Toggle View Buttons (Simple active toggle visual)
  const viewGridBtn = document.getElementById('view-grid-btn');
  const viewCalendarBtn = document.getElementById('view-calendar-btn');

  viewCalendarBtn.addEventListener('click', function() {
    viewCalendarBtn.className = 'px-3 py-1.5 rounded-md bg-surface-container-lowest text-primary shadow-sm font-label-sm text-label-sm flex items-center gap-1 font-semibold transition-all';
    viewGridBtn.className = 'px-3 py-1.5 rounded-md text-on-surface-variant hover:text-on-surface font-label-sm text-label-sm flex items-center gap-1 transition-all';
  });

  viewGridBtn.addEventListener('click', function() {
    viewGridBtn.className = 'px-3 py-1.5 rounded-md bg-surface-container-lowest text-primary shadow-sm font-label-sm text-label-sm flex items-center gap-1 font-semibold transition-all';
    viewCalendarBtn.className = 'px-3 py-1.5 rounded-md text-on-surface-variant hover:text-on-surface font-label-sm text-label-sm flex items-center gap-1 transition-all';
  });