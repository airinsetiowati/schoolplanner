'use strict';

let guruList = [];
let pendingDeleteGuruId = null;
let guruEmailManualEdit = false;

function getConfiguredDomain() {
  return (window.SchoolPlanner && window.SchoolPlanner.emailDomain) || 'schoolplanner.sch.id';
}

function suggestEmailFromName(name) {
  const local =
    window.SchoolPlanner && typeof window.SchoolPlanner.suggestLocalPart === 'function'
      ? window.SchoolPlanner.suggestLocalPart(name)
      : String(name || '')
          .split(',')[0]
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '.')
          .replace(/^\.+|\.+$/g, '');
  return local ? `${local}@${getConfiguredDomain()}` : '';
}

function normalizeEmailValue(raw) {
  if (window.SchoolPlanner && typeof window.SchoolPlanner.normalizeEmailInput === 'function') {
    return window.SchoolPlanner.normalizeEmailInput(raw, { allowEmpty: false, domain: getConfiguredDomain() });
  }
  const val = String(raw || '').trim().toLowerCase();
  if (!val) return { email: '', error: 'Surel resmi guru wajib diisi.' };
  const atCount = (val.match(/@/g) || []).length;
  if (atCount > 1) return { email: '', error: "Format surel tidak valid: hanya boleh satu '@'." };
  const domain = getConfiguredDomain();
  const normalized = atCount === 0 ? `${val}@${domain}` : val.endsWith('@') ? `${val}${domain}` : val;
  return { email: normalized, error: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) ? null : 'Format surel tidak valid.' };
}

