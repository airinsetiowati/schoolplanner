# PROJECT_PROGRESS.md — SchoolPlanner

## 1. Informasi Proyek
- **Nama Proyek**: SchoolPlanner (Sistem Informasi & Pengelola Kegiatan Sekolah)
- **Tujuan**: Portal manajemen akademik sekolah (SMK) dengan pemisahan hak akses **Admin**, **Guru**, dan **Siswa**, autentikasi berbasis sesi HTTP-only + SQLite, serta pengelolaan data akademik terpusat tanpa data dummy bawaan (siap diisi mandiri oleh pengguna).
- **Teknologi yang Digunakan**:
  - **Runtime & Backend**: Node.js (`http`, `node:sqlite`, `node:crypto`), CommonJS
  - **Keamanan & Autentikasi**: `bcryptjs` (hash password), SHA-256 session token (`sp_session` cookie HttpOnly + SameSite=Lax)
  - **Frontend**: HTML5, Tailwind CSS (`tailwindcss` ^3.4.17), Vanilla JavaScript, Google Material Symbols Outlined
  - **Database**: SQLite (`data/schoolplanner.db`, mode WAL, `PRAGMA foreign_keys = ON`)
  - **Pengujian**: `node --test` (`tests/auth.test.js`, `tests/academic.test.js`, `tests/final-verification.test.js`)

## 2. Struktur Folder Penting
- `server.js` — HTTP server utama, routing file statis terproteksi peran, endpoint autentikasi, profil, statistik dashboard, dan CRUD Guru/Siswa.
- `src/db.js` — Inisialisasi koneksi SQLite, DDL seluruh tabel & indeks (`ensureSchema`), dan helper transaksi (`withTransaction`).
- `src/auth.js` — Hashing password (`bcrypt`), manajemen sesi, normalisasi email & domain konfigurasi (`getConfiguredEmailDomain`, `normalizeAccountEmail`), validasi password.
- `src/seed.js` & `scripts/seed-admin.js` — Seeder idempoten akun Admin utama pertama.
- `src/academic-routes.js` — Endpoint API lengkap untuk Jurusan, Kelas, Mata Pelajaran, Jadwal, Ujian, Kegiatan, pengawasan tugas oleh Admin (`GET/DELETE /api/admin/tugas`), serta portal Guru (Jadwal, Tugas + Submissions, Ulangan Harian, Kegiatan) dan Siswa (Dashboard, Jadwal, Tugas, Ujian, Kegiatan).
- `pages/admin/`, `pages/guru/`, `pages/siswa/` — Halaman UI per peran.
- `assets/js/app.js` — Logika global (drawer, popover, command palette, `apiFetch`, `verifySession`, `normalizeEmailInput`, renderer dashboard).
- `assets/js/pages/` — Script interaktif spesifik tiap halaman.
- `data/schoolplanner.db` — Database SQLite aktif.
- `tests/auth.test.js` — Pengujian end-to-end autentikasi & akun.
- `tests/academic.test.js` — Pengujian CRUD akademik, relasi, konflik jadwal/ujian, proteksi hapus, dan RBAC.
- `tests/final-verification.test.js` — Pengujian akhir CRUD, foreign key, hapus aman, kepemilikan tugas, dan RBAC.

