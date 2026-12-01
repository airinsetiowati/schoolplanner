# SchoolPlanner Development Plan Review

## Project Overview
SchoolPlanner - School management system with admin, guru (teacher), and siswa (student) dashboards.

## Current Structure Explored

### Backend (src/)
- `server.js` - Main Express server with all API routes
- `src/db.js` - SQLite database schema with foreign keys
- `src/auth.js` - Authentication functions (hashPassword, verifyPassword, session management)
- `src/academic-routes.js` - API handlers for admin CRUD and academic data

### Frontend (assets/js/)
- `app.js` - Shared application behavior, toast notifications, drawer, header controls, apiFetch
- `pages/` - Page-specific JS files
  - `admin-*.js` - Admin pages
  - `guru-*.js` - Guru pages  
  - `siswa-*.js` - Siswa pages

### Database Schema (key tables)
- `users` - id, role, full_name, password_hash, status, timestamps
- `admins` - id, user_id, nip, username, email, phone, unit_kerja
- `gurus` - id, user_id, nuptk, email, username, mata_pelajaran, jabatan, beban_ajar
- `siswas` - id, user_id, nisn, nis, kelas, jurusan, email, username, phone
- `jadwals` - id, hari, jam_mulai, jam_selesai, jp, mapel_id, kelas_id, guru_id, ruang, status, materi
- `tugas` - id, judul, mapel_id, kelas_nama, guru_id, deskripsi, deadline, status, created_by_user_id
- `ujians` - id, nama, jenis, mapel_id, kelas_id, tanggal, jam_mulai, jam_selesai, ruang, guru_id, pengawas, status, deskripsi
- `kegiatans` - id, judul, jenis, status, tanggal_mulai, tanggal_selesai, lokasi, target_peserta, penyelenggara, deskripsi
- `jurusans` - id, kode, nama, rumpun, deskripsi, status
- `kelas` - id, nama, tingkat, jurusan_id, wali_guru_id, ruang, kapasitas, status
- `mata_pelajaran` - id, kode, nama, kategori, guru_id, jp_per_minggu, kelas_list, deskripsi, status

### Sample Data (from database exploration)
- 1 Admin: Drs. H. Mulyadi, M.Pd. (id=1)
- 1 Guru: Budi Santi, S.Kom (id=2, user_id=2)
- 1 Siswa: Misyal Senipiti (id=3, user_id=3, kelas=X RPL 1, jurusan=Rekayasa Perangkat Lunak)
- 1 Kelas: X RPL 1 (id=1, jurusan_id=1, wali_guru_id=1)
- 1 Jurusan: RPL (id=1, kode=RPL, nama=Rekayasa Perangkat Lunak)

### Existing API Endpoints (academic-routes.js)
Admin CRD: jurusan, kelas, mata_pelajaran, jadwal, ujian, kegiatan, guru, siswa
Auth: login, logout, me, profile, password
Dashboard: admin/dashboard-stats, guru/dashboard, siswa/dashboard

### Frontend Features (app.js)
- `apiFetch()` - API call function with cookie auth
- `renderGuruDashboard(data)` - Render guru dashboard
- `renderSiswaDashboard(data)` - Render siswa dashboard  
- `renderAdminDashboard(data)` - Render admin dashboard
- `syncAuthenticatedUserUI(user)` - Update UI based on role
- Toast notifications, drawer, profile menus, command palette
- Dashboard actions, utility buttons, pagination, calendar
- Logout links, table scrolling, modal scroll lock
- Dead link setup, more_vert buttons

### Guru Dashboard (existing)
Already has:
- Stats: jadwalCount, tugasAktif, perluDiperiksa, totalJp, nearestUlangan
- Jadwal list with filters
- Tugas list with add functionality
- Ulangan harian list
- Kegiatan list
- Empty states when no data

### Siswa Dashboard (existing)
Already has:
- Stats: jadwalCount, tugasBelumSelesai, ujianCount, kegiatanCount, totalJp
- Jadwal list per kelas
- Tugas list with submission status
- Ujian list
- Kegiatan list
- Empty states when no data

