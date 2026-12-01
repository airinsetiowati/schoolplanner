'use strict';

let siswaList = [];
let kelasOptions = [];
let jurusanOptions = [];
let pendingDeleteSiswaId = null;
let siswaEmailManualEdit = false;

function getConfiguredDomain() {
  return (window.SchoolPlanner && window.SchoolPlanner.emailDomain) || 'schoolplanner.sch.id';
}

function suggestSiswaEmail(name) {
  const local =
    window.SchoolPlanner && typeof window.SchoolPlanner.suggestLocalPart === 'function'
      ? window.SchoolPlanner.suggestLocalPart(name)
      : String(name || '')
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '.')
          .replace(/^\.+|\.+$/g, '');
  return local ? `${local}@${getConfiguredDomain()}` : '';
}

function normalizeSiswaEmail(raw) {
  if (window.SchoolPlanner && typeof window.SchoolPlanner.normalizeEmailInput === 'function') {
    return window.SchoolPlanner.normalizeEmailInput(raw, { allowEmpty: true, domain: getConfiguredDomain() });
  }
  const val = String(raw || '').trim().toLowerCase();
  if (!val) return { email: '', error: null };
  const domain = getConfiguredDomain();
  const normalized = !val.includes('@') ? `${val}@${domain}` : val.endsWith('@') ? `${val}${domain}` : val;
  return { email: normalized, error: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) ? null : 'Format surel tidak valid.' };
}

function updateSiswaEmailHint() {
  const domain = getConfiguredDomain();
  const addEmail = document.getElementById('addEmail');
  const editEmail = document.getElementById('editEmail');
  const addHint = document.getElementById('addEmailHint');
  if (addEmail) addEmail.placeholder = `nama.siswa@${domain} (opsional)`;
  if (editEmail) editEmail.placeholder = `nama.siswa@${domain} (opsional)`;
  if (addHint) {
    addHint.textContent = `Opsional. Ketik nama akun atau '@' untuk melengkapi domain sekolah (@${domain}) otomatis.`;
  }
}

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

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

function generateStrongPassword(prefix = 'Sw') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `${prefix}${suffix}9!`;
}

function notify(message, type = 'info', title = '') {
  if (window.SchoolPlanner && typeof window.SchoolPlanner.toast === 'function') {
    window.SchoolPlanner.toast(message, { type, title: title || undefined });
  } else {
    alert(message);
  }
}

function upgradeSiswaModals() {
  const addPwd = document.getElementById('addPassword');
  if (addPwd && !addPwd.dataset.secured) {
    addPwd.dataset.secured = '1';
    addPwd.type = 'password';
    addPwd.value = '';
    addPwd.required = true;
    addPwd.minLength = 8;
    addPwd.autocomplete = 'new-password';
    addPwd.placeholder = 'Minimal 8 karakter unik';
    addPwd.classList.add('pr-24');

    const wrapper = addPwd.parentElement;
    if (wrapper) {
      const label = wrapper.previousElementSibling;
      if (label && label.tagName === 'LABEL') {
        label.innerHTML = 'Password Awal <span class="text-error">*</span>';
      }

      const actions = document.createElement('div');
      actions.className = 'absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1';

      const genBtn = document.createElement('button');
      genBtn.type = 'button';
      genBtn.className = 'text-[11px] font-semibold text-primary hover:underline px-1.5 py-0.5';
      genBtn.textContent = 'Acak';
      genBtn.addEventListener('click', () => {
        addPwd.value = generateStrongPassword('Sw');
        addPwd.type = 'text';
        eyeIcon.textContent = 'visibility_off';
      });

      const eyeBtn = document.createElement('button');
      eyeBtn.type = 'button';
      eyeBtn.setAttribute('aria-label', 'Tampilkan password');
      eyeBtn.className = 'text-outline hover:text-on-surface p-1 flex items-center';
      const eyeIcon = document.createElement('span');
      eyeIcon.className = 'material-symbols-outlined text-[18px]';
      eyeIcon.textContent = 'visibility';
      eyeBtn.appendChild(eyeIcon);
      eyeBtn.addEventListener('click', () => {
        const show = addPwd.type === 'password';
        addPwd.type = show ? 'text' : 'password';
        eyeIcon.textContent = show ? 'visibility_off' : 'visibility';
      });

      actions.append(genBtn, eyeBtn);
      wrapper.appendChild(actions);
    }
  }

  const editForm = document.querySelector('#modalEditSiswa form');
  if (editForm && !document.getElementById('editPassword')) {
    const statusWrapper = document.getElementById('editStatus')?.closest('.flex.items-center.justify-between');
    if (statusWrapper) {
      const pwdBlock = document.createElement('div');
      pwdBlock.innerHTML = `
        <label class="block font-label-sm text-label-sm font-semibold text-on-surface mb-1" for="editPassword">Password Baru (Opsional)</label>
        <div class="relative">
          <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[18px]">key</span>
          <input autocomplete="new-password" class="w-full h-10 pl-9 pr-10 bg-surface-container-low rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:bg-surface-container-lowest transition-all" id="editPassword" minlength="8" placeholder="Kosongkan jika tidak ingin mengubah password" type="password">
          <button type="button" id="toggleEditStudentPwd" aria-label="Tampilkan password" class="absolute right-2.5 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface p-1">
            <span class="material-symbols-outlined text-[18px]">visibility</span>
          </button>
        </div>
      `;
      statusWrapper.parentNode.insertBefore(pwdBlock, statusWrapper);
      document.getElementById('toggleEditStudentPwd')?.addEventListener('click', () => {
        const input = document.getElementById('editPassword');
        const icon = document.querySelector('#toggleEditStudentPwd span');
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        if (icon) icon.textContent = show ? 'visibility_off' : 'visibility';
      });
    }
  }
}

