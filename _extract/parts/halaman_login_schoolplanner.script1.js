let currentRole = 'admin';

    const roleData = {
      admin: {
        label: 'NIP / Nama Pengguna Admin',
        placeholder: 'Masukkan NIP atau ID Administrator',
        banner: 'Mode Administrator: Pengelolaan kurikulum terpusat, user master data, dan otorisasi sistem.',
        icon: 'admin_panel_settings'
      },
      guru: {
        label: 'NUPTK / Surel Resmi Guru',
        placeholder: 'cth. guru.kejuruan@smk.sch.id',
        banner: 'Portal Guru: Akses presensi harian, agenda ajar, input nilai tugas, dan jadwal bengkel praktek.',
        icon: 'school'
      },
      siswa: {
        label: 'NISN / Nomor Induk Siswa',
        placeholder: 'Masukkan 10 digit Nomor Induk Siswa Nasional',
        banner: 'Portal Siswa: Cek rekap absensi, jadwal mata pelajaran mingguan, modul belajar, dan status UKK.',
        icon: 'person'
      }
    };

    function setRole(role) {
      currentRole = role;
      
      // Update Tab Styles
      ['admin', 'guru', 'siswa'].forEach(r => {
        const btn = document.getElementById(`roleBtn-${r}`);
        if (r === role) {
          btn.className = 'role-tab flex items-center justify-center gap-space-xs py-2 px-space-sm rounded-lg font-label-md text-label-md transition-all duration-150 bg-surface-container-lowest text-primary shadow-sm font-semibold';
        } else {
          btn.className = 'role-tab flex items-center justify-center gap-space-xs py-2 px-space-sm rounded-lg font-label-md text-label-md transition-all duration-150 text-on-surface-variant hover:text-on-surface';
        }
      });

      // Update Form Context Labels
      const data = roleData[role];
      document.getElementById('identifierLabel').textContent = data.label;
      document.getElementById('identifierInput').placeholder = data.placeholder;
      document.getElementById('roleBannerText').textContent = data.banner;
      document.getElementById('roleBannerIcon').textContent = data.icon;
    }

    function togglePasswordVisibility() {
      const pwdInput = document.getElementById('passwordInput');
      const eyeIcon = document.getElementById('eyeIcon');
      if (pwdInput.type === 'password') {
        pwdInput.type = 'text';
        eyeIcon.textContent = 'visibility_off';
      } else {
        pwdInput.type = 'password';
        eyeIcon.textContent = 'visibility';
      }
    }

    function handleLoginSubmit(event) {
      event.preventDefault();
      const identifier = document.getElementById('identifierInput').value;
      const submitBtn = document.getElementById('submitButton');
      
      submitBtn.disabled = true;
      submitBtn.innerHTML = `
        <span class="material-symbols-outlined animate-spin text-[20px]">sync</span>
        <span>Memverifikasi Akses ${currentRole.toUpperCase()}...</span>
      `;

      setTimeout(() => {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `
          <span>Masuk ke Portal</span>
          <span class="material-symbols-outlined text-[20px]">arrow_forward</span>
        `;
        alert(`Otentikasi Berhasil sebagai ${currentRole.toUpperCase()}: Selamat Datang di SchoolPlanner.`);
      }, 900);
    }