### Authentication System
- Login via `/api/auth/login` with role, identifier, password
- Session cookie `sp_session`
- Role-based access: admin, guru, siswa
- `/api/auth/me` validates session
- `/api/auth/logout` clears session
- `getSafeUserById()` returns user profile without password
- `getAuthenticatedUserFromToken()` checks session validity

## Plan Review

### 1. FITUR MANAJEMEN ADMIN

**A. Daftar Admin**
- Need to create `/api/admin/manajemen-admin` or use existing `/api/admin/gurus` / `/api/admin/siswas`
- Actually, looking at the schema, there's no separate "admins" data beyond the `admins` table linked to `users.id`
- The admin data is derived from `users` table joined with `admins` table
- Can use existing `/api/admin/dashboard-stats` or create new endpoint
- Need to query: users.id, users.role, users.full_name, users.status, users.created_at, admins.username, admins.email

**B. Tambah Admin**
- Form: full_name, username, email, password, confirm_password
- Validation: username unique, email unique, password strength
- Hash password using existing `hashPassword` from auth.js
- Role otomatis = 'admin'
- After creation, user can login with new credentials

**C. Edit Admin**
- Change: full_name, username, email, password (optional), status
- "Jangan mengubah password secara otomatis ketika kolom password tidak diisi"
- Need to handle password change only when new password provided

**D. Hapus Admin**
- "Admin tidak boleh menghapus akun dirinya sendiri"
- "Jangan mengizinkan penghapusan Admin terakhir yang masih aktif"
- Check relations before delete
- Consider soft delete (status Nonaktif) vs hard delete

**E. Hak Akses dan Keamanan**
- Only admin role can access
- Backend validation (not just frontend hiding)
- Guru/siswa cannot create/manage admin accounts
- Nonaktif users cannot login
- Log activities

### 2. PENYESUAIAN WAKTU OTOMATIS

**A. Dashboard**
- Waktu: Asia/Jakarta (WIB/UTC+7)
- Hari, tanggal, jam sekarang
- Update otomatis setiap detik
- Format: "Senin, 30 November 2026" + "07.30.45 WIB"

**B. Jadwal Pelajaran**
- Hari dan tanggal sesuai kalender
- Jadwal hari ini berdasarkan hari saat ini
- Tidak salah hari karena zona waktu
- Guru/siswa melihat berdasarkan WIB
- Sinkronisasi perubahan dari Admin

**C. Jadwal Ujian dan Kegiatan**
- Tanggal sesuai kalender sebenarnya
- Informasi mendatang berdasarkan tanggal sekarang
- Informasi yang sudah berlalu tidak tampil
- Tidak ada pergeseran satu hari

**D. Deadline Tugas**
- Guru tetapkan tanggal/jam deadline
- Siswa lihat deadline dengan benar
- Status: Belum Jatuh Tempo atau Terlambat berdasarkan WIB
- Perhitungan keterlambatan menggunakan waktu aktual
- Tidak berubah saat refresh

**E. Database and Backend**
- Gunakan UTC untuk timestamp di database
- Konversi ke Asia/Jakarta saat menampilkan
- Tanggal akademik jangan diubah menjadi tanggal berbeda

### 3. KOMPONEN WAKTU GLOBAL
- Satu konfigurasi waktu untuk semua
- Bisa custom hook (jika React) atau utility function
- Semua role menggunakan acuan waktu yang sama

### 4. DESAIN UI/UX
- Tabel daftar admin
- Tombol Tambah Admin
- Modal/formulir untuk add/edit
- Dialog konfirmasi penghapusan
- Badge Aktif/Nonaktif
- Responsif
- Jam digital pada dashboard
- Format tanggal Indonesia
- Keterangan WIB
- Desain biru dan ungu

### 5. PENGUJIAN
- Manajemen Admin test cases listed
- Sistem Waktu test cases listed

### 6. HASIL AKHIR
- Fitur Manajemen Admin berfungsi
- Sistem waktu menggunakan Asia/Jakarta
- Tidak ada fitur lama yang rusak
- Error periksa frontend dan backend
- Struktur database dan migration periksa
- Pengujian dengan akun Admin, Guru, Siswa
- Update PROJECT_PROGRESS.md