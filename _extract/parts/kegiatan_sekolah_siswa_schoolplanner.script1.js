// Data Master Detail Kegiatan
  const eventDetailsData = {
    1: {
      title: "Bazar Kewirausahaan & Expo Karya Siswa 2025",
      type: "Ekstrakurikuler & Seni",
      typeClass: "bg-surface-container text-secondary",
      status: "Sedang Berlangsung",
      statusClass: "bg-surface-container-high text-tertiary",
      date: "Senin - Rabu, 10 - 12 Maret 2025",
      time: "08.00 - 15.30 WIB",
      location: "Lapangan Indoor & Plaza Utama SMKN Unggul",
      audience: "Seluruh Siswa, Dewan Guru & Tamu Undangan",
      organizer: "Pokja PKK Kewirausahaan, OSIS & Ekstrakurikuler",
      description: `
        <p>Bazar Kewirausahaan & Expo Karya Siswa merupakan agenda tahunan sekolah yang menampilkan inovasi produk dari mata pelajaran Produk Kreatif dan Kewirausahaan (PKK) serta karya digital dari masing-masing konsentrasi keahlian.</p>
        <p>Pengunjung dapat menyaksikan demo live project perangkat lunak dari RPL, instalasi jaringan komputer dari TKJ, serta instalasi robotika dan IoT. Acara ini juga dimeriahkan dengan panggung pentas seni minat bakat siswa dan bazar kuliner binaan siswa kelas XI.</p>
      `,
      dresscode: "Seragam batik sekolah untuk peserta bazar harian, pakaian olahraga/seni khusus pengisi panggung apresiasi."
    },
    2: {
      title: "Workshop AI & Mobile Development 2025",
      type: "Workshop Industri",
      typeClass: "bg-surface-container text-primary",
      status: "Akan Datang",
      statusClass: "bg-primary-container text-on-primary-container",
      date: "Selasa, 18 Maret 2025",
      time: "08.30 - 15.00 WIB",
      location: "Lab Software Engineering (Gedung B Lt. 3)",
      audience: "Siswa Jurusan Rekayasa Perangkat Lunak (Kelas X & XI)",
      organizer: "Kompetensi Keahlian RPL bekerjasama dengan PT Solusi Cloud Indonesia",
      description: `
        <p>Workshop intensif yang dirancang untuk memperluas wawasan kejuruan siswa di bidang kecerdasan buatan dan mobile application stack terkini. Siswa akan mempelajari integrasi API Large Language Model (LLM) ke dalam aplikasi Flutter dan Node.js.</p>
        <p>Agenda utama meliputi sesi presentasi industri, live coding implementasi backend microservice, serta review portofolio GitHub siswa oleh tim Lead Software Architect dari industri mitra.</p>
      `,
      dresscode: "Wearpack Jurusan RPL rapi lengkap, membawa laptop pribadi dengan charger dan software editor VS Code yang telah terinstal."
    },
    3: {
      title: "Lomba Keterampilan Siswa (LKS) Tingkat Kota 2025",
      type: "Lomba & Kompetisi",
      typeClass: "bg-surface-container text-secondary",
      status: "Akan Datang",
      statusClass: "bg-primary-container text-on-primary-container",
      date: "Selasa - Kamis, 25 - 27 Maret 2025",
      time: "08.00 - 16.00 WIB",
      location: "Pusat Sumber Belajar & Aula Kampus Barat SMKN Unggul",
      audience: "Kontingen Perwakilan Siswa Terpilih & Tim Pendamping",
      organizer: "Musyawarah Kerja Kepala Sekolah (MKKS) & Dinas Pendidikan Wilayah",
      description: `
        <p>Kompetisi bergengsi tahunan antar-SMK se-kota madya untuk menjaring bakat terbaik menuju seleksi tingkat provinsi. SMKN Unggul ditunjuk sebagai tuan rumah untuk bidang IT Network System, Web Technologies, dan Cyber Security.</p>
        <p>Seluruh kontingen siswa perwakilan sekolah yang telah terdaftar wajib mengikuti sesi briefing teknis dan uji coba perangkat pada H-1 pelaksanaan lomba.</p>
      `,
      dresscode: "Seragam identitas resmi kontingen lomba SMKN Unggul, kartu peserta LKS wajib digantungkan selama berada di arena uji."
    },
    4: {
      title: "Kunjungan Industri PT Digital Solusindo Nusantara",
      type: "Kunjungan Industri",
      typeClass: "bg-surface-container text-primary",
      status: "Akan Datang",
      statusClass: "bg-primary-container text-on-primary-container",
      date: "Kamis, 17 April 2025",
      time: "07.00 - 16.00 WIB (Kumpul di Lapangan Pukul 06.30 WIB)",
      location: "Kawasan Industri Cyber Park Kavling 4, Jakarta",
      audience: "Seluruh Siswa Kelas X Semua Konsentrasi Keahlian",
      organizer: "Bursa Kerja Khusus (BKK) & Hubungan Industri SMKN Unggul",
      description: `
        <p>Kunjungan industri bertujuan memberikan gambaran riil lingkungan kerja korporasi teknologi skala internasional. Siswa akan diajak mengunjungi server farm enterprise, pusat operasional keamanan siber, dan ruang kolaborasi tim pengembangan sistem agile.</p>
        <p>Keberangkatan menggunakan armada bus resmi sekolah secara terkoordinir dengan pendampingan wali kelas dan guru kejuruan.</p>
      `,
      dresscode: "Seragam seremonial putih abu-abu lengkap dengan dasi, sepatu hitam standar sekolah, membawa buku jurnal catatan kunjungan industri."
    },
    5: {
      title: "Upacara Peringatan Hari Pendidikan Nasional",
      type: "Upacara & Hari Besar",
      typeClass: "bg-surface-container text-tertiary",
      status: "Akan Datang",
      statusClass: "bg-primary-container text-on-primary-container",
      date: "Jumat, 02 Mei 2025",
      time: "06.45 - 08.45 WIB",
      location: "Lapangan Utama Upacara SMKN Unggul",
      audience: "Seluruh Siswa, Guru, Tenaga Kependidikan & Komite Sekolah",
      organizer: "Wakil Kepala Sekolah Bidang Kesiswaan & Pasukan Pengibar Bendera (Paskibra)",
      description: `
        <p>Upacara peringatan Hari Pendidikan Nasional tahun 2025 mengusung tema penguatan pendidikan vokasi dan profil pelajar Pancasila. Acara diawali dengan apel khidmat peringatan Hardiknas dan pengibaran bendera merah putih oleh pasukan gabungan Paskibra sekolah.</p>
        <p>Setelah prosesi upacara, akan dilangsungkan seremoni penganugerahan piagam penghargaan bagi siswa berprestasi di tingkat regional maupun nasional.</p>
      `,
      dresscode: "Pakaian Adat Tradisional Nusantara sopan atau seragam batik formal sekolah sesuai pembagian kelas oleh wali kelas masing-masing."
    },
    6: {
      title: "Seminar Kebangsaan & Etika Digital Siswa",
      type: "Akademik & Seminar",
      typeClass: "bg-surface-container text-outline",
      status: "Selesai",
      statusClass: "bg-surface-container-high text-on-surface-variant",
      date: "Senin, 03 Maret 2025",
      time: "09.00 - 12.00 WIB",
      location: "Aula Graha Wiyata SMKN Unggul",
      audience: "Siswa Kelas X & Pengurus OSIS / MPK",
      organizer: "Bimbingan Konseling (BK) SMKN Unggul bekerjasama dengan Kepolisian Resor",
      description: `
        <p>Sosialisasi dan edukasi hukum terkait Undang-Undang ITE, pencegahan perundungan siber (cyberbullying), serta pedoman bermedia sosial yang santun dan produktif bagi pelajar vokasi.</p>
        <p>Kegiatan ini telah selesai terlaksana dengan dokumentasi materi serta e-sertifikat yang telah diarsipkan ke dalam basis data akademik kesiswaan.</p>
      `,
      dresscode: "Seragam putih abu-abu lengkap hari Senin."
    }
  };

  // DOM Elements
  const searchInput = document.getElementById('searchInput');
  const monthFilter = document.getElementById('monthFilter');
  const typeFilter = document.getElementById('typeFilter');
  const statusFilter = document.getElementById('statusFilter');
  const btnReset = document.getElementById('btnResetFilter');
  const eventsGrid = document.getElementById('eventsGrid');
  const noResultsState = document.getElementById('noResultsState');
  const itemCountDisplay = document.getElementById('itemCountDisplay');
  const modal = document.getElementById('eventDetailModal');

  // Filter Handler
  function filterEvents() {
    const searchTerm = (searchInput.value || '').toLowerCase().trim();
    const selectedMonth = monthFilter.value;
    const selectedType = typeFilter.value;
    const selectedStatus = statusFilter.value;

    const cards = document.querySelectorAll('.event-card');
    let visibleCount = 0;

    cards.forEach(card => {
      const title = card.getAttribute('data-title').toLowerCase();
      const location = card.getAttribute('data-location').toLowerCase();
      const cardMonth = card.getAttribute('data-month');
      const cardType = card.getAttribute('data-type');
      const cardStatus = card.getAttribute('data-status');

      const matchSearch = !searchTerm || title.includes(searchTerm) || location.includes(searchTerm);
      const matchMonth = selectedMonth === 'all' || cardMonth === selectedMonth;
      const matchType = selectedType === 'all' || cardType === selectedType;
      const matchStatus = selectedStatus === 'all' || cardStatus === selectedStatus;

      if (matchSearch && matchMonth && matchType && matchStatus) {
        card.classList.remove('hidden');
        card.classList.add('flex');
        visibleCount++;
      } else {
        card.classList.remove('flex');
        card.classList.add('hidden');
      }
    });

    itemCountDisplay.textContent = visibleCount;

    if (visibleCount === 0) {
      eventsGrid.classList.add('hidden');
      noResultsState.classList.remove('hidden');
    } else {
      eventsGrid.classList.remove('hidden');
      noResultsState.classList.add('hidden');
    }
  }

  // Reset Function
  function resetAllFilters() {
    searchInput.value = '';
    monthFilter.value = 'all';
    typeFilter.value = 'all';
    statusFilter.value = 'all';
    filterEvents();
  }

  // Event Listeners for Filters
  searchInput.addEventListener('input', filterEvents);
  monthFilter.addEventListener('change', filterEvents);
  typeFilter.addEventListener('change', filterEvents);
  statusFilter.addEventListener('change', filterEvents);
  btnReset.addEventListener('click', resetAllFilters);

  // Modal Functions
  function openEventModal(eventId) {
    const data = eventDetailsData[eventId];
    if (!data) return;

    document.getElementById('modalTitle').textContent = data.title;
    document.getElementById('modalDate').textContent = data.date;
    document.getElementById('modalTime').textContent = data.time;
    document.getElementById('modalLocation').textContent = data.location;
    document.getElementById('modalAudience').textContent = data.audience;
    document.getElementById('modalOrganizer').textContent = data.organizer;
    document.getElementById('modalDescription').innerHTML = data.description;
    document.getElementById('modalDresscode').textContent = data.dresscode;

    const typeBadge = document.getElementById('modalTypeBadge');
    typeBadge.className = `px-space-sm py-0.5 rounded-full font-label-sm text-label-sm font-semibold ${data.typeClass}`;
    typeBadge.textContent = data.type;

    const statusBadge = document.getElementById('modalStatusBadge');
    statusBadge.className = `px-space-sm py-0.5 rounded-full font-label-sm text-label-sm font-semibold ${data.statusClass}`;
    statusBadge.textContent = data.status;

    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeEventModal() {
    modal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  // Close modal when clicking backdrop
  modal.addEventListener('click', function(e) {
    if (e.target === modal) {
      closeEventModal();
    }
  });

  // Close modal on Escape key
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
      closeEventModal();
    }
  });