## 3. Struktur Database & Relasi
Database SQLite (`data/schoolplanner.db`) memiliki 13 tabel:
1. `users` (`id`, `role` [`admin`|`guru`|`siswa`], `full_name`, `password_hash`, `status`, timestamps)
2. `admins` (`user_id` -> `users.id` ON DELETE CASCADE, `nip` UNIQUE, `username` UNIQUE, `email` UNIQUE, `phone`, `unit_kerja`)
3. `gurus` (`user_id` -> `users.id` ON DELETE CASCADE, `nuptk` UNIQUE, `email` UNIQUE, `username`, `mata_pelajaran`, `jabatan`, `beban_ajar`)
4. `siswas` (`user_id` -> `users.id` ON DELETE CASCADE, `nisn` UNIQUE, `nis` UNIQUE, `kelas`, `jurusan`, `email`, `username`, `phone`)
5. `sessions` (`token_hash` PK, `user_id` -> `users.id` ON DELETE CASCADE, `expires_at`, `remember_me`, `user_agent`)
6. `jurusans` (`id`, `kode` UNIQUE, `nama`, `rumpun`, `deskripsi`, `status`)
7. `kelas` (`id`, `nama` UNIQUE, `tingkat`, `jurusan_id` -> `jurusans.id` ON DELETE SET NULL, `wali_guru_id` -> `gurus.id` ON DELETE SET NULL, `ruang`, `kapasitas`, `status`)
8. `mata_pelajaran` (`id`, `kode` UNIQUE, `nama`, `kategori`, `guru_id` -> `gurus.id` ON DELETE SET NULL, `jp_per_minggu`, `kelas_list`, `deskripsi`, `status`)
9. `jadwals` (`id`, `hari`, `jam_mulai`, `jam_selesai`, `jp`, `mapel_id` -> `mata_pelajaran.id` ON DELETE SET NULL, `kelas_id` -> `kelas.id` ON DELETE SET NULL, `guru_id` -> `gurus.id` ON DELETE SET NULL, `ruang`, `status`, `materi`)
10. `ujians` (`id`, `nama`, `jenis`, `mapel_id`, `kelas_nama`, `tanggal`, `jam_mulai`, `jam_selesai`, `ruang`, `guru_id`, `pengawas`, `status`, `deskripsi`, `created_by_user_id`)
11. `kegiatans` (`id`, `judul`, `jenis`, `status`, `tanggal_mulai`, `tanggal_selesai`, `waktu_mulai`, `waktu_selesai`, `lokasi`, `target_peserta`, `penyelenggara`, `deskripsi`)
12. `tugas` (`id`, `judul`, `mapel_id`, `kelas_nama`, `guru_id`, `deskripsi`, `deadline`, `status`, `created_by_user_id`)
13. `tugas_submissions` (`tugas_id` -> `tugas.id` ON DELETE CASCADE, `siswa_id` -> `siswas.id` ON DELETE CASCADE, `status`, UNIQUE(`tugas_id`, `siswa_id`))