function updateEmailDomainHint() {
  const domain = getConfiguredDomain();
  const emailInput = document.getElementById('guruEmail');
  const hint = document.getElementById('guruEmailHint');
  if (emailInput) emailInput.placeholder = `nama.guru@${domain}`;
  if (hint) {
    hint.textContent = `Ketik nama akun saja atau surel lengkap. Domain terkonfigurasi (@${domain}) terisi otomatis.`;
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
  return String(name || 'GR')
    .trim()
    .split(/\s+/)
    .map((part) => part[0] || '')
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'GR';
}

function generateStrongPassword(prefix = 'Gr') {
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

function openAddGuruModal() {
  guruEmailManualEdit = false;
  document.getElementById('guruEditId').value = '';
  document.getElementById('formGuru').reset();
  document.getElementById('guruStatus').value = 'Aktif';
  document.getElementById('modalGuruTitle').textContent = 'Tambah Guru Baru';
  document.getElementById('modalGuruSubtitle').textContent = 'Lengkapi formulir registrasi akun tenaga pendidik baru.';
  document.getElementById('btnSubmitGuru').textContent = 'Simpan Data Guru';
  updateEmailDomainHint();

  const pwdInput = document.getElementById('guruPassword');
  pwdInput.type = 'password';
  pwdInput.required = true;
  pwdInput.value = '';
  pwdInput.placeholder = 'Minimal 8 karakter unik';
  document.getElementById('guruPasswordReq').classList.remove('hidden');
  document.getElementById('guruPasswordHint').textContent =
    'Minimal 8 karakter dan unik untuk setiap akun. Password disimpan terenkripsi dan tidak akan ditampilkan kembali.';
  const toggleIcon = document.querySelector('#toggleGuruPwdBtn span');
  if (toggleIcon) toggleIcon.textContent = 'visibility';

  document.getElementById('modalTambahGuru').classList.remove('hidden');
  document.getElementById('guruNama').focus();
}

function openEditGuruModal(id) {
  const guru = guruList.find((g) => g.id === id);
  if (!guru) return;

  guruEmailManualEdit = true;
  document.getElementById('guruEditId').value = String(guru.id);
  document.getElementById('guruNama').value = guru.full_name || '';
  document.getElementById('guruNuptk').value = guru.nuptk || '';
  document.getElementById('guruEmail').value = guru.email || '';
  document.getElementById('guruStatus').value = guru.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';
  updateEmailDomainHint();

  const mapelSelect = document.getElementById('guruMapel');
  if (!Array.from(mapelSelect.options).some((opt) => opt.value === guru.mata_pelajaran)) {
    const opt = document.createElement('option');
    opt.value = guru.mata_pelajaran;
    opt.textContent = guru.mata_pelajaran;
    mapelSelect.appendChild(opt);
  }
  mapelSelect.value = guru.mata_pelajaran || 'Umum';

  document.getElementById('modalGuruTitle').textContent = 'Edit Akun Guru';
  document.getElementById('modalGuruSubtitle').textContent = 'Perbarui data guru atau ubah status aktif/nonaktif akun.';
  document.getElementById('btnSubmitGuru').textContent = 'Simpan Perubahan';

  const pwdInput = document.getElementById('guruPassword');
  pwdInput.type = 'password';
  pwdInput.required = false;
  pwdInput.value = '';
  pwdInput.placeholder = 'Kosongkan jika tidak ingin mengubah password';
  document.getElementById('guruPasswordReq').classList.add('hidden');
  document.getElementById('guruPasswordHint').textContent =
    'Password lama tidak ditampilkan demi keamanan. Isi hanya jika ingin mengatur ulang kata sandi.';
  const toggleIcon = document.querySelector('#toggleGuruPwdBtn span');
  if (toggleIcon) toggleIcon.textContent = 'visibility';

  document.getElementById('modalTambahGuru').classList.remove('hidden');
}

function closeGuruModal() {
  document.getElementById('modalTambahGuru').classList.add('hidden');
}

function openDetailModalById(id) {
  const guru = guruList.find((g) => g.id === id);
  if (!guru) return;

  document.getElementById('detailNama').textContent = guru.full_name;
  document.getElementById('detailNip').textContent = guru.nuptk;
  document.getElementById('detailMapel').textContent = guru.mata_pelajaran || 'Umum';
  document.getElementById('detailEmail').textContent = guru.email;
  document.getElementById('detailStatus').textContent = guru.status;
  document.getElementById('detailStatus').className =
    guru.status === 'Aktif'
      ? 'font-label-lg text-label-lg text-tertiary mt-0.5 font-semibold'
      : 'font-label-lg text-label-lg text-error mt-0.5 font-semibold';
  document.getElementById('detailJabatan').textContent = guru.jabatan || 'Guru Mata Pelajaran';
  document.getElementById('detailBeban').textContent = guru.beban_ajar || '24 JP / Minggu';
  document.getElementById('detailInitial').textContent = getInitials(guru.full_name);

  document.getElementById('modalDetailGuru').classList.remove('hidden');
}

function openDeleteModalById(id) {
  const guru = guruList.find((g) => g.id === id);
  if (!guru) return;
  pendingDeleteGuruId = id;
  document.getElementById('deleteTargetNama').textContent = guru.full_name;
  document.getElementById('modalHapusGuru').classList.remove('hidden');
}

function renderGuruTable() {
  const tbody = document.getElementById('guruTableBody');
  const searchTerm = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
  const filterMapel = (document.getElementById('filterMapelSelect')?.value || '').toLowerCase();
  const filterStatus = document.getElementById('filterStatusSelect')?.value || '';

  const filtered = guruList.filter((guru) => {
    const matchSearch =
      !searchTerm ||
      guru.full_name.toLowerCase().includes(searchTerm) ||
      guru.nuptk.toLowerCase().includes(searchTerm) ||
      guru.email.toLowerCase().includes(searchTerm);
    const matchMapel = !filterMapel || (guru.mata_pelajaran || '').toLowerCase().includes(filterMapel);
    const matchStatus = !filterStatus || guru.status === filterStatus;
    return matchSearch && matchMapel && matchStatus;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="py-10 px-4 text-center text-outline">
          ${guruList.length === 0 ? 'Belum ada data guru.' : 'Tidak ada guru yang sesuai dengan filter pencarian.'}
        </td>
      </tr>
    `;
  } else {
    tbody.innerHTML = filtered
      .map((guru, idx) => {
        const badgeClass =
          guru.status === 'Aktif'
            ? 'bg-tertiary-container/20 text-tertiary'
            : 'bg-error-container text-error';
        const dotClass = guru.status === 'Aktif' ? 'bg-tertiary' : 'bg-error';
        const num = String(idx + 1).padStart(2, '0');

        return `
          <tr class="hover:bg-surface-container-low/70 transition-colors">
            <td class="py-4 px-4 text-center font-label-md text-label-md text-outline">${num}</td>
            <td class="py-4 px-4">
              <div class="flex items-center gap-3">
                <div class="w-9 h-9 rounded-full bg-primary-fixed text-primary font-headline-sm text-headline-sm flex items-center justify-center flex-shrink-0">
                  ${escapeHtml(getInitials(guru.full_name))}
                </div>
                <div class="flex flex-col">
                  <span class="font-headline-sm text-headline-sm text-on-surface">${escapeHtml(guru.full_name)}</span>
                  <span class="font-label-sm text-label-sm text-outline">${escapeHtml(guru.jabatan || 'Guru Mata Pelajaran')}</span>
                </div>
              </div>
            </td>
            <td class="py-4 px-4 font-mono text-body-sm text-on-surface-variant tracking-tight">${escapeHtml(guru.nuptk)}</td>
            <td class="py-4 px-4">
              <span class="inline-flex items-center px-2.5 py-1 rounded-md bg-surface-container font-label-sm text-label-sm text-primary font-medium">
                ${escapeHtml(guru.mata_pelajaran || 'Umum')}
              </span>
            </td>
            <td class="py-4 px-4 text-on-surface-variant font-body-sm">${escapeHtml(guru.email)}</td>
            <td class="py-4 px-4 text-center">
              <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full ${badgeClass} font-label-sm text-label-sm font-semibold">
                <span class="w-1.5 h-1.5 rounded-full ${dotClass}"></span>
                ${escapeHtml(guru.status)}
              </span>
            </td>
            <td class="py-4 px-4 text-center">
              <div class="flex items-center justify-center gap-1">
                <button type="button" class="p-1.5 rounded-lg text-outline hover:text-primary hover:bg-surface-container transition-all" onclick="openDetailModalById(${guru.id})" title="Lihat Profil">
                  <span class="material-symbols-outlined text-[19px]">visibility</span>
                </button>
                <button type="button" class="p-1.5 rounded-lg text-outline hover:text-secondary hover:bg-surface-container transition-all" onclick="openEditGuruModal(${guru.id})" title="Edit Data">
                  <span class="material-symbols-outlined text-[19px]">edit</span>
                </button>
                <button type="button" class="p-1.5 rounded-lg text-outline hover:text-error hover:bg-error-container transition-all" onclick="openDeleteModalById(${guru.id})" title="Hapus Guru">
                  <span class="material-symbols-outlined text-[19px]">delete</span>
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  const summary = document.getElementById('guruPaginationSummary');
  if (summary) {
    summary.innerHTML = `Menampilkan <strong class="text-on-surface font-semibold">${filtered.length}</strong> dari <strong class="text-on-surface font-semibold">${guruList.length}</strong> guru terdaftar`;
  }
}

async function loadGurus() {
  try {
    const data = await window.SchoolPlanner.apiFetch('/api/admin/gurus');
    if (data.emailDomain && window.SchoolPlanner) {
      window.SchoolPlanner.emailDomain = data.emailDomain;
    }
    guruList = data.gurus || [];
    const stats = data.stats || { total: guruList.length, aktif: 0, nonaktif: 0 };

    document.getElementById('statTotalGuru').textContent = String(stats.total);
    document.getElementById('statAktifGuru').textContent = `${stats.aktif} Aktif`;
    document.getElementById('statNonaktifGuru').textContent = `• ${stats.nonaktif} Nonaktif`;

    const avgEl = document.getElementById('statAvgBebanGuru');
    if (avgEl) {
      if (guruList.length === 0) {
        avgEl.textContent = '0 JP';
      } else {
        const avg = Math.round(
          guruList.reduce((sum, g) => sum + (parseInt(String(g.beban_ajar || '24'), 10) || 24), 0) / guruList.length
        );
        avgEl.textContent = `${avg} JP`;
      }
    }

    const dbMapels = data.options?.mapels || [];
    const guruMapelSel = document.getElementById('guruMapel');
    if (guruMapelSel) {
      const currentVal = guruMapelSel.value;
      const mapelNames = new Set(['Umum']);
      dbMapels.forEach((m) => {
        if (m.nama) mapelNames.add(m.nama);
      });
      guruList.forEach((g) => {
        if (g.mata_pelajaran) mapelNames.add(g.mata_pelajaran);
      });
      guruMapelSel.innerHTML = Array.from(mapelNames)
        .map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`)
        .join('');
      if (currentVal && mapelNames.has(currentVal)) guruMapelSel.value = currentVal;
    }

    const filterMapelSel = document.getElementById('filterMapelSelect');
    if (filterMapelSel) {
      const prevFilter = filterMapelSel.value;
      const filterNames = new Set();
      dbMapels.forEach((m) => {
        if (m.nama) filterNames.add(m.nama);
      });
      guruList.forEach((g) => {
        if (g.mata_pelajaran) filterNames.add(g.mata_pelajaran);
      });
      filterMapelSel.innerHTML =
        '<option value="">Semua Mata Pelajaran</option>' +
        Array.from(filterNames)
          .sort((a, b) => a.localeCompare(b, 'id'))
          .map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`)
          .join('');
      if (prevFilter && filterNames.has(prevFilter)) filterMapelSel.value = prevFilter;
    }

    updateEmailDomainHint();
    renderGuruTable();
  } catch (err) {
    notify(err.message || 'Gagal memuat daftar guru.', 'error', 'Gagal Memuat');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  updateEmailDomainHint();
  document.getElementById('searchInput')?.addEventListener('input', renderGuruTable);
  document.getElementById('filterMapelSelect')?.addEventListener('change', renderGuruTable);
  document.getElementById('filterStatusSelect')?.addEventListener('change', renderGuruTable);

  const guruNamaInput = document.getElementById('guruNama');
  const guruEmailInput = document.getElementById('guruEmail');

  guruNamaInput?.addEventListener('input', () => {
    const editId = document.getElementById('guruEditId')?.value;
    if (!editId && !guruEmailManualEdit && guruEmailInput) {
      guruEmailInput.value = suggestEmailFromName(guruNamaInput.value);
    }
  });

  guruEmailInput?.addEventListener('input', () => {
    const val = guruEmailInput.value.trim();
    guruEmailManualEdit = val.length > 0;
  });

  if (window.SchoolPlanner && typeof window.SchoolPlanner.attachEmailAutoComplete === 'function') {
    window.SchoolPlanner.attachEmailAutoComplete(guruEmailInput, {
      getDomain: getConfiguredDomain,
      placeholderPrefix: 'nama.guru',
      allowEmpty: false,
      onAutoComplete: () => {
        guruEmailManualEdit = true;
      },
    });
  } else {
    guruEmailInput?.addEventListener('blur', () => {
      const raw = guruEmailInput.value.trim();
      if (!raw) return;
      const norm = normalizeEmailValue(raw);
      if (!norm.error && norm.email) {
        guruEmailInput.value = norm.email;
      }
    });
  }

  document.getElementById('toggleGuruPwdBtn')?.addEventListener('click', () => {
    const pwd = document.getElementById('guruPassword');
    const icon = document.querySelector('#toggleGuruPwdBtn span');
    const show = pwd.type === 'password';
    pwd.type = show ? 'text' : 'password';
    if (icon) icon.textContent = show ? 'visibility_off' : 'visibility';
  });

  document.getElementById('generateGuruPwdBtn')?.addEventListener('click', () => {
    const pwd = document.getElementById('guruPassword');
    pwd.value = generateStrongPassword('Gr');
    pwd.type = 'text';
    const icon = document.querySelector('#toggleGuruPwdBtn span');
    if (icon) icon.textContent = 'visibility_off';
  });

  document.getElementById('formGuru')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const editId = document.getElementById('guruEditId').value;
    const rawEmailInput = document.getElementById('guruEmail').value.trim();
    const norm = normalizeEmailValue(rawEmailInput);
    if (norm.error) {
      notify(norm.error, 'error', 'Validasi Surel');
      document.getElementById('guruEmail').focus();
      return;
    }
    document.getElementById('guruEmail').value = norm.email;

    const payload = {
      full_name: document.getElementById('guruNama').value.trim(),
      nuptk: document.getElementById('guruNuptk').value.trim(),
      email: norm.email,
      mata_pelajaran: document.getElementById('guruMapel').value,
      status: document.getElementById('guruStatus').value,
    };
    const password = document.getElementById('guruPassword').value;
    if (password || !editId) {
      payload.password = password;
    }

    const submitBtn = document.getElementById('btnSubmitGuru');
    submitBtn.disabled = true;
    try {
      if (editId) {
        await window.SchoolPlanner.apiFetch(`/api/admin/gurus/${editId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify('Data akun guru berhasil diperbarui.', 'success', 'Berhasil');
      } else {
        await window.SchoolPlanner.apiFetch('/api/admin/gurus', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('Akun guru baru berhasil dibuat dan disimpan ke database.', 'success', 'Akun Dibuat');
      }
      closeGuruModal();
      await loadGurus();
    } catch (err) {
      notify(err.message || 'Gagal menyimpan data guru.', 'error', 'Validasi Gagal');
    } finally {
      submitBtn.disabled = false;
    }
  });

  document.getElementById('btnConfirmDeleteGuru')?.addEventListener('click', async () => {
    if (!pendingDeleteGuruId) return;
    const confirmBtn = document.getElementById('btnConfirmDeleteGuru');
    confirmBtn.disabled = true;
    try {
      await window.SchoolPlanner.apiFetch(`/api/admin/gurus/${pendingDeleteGuruId}`, {
        method: 'DELETE',
      });
      pendingDeleteGuruId = null;
      document.getElementById('modalHapusGuru').classList.add('hidden');
      notify('Akun guru telah dihapus dari sistem.', 'success', 'Dihapus');
      await loadGurus();
    } catch (err) {
      notify(err.message || 'Gagal menghapus data guru.', 'error', 'Gagal');
    } finally {
      confirmBtn.disabled = false;
    }
  });

  if (window.SchoolPlanner && typeof window.SchoolPlanner.getAuthUser === 'function') {
    window.SchoolPlanner.getAuthUser().then((user) => {
      if (user) loadGurus();
    });
  } else {
    loadGurus();
  }
});

window.openAddGuruModal = openAddGuruModal;
window.openEditGuruModal = openEditGuruModal;
window.closeGuruModal = closeGuruModal;
window.openDetailModalById = openDetailModalById;
window.openDeleteModalById = openDeleteModalById;
