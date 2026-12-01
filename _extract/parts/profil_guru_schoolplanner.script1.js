// Micro-interactions & Modal Controller
    (function() {
      const editModal = document.getElementById('modalEditProfile');
      const passwordModal = document.getElementById('modalPassword');

      const openEditBtn = document.getElementById('openEditModal');
      const closeEditBtn = document.getElementById('closeEditModal');
      const cancelEditBtn = document.getElementById('cancelEditModal');

      const openPassBtn = document.getElementById('openPasswordModal');
      const closePassBtn = document.getElementById('closePasswordModal');
      const cancelPassBtn = document.getElementById('cancelPasswordModal');

      const formEdit = document.getElementById('formEditProfile');
      const formPass = document.getElementById('formPassword');

      const toast = document.getElementById('toastNotification');
      const toastMsg = document.getElementById('toastMessage');

      function showToast(message) {
        toastMsg.textContent = message;
        toast.classList.remove('translate-y-16', 'opacity-0');
        toast.classList.add('translate-y-0', 'opacity-100');
        setTimeout(() => {
          toast.classList.remove('translate-y-0', 'opacity-100');
          toast.classList.add('translate-y-16', 'opacity-0');
        }, 3200);
      }

      function toggleModal(modal, show) {
        if (show) {
          modal.classList.remove('hidden');
          document.body.classList.add('overflow-hidden');
        } else {
          modal.classList.add('hidden');
          document.body.classList.remove('overflow-hidden');
        }
      }

      // Edit Profile events
      if (openEditBtn) openEditBtn.addEventListener('click', () => toggleModal(editModal, true));
      if (closeEditBtn) closeEditBtn.addEventListener('click', () => toggleModal(editModal, false));
      if (cancelEditBtn) cancelEditBtn.addEventListener('click', () => toggleModal(editModal, false));

      // Password Modal events
      if (openPassBtn) openPassBtn.addEventListener('click', () => toggleModal(passwordModal, true));
      if (closePassBtn) closePassBtn.addEventListener('click', () => toggleModal(passwordModal, false));
      if (cancelPassBtn) cancelPassBtn.addEventListener('click', () => toggleModal(passwordModal, false));

      // Backdrop dismiss
      window.addEventListener('click', (e) => {
        if (e.target === editModal) toggleModal(editModal, false);
        if (e.target === passwordModal) toggleModal(passwordModal, false);
      });

      // Submit handlers
      if (formEdit) {
        formEdit.addEventListener('submit', (e) => {
          e.preventDefault();
          toggleModal(editModal, false);
          showToast('Profil guru berhasil diperbarui!');
        });
      }

      if (formPass) {
        formPass.addEventListener('submit', (e) => {
          e.preventDefault();
          const p1 = document.getElementById('inputNewPassword').value;
          const p2 = document.getElementById('inputConfirmPassword').value;
          if (p1 !== p2) {
            alert('Konfirmasi password baru tidak cocok. Harap periksa kembali.');
            return;
          }
          toggleModal(passwordModal, false);
          formPass.reset();
          showToast('Password akun berhasil diganti!');
        });
      }

      // Password visibility toggles
      const toggleOld = document.getElementById('toggleOldPassword');
      const toggleNew = document.getElementById('toggleNewPassword');
      const oldInput = document.getElementById('inputOldPassword');
      const newInput = document.getElementById('inputNewPassword');

      if (toggleOld && oldInput) {
        toggleOld.addEventListener('click', () => {
          const isPass = oldInput.type === 'password';
          oldInput.type = isPass ? 'text' : 'password';
          toggleOld.querySelector('span').textContent = isPass ? 'visibility_off' : 'visibility';
        });
      }

      if (toggleNew && newInput) {
        toggleNew.addEventListener('click', () => {
          const isPass = newInput.type === 'password';
          newInput.type = isPass ? 'text' : 'password';
          toggleNew.querySelector('span').textContent = isPass ? 'visibility_off' : 'visibility';
        });
      }
    })();