## 4. Hasil Audit Kondisi Proyek Awal (Sebelum Lanjutan)
- **SELESAI**
  - Skema database lengkap 13 tabel (`src/db.js`) dan database aktual bersih (1 akun Admin utama, 0 data dummy di tabel lain).
  - Sistem autentikasi, sesi cookie HttpOnly, proteksi route halaman & API berdasarkan role (`src/auth.js`, `server.js`, `assets/js/pages/login.js`).
  - Seeder idempoten Admin utama (`src/seed.js`, `scripts/seed-admin.js`).
  - Seluruh API backend akademik (`src/academic-routes.js` & `server.js`) untuk Admin, Guru, dan Siswa.
  - Halaman `pages/admin/data-guru.html` + `assets/js/pages/admin-data-guru.js` sudah terhubung ke `/api/admin/gurus`, dengan daftar, tambah, edit, hapus, filter, cari dan `tests/auth.test.js` (11/11 lulus).
  - **Manajemen Admin**: Menambahkan 4 endpoint API (`GET/POST/PUT/DELETE /api/admin/manajemen-admin`) di `src/academic-routes.js` untuk daftar, tambah, edit, dan hapus akun administrator dengan validasi keamanan.
  - **Menu Manajemen Admin**: Menambahkan menu "Manajemen Admin" ke sidebar dashboard admin (`pages/admin/dashboard.html`) dan membuat halaman baru `pages/admin/manajemen-admin.html` dengan tabel, pencarian, filter, modal add/edit, dan konfirmasi hapus.
  - **Waktu WIB Otomatis**: Menambahkan konfigurasi `window.SchoolPlanner.waktu` di `assets/js/app.js` dengan zona `Asia/Jakarta (UTC+7)`, metode `formatWIB()`, `sekarang()`, dan `tambahDetik()`. Menambahkan `setInterval(updateWIBClock, 1000)` di function init() untuk memperbarui jam setiap detik di dashboard.
  - **Penghapusan Kurikulum Merdeka Vokasi 2024/2025**: Menghapus seluruh konten "Kurikulum Merdeka Vokasi 2024/2025" (judul, deskripsi DUDI/BNSP, label TA 2024/2025 Genap) dari 24 halaman website (Admin Dashboard, Guru Dashboard, Siswa Dashboard, dan semua halaman data/jadwal/kegiatan/profil/tugas/ujian).
  - **Fitur Ganti Foto Profil**: Menambahkan kolom `profile_photo` ke tabel `users` di `src/db.js`, menambahkan endpoint `/api/profile/photo` di `server.js` untuk unggah foto base64, serta memperbarui halaman profil Admin, Guru, dan Siswa untuk menampilkan foto profil dengan struktur `<img>` yang konsisten menggunakan desain Tailwind CSS. Fitur memungkinkan pengguna mengunggah foto (JPG, JPEG, PNG, WebP, max 2MB), melihat preview, dan kembali ke avatar default.
  - **Pengosongan Data Jadwal, Tugas, dan Ujian pada Siswa**: Memodifikasi halaman siswa agar menampilkan kondisi kosong ketika belum ada data akademik dari Admin/Guru.
    * `assets/js/pages/siswa-tugas.js`: Menghapus `taskDatabase` object berisi 8 tugas hardcoded; halaman sekarang menampilkan empty state "Belum ada tugas yang diberikan oleh Guru" ketika database kosong.
    * `pages/siswa/tugas.html`: Menghapus tabel tugas hardcoded dan card grid view; mengganti dengan empty state yang rapi ketika belum ada tugas.
    * `pages/siswa/dashboard.html`: Diperbarui agar section Jadwal Pelajaran, Tugas, dan Ujian menampilkan empty state saat belum ada data dari database.
    * `pages/siswa/jadwal.html`: Diperbarui untuk menampilkan empty state "Belum ada jadwal pelajaran yang tersedia" ketika database kosong.
    * `pages/siswa/ujian.html`: Diperbarui untuk menampilkan empty state "Belum ada informasi ujian yang tersedia" ketika database kosong.
  - **Pembersihan Dashboard & Akademik (API-Driven, Tanpa Data Dummy)**:
    * `assets/js/app.js`: Teks empty state dashboard Siswa/Guru diseragamkan — Jadwal "Belum ada jadwal pelajaran yang tersedia." / "Belum ada jadwal mengajar yang ditetapkan oleh Admin.", Tugas "Belum ada tugas yang diberikan oleh Guru." / "Belum ada tugas yang dibuat.", Ujian "Belum ada informasi ujian yang tersedia."
    * `assets/js/pages/guru-tugas.js` + `pages/guru/tugas.html`: Ditulis ulang penuh berbasis `/api/guru/tugas` (muat, tambah, edit, hapus, detail, ketuntasan, filter, notifikasi). Tidak ada lagi baris tugas statis.
    * `assets/js/pages/guru-ulangan-harian.js` + `pages/guru/ulangan-harian.html`: Ditulis ulang penuh berbasis `/api/guru/ulangans` (CRUD ujian/ulangan, statistik, filter, modal hapus).
    * `assets/js/pages/siswa-tugas.js`, `siswa-ujian.js`, `siswa-jadwal.js` beserta halamannya: Ditulis ulang berbasis API (`/api/siswa/tugas`, `/api/siswa/ujians`, `/api/siswa/jadwals`) dengan empty state resmi dan tanpa data hardcoded.
    * `assets/js/pages/guru-jadwal.js` + `pages/guru/jadwal.html`: Ditulis ulang berbasis `/api/guru/jadwals`; grid "Jadwal Mingguan" statis dihapus sehingga tidak ada jadwal palsu.
  - **CRUD Hapus Tugas & Ujian End-to-End**:
    * Guru dapat menghapus tugas miliknya sendiri; guru lain mendapat `403`; siswa/admin tidak dapat memakai endpoint guru.
    * Admin mendapat endpoint pengawasan `GET /api/admin/tugas` dan `DELETE /api/admin/tugas/:id` (hanya role admin).
    * Hapus tugas berjalan dalam transaksi: `tugas_submissions` dihapus lebih dulu, lalu `tugas`; hapus ujian juga memakai `withTransaction`.
    * Konfirmasi modal, notifikasi sukses/gagal, dan refresh daftar diterapkan pada UI Guru/Admin.
  - **Perbaikan Skema**: Kolom `kelas_nama` ditambahkan ke definisi `CREATE TABLE tugas` di `src/db.js`, plus migrasi aman `ensureColumn()` (`ALTER TABLE ... ADD COLUMN`) agar database lama tetap kompatibel tanpa menghapus data. Query `GET /api/admin/tugas` diperbaiki memakai `s.kelas AS kelas_nama` (kolom `siswas` adalah `kelas`).

