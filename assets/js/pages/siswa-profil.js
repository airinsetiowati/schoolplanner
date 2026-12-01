'use strict';

let currentSiswaUser = null;

function getInitials(name) {
  return (
    String(name || 'SW')
      .trim()
      .split(/\s+/)
      .map((part) => part[0] || '')
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'SW'
  );
}

function toggleVisibility(inputId, btn) {
  const input = document.getElementById(inputId);
  const icon = btn.querySelector('.material-symbols-outlined');
  if (input.type === 'password') {
    input.type = 'text';
    icon.textContent = 'visibility_off';
  } else {
    input.type = 'password';
    icon.textContent = 'visibility';
  }
}

function showToast(title, message, isError = false) {
  if (window.SchoolPlanner && typeof window.SchoolPlanner.toast === 'function' && isError) {
    window.SchoolPlanner.toast(message, { title, type: 'error' });
    return;
  }
  const toastEl = document.getElementById('toastNotification');
  if (!toastEl) return;
  document.getElementById('toastTitle').textContent = title;
  document.getElementById('toastMessage').textContent = message;

  toastEl.classList.remove('translate-y-20', 'opacity-0');
  toastEl.classList.add('translate-y-0', 'opacity-100');

  setTimeout(() => {
    toastEl.classList.remove('translate-y-0', 'opacity-100');
    toastEl.classList.add('translate-y-20', 'opacity-0');
  }, 3500);
}

function applySiswaProfile(user) {
  if (!user) return;
  currentSiswaUser = user;

  const bannerName = document.getElementById('bannerStudentName');
  const bannerEmail = document.getElementById('bannerEmail');
  const viewFullName = document.getElementById('viewFullName');
  const viewUsername = document.getElementById('viewUsername');
  const viewEmail = document.getElementById('viewEmail');
  const viewPhone = document.getElementById('viewPhone');

  if (bannerName) bannerName.textContent = user.full_name || 'Siswa';
  if (bannerEmail) bannerEmail.textContent = user.email || '-';
  if (viewFullName) viewFullName.textContent = user.full_name || '-';
  if (viewUsername) viewUsername.textContent = user.username || user.nis || '-';
  if (viewEmail) viewEmail.textContent = user.email || '-';
  if (viewPhone) viewPhone.textContent = user.phone || '-';

  const avatarInitialEl = document.querySelector('.app-main .w-24.h-24 span');
  if (avatarInitialEl) avatarInitialEl.textContent = getInitials(user.full_name);

  if (bannerName?.parentElement) {
    const badges = bannerName.parentElement.querySelectorAll('span');
    if (badges[1] && user.kelas) badges[1].textContent = user.kelas;
    const jurusanLine = bannerName.parentElement.nextElementSibling?.querySelector('span:last-child');
    if (jurusanLine && user.jurusan) jurusanLine.textContent = user.jurusan;
  }

  const nisStrong = Array.from(document.querySelectorAll('.app-main strong')).find(
    (el) => el.parentElement?.textContent.includes('NIS:')
  );
  if (nisStrong) nisStrong.textContent = user.nis || '-';

  const nisnStrong = Array.from(document.querySelectorAll('.app-main strong')).find(
    (el) => el.parentElement?.textContent.includes('NISN:')
  );
  if (nisnStrong) nisnStrong.textContent = user.nisn || '-';

  const nisNisnLabel = Array.from(document.querySelectorAll('.app-main span')).find(
    (el) => el.textContent.trim() === 'NIS / NISN'
  );
  if (nisNisnLabel?.nextElementSibling) {
    const spans = nisNisnLabel.nextElementSibling.querySelectorAll('span');
    if (spans[0]) spans[0].textContent = user.nis || '-';
    if (spans[2]) spans[2].textContent = user.nisn || '-';
  }

  const kelasLabel = Array.from(document.querySelectorAll('.app-main span')).find(
    (el) => el.textContent.trim() === 'Kelas'
  );
  if (kelasLabel?.nextElementSibling && user.kelas) {
    kelasLabel.nextElementSibling.textContent = user.kelas;
  }

  const jurusanLabel = Array.from(document.querySelectorAll('.app-main span')).find(
    (el) => el.textContent.trim() === 'Program Keahlian'
  );
  if (jurusanLabel?.nextElementSibling && user.jurusan) {
    jurusanLabel.nextElementSibling.textContent = user.jurusan;
  }
}