function updateSiswaStats(stats, filteredCount) {
  const activeCountEl = document.querySelector('.app-main .font-headline-sm.font-bold.leading-tight');
  if (activeCountEl && stats) {
    activeCountEl.innerHTML = `${stats.aktif} <span class="font-label-sm text-label-sm text-tertiary font-medium">dari ${stats.total}</span>`;
  }

  const badge = Array.from(document.querySelectorAll('.app-main span')).find((el) =>
    /Terdata/i.test(el.textContent)
  );
  if (badge && stats) {
    badge.textContent = `${stats.total} Terdata`;
  }

  const summary = Array.from(document.querySelectorAll('.app-main p')).find((el) =>
    /siswa terdaftar/i.test(el.textContent)
  );
  if (summary && stats) {
    summary.innerHTML = `Menampilkan <span class="font-bold text-on-surface">${filteredCount}</span> dari <span class="font-bold text-on-surface">${stats.total}</span> siswa terdaftar`;
  }
}

function renderSiswaTable() {
  const tbody = document.getElementById('studentTableBody');
  if (!tbody) return;

  const search = (document.getElementById('tableSearch')?.value || '').toLowerCase().trim();
  const kelas = document.getElementById('filterKelasSelect')?.value || 'Semua';
  const jurusan = document.getElementById('filterJurusanSelect')?.value || 'Semua';
  const status = document.getElementById('filterStatusSelect')?.value || 'Semua';

  const filtered = siswaList.filter((s) => {
    const matchSearch =
      !search ||
      s.full_name.toLowerCase().includes(search) ||
      s.nis.toLowerCase().includes(search) ||
      s.nisn.toLowerCase().includes(search) ||
      (s.email || '').toLowerCase().includes(search);
    const matchKelas =
      kelas === 'Semua' ||
      (s.kelas || '').toLowerCase() === kelas.toLowerCase() ||
      new RegExp(`^${kelas.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`, 'i').test(s.kelas || '');
    const matchedJurObj = jurusanOptions.find((j) => j.kode.toLowerCase() === jurusan.toLowerCase());
    const matchJurusan =
      jurusan === 'Semua' ||
      (s.jurusan || '').toLowerCase().includes(jurusan.toLowerCase()) ||
      (matchedJurObj && (s.jurusan || '').toLowerCase() === matchedJurObj.nama.toLowerCase());
    const matchStatus = status === 'Semua' || s.status === status;
    return matchSearch && matchKelas && matchJurusan && matchStatus;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="py-10 px-4 text-center text-outline">
          ${siswaList.length === 0 ? 'Belum ada akun siswa terdaftar. Klik <strong>Tambah Siswa</strong> untuk membuat akun baru.' : 'Tidak ada siswa yang sesuai dengan filter pencarian.'}
        </td>
      </tr>
    `;
  } else {
    tbody.innerHTML = filtered
      .map((siswa, index) => {
        const num = String(index + 1).padStart(2, '0');
        const statusBadge =
          siswa.status === 'Aktif'
            ? '<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-tertiary-fixed/30 text-tertiary font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-tertiary"></span>Aktif</span>'
            : '<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-error-container text-error font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-error"></span>Nonaktif</span>';

        return `
          <tr class="hover:bg-surface-container-low/60 transition-colors"
              data-id="${siswa.id}"
              data-nama="${escapeHtml(siswa.full_name)}"
              data-nis="${escapeHtml(siswa.nis)}"
              data-nisn="${escapeHtml(siswa.nisn)}"
              data-kelas="${escapeHtml(siswa.kelas)}"
              data-jurusan="${escapeHtml(siswa.jurusan)}"
              data-email="${escapeHtml(siswa.email || '')}"
              data-status="${escapeHtml(siswa.status)}">
            <td class="py-3.5 px-4 text-center text-outline font-label-md">${num}</td>
            <td class="py-3.5 px-4">
              <div class="flex items-center gap-3">
                <div class="w-9 h-9 rounded-full bg-primary-fixed text-primary flex items-center justify-center font-bold text-label-md">
                  ${escapeHtml(getInitials(siswa.full_name))}
                </div>
                <div>
                  <span class="font-headline-sm text-headline-sm text-on-surface block leading-tight font-semibold">${escapeHtml(siswa.full_name)}</span>
                  <span class="font-body-sm text-body-sm text-outline">${escapeHtml(siswa.email || '-')}</span>
                </div>
              </div>
            </td>
            <td class="py-3.5 px-4">
              <span class="font-label-md text-label-md font-semibold text-on-surface">${escapeHtml(siswa.nis)}</span>
              <span class="block font-body-sm text-body-sm text-outline">${escapeHtml(siswa.nisn)}</span>
            </td>
            <td class="py-3.5 px-4">
              <span class="px-2.5 py-1 rounded bg-surface-container-high font-label-sm text-label-sm font-semibold text-on-surface-variant">${escapeHtml(siswa.kelas)}</span>
            </td>
            <td class="py-3.5 px-4">
              <div class="flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-primary-container"></span>
                <span class="font-body-md text-body-md text-on-surface">${escapeHtml(siswa.jurusan)}</span>
              </div>
            </td>
            <td class="py-3.5 px-4 text-center">${statusBadge}</td>
            <td class="py-3.5 px-4 text-center">
              <div class="inline-flex items-center justify-center gap-1.5">
                <button type="button" onclick="openDetailModal(this)" class="p-1.5 rounded-lg text-outline hover:text-primary hover:bg-surface-container transition-all flex items-center justify-center" title="Lihat Detail">
                  <span class="material-symbols-outlined text-[19px]">visibility</span>
                </button>
                <button type="button" onclick="openEditModal(this)" class="p-1.5 rounded-lg text-outline hover:text-secondary hover:bg-surface-container transition-all flex items-center justify-center" title="Edit Siswa">
                  <span class="material-symbols-outlined text-[19px]">edit_note</span>
                </button>
                <button type="button" onclick="openDeleteModal(this)" class="p-1.5 rounded-lg text-outline hover:text-error hover:bg-error-container transition-all flex items-center justify-center" title="Hapus Siswa">
                  <span class="material-symbols-outlined text-[19px]">delete_outline</span>
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  const aktifCount = siswaList.filter((s) => s.status === 'Aktif').length;
  updateSiswaStats({ total: siswaList.length, aktif: aktifCount }, filtered.length);
}

function syncSiswaDropdowns() {
  const kelasSet = new Set();
  kelasOptions.forEach((k) => {
    if (k.nama) kelasSet.add(k.nama);
  });
  siswaList.forEach((s) => {
    if (s.kelas) kelasSet.add(s.kelas);
  });
  const kelasArr = Array.from(kelasSet).sort((a, b) => a.localeCompare(b, 'id'));

  ['addKelas', 'editKelas'].forEach((id) => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const prev = sel.value;
    const emptyLabel = kelasArr.length ? 'Pilih Kelas...' : 'Belum ada kelas (buat di Data Kelas)';
    sel.innerHTML =
      `<option value="">${emptyLabel}</option>` +
      kelasArr.map((nama) => `<option value="${escapeHtml(nama)}">${escapeHtml(nama)}</option>`).join('');
    if (prev && kelasArr.includes(prev)) sel.value = prev;
  });

  const filterKelasSel = document.getElementById('filterKelasSelect');
  if (filterKelasSel) {
    const prev = filterKelasSel.value;
    filterKelasSel.innerHTML =
      '<option value="Semua">Semua Kelas</option>' +
      '<option value="X">Tingkat X</option>' +
      '<option value="XI">Tingkat XI</option>' +
      '<option value="XII">Tingkat XII</option>' +
      kelasArr.map((nama) => `<option value="${escapeHtml(nama)}">${escapeHtml(nama)}</option>`).join('');
    if (prev && Array.from(filterKelasSel.options).some((o) => o.value === prev)) filterKelasSel.value = prev;
  }

  const jurusanSet = new Set();
  jurusanOptions.forEach((j) => {
    if (j.nama) jurusanSet.add(j.nama);
  });
  siswaList.forEach((s) => {
    if (s.jurusan) jurusanSet.add(s.jurusan);
  });
  const jurusanArr = Array.from(jurusanSet).sort((a, b) => a.localeCompare(b, 'id'));

  ['addJurusan', 'editJurusan'].forEach((id) => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const prev = sel.value;
    const emptyLabel = jurusanArr.length ? 'Pilih Jurusan...' : 'Belum ada jurusan (buat di Data Jurusan)';
    sel.innerHTML =
      `<option value="">${emptyLabel}</option>` +
      jurusanArr.map((nama) => `<option value="${escapeHtml(nama)}">${escapeHtml(nama)}</option>`).join('');
    if (prev && jurusanArr.includes(prev)) sel.value = prev;
  });

  const filterJurSel = document.getElementById('filterJurusanSelect');
  if (filterJurSel) {
    const prev = filterJurSel.value;
    filterJurSel.innerHTML =
      '<option value="Semua">Semua Jurusan</option>' +
      jurusanOptions
        .map((j) => `<option value="${escapeHtml(j.nama)}">${escapeHtml(j.kode ? `${j.kode} — ${j.nama}` : j.nama)}</option>`)
        .join('');
    if (prev && Array.from(filterJurSel.options).some((o) => o.value === prev)) filterJurSel.value = prev;
  }

  const rombelEl = document.getElementById('statSiswaRombel');
  if (rombelEl) {
    rombelEl.textContent = `${kelasOptions.length} Rombel`;
  }
}

