'use strict';

const { withTransaction } = require('./db');
const { hashPassword, normalizeDigitsOrText, validatePasswordStrength } = require('./auth');

const DEFAULT_INITIAL_ADMIN = {
  full_name: process.env.SEED_ADMIN_NAME || 'Drs. H. Mulyadi, M.Pd.',
  nip: process.env.SEED_ADMIN_NIP || '197405121999031002',
  username: process.env.SEED_ADMIN_USERNAME || 'admin',
  email: process.env.SEED_ADMIN_EMAIL || 'admin@schoolplanner.sch.id',
  password: process.env.SEED_ADMIN_PASSWORD || 'Adm!nSp#2025',
  phone: '+62 812-3456-7890',
  unit_kerja: 'SMK Unggulan Terpadu - SchoolPlanner',
};

/**
 * Idempotently create the first Admin account only when no admin exists yet.
 * Never overwrites or duplicates an existing admin account.
 */
async function seedInitialAdmin(db, overrides = {}) {
  const existing = db.prepare("SELECT COUNT(*) AS total FROM users WHERE role = 'admin'").get();
  if (existing && existing.total > 0) {
    return { created: false, reason: 'already_exists' };
  }

  const adminData = {
    full_name: String(overrides.full_name || DEFAULT_INITIAL_ADMIN.full_name).trim(),
    nip: normalizeDigitsOrText(overrides.nip || DEFAULT_INITIAL_ADMIN.nip),
    username: String(overrides.username || DEFAULT_INITIAL_ADMIN.username).trim(),
    email: String(overrides.email || DEFAULT_INITIAL_ADMIN.email).trim().toLowerCase(),
    password: String(overrides.password || DEFAULT_INITIAL_ADMIN.password),
    phone: String(overrides.phone || DEFAULT_INITIAL_ADMIN.phone).trim(),
    unit_kerja: String(overrides.unit_kerja || DEFAULT_INITIAL_ADMIN.unit_kerja).trim(),
  };

  const pwdError = validatePasswordStrength(adminData.password);
  if (pwdError) {
    throw new Error(`Password admin awal tidak valid: ${pwdError}`);
  }

  const passwordHash = await hashPassword(adminData.password);

  const createdUser = withTransaction(db, () => {
    const doubleCheck = db.prepare("SELECT COUNT(*) AS total FROM users WHERE role = 'admin'").get();
    if (doubleCheck && doubleCheck.total > 0) {
      return null;
    }

    const userRow = db
      .prepare(
        `INSERT INTO users (role, full_name, password_hash, status)
         VALUES ('admin', ?, ?, 'Aktif')
         RETURNING id`
      )
      .get(adminData.full_name, passwordHash);

    db.prepare(
      `INSERT INTO admins (user_id, nip, username, email, phone, unit_kerja)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      userRow.id,
      adminData.nip,
      adminData.username,
      adminData.email,
      adminData.phone,
      adminData.unit_kerja
    );

    return {
      user_id: userRow.id,
      full_name: adminData.full_name,
      nip: adminData.nip,
      username: adminData.username,
      email: adminData.email,
    };
  });

  if (!createdUser) {
    return { created: false, reason: 'already_exists' };
  }

  return { created: true, admin: createdUser };
}

module.exports = {
  DEFAULT_INITIAL_ADMIN,
  seedInitialAdmin,
};
