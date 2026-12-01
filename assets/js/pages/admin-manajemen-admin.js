/* manajemen_admin_schoolplanner.script1.js */
'use strict';

(function () {
  const body = document.body;
  const role = body.getAttribute('data-role') || 'guest';
  const page = body.getAttribute('data-page') || '';

  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));

  // --- Toast Helper ---
  function toast(message, options) {
    if (window.SchoolPlanner && typeof window.SchoolPlanner.toast === 'function') {
      window.SchoolPlanner.toast(message, options);
      return;
    }
    alert(message);
  }

  // --- Elements ---
  const tableBody = $('#adminManajemenTableBody');
  const searchInput = $('#adminManajemenSearchInput');
  const filterStatusSelect = $('#adminManajemenFilterStatus');
  const tambahBtn = $('#adminManajemenTambahBtn');
  const modalContainer = document.getElementById('modalContainer');

  // --- State ---
  let adminList = [];
  let currentEditingId = null;

  // --- Render Table ---
  function renderTable(filteredAdmins = adminList) {
    if (!tableBody) return;
    if (filteredAdmins.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="7" class="py-10 px-4 text-center text-outline font-body-sm text-body-sm">
            Belum ada data administrator.
          </td>
        </tr>
      `;
      return;
    }

    tableBody.innerHTML = filteredAdmins
      .map((admin, idx) => {
        const num = String(idx + 1).padStart(2, '0');
        const statusClass =
          admin.status === 'Aktif'
            ? 'bg-tertiary-container/20 text-tertiary'
            : 'bg-error-container text-error';
        const statusDotClass =
          admin.status === 'Aktif' ? 'bg-tertiary' : 'bg-error';
        const statusText = admin.status === 'Aktif' ? 'Aktif' : 'Nonaktif';

        return `
          <tr class="hover:bg-surface-container-low/70 transition-colors">
            <td class="py-4 px-4 text-center font-label-md text-label-md text-outline">${num}</td>
            <td class="py-4 px-4">
              <div class="flex items-center gap-3">
                <div class="w-9 h-9 rounded-full bg-primary-fixed text-primary font-headline-sm text-headline-sm flex items-center justify-center flex-shrink-0">
                  ${admin.full_name?.charAt(0) || '-'}
                </div>
                <div class="flex flex-col">
                  <span class="font-headline-sm text-headline-sm text-on-surface">${escapeHtml(admin.full_name || '-')}</span>
                  <span class="font-label-sm text-label-sm text-outline">${admin.username || '-'}</span>
                </div>
              </div>
            </td>
            <td class="py-4 px-4 font-mono text-body-sm text-on-surface-variant tracking-tight">
              ${escapeHtml(admin.username || '-')}
            </td>
            <td class="py-4 px-4">
              <span class="inline-block whitespace-nowrap text-[10px] truncate">${escapeHtml(admin.email || '-')}</span>
            </td>
            <td class="py-4 px-4 text-on-surface-variant font-body-sm">
              ${escapeHtml(admin.kelas || '-')}
            </td>
            <td class="py-4 px-4 text-center">
              <span class="inline-flex items-center gap-1.5 px-space-md py-1 rounded-full ${statusClass} font-label-sm text-label-sm font-semibold">
                <span class="w-1.5 h-1.5 rounded-full ${statusDotClass}"></span>
                ${statusText}
              </span>
            </td>
            <td class="py-4 px-4 text-center">
              <div class="flex items-center justify-center gap-1">
                <button type="button" class="p-1.5 rounded-lg text-outline hover:text-primary hover:bg-surface-container transition-all" title="Detail">
                  <span class="material-symbols-outlined text-[19px]">visibility</span>
                </button>
                <button type="button" class="p-1.5 rounded-lg text-outline hover:text-secondary hover:bg-surface-container transition-all" title="Edit">
                  <span class="material-symbols-outlined text-[19px]">edit</span>
                </button>
                <button type="button" class="p-1.5 rounded-lg text-outline hover:text-error hover:bg-error-container transition-all" title="Hapus">
                  <span class="material-symbols-outlined text-[19px]">delete</span>
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  // --- Load Admins ---
  async function loadAdmins() {
    try {
      const data = await window.SchoolPlanner.apiFetch('/api/admin/manajemen-admin');
      if (data && data.admins) {
        adminList = data.admins;
        renderTable();
      } else {
        adminList = [];
        renderTable();
        toast('Gagal memuat data admin.', { type: 'error' });
      }
    } catch (err) {
      adminList = [];
      renderTable();
      toast(err.message || 'Gagal memuat daftar admin.', { type: 'error' });
    }
  }

  // --- Open Modal ---
  function openModal(id = null) {
    currentEditingId = id;
    const modal = document.getElementById('modalTambahAdmin');
    const form = document.getElementById('formTambahAdmin');

    if (!modal) {
      // Create modal if not exists
      createModal();
    }

    const modalEl = document.getElementById('modalTambahAdmin');
    const modalPanel = document.getElementById('modalPanelAdmin');

    modalEl.classList.remove('hidden', 'opacity-0', 'pointer-events-none');
    modalPanel.classList.remove('scale-95');
    modalPanel.classList.add('scale-100');
    document.body.style.overflow = 'hidden';

    if (currentEditingId) {
      // Edit mode
      const admin = adminList.find((a) => a.id === currentEditingId);
      if (admin) {
        document.getElementById('adminFormNama').value = admin.full_name || '';
        document.getElementById('adminFormUsername').value = admin.username || '';
        document.getElementById('adminFormEmail').value = admin.email || '';
        document.getElementById('adminFormStatus').value = admin.status || 'Aktif';
        document.getElementById('modalGuruTitle').textContent = 'Edit Akun Administrator';
        document.getElementById('modalGuruSubtitle').textContent = 'Perbarui data administrator atau ubah status aktif/nonaktif.';
        document.getElementById('btnSubmitAdmin').textContent = 'Simpan Perubahan';
      }
    } else {
      // Add mode
      form.reset();
      document.getElementById('adminFormStatus').value = 'Aktif';
      document.getElementById('modalGuruTitle').textContent = 'Tambah Admin Baru';
      document.getElementById('modalGuruSubtitle').textContent = 'Lengkapi formulir registrasi akun administrator baru.';
      document.getElementById('btnSubmitAdmin').textContent = 'Simpan Data Administrator';
    }
  }

  // --- Create Modal ---
  function createModal() {
    if (document.getElementById('modalTambahAdmin')) return;

    const modalHTML = `
      <div id="modalContainer" class="fixed inset-0 z-[100] hidden items-center justify-center p-space-md bg-inverse-surface/50 backdrop-blur-sm" role="dialog" aria-modal="true">
        <div class="w-full max-w-lg rounded-xl bg-surface-container-lowest shadow-xl overflow-hidden">
          <div class="flex items-center justify-between gap-space-md px-space-lg py-space-md border-b border-surface-container">
            <h2 class="font-headline-sm text-headline-sm font-semibold text-on-surface" id="modalGuruTitle">Tambah Admin Baru</h2>
            <button type="button" class="p-1.5 rounded-lg text-outline hover:text-on-surface hover:bg-surface-container transition-colors" data-modal-close aria-label="Tutup">
              <span class="material-symbols-outlined">close</span>
            </button>
          </div>
          <div class="p-space-lg font-body-md text-body-md text-on-surface-variant leading-relaxed" id="modalGuruSubtitle">Lengkapi formulir registrasi akun administrator baru.</div>
          <form id="formTambahAdmin" class="p-space-lg">
            <div class="space-y-4">
              <div>
                <label class="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider mb-1">Nama Lengkap</label>
                <input type="text" id="adminFormNama" class="w-full rounded-xl border border-surface-container-high/50 p-space-md font-body-md text-body-md text-on-surface focus:border-primary-container transition-all" required>
              </div>
              <div>
                <label class="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider mb-1">Username</label>
                <input type="text" id="adminFormUsername" class="w-full rounded-xl border border-surface-container-high/50 p-space-md font-body-md text-body-md text-on-surface focus:border-primary-container transition-all" required>
              </div>
              <div>
                <label class="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider mb-1">Surel Resmi</label>
                <input type="email" id="adminFormEmail" class="w-full rounded-xl border border-surface-container-high/50 p-space-md font-body-md text-body-md text-on-surface focus:border-primary-container transition-all" required>
              </div>
              <div>
                <label class="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider mb-1">Status</label>
                <select id="adminFormStatus" class="w-full rounded-xl border border-surface-container-high/50 p-space-md font-body-md text-body-md text-on-surface focus:border-primary-container transition-all">
                  <option value="Aktif">Aktif</option>
                  <option value="Nonaktif">Nonaktif</option>
                </select>
              </div>
            </div>
            <input type="hidden" id="adminFormId">
          </form>
          <div class="px-space-lg pb-space-lg flex justify-end">
            <button type="button" class="h-10 px-5 rounded-lg bg-surface-container-low/70 hover:bg-surface-container transition-all text-label-lg font-label-lg shadow-sm" data-modal-close>Batal</button>
            <button type="button" id="btnSubmitAdmin" class="h-10 px-5 rounded-lg bg-primary text-on-primary font-label-lg text-label-lg shadow-sm hover:opacity-90 transition-all">Simpan Data</button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHTML);

    // Event listeners
    const modalEl = document.getElementById('modalTambahAdmin');
    const modalPanel = document.getElementById('modalPanelAdmin');

    document.getElementById('btnSubmitAdmin')?.addEventListener('click', async () => {
      await handleSubmit();
    });

    document.querySelector('[data-modal-close]').addEventListener('click', () => {
      closeModal();
    });

    modalEl.addEventListener('click', (e) => {
      if (e.target === modalEl) closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });
  }

  // --- Handle Submit ---
  async function handleSubmit() {
    const nama = document.getElementById('adminFormNama')?.value.trim();
    const username = document.getElementById('adminFormUsername')?.value.trim();
    const email = document.getElementById('adminFormEmail')?.value.trim();
    const status = document.getElementById('adminFormStatus')?.value || 'Aktif';
    const id = document.getElementById('adminFormId')?.value;

    if (!nama || !username || !email) {
      toast('Nama lengkap, username, dan email wajib diisi.', { type: 'error' });
      return;
    }

    // Normalize email
    let normEmail = email;
    if (window.SchoolPlanner && typeof window.SchoolPlanner.normalizeEmailInput === 'function') {
      const norm = window.SchoolPlanner.normalizeEmailInput(email, { allowEmpty: false });
      if (norm.error) {
        toast(norm.error, { type: 'error' });
        return;
      }
      normEmail = norm.email;
    }

    try {
      let response;

      if (currentEditingId && id) {
        // Edit mode
        response = await window.SchoolPlanner.apiFetch(`/api/admin/manajemen-admin/${id}`, {
          method: 'PUT',
          body: JSON.stringify({
            full_name: nama,
            username,
            email: normEmail,
            status,
          }),
        });
        toast('Data admin berhasil diperbarui.', { type: 'success' });
      } else {
        // Add mode
        response = await window.SchoolPlanner.apiFetch('/api/admin/manajemen-admin', {
          method: 'POST',
          body: JSON.stringify({
            full_name: nama,
            username,
            email: normEmail,
            password: 'Password123', // Password sementara, akan di-set oleh admin nanti
            status,
          }),
        });
        toast('Akun administrator baru berhasil dibuat dan dapat digunakan untuk login.', { type: 'success' });
      }

      closeModal();
      await loadAdmins();
    } catch (err) {
      toast(err.message || 'Gagal menyimpan data admin.', { type: 'error' });
    }
  }

  // --- Close Modal ---
  function closeModal() {
    const modalEl = document.getElementById('modalTambahAdmin');
    const modalPanel = document.getElementById('modalPanelAdmin');

    if (modalEl) {
      modalEl.classList.add('hidden', 'opacity-0', 'pointer-events-none');
      modalPanel?.classList.remove('scale-100');
      modalPanel?.classList.add('scale-95');
      document.body.style.overflow = '';
    }
  }

  // --- Delete Confirmation ---
  function confirmDelete(adminId, adminName) {
    return confirm(`Apakah Anda yakin ingin menghapus akun administrator "${adminName}"?\\n\\nAdmin tidak dapat login setelah dihapus. Tindakan ini tidak dapat dibatalkan.`);
  }

  // --- Init ---
  function init() {
    // Setup modal container
    if (!document.getElementById('modalContainer')) {
      createModal();
    }

    // Event listeners
    tambahBtn?.addEventListener('click', () => openModal());
    searchInput?.addEventListener('input', () => {
      const query = searchInput.value.trim().toLowerCase();
      const statusFilter = filterStatusSelect?.value || '';
      const kelasFilter = $('#adminManajemenSearchKelas')?.value || '';

      const filtered = adminList.filter((admin) => {
        const matchSearch =
          (admin.full_name?.toLowerCase().includes(query) ||
            admin.username?.toLowerCase().includes(query) ||
            admin.email?.toLowerCase().includes(query));
        const matchStatus = !statusFilter || admin.status === statusFilter;
        // Note: kelas filter belum terintegrasi ke backend, tampilkan semua
        return matchSearch && matchStatus;
      });

      renderTable(filtered);
    });

    filterStatusSelect?.addEventListener('change', () => {
      const query = searchInput.value.trim().toLowerCase();
      const statusFilter = filterStatusSelect.value || '';
      const filtered = adminList.filter((admin) => {
        const matchSearch =
          (admin.full_name?.toLowerCase().includes(query) ||
            admin.username?.toLowerCase().includes(query) ||
            admin.email?.toLowerCase().includes(query));
        const matchStatus = !statusFilter || admin.status === statusFilter;
        return matchSearch && matchStatus;
      });
      renderTable(filtered);
    });

    // Button action delegates
    tableBody.addEventListener('click', (e) => {
      const row = e.target.closest('tr');
      if (!row) return;

      const id = row.getAttribute('data-id') || '';
      const nama = row.getAttribute('data-nama') || '';

      // Detail button
      if (e.target.closest('[title="Detail"]')) {
        // Show detail info in a simple way
        const admin = adminList.find((a) => a.id === parseInt(id));
        if (admin) {
          const details = `
            <strong>Nama:</strong> ${admin.full_name}<br>
            <strong>Username:</strong> ${admin.username}<br>
            <strong>Email:</strong> ${admin.email}<br>
            <strong>Status:</strong> ${admin.status}<br>
            <strong>Dibuat:</strong> ${admin.created_at ? new Date(admin.created_at).toLocaleDateString('id-ID') : '-'}
          `;
          toast(details, { type: 'info' });
        }
      }

      // Edit button
      if (e.target.closest('[title="Edit"]')) {
        openModal(parseInt(id));
      }

      // Delete button
      if (e.target.closest('[title="Hapus"]')) {
        if (confirmDelete(parseInt(id), nama)) {
          deleteAdmin(parseInt(id));
        }
      }
    });

    // Load data
    loadAdmins();
  }

  // --- Delete Admin ---
  async function deleteAdmin(adminId) {
    try {
      const response = await window.SchoolPlanner.apiFetch(`/api/admin/manajemen-admin/${adminId}`, {
        method: 'DELETE',
      });
      toast(response.message || 'Akun administrator berhasil dihapus dari sistem.', { type: 'success' });
      await loadAdmins();
    } catch (err) {
      toast(err.message || 'Gagal menghapus data admin.', { type: 'error' });
    }
  }

  // --- Start ---
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();