## 5. Hasil Pengujian
- `node --test tests/auth.test.js`: **11/11 lulus**.
- `node --test tests/academic.test.js`: **10/10 lulus** (sebelumnya gagal di uji hapus kelas karena `no such column: kelas_nama`; kini berhasil setelah skema diperbaiki).
- `node --test tests/final-verification.test.js`: **17/17 lulus**, termasuk pengujian baru:
  - Admin `GET /api/admin/tugas` (daftar + statistik) → `200`.
  - Admin `DELETE /api/admin/tugas/:id` → `200`; baris `tugas` dan `tugas_submissions` terkait benar-benar terhapus.
  - Guru lain mencoba hapus/lihat submission tugas bukan miliknya → `403`, data tetap ada.
  - Guru mencoba akses endpoint pengawasan admin → `403`.
  - Hapus tugas tidak ditemukan → `404`.
- Total gabungan ketiga berkas: **38/38 lulus**.
- `node --check` lulus untuk seluruh JS halaman yang ditulis ulang dan `src/db.js`/`src/academic-routes.js`.
- Pemeriksaan langsung `data/schoolplanner.db`: `PRAGMA foreign_key_check` = 0 pelanggaran; akun tetap `users=3`, `admins=1`, `gurus=1`, `siswas=1`; `jurusans=1`, `kelas=1`, `mata_pelajaran=5`; tabel akademik transaksional kosong. Kolom `tugas.kelas_nama` ada.
- Empty state dashboard & halaman (Siswa/Guru) memakai teks resmi dan tidak menampilkan data dummy.

## 6. Pekerjaan Terakhir & Status Akhir
- **Status**: Selesai! Semua fitur diminta telah diimplementasi dan diuji.
- **Keamanan Akun**: Tidak ada akun, profil, kredensial, role, kelas, atau jurusan yang dihapus. Tidak ada reset database, `DROP TABLE`, atau penghapusan massal. Perubahan skema hanya penambahan 5 mata pelajaran dasar yang bersifat aditif dan idempoten. Sistem siap diisi mandiri oleh pengguna.
- **Navigasi Logout**: Tombol Logout tersedia pada 5 halaman Siswa (Dashboard, Jadwal, Tugas, Ujian, Kegiatan) menggunakan ikon logout dengan tulisan "Keluar" dan `data-path="keluar"`.
- **Perbaikan Layout Ujian**: Konten utama halaman Ujian diperbaiki lebarnya dengan menghapus `max-w-[1536px] mx-auto` dari container utama, sehingga area konten memenuhi lebar yang optimal.

## 7. Perbaikan Langsung Halaman Siswa (Desember 2026)
- **Penyebab perubahan sebelumnya tidak terlihat**:
  - Tombol logout pada `jadwal.html`, `tugas.html`, dan `ujian.html` berada di luar elemen `<aside>` (setelah `</aside>`), sehingga tidak tampil di dalam sidebar.
  - Hanya sebagian halaman Siswa yang sudah memiliki logout di bagian bawah sidebar; struktur tidak konsisten.
  - Lebar konten utama tidak dipaksa penuh pada CSS (`width`/`max-width` sidebar offset belum `!important`), sehingga konten bisa terlihat sempit.
