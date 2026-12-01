'use strict';

(function () {
  const editModal = document.getElementById('editProfileModal');
  const editModalPanel = document.getElementById('editModalPanel');
  const openEditModalBtn = document.getElementById('openEditModalBtn');
  const closeEditModalBtn = document.getElementById('closeEditModalBtn');
  const cancelEditModalBtn = document.getElementById('cancelEditModalBtn');
  const editProfileForm = document.getElementById('editProfileForm');

  const passwordModal = document.getElementById('passwordModal');
  const passwordModalPanel = document.getElementById('passwordModalPanel');
  const openPasswordModalBtn = document.getElementById('openPasswordModalBtn');
  const closePasswordModalBtn = document.getElementById('closePasswordModalBtn');
  const cancelPasswordModalBtn = document.getElementById('cancelPasswordModalBtn');
  const changePasswordForm = document.getElementById('changePasswordForm');

  const displayProfileName = document.getElementById('displayProfileName');
  const displayProfileEmail = document.getElementById('displayProfileEmail');
  const detailName = document.getElementById('detailName');
  const detailEmail = document.getElementById('detailEmail');
  const detailUsername = document.getElementById('detailUsername');

  const inputNama = document.getElementById('inputNama');
  const inputEmail = document.getElementById('inputEmail');
  const inputUsername = document.getElementById('inputUsername');

  const toastEl = document.getElementById('toastNotification');
  const toastTitle = document.getElementById('toastTitle');
  const toastMessage = document.getElementById('toastMessage');

  let currentAdminUser = null;
  let toastTimeout = null;

  function showToast(title, message, isError = false) {
    if (window.SchoolPlanner && typeof window.SchoolPlanner.toast === 'function' && isError) {
      window.SchoolPlanner.toast(message, { title, type: 'error' });
      return;
    }
    if (!toastEl) return;
    toastTitle.textContent = title;
    toastMessage.textContent = message;
    toastEl.classList.remove('translate-y-24', 'opacity-0', 'pointer-events-none');
    toastEl.classList.add('translate-y-0', 'opacity-100');

    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.classList.add('translate-y-24', 'opacity-0', 'pointer-events-none');
      toastEl.classList.remove('translate-y-0', 'opacity-100');
    }, 3500);
  }

  function applyAdminProfile(user) {
    if (!user) return;
    currentAdminUser = user;
    if (displayProfileName) displayProfileName.textContent = user.full_name || 'Administrator';
    const subtitle = displayProfileName?.parentElement?.nextElementSibling;
    if (subtitle) subtitle.textContent = user.full_name || 'Administrator Sekolah';
    if (displayProfileEmail) displayProfileEmail.textContent = user.email || '-';
    if (detailName) detailName.textContent = user.full_name || '-';
    if (detailEmail) detailEmail.textContent = user.email || '-';
    if (detailUsername) detailUsername.textContent = user.username || '-';

    const nipValueEl = document.querySelector('.font-mono.text-on-surface.text-label-sm.font-semibold');
    if (nipValueEl && user.nip) {
      nipValueEl.textContent = user.nip;
    }

    const statsRows = Array.from(document.querySelectorAll('.p-space-sm.rounded-lg'));
    statsRows.forEach((row) => {
      const label = row.querySelector('span.uppercase')?.textContent || '';
      if (label.includes('Nomor Telepon') && user.phone) {
        const val = row.querySelector('span.font-medium');
        if (val) val.textContent = user.phone;
      }
      if (label.includes('Unit Kerja') && user.unit_kerja) {
        const val = row.querySelector('span.font-medium');
        if (val) val.textContent = user.unit_kerja;
      }
    });
  }

  function openModal(modalEl, panelEl) {
    modalEl.classList.remove('opacity-0', 'pointer-events-none');
    panelEl.classList.remove('scale-95');
    panelEl.classList.add('scale-100');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modalEl, panelEl) {
    modalEl.classList.add('opacity-0', 'pointer-events-none');
    panelEl.classList.remove('scale-100');
    panelEl.classList.add('scale-95');
    document.body.style.overflow = '';
  }

  openEditModalBtn?.addEventListener('click', () => {
    inputNama.value = currentAdminUser?.full_name || detailName.textContent.trim();
    inputEmail.value = currentAdminUser?.email || detailEmail.textContent.trim();
    inputUsername.value = currentAdminUser?.username || detailUsername.textContent.trim();
    openModal(editModal, editModalPanel);
  });

  closeEditModalBtn?.addEventListener('click', () => closeModal(editModal, editModalPanel));
  cancelEditModalBtn?.addEventListener('click', () => closeModal(editModal, editModalPanel));

  editProfileForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const newName = inputNama.value.trim();
    const rawEmail = inputEmail.value.trim();
    const newUsername = inputUsername.value.trim();
    let newEmail = rawEmail;
    if (rawEmail && window.SchoolPlanner && typeof window.SchoolPlanner.normalizeEmailInput === 'function') {
      const norm = window.SchoolPlanner.normalizeEmailInput(rawEmail, { allowEmpty: true });
      if (norm.error) {
        showToast('Validasi Surel', norm.error, true);
        inputEmail.focus();
        return;
      }
      newEmail = norm.email;
      inputEmail.value = newEmail;
    }

    try {
      const res = await window.SchoolPlanner.apiFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          full_name: newName,
          email: newEmail,
          username: newUsername,
        }),
      });
      applyAdminProfile(res.user);
      if (window.SchoolPlanner.syncUserUI) window.SchoolPlanner.syncUserUI(res.user);
      closeModal(editModal, editModalPanel);
      showToast('Profil Diperbarui', 'Data profil administrator berhasil disimpan ke database.');
    } catch (err) {
      showToast('Gagal Menyimpan', err.message || 'Gagal memperbarui profil.', true);
    }
  });

  openPasswordModalBtn?.addEventListener('click', () => {
    changePasswordForm.reset();
    resetPasswordStrength();
    document.getElementById('passwordMismatchHint').classList.add('hidden');
    openModal(passwordModal, passwordModalPanel);
  });

  closePasswordModalBtn?.addEventListener('click', () => closeModal(passwordModal, passwordModalPanel));
  cancelPasswordModalBtn?.addEventListener('click', () => closeModal(passwordModal, passwordModalPanel));

  const oldPasswordInput = document.getElementById('oldPassword');
  const toggleOldPasswordBtn = document.getElementById('toggleOldPasswordBtn');
  const oldEyeIcon = document.getElementById('oldEyeIcon');

  toggleOldPasswordBtn?.addEventListener('click', () => {
    const isPassword = oldPasswordInput.type === 'password';
    oldPasswordInput.type = isPassword ? 'text' : 'password';
    oldEyeIcon.textContent = isPassword ? 'visibility_off' : 'visibility';
  });

  const newPasswordInput = document.getElementById('newPassword');
  const toggleNewPasswordBtn = document.getElementById('toggleNewPasswordBtn');
  const newEyeIcon = document.getElementById('newEyeIcon');

  toggleNewPasswordBtn?.addEventListener('click', () => {
    const isPassword = newPasswordInput.type === 'password';
    newPasswordInput.type = isPassword ? 'text' : 'password';
    newEyeIcon.textContent = isPassword ? 'visibility_off' : 'visibility';
  });

  const strengthBar = document.getElementById('strengthBar');
  const strengthLabel = document.getElementById('strengthLabel');

  function resetPasswordStrength() {
    strengthBar.style.width = '0%';
    strengthBar.className = 'h-full w-0 transition-all duration-300 rounded-full bg-outline';
    strengthLabel.textContent = 'Belum terisi';
    strengthLabel.className = 'font-semibold text-outline font-label-sm text-label-sm';
  }

  newPasswordInput?.addEventListener('input', () => {
    const val = newPasswordInput.value;
    if (!val) {
      resetPasswordStrength();
      return;
    }

    let score = 0;
    if (val.length >= 8) score++;
    if (/[A-Z]/.test(val)) score++;
    if (/[0-9]/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;

    if (score <= 1) {
      strengthBar.style.width = '25%';
      strengthBar.className = 'h-full transition-all duration-300 rounded-full bg-error';
      strengthLabel.textContent = 'Sangat Lemah';
      strengthLabel.className = 'font-semibold text-error font-label-sm text-label-sm';
    } else if (score === 2) {
      strengthBar.style.width = '50%';
      strengthBar.className = 'h-full transition-all duration-300 rounded-full bg-secondary';
      strengthLabel.textContent = 'Sedang';
      strengthLabel.className = 'font-semibold text-secondary font-label-sm text-label-sm';
    } else if (score === 3) {
      strengthBar.style.width = '75%';
      strengthBar.className = 'h-full transition-all duration-300 rounded-full bg-primary-container';
      strengthLabel.textContent = 'Kuat';
      strengthLabel.className = 'font-semibold text-primary font-label-sm text-label-sm';
    } else {
      strengthBar.style.width = '100%';
      strengthBar.className = 'h-full transition-all duration-300 rounded-full bg-tertiary';
      strengthLabel.textContent = 'Sangat Kuat';
      strengthLabel.className = 'font-semibold text-tertiary font-label-sm text-label-sm';
    }
  });

  const confirmPasswordInput = document.getElementById('confirmPassword');
  const passwordMismatchHint = document.getElementById('passwordMismatchHint');

  changePasswordForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (newPasswordInput.value !== confirmPasswordInput.value) {
      passwordMismatchHint.classList.remove('hidden');
      return;
    }
    passwordMismatchHint.classList.add('hidden');

    try {
      await window.SchoolPlanner.apiFetch('/api/profile/password', {
        method: 'PUT',
        body: JSON.stringify({
          currentPassword: oldPasswordInput.value,
          newPassword: newPasswordInput.value,
          confirmPassword: confirmPasswordInput.value,
        }),
      });
      closeModal(passwordModal, passwordModalPanel);
      changePasswordForm.reset();
      resetPasswordStrength();
      showToast('Kata Sandi Diperbarui', 'Kata sandi akun administrator berhasil diganti.');
    } catch (err) {
      showToast('Gagal Mengubah Password', err.message || 'Periksa kata sandi lama Anda.', true);
    }
  });

  editModal?.addEventListener('click', (e) => {
    if (e.target === editModal) closeModal(editModal, editModalPanel);
  });
  passwordModal?.addEventListener('click', (e) => {
    if (e.target === passwordModal) closeModal(passwordModal, passwordModalPanel);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal(editModal, editModalPanel);
      closeModal(passwordModal, passwordModalPanel);
    }
  });

  document.addEventListener('schoolplanner:user-loaded', (event) => {
    applyAdminProfile(event.detail);
  });
  document.addEventListener('DOMContentLoaded', () => {
    if (window.SchoolPlanner && typeof window.SchoolPlanner.attachEmailAutoComplete === 'function') {
      window.SchoolPlanner.attachEmailAutoComplete(inputEmail, { allowEmpty: true });
    }
    if (window.SchoolPlanner && typeof window.SchoolPlanner.getAuthUser === 'function') {
      window.SchoolPlanner.getAuthUser().then(applyAdminProfile);
    }
  });
})();
