'use strict';

const { createDatabase } = require('../src/db');
const { seedInitialAdmin, DEFAULT_INITIAL_ADMIN } = require('../src/seed');

async function main() {
  const db = createDatabase();
  try {
    const result = await seedInitialAdmin(db);
    if (result.created) {
      console.log('[seed] Akun Admin pertama berhasil dibuat:');
      console.log(`       Nama     : ${result.admin.full_name}`);
      console.log(`       NIP      : ${result.admin.nip}`);
      console.log(`       Username : ${result.admin.username}`);
      console.log(`       Email    : ${result.admin.email}`);
      console.log(`       Password : ${DEFAULT_INITIAL_ADMIN.password}`);
    } else {
      console.log('[seed] Akun Admin sudah ada di database. Tidak ada duplikasi dibuat.');
    }
  } finally {
    db.close();
  }
}

main().catch((err) => {
  console.error('[seed] Gagal menginisialisasi akun Admin:', err);
  process.exit(1);
});
