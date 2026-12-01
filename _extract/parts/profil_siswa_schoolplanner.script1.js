// Visibility toggle helper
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

    // Interactive Toast Notification
    function showToast(title, message) {
      const toast = document.getElementById('toastNotification');
      document.getElementById('toastTitle').textContent = title;
      document.getElementById('toastMessage').textContent = message;
      
      toast.classList.remove('translate-y-20', 'opacity-0');
      toast.classList.add('translate-y-0', 'opacity-100');

      setTimeout(() => {
        toast.classList.remove('translate-y-0', 'opacity-100');
        toast.classList.add('translate-y-20', 'opacity-0');
      }, 3500);
    }

    // Modal Control: Edit Profile
    function openEditModal() {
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

    // Modal Control: Password
    function openPasswordModal() {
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

    // Collapsible Inline Password Form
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

    // Password strength logic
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

      if (val.length < 6) {
        b1.className = 'h-full w-1/3 bg-error transition-all';
        label.textContent = 'Kekuatan: Lemah';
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

    // Form handlers
    function handleEditProfileSubmit(e) {
      e.preventDefault();
      const newName = document.getElementById('inputFullName').value;
      const newUsername = document.getElementById('inputUsername').value;
      const newEmail = document.getElementById('inputEmail').value;
      const newPhone = document.getElementById('inputPhone').value;

      // Update UI displays dynamically
      document.getElementById('bannerStudentName').textContent = newName;
      document.getElementById('bannerEmail').textContent = newEmail;
      document.getElementById('viewFullName').textContent = newName;
      document.getElementById('viewUsername').textContent = newUsername;
      document.getElementById('viewEmail').textContent = newEmail;
      document.getElementById('viewPhone').textContent = newPhone;

      closeEditModal();
      showToast('Profil Berhasil Diperbarui', 'Data profil siswa telah disinkronkan ke server.');
    }

    function handlePasswordSubmit(e) {
      e.preventDefault();
      const p1 = document.getElementById('newPassword').value;
      const p2 = document.getElementById('confirmPassword').value;

      if (p1 !== p2) {
        alert('Konfirmasi kata sandi baru tidak cocok. Silakan periksa kembali.');
        return;
      }

      document.getElementById('inlinePasswordForm').reset();
      evaluatePasswordStrength('');
      togglePasswordForm();
      showToast('Kata Sandi Diperbarui', 'Kata sandi akun kamu telah berhasil diubah.');
    }

    function handleModalPasswordSubmit(e) {
      e.preventDefault();
      const p1 = document.getElementById('modalNewPass').value;
      const p2 = document.getElementById('modalConfirmPass').value;

      if (p1 !== p2) {
        alert('Konfirmasi password baru tidak cocok!');
        return;
      }

      document.getElementById('modalPasswordForm').reset();
      closePasswordModal();
      showToast('Kata Sandi Diperbarui', 'Kata sandi akun portal kamu berhasil diganti.');
    }