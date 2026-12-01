let currentRole = 'admin';

const roleData = {
  admin: {
    label: 'NIP / Nama Pengguna Admin',
    placeholder: 'Masukkan NIP atau nama pengguna Admin',
    banner: 'Mode Administrator: Pengelolaan kurikulum terpusat, user master data, dan otorisasi sistem.',
    icon: 'admin_panel_settings',
  },
  guru: {
    label: 'NUPTK / Surel Resmi Guru',
    placeholder: 'Masukkan NUPTK atau surel resmi guru',
    banner: 'Portal Guru: Akses presensi harian, agenda ajar, input nilai tugas, dan jadwal bengkel praktek.',
    icon: 'school',
  },
  siswa: {
    label: 'NISN / Nomor Induk Siswa',
    placeholder: 'Masukkan NISN atau Nomor Induk Siswa',
    banner: 'Portal Siswa: Cek rekap absensi, jadwal mata pelajaran mingguan, modul belajar, dan status UKK.',
    icon: 'person',
  },
};

function hideLoginError() {
  const errorBox = document.getElementById('loginErrorBox');
  if (errorBox) {
    errorBox.classList.add('hidden');
  }
}

function showLoginError(message) {
  const errorBox = document.getElementById('loginErrorBox');
  const errorText = document.getElementById('loginErrorText');
  if (errorBox && errorText) {
    errorText.textContent = message;
    errorBox.classList.remove('hidden');
  }
  if (window.SchoolPlanner && typeof window.SchoolPlanner.toast === 'function') {
    window.SchoolPlanner.toast(message, { title: 'Gagal Masuk', type: 'error', duration: 4500 });
  }
}

function setRole(role) {
  if (!roleData[role]) return;
  currentRole = role;
  hideLoginError();

  ['admin', 'guru', 'siswa'].forEach((r) => {
    const btn = document.getElementById(`roleBtn-${r}`);
    if (!btn) return;
    if (r === role) {
      btn.className =
        'role-tab flex items-center justify-center gap-space-xs py-2 px-space-sm rounded-lg font-label-md text-label-md transition-all duration-150 bg-surface-container-lowest text-primary shadow-sm font-semibold';
    } else {
      btn.className =
        'role-tab flex items-center justify-center gap-space-xs py-2 px-space-sm rounded-lg font-label-md text-label-md transition-all duration-150 text-on-surface-variant hover:text-on-surface';
    }
  });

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

function resetSubmitButton(submitBtn) {
  submitBtn.disabled = false;
  submitBtn.innerHTML = `
    <span>Masuk ke Portal</span>
    <span class="material-symbols-outlined text-[20px]">arrow_forward</span>
  `;
}

async function handleLoginSubmit(event) {
  event.preventDefault();
  hideLoginError();

  const identifierInput = document.getElementById('identifierInput');
  const passwordInput = document.getElementById('passwordInput');
  const rememberMe = Boolean(document.getElementById('rememberMeCheckbox')?.checked);
  const submitBtn = document.getElementById('submitButton');

  const identifier = identifierInput.value.trim();
  const password = passwordInput.value;

  if (!identifier || !password) {
    showLoginError('Identitas login dan kata sandi wajib diisi.');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.innerHTML = `
    <span class="material-symbols-outlined animate-spin text-[20px]">sync</span>
    <span>Memverifikasi Akses ${currentRole.toUpperCase()}...</span>
  `;

  try {
    const apiBase = (window.SCHOOLPLANNER_API_BASE || (window.SchoolPlanner && window.SchoolPlanner.apiBase) || '').replace(/\/+$/, '');
    const loginUrl = apiBase ? apiBase + '/api/auth/login' : '/api/auth/login';
    const response = await fetch(loginUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        role: currentRole,
        identifier,
        password,
        rememberMe,
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      resetSubmitButton(submitBtn);
      let message = data.error || 'Autentikasi gagal. Periksa kembali identitas dan kata sandi.';
      if (response.status >= 500) {
        message = data.error || 'Terjadi kesalahan pada server atau database. Hubungi Administrator.';
      } else if (response.status === 404) {
        message = data.error || 'Akun tidak ditemukan untuk peran yang dipilih.';
      } else if (response.status === 401) {
        message = data.error || 'Kata sandi tidak sesuai.';
      } else if (response.status === 403) {
        message = data.error || 'Akun tidak aktif atau akses ditolak.';
      }
      showLoginError(message);
      passwordInput.value = '';
      passwordInput.focus();
      return;
    }

    if (rememberMe) {
      try {
        localStorage.setItem('sp_role', currentRole);
      } catch (_) {}
    } else {
      try {
        localStorage.removeItem('sp_role');
      } catch (_) {}
    }

    window.location.href = data.redirectTo || `pages/${currentRole}/dashboard.html`;
  } catch (_) {
    resetSubmitButton(submitBtn);
    showLoginError(
      'Tidak dapat terhubung ke server autentikasi. Backend mungkin belum aktif atau URL API belum dikonfigurasi dengan benar.'
    );
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  if (params.get('auth') === 'required') {
    showLoginError('Silakan masuk terlebih dahulu untuk mengakses halaman portal.');
    history.replaceState(null, '', window.location.pathname);
  }
  document.getElementById('identifierInput')?.addEventListener('input', hideLoginError);
  document.getElementById('passwordInput')?.addEventListener('input', hideLoginError);
});