function openEditModal() {
  if (currentSiswaUser) {
    document.getElementById('inputFullName').value = currentSiswaUser.full_name || '';
    document.getElementById('inputUsername').value = currentSiswaUser.username || currentSiswaUser.nis || '';
    document.getElementById('inputEmail').value = currentSiswaUser.email || '';
    document.getElementById('inputPhone').value = currentSiswaUser.phone || '';
  }
  const modal = document.getElementById('editProfileModal');
  const dialog = modal.querySelector('div');
  modal.classList.remove('opacity-0', 'pointer-events-none');
  dialog.classList.remove('scale-95');
  dialog.classList.add('scale-100');
}

function closeEditModal() {
  const modal = document.getElementById('editProfileModal');
  const dialog = modal.querySelector('div');
  modal.classList.add('opacity-0', 'pointer-events-none');
  dialog.classList.remove('scale-100');
  dialog.classList.add('scale-95');
}

function openPasswordModal() {
  document.getElementById('modalPasswordForm')?.reset();
  const modal = document.getElementById('passwordModal');
  const dialog = modal.querySelector('div');
  modal.classList.remove('opacity-0', 'pointer-events-none');
  dialog.classList.remove('scale-95');
  dialog.classList.add('scale-100');
}

function closePasswordModal() {
  const modal = document.getElementById('passwordModal');
  const dialog = modal.querySelector('div');
  modal.classList.add('opacity-0', 'pointer-events-none');
  dialog.classList.remove('scale-100');
  dialog.classList.add('scale-95');
}

function togglePasswordForm() {
  const section = document.getElementById('inlinePasswordSection');
  const btn = document.getElementById('toggleInlinePasswordBtn');
  if (section.classList.contains('hidden')) {
    section.classList.remove('hidden');
    btn.classList.add('bg-surface-container-high', 'text-on-surface');
    btn.classList.remove('bg-primary-container', 'text-on-primary');
    section.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } else {
    section.classList.add('hidden');
    btn.classList.remove('bg-surface-container-high', 'text-on-surface');
    btn.classList.add('bg-primary-container', 'text-on-primary');
  }
}

function evaluatePasswordStrength(val) {
  const b1 = document.getElementById('strengthBar1');
  const b2 = document.getElementById('strengthBar2');
  const b3 = document.getElementById('strengthBar3');
  const label = document.getElementById('strengthLabel');

  b1.className = 'h-full w-1/3 bg-transparent transition-all';
  b2.className = 'h-full w-1/3 bg-transparent transition-all';
  b3.className = 'h-full w-1/3 bg-transparent transition-all';

  if (!val) {
    label.textContent = 'Kekuatan: -';
    label.className = 'font-label-sm text-label-sm text-outline';
    return;
  }

  if (val.length < 8) {
    b1.className = 'h-full w-1/3 bg-error transition-all';
    label.textContent = 'Kekuatan: Lemah (min. 8 karakter)';
    label.className = 'font-label-sm text-label-sm text-error font-medium';
  } else if (val.length < 10 || !/\d/.test(val)) {
    b1.className = 'h-full w-1/3 bg-secondary-container transition-all';
    b2.className = 'h-full w-1/3 bg-secondary-container transition-all';
    label.textContent = 'Kekuatan: Sedang';
    label.className = 'font-label-sm text-label-sm text-secondary font-medium';
  } else {
    b1.className = 'h-full w-1/3 bg-tertiary transition-all';
    b2.className = 'h-full w-1/3 bg-tertiary transition-all';
    b3.className = 'h-full w-1/3 bg-tertiary transition-all';
    label.textContent = 'Kekuatan: Sangat Kuat';
    label.className = 'font-label-sm text-label-sm text-tertiary font-semibold';
  }
}