async function loadSiswas() {
  try {
    const data = await window.SchoolPlanner.apiFetch('/api/admin/siswas');
    if (data.emailDomain && window.SchoolPlanner) {
      window.SchoolPlanner.emailDomain = data.emailDomain;
    }
    siswaList = data.siswas || [];
    kelasOptions = data.options?.kelas || [];
    jurusanOptions = data.options?.jurusans || [];
    updateSiswaEmailHint();
    syncSiswaDropdowns();
    renderSiswaTable();
  } catch (err) {
    notify(err.message || 'Gagal memuat daftar siswa.', 'error', 'Gagal Memuat');
  }
}

function openAddModal() {
  upgradeSiswaModals();
  siswaEmailManualEdit = false;
  const form = document.querySelector('#modalTambahSiswa form');
  if (form) form.reset();
  const addPwd = document.getElementById('addPassword');
  if (addPwd) {
    addPwd.type = 'password';
    addPwd.value = '';
  }
  updateSiswaEmailHint();
  document.getElementById('addStatus').value = 'Aktif';
  document.getElementById('modalTambahSiswa').classList.remove('hidden');
  document.getElementById('addNama').focus();
}

function closeAddModal() {
  document.getElementById('modalTambahSiswa').classList.add('hidden');
}

async function submitAddStudent() {
  const rawEmail = document.getElementById('addEmail').value.trim();
  const normEmail = normalizeSiswaEmail(rawEmail);
  if (normEmail.error) {
    notify(normEmail.error, 'error', 'Validasi Surel');
    document.getElementById('addEmail').focus();
    return;
  }
  if (normEmail.email) {
    document.getElementById('addEmail').value = normEmail.email;
  }

  const payload = {
    full_name: document.getElementById('addNama').value.trim(),
    nis: document.getElementById('addNIS').value.trim(),
    nisn: document.getElementById('addNISN').value.trim(),
    kelas: document.getElementById('addKelas').value,
    jurusan: document.getElementById('addJurusan').value,
    email: normEmail.email,
    password: document.getElementById('addPassword').value,
    status: document.getElementById('addStatus').value,
  };

  try {
    await window.SchoolPlanner.apiFetch('/api/admin/siswas', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    closeAddModal();
    notify('Akun siswa baru berhasil dibuat dan disimpan ke database.', 'success', 'Akun Dibuat');
    await loadSiswas();
  } catch (err) {
    notify(err.message || 'Gagal menambahkan siswa.', 'error', 'Validasi Gagal');
  }
}

function openDetailModal(btn) {
  const tr = btn.closest('tr');
  const id = Number(tr.getAttribute('data-id'));
  const siswa = siswaList.find((s) => s.id === id);
  if (!siswa) return;

  document.getElementById('detailNama').textContent = siswa.full_name;
  document.getElementById('detailEmail').textContent = siswa.email || '-';
  document.getElementById('detailNIS').textContent = siswa.nis;
  document.getElementById('detailNISN').textContent = siswa.nisn;
  document.getElementById('detailJurusan').textContent = siswa.jurusan;
  document.getElementById('detailBadgeKelas').textContent = siswa.kelas;

  const badgeStatus = document.getElementById('detailBadgeStatus');
  if (siswa.status === 'Aktif') {
    badgeStatus.className =
      'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-tertiary-fixed/30 text-tertiary font-label-sm text-label-sm font-semibold';
    badgeStatus.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-tertiary"></span>Aktif';
  } else {
    badgeStatus.className =
      'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-error-container text-error font-label-sm text-label-sm font-semibold';
    badgeStatus.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-error"></span>Nonaktif';
  }

  document.getElementById('detailAvatar').innerHTML = `<span>${escapeHtml(getInitials(siswa.full_name))}</span>`;
  document.getElementById('modalDetailSiswa').classList.remove('hidden');
}

function closeDetailModal() {
  document.getElementById('modalDetailSiswa').classList.add('hidden');
}

function ensureOption(selectEl, value) {
  if (!selectEl || !value) return;
  if (!Array.from(selectEl.options).some((opt) => opt.value === value)) {
    const opt = document.createElement('option');
    opt.value = value;
    opt.textContent = value;
    selectEl.appendChild(opt);
  }
}

function openEditModal(btn) {
  upgradeSiswaModals();
  const tr = btn.closest('tr');
  const id = Number(tr.getAttribute('data-id'));
  const siswa = siswaList.find((s) => s.id === id);
  if (!siswa) return;

  document.getElementById('editTargetId').value = String(siswa.id);
  document.getElementById('editNama').value = siswa.full_name || '';
  document.getElementById('editNIS').value = siswa.nis || '';
  document.getElementById('editNISN').value = siswa.nisn || '';
  ensureOption(document.getElementById('editKelas'), siswa.kelas);
  document.getElementById('editKelas').value = siswa.kelas || '';
  ensureOption(document.getElementById('editJurusan'), siswa.jurusan);
  document.getElementById('editJurusan').value = siswa.jurusan || '';
  document.getElementById('editEmail').value = siswa.email || '';
  document.getElementById('editStatus').value = siswa.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';

  const editPwd = document.getElementById('editPassword');
  if (editPwd) {
    editPwd.value = '';
    editPwd.type = 'password';
  }

  document.getElementById('modalEditSiswa').classList.remove('hidden');
}

function closeEditModal() {
  document.getElementById('modalEditSiswa').classList.add('hidden');
}

async function submitEditStudent() {
  const id = document.getElementById('editTargetId').value;
  if (!id) return;

  const rawEmail = document.getElementById('editEmail').value.trim();
  const normEmail = normalizeSiswaEmail(rawEmail);
  if (normEmail.error) {
    notify(normEmail.error, 'error', 'Validasi Surel');
    document.getElementById('editEmail').focus();
    return;
  }
  if (normEmail.email) {
    document.getElementById('editEmail').value = normEmail.email;
  }

  const payload = {
    full_name: document.getElementById('editNama').value.trim(),
    nis: document.getElementById('editNIS').value.trim(),
    nisn: document.getElementById('editNISN').value.trim(),
    kelas: document.getElementById('editKelas').value,
    jurusan: document.getElementById('editJurusan').value,
    email: normEmail.email,
    status: document.getElementById('editStatus').value,
  };

  const editPwd = document.getElementById('editPassword')?.value || '';
  if (editPwd) {
    payload.password = editPwd;
  }

  try {
    await window.SchoolPlanner.apiFetch(`/api/admin/siswas/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    closeEditModal();
    notify('Data akun siswa berhasil diperbarui.', 'success', 'Berhasil');
    await loadSiswas();
  } catch (err) {
    notify(err.message || 'Gagal memperbarui data siswa.', 'error', 'Validasi Gagal');
  }
}

function openDeleteModal(btn) {
  const tr = btn.closest('tr');
  pendingDeleteSiswaId = Number(tr.getAttribute('data-id'));
  const nama = tr.getAttribute('data-nama') || 'Siswa';
  document.getElementById('deleteStudentName').textContent = nama;
  document.getElementById('modalHapusSiswa').classList.remove('hidden');
}

function closeDeleteModal() {
  document.getElementById('modalHapusSiswa').classList.add('hidden');
}

async function confirmDeleteStudent() {
  if (!pendingDeleteSiswaId) return;
  try {
    await window.SchoolPlanner.apiFetch(`/api/admin/siswas/${pendingDeleteSiswaId}`, {
      method: 'DELETE',
    });
    pendingDeleteSiswaId = null;
    closeDeleteModal();
    notify('Akun siswa berhasil dihapus dari database.', 'success', 'Dihapus');
    await loadSiswas();
  } catch (err) {
    notify(err.message || 'Gagal menghapus data siswa.', 'error', 'Gagal');
  }
}

function filterTable() {
  renderSiswaTable();
}

function exportTable() {
  const rows = [['No', 'Nama Siswa', 'NIS', 'NISN', 'Kelas', 'Jurusan', 'Email', 'Status']];
  siswaList.forEach((s, idx) => {
    rows.push([idx + 1, s.full_name, s.nis, s.nisn, s.kelas, s.jurusan, s.email || '', s.status]);
  });
  const csv = rows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\r\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `data-siswa-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
  notify('Data siswa berhasil diekspor ke CSV.', 'success', 'Ekspor Selesai');
}

document.addEventListener('DOMContentLoaded', () => {
  upgradeSiswaModals();
  updateSiswaEmailHint();

  const addNama = document.getElementById('addNama');
  const addEmail = document.getElementById('addEmail');
  const editEmail = document.getElementById('editEmail');

  addNama?.addEventListener('input', () => {
    if (!siswaEmailManualEdit && addEmail) {
      addEmail.value = suggestSiswaEmail(addNama.value);
    }
  });
  addEmail?.addEventListener('input', () => {
    siswaEmailManualEdit = addEmail.value.trim().length > 0;
  });

  if (window.SchoolPlanner && typeof window.SchoolPlanner.attachEmailAutoComplete === 'function') {
    window.SchoolPlanner.attachEmailAutoComplete(addEmail, {
      getDomain: getConfiguredDomain,
      allowEmpty: true,
      onAutoComplete: () => {
        siswaEmailManualEdit = true;
      },
    });
    window.SchoolPlanner.attachEmailAutoComplete(editEmail, {
      getDomain: getConfiguredDomain,
      allowEmpty: true,
    });
  }

  document.getElementById('addKelas')?.addEventListener('change', (event) => {
    const selected = kelasOptions.find((k) => k.nama === event.target.value);
    const jurSel = document.getElementById('addJurusan');
    if (selected?.jurusan_nama && jurSel) {
      ensureOption(jurSel, selected.jurusan_nama);
      jurSel.value = selected.jurusan_nama;
    }
  });

  document.getElementById('editKelas')?.addEventListener('change', (event) => {
    const selected = kelasOptions.find((k) => k.nama === event.target.value);
    const jurSel = document.getElementById('editJurusan');
    if (selected?.jurusan_nama && jurSel) {
      ensureOption(jurSel, selected.jurusan_nama);
      jurSel.value = selected.jurusan_nama;
    }
  });

  if (window.SchoolPlanner && typeof window.SchoolPlanner.getAuthUser === 'function') {
    window.SchoolPlanner.getAuthUser().then((user) => {
      if (user) loadSiswas();
    });
  } else {
    loadSiswas();
  }
});

window.openAddModal = openAddModal;
window.closeAddModal = closeAddModal;
window.submitAddStudent = submitAddStudent;
window.openDetailModal = openDetailModal;
window.closeDetailModal = closeDetailModal;
window.openEditModal = openEditModal;
window.closeEditModal = closeEditModal;
window.submitEditStudent = submitEditStudent;
window.openDeleteModal = openDeleteModal;
window.closeDeleteModal = closeDeleteModal;
window.confirmDeleteStudent = confirmDeleteStudent;
window.filterTable = filterTable;
window.exportTable = exportTable;