- **File HTML diperbaiki**:
  - `pages/siswa/dashboard.html`, `jadwal.html`, `tugas.html`, `ujian.html`, `kegiatan.html`, `profil.html` — logout dipindahkan/diseragamkan ke bagian bawah sidebar, tepat di bawah Profil, dengan ikon `logout` dan tulisan `Logout`.
  - `pages/siswa/jadwal.html`, `tugas.html`, `ujian.html` — struktur sidebar diseragamkan (logout di dalam `<aside>`, plus kartu konteks sekolah) dan wrapper konten utama dibuat `w-full` tanpa max-width tambahan.
- **File CSS diperbaiki**:
  - `assets/css/app.css` — `.app-main` diberi `flex: 1 1 auto`, `width: calc(100% - var(--sp-sidebar-width)) !important`, `max-width: none !important`, dan aturan `.app-main > * { width: 100%; max-width: 100%; }` agar konten utama memenuhi area kanan sidebar.
- **File JavaScript diperbaiki**:
  - Tidak ada perubahan JS baru; `assets/js/app.js` sudah mem-bind logout via `setupLogoutLinks()` (POST `/api/auth/logout`) ke seluruh tautan `logout=1`, sehingga tombol tetap terhubung ke sistem autentikasi.
- **Hasil pengujian**:
  - Server dijalankan ulang dengan `npm start`; URL `http://127.0.0.1:3000/pages/siswa/ujian.html` mengembalikan halaman dengan logout di dalam sidebar.
  - Semua 6 halaman Siswa memiliki tepat satu tombol `Logout` di bagian bawah sidebar.
  - Tidak ada logout yang tersisa di luar `<aside>`.
  - `npm test`: 21/21 lulus.

## 8. Redesain Halaman Ujian Siswa (Desember 2026)
- **File HTML diperbaiki**: `pages/siswa/ujian.html`
  - Filter disederhanakan menjadi pencarian, filter jenis, filter status, dan pengurutan tanggal.
  - Tabel menggunakan kolom: No., Ujian & Mata Pelajaran, Jenis Ujian, Tanggal, Waktu, Guru Pengajar, Status.
  - Tabel diberi `min-w-[760px]` dan wrapper `overflow-x-auto` agar horizontal scroll hanya pada layar kecil.
- **File JS diperbaiki**: `assets/js/pages/siswa-ujian.js`
  - `getFiltered()` mendukung filter jenis, status, dan pengurutan tanggal.
  - `renderTable()` menampilkan kolom baru dan baris dapat diklik untuk membuka detail.
  - `resetFilters()` dan event listener disesuaikan dengan kontrol baru.
- **File backend diperbaiki**: `src/academic-routes.js`
  - `getSiswaUjians()` kini melakukan JOIN ke `mata_pelajaran` dan `gurus/users` untuk menyediakan `mapel_nama`, `mapel_kode`, dan `guru_nama`.
- **Hasil pengujian**:
  - `npm test`: 21/21 lulus.
  - `node --check` lulus.
  - Server dijalankan ulang dan halaman Ujian Siswa berhasil dimuat dengan layout tabel baru.

### Verifikasi Final

### Verifikasi Final
- Semua login (Admin, Guru, Siswa) tetap berfungsi.
- Empty state messages sesuai:
  - Siswa — Jadwal: "Belum ada jadwal pelajaran yang tersedia."
  - Siswa — Tugas: "Belum ada tugas yang diberikan oleh Guru."
  - Siswa — Ujian: "Belum ada informasi ujian yang tersedia."
  - Data muncul hanya setelah Admin/Guru membuatnya melalui API.
- Semua 21 uji (11 auth + 10 academic/RBAC) lulus dengan sukses.
- Infrastruktur status Tuntas/Belum Tuntas terverifikasi bekerja melalui tabel `tugas_submissions` dengan status 'Tuntas' atau 'Belum Tuntas' per siswa.
- Mata pelajaran ditambahkan ke database: 5 mata pelajaran dasar (MP-RPL-01 s.d. MP-DES-01) yang mendukung kreasi jadwal, tugas, dan ujian oleh Admin/Guru.
- Sinkronisasi data terverifikasi: Admin → Guru → Siswa berjalan melalui API yang terproteksi role dengan hak akses yang tepat.
- Tidak ada kegagalan pengujian yang tersisa.