async function handleEditProfileSubmit(e) {
  e.preventDefault();
  const inputEmailEl = document.getElementById('inputEmail');
  let emailVal = inputEmailEl.value.trim();
  if (emailVal && window.SchoolPlanner && typeof window.SchoolPlanner.normalizeEmailInput === 'function') {
    const norm = window.SchoolPlanner.normalizeEmailInput(emailVal, { allowEmpty: true });
    if (norm.error) {
      showToast('Validasi Surel', norm.error, true);
      inputEmailEl.focus();
      return;
    }
    emailVal = norm.email;
    inputEmailEl.value = emailVal;
  }
  try {
    const res = await window.SchoolPlanner.apiFetch('/api/profile', {
      method: 'PUT',
      body: JSON.stringify({
        full_name: document.getElementById('inputFullName').value.trim(),
        username: document.getElementById('inputUsername').value.trim(),
        email: emailVal,
        phone: document.getElementById('inputPhone').value.trim(),
      }),
    });
    applySiswaProfile(res.user);
    if (window.SchoolPlanner.syncUserUI) window.SchoolPlanner.syncUserUI(res.user);
    closeEditModal();
    showToast('Profil Berhasil Diperbarui', 'Data profil siswa telah disinkronkan ke database.');
  } catch (err) {
    showToast('Gagal Menyimpan', err.message || 'Gagal memperbarui profil.', true);
  }
}

async function handlePasswordSubmit(e) {
  e.preventDefault();
  const currentPassword = document.getElementById('currentPassword').value;
  const p1 = document.getElementById('newPassword').value;
  const p2 = document.getElementById('confirmPassword').value;

  if (p1 !== p2) {
    showToast('Validasi Gagal', 'Konfirmasi kata sandi baru tidak cocok.', true);
    return;
  }

  try {
    await window.SchoolPlanner.apiFetch('/api/profile/password', {
      method: 'PUT',
      body: JSON.stringify({
        currentPassword,
        newPassword: p1,
        confirmPassword: p2,
      }),
    });
    document.getElementById('inlinePasswordForm').reset();
    evaluatePasswordStrength('');
    togglePasswordForm();
    showToast('Kata Sandi Diperbarui', 'Kata sandi akun kamu telah berhasil diubah.');
  } catch (err) {
    showToast('Gagal Mengubah Password', err.message || 'Periksa password lama Anda.', true);
  }
}

async function handleModalPasswordSubmit(e) {
  e.preventDefault();
  const currentPassword = document.getElementById('modalCurrentPass').value;
  const p1 = document.getElementById('modalNewPass').value;
  const p2 = document.getElementById('modalConfirmPass').value;

  if (p1 !== p2) {
    showToast('Validasi Gagal', 'Konfirmasi password baru tidak cocok!', true);
    return;
  }

  try {
    await window.SchoolPlanner.apiFetch('/api/profile/password', {
      method: 'PUT',
      body: JSON.stringify({
        currentPassword,
        newPassword: p1,
        confirmPassword: p2,
      }),
    });
    document.getElementById('modalPasswordForm').reset();
    closePasswordModal();
    showToast('Kata Sandi Diperbarui', 'Kata sandi akun portal kamu berhasil diganti.');
  } catch (err) {
    showToast('Gagal Mengubah Password', err.message || 'Periksa password lama Anda.', true);
  }
}

document.addEventListener('schoolplanner:user-loaded', (event) => {
  applySiswaProfile(event.detail);
});

document.addEventListener('DOMContentLoaded', () => {
  const inputEmailEl = document.getElementById('inputEmail');
  if (window.SchoolPlanner && typeof window.SchoolPlanner.attachEmailAutoComplete === 'function') {
    window.SchoolPlanner.attachEmailAutoComplete(inputEmailEl, { allowEmpty: true });
  }
  if (window.SchoolPlanner && typeof window.SchoolPlanner.getAuthUser === 'function') {
    window.SchoolPlanner.getAuthUser().then(applySiswaProfile);
  }
});

window.toggleVisibility = toggleVisibility;
window.openEditModal = openEditModal;
window.closeEditModal = closeEditModal;
window.openPasswordModal = openPasswordModal;
window.closePasswordModal = closePasswordModal;
window.togglePasswordForm = togglePasswordForm;
window.evaluatePasswordStrength = evaluatePasswordStrength;
window.handleEditProfileSubmit = handleEditProfileSubmit;
window.handlePasswordSubmit = handlePasswordSubmit;
window.handleModalPasswordSubmit = handleModalPasswordSubmit;
