'use strict';

(function () {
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

  const toastEl = document.getElementById('toastNotification');
  const toastMsg = document.getElementById('toastMessage');

  let currentGuruUser = null;

  function showToast(message, isError = false) {
    if (window.SchoolPlanner && typeof window.SchoolPlanner.toast === 'function' && isError) {
      window.SchoolPlanner.toast(message, { title: 'Gagal', type: 'error' });
      return;
    }
    if (!toastEl || !toastMsg) return;
    toastMsg.textContent = message;
    toastEl.classList.remove('translate-y-16', 'opacity-0');
    toastEl.classList.add('translate-y-0', 'opacity-100');
    setTimeout(() => {
      toastEl.classList.remove('translate-y-0', 'opacity-100');
      toastEl.classList.add('translate-y-16', 'opacity-0');
    }, 3200);
  }

  function applyGuruProfile(user) {
    if (!user) return;
    currentGuruUser = user;

    const heroSection = document.querySelector('main section');
    if (heroSection) {
      const heroName = heroSection.querySelector('h2');
      if (heroName) heroName.textContent = user.full_name || 'Guru';

      const heroJabatan = document.getElementById('guruHeroJabatan');
      if (heroJabatan) heroJabatan.textContent = user.jabatan || 'Guru Mata Pelajaran';
      const heroStatus = document.getElementById('guruHeroStatus');
      if (heroStatus) heroStatus.textContent = `Status: ${user.status || 'Aktif'}`;
      const heroMapel = document.getElementById('guruHeroMapel');
      if (heroMapel) heroMapel.textContent = user.mata_pelajaran || 'Umum';

      const nuptkLine = Array.from(heroSection.querySelectorAll('p span')).find((el) =>
        el.textContent.includes('NIP:') || el.textContent.includes('NUPTK:')
      );
      if (nuptkLine) nuptkLine.textContent = `NUPTK: ${user.nuptk || '-'}`;

      const mailIcon = Array.from(heroSection.querySelectorAll('.material-symbols-outlined')).find(
        (el) => el.textContent.trim() === 'mail'
      );
      if (mailIcon?.nextElementSibling) mailIcon.nextElementSibling.textContent = user.email || '-';

      const userIcon = Array.from(heroSection.querySelectorAll('.material-symbols-outlined')).find(
        (el) => el.textContent.trim() === 'alternate_email'
      );
      if (userIcon?.nextElementSibling) {
        userIcon.nextElementSibling.textContent = `@${user.username || (user.email ? user.email.split('@')[0] : 'guru')}`;
      }
    }

    const infoCard = document.querySelector('main .grid section:first-child');
    if (infoCard) {
      const topCards = infoCard.querySelectorAll('.bg-surface-container-low\\/60');
      if (topCards[0]?.lastElementChild) topCards[0].lastElementChild.textContent = user.full_name || '-';
      if (topCards[1]?.firstElementChild) topCards[1].firstElementChild.textContent = 'NUPTK';
      if (topCards[1]?.lastElementChild) topCards[1].lastElementChild.textContent = user.nuptk || '-';

      const listRows = infoCard.querySelectorAll('.space-y-space-sm > div');
      if (listRows[0]?.lastElementChild) {
        listRows[0].lastElementChild.innerHTML = `<span class="material-symbols-outlined text-[16px] text-primary">mail</span> ${user.email || '-'}`;
      }
      if (listRows[1]?.lastElementChild) {
        const uname = user.username || (user.email ? user.email.split('@')[0] : 'guru');
        listRows[1].lastElementChild.innerHTML = `<span class="material-symbols-outlined text-[16px]">alternate_email</span> @${uname}`;
      }
    }
  }

  function toggleModal(modal, show) {
    if (!modal) return;
    if (show) {
      modal.classList.remove('hidden');
      document.body.classList.add('overflow-hidden');
    } else {
      modal.classList.add('hidden');
      document.body.classList.remove('overflow-hidden');
    }
  }

  openEditBtn?.addEventListener('click', () => {
    if (currentGuruUser) {
      document.getElementById('editNama').value = currentGuruUser.full_name || '';
      document.getElementById('editEmail').value = currentGuruUser.email || '';
      document.getElementById('editUsername').value =
        currentGuruUser.username || (currentGuruUser.email ? currentGuruUser.email.split('@')[0] : '');
    }
    toggleModal(editModal, true);
  });
  closeEditBtn?.addEventListener('click', () => toggleModal(editModal, false));
  cancelEditBtn?.addEventListener('click', () => toggleModal(editModal, false));

  openPassBtn?.addEventListener('click', () => {
    formPass?.reset();
    toggleModal(passwordModal, true);
  });
  closePassBtn?.addEventListener('click', () => toggleModal(passwordModal, false));
  cancelPassBtn?.addEventListener('click', () => toggleModal(passwordModal, false));

  window.addEventListener('click', (e) => {
    if (e.target === editModal) toggleModal(editModal, false);
    if (e.target === passwordModal) toggleModal(passwordModal, false);
  });

  formEdit?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const editEmailEl = document.getElementById('editEmail');
    let emailVal = editEmailEl.value.trim();
    if (window.SchoolPlanner && typeof window.SchoolPlanner.normalizeEmailInput === 'function') {
      const norm = window.SchoolPlanner.normalizeEmailInput(emailVal, { allowEmpty: false });
      if (norm.error) {
        showToast(norm.error, true);
        editEmailEl.focus();
        return;
      }
      emailVal = norm.email;
      editEmailEl.value = emailVal;
    }
    try {
      const res = await window.SchoolPlanner.apiFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          full_name: document.getElementById('editNama').value.trim(),
          email: emailVal,
          username: document.getElementById('editUsername').value.trim(),
        }),
      });
      applyGuruProfile(res.user);
      if (window.SchoolPlanner.syncUserUI) window.SchoolPlanner.syncUserUI(res.user);
      toggleModal(editModal, false);
      showToast('Profil guru berhasil diperbarui!');
    } catch (err) {
      showToast(err.message || 'Gagal memperbarui profil guru.', true);
    }
  });

  formPass?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const oldPassword = document.getElementById('inputOldPassword').value;
    const p1 = document.getElementById('inputNewPassword').value;
    const p2 = document.getElementById('inputConfirmPassword').value;
    if (p1 !== p2) {
      showToast('Konfirmasi password baru tidak cocok. Harap periksa kembali.', true);
      return;
    }

    try {
      await window.SchoolPlanner.apiFetch('/api/profile/password', {
        method: 'PUT',
        body: JSON.stringify({
          currentPassword: oldPassword,
          newPassword: p1,
          confirmPassword: p2,
        }),
      });
      toggleModal(passwordModal, false);
      formPass.reset();
      showToast('Password akun berhasil diganti!');
    } catch (err) {
      showToast(err.message || 'Gagal mengganti password.', true);
    }
  });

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

  document.addEventListener('schoolplanner:user-loaded', (event) => {
    applyGuruProfile(event.detail);
  });
  document.addEventListener('DOMContentLoaded', () => {
    const editEmailEl = document.getElementById('editEmail');
    if (window.SchoolPlanner && typeof window.SchoolPlanner.attachEmailAutoComplete === 'function') {
      window.SchoolPlanner.attachEmailAutoComplete(editEmailEl, { allowEmpty: false });
    }
    if (window.SchoolPlanner && typeof window.SchoolPlanner.getAuthUser === 'function') {
      window.SchoolPlanner.getAuthUser().then((user) => {
        applyGuruProfile(user);
        if (user) {
          window.SchoolPlanner.apiFetch('/api/guru/dashboard')
            .then((dash) => {
              const s = dash.stats || {};
              const elJadwal = document.getElementById('guruProfilStatJadwal');
              const elTugas = document.getElementById('guruProfilStatTugas');
              const elUlangan = document.getElementById('guruProfilStatUlangan');
              if (elJadwal) elJadwal.innerHTML = `${s.jadwalCount || 0} <span class="font-body-md text-body-md font-normal text-on-surface-variant">Sesi</span>`;
              if (elTugas) elTugas.innerHTML = `${s.tugasAktif || 0} <span class="font-body-md text-body-md font-normal text-on-surface-variant">Tugas</span>`;
              if (elUlangan) elUlangan.innerHTML = `${s.ulanganCount || 0} <span class="font-body-md text-body-md font-normal text-on-surface-variant">Ulangan</span>`;
            })
            .catch(() => {});
        }
      });
    }
  });
})();
