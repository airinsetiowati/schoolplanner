(function() {
      // Elements: Modals & Panels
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

      // Elements: Data Display
      const displayProfileName = document.getElementById('displayProfileName');
      const displayProfileEmail = document.getElementById('displayProfileEmail');
      const detailName = document.getElementById('detailName');
      const detailEmail = document.getElementById('detailEmail');
      const detailUsername = document.getElementById('detailUsername');

      // Elements: Inputs
      const inputNama = document.getElementById('inputNama');
      const inputEmail = document.getElementById('inputEmail');
      const inputUsername = document.getElementById('inputUsername');

      // Elements: Toast
      const toast = document.getElementById('toastNotification');
      const toastTitle = document.getElementById('toastTitle');
      const toastMessage = document.getElementById('toastMessage');

      let toastTimeout = null;
      function showToast(title, message) {
        toastTitle.textContent = title;
        toastMessage.textContent = message;
        toast.classList.remove('translate-y-24', 'opacity-0', 'pointer-events-none');
        toast.classList.add('translate-y-0', 'opacity-100');

        if (toastTimeout) clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
          toast.classList.add('translate-y-24', 'opacity-0', 'pointer-events-none');
          toast.classList.remove('translate-y-0', 'opacity-100');
        }, 3500);
      }

      // Modal Helper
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

      // Edit Profile Triggers
      openEditModalBtn.addEventListener('click', () => {
        inputNama.value = detailName.textContent.trim();
        inputEmail.value = detailEmail.textContent.trim();
        inputUsername.value = detailUsername.textContent.trim();
        openModal(editModal, editModalPanel);
      });

      closeEditModalBtn.addEventListener('click', () => closeModal(editModal, editModalPanel));
      cancelEditModalBtn.addEventListener('click', () => closeModal(editModal, editModalPanel));

      editProfileForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const newName = inputNama.value.trim();
        const newEmail = inputEmail.value.trim();
        const newUsername = inputUsername.value.trim();

        if (newName && newEmail && newUsername) {
          displayProfileName.textContent = newName;
          displayProfileEmail.textContent = newEmail;
          detailName.textContent = newName;
          detailEmail.textContent = newEmail;
          detailUsername.textContent = newUsername;

          closeModal(editModal, editModalPanel);
          showToast('Profil Diperbarui', 'Data profil administrator berhasil disimpan.');
        }
      });

      // Password Modal Triggers
      openPasswordModalBtn.addEventListener('click', () => {
        changePasswordForm.reset();
        resetPasswordStrength();
        document.getElementById('passwordMismatchHint').classList.add('hidden');
        openModal(passwordModal, passwordModalPanel);
      });

      closePasswordModalBtn.addEventListener('click', () => closeModal(passwordModal, passwordModalPanel));
      cancelPasswordModalBtn.addEventListener('click', () => closeModal(passwordModal, passwordModalPanel));

      // Password Visibility Toggles
      const oldPasswordInput = document.getElementById('oldPassword');
      const toggleOldPasswordBtn = document.getElementById('toggleOldPasswordBtn');
      const oldEyeIcon = document.getElementById('oldEyeIcon');

      toggleOldPasswordBtn.addEventListener('click', () => {
        const isPassword = oldPasswordInput.type === 'password';
        oldPasswordInput.type = isPassword ? 'text' : 'password';
        oldEyeIcon.textContent = isPassword ? 'visibility_off' : 'visibility';
      });

      const newPasswordInput = document.getElementById('newPassword');
      const toggleNewPasswordBtn = document.getElementById('toggleNewPasswordBtn');
      const newEyeIcon = document.getElementById('newEyeIcon');

      toggleNewPasswordBtn.addEventListener('click', () => {
        const isPassword = newPasswordInput.type === 'password';
        newPasswordInput.type = isPassword ? 'text' : 'password';
        newEyeIcon.textContent = isPassword ? 'visibility_off' : 'visibility';
      });

      // Password Strength Meter
      const strengthBar = document.getElementById('strengthBar');
      const strengthLabel = document.getElementById('strengthLabel');

      function resetPasswordStrength() {
        strengthBar.style.width = '0%';
        strengthBar.className = 'h-full w-0 transition-all duration-300 rounded-full bg-outline';
        strengthLabel.textContent = 'Belum terisi';
        strengthLabel.className = 'font-semibold text-outline font-label-sm text-label-sm';
      }

      newPasswordInput.addEventListener('input', () => {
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

      // Submit Password Form
      const confirmPasswordInput = document.getElementById('confirmPassword');
      const passwordMismatchHint = document.getElementById('passwordMismatchHint');

      changePasswordForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (newPasswordInput.value !== confirmPasswordInput.value) {
          passwordMismatchHint.classList.remove('hidden');
          return;
        }

        passwordMismatchHint.classList.add('hidden');
        closeModal(passwordModal, passwordModalPanel);
        showToast('Kata Sandi Diperbarui', 'Kata sandi akun administrator berhasil diganti.');
      });

      // Close modal on outside backdrop click
      editModal.addEventListener('click', (e) => {
        if (e.target === editModal) closeModal(editModal, editModalPanel);
      });
      passwordModal.addEventListener('click', (e) => {
        if (e.target === passwordModal) closeModal(passwordModal, passwordModalPanel);
      });

      // Close modals on Esc key
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          closeModal(editModal, editModalPanel);
          closeModal(passwordModal, passwordModalPanel);
        }
      });
    })();