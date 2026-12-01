'use strict';

const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');

const BCRYPT_ROUNDS = 10;
const SESSION_COOKIE_NAME = 'sp_session';
const SESSION_TTL_DEFAULT_MS = 12 * 60 * 60 * 1000; // 12 jam
const SESSION_TTL_REMEMBER_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari

/**
 * Hash a plaintext password with bcrypt. Rejects empty passwords.
 */
async function hashPassword(plainPassword) {
  const pwd = typeof plainPassword === 'string' ? plainPassword : '';
  if (!pwd || pwd.trim().length === 0) {
    throw new Error('Password tidak boleh kosong.');
  }
  return bcrypt.hash(pwd, BCRYPT_ROUNDS);
}

/**
 * Verify a plaintext password against a stored bcrypt hash.
 */
async function verifyPassword(plainPassword, passwordHash) {
  if (typeof plainPassword !== 'string' || typeof passwordHash !== 'string' || !passwordHash) {
    return false;
  }
  return bcrypt.compare(plainPassword, passwordHash);
}

function hashSessionToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

/**
 * Normalize numeric/whitespace-separated identifiers such as NIP.
 */
function normalizeDigitsOrText(value) {
  return String(value == null ? '' : value).trim().replace(/\s+/g, '');
}

/**
 * Parse Cookie header into a key-value map.
 */
function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;

  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(val);
    } catch (_) {
      cookies[key] = val;
    }
  }
  return cookies;
}

/**
 * Build Set-Cookie header string for the session token.
 */
function serializeSessionCookie(token, options = {}) {
  const sameSite = options.sameSite || 'Lax';
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `SameSite=${sameSite}`,
  ];
  if (options.maxAgeSeconds != null) {
    parts.push(`Max-Age=${Math.max(0, Math.floor(options.maxAgeSeconds))}`);
  }
  if (options.secure) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

function clearSessionCookie(options = {}) {
  const sameSite = options.sameSite || 'Lax';
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    `SameSite=${sameSite}`,
    'Max-Age=0',
  ];
  if (options.secure) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

/**
 * Create and persist a new session for userId, returning raw token & metadata.
 */
function createSession(db, userId, { rememberMe = false, userAgent = '' } = {}) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(rawToken);
  const ttlMs = rememberMe ? SESSION_TTL_REMEMBER_MS : SESSION_TTL_DEFAULT_MS;
  const expiresAt = Date.now() + ttlMs;

  db.prepare(
    `INSERT INTO sessions (token_hash, user_id, expires_at, remember_me, user_agent)
     VALUES (?, ?, ?, ?, ?)`
  ).run(tokenHash, userId, expiresAt, rememberMe ? 1 : 0, String(userAgent || '').slice(0, 255));

  return {
    token: rawToken,
    expiresAt,
    rememberMe: Boolean(rememberMe),
    maxAgeSeconds: rememberMe ? Math.floor(ttlMs / 1000) : null,
  };
}

function deleteSessionByToken(db, rawToken) {
  if (!rawToken) return;
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashSessionToken(rawToken));
}

function deleteUserSessions(db, userId, exceptRawToken = null) {
  if (exceptRawToken) {
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(
      userId,
      hashSessionToken(exceptRawToken)
    );
  } else {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
  }
}

function pruneExpiredSessions(db) {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
}

/**
 * Fetch safe, password-free user profile joined with role-specific table.
 */
function getSafeUserById(db, userId) {
  const base = db
    .prepare(
      `SELECT id, role, full_name, status, last_login_at, password_updated_at, created_at, updated_at
       FROM users WHERE id = ?`
    )
    .get(userId);
  if (!base) return null;

  const user = {
    id: base.id,
    role: base.role,
    full_name: base.full_name,
    status: base.status,
    last_login_at: base.last_login_at,
    password_updated_at: base.password_updated_at,
    created_at: base.created_at,
    updated_at: base.updated_at,
  };

  if (base.role === 'admin') {
    const profile = db
      .prepare('SELECT id AS admin_id, nip, username, email, phone, unit_kerja FROM admins WHERE user_id = ?')
      .get(base.id);
    if (profile) {
      Object.assign(user, { ...profile });
    }
  } else if (base.role === 'guru') {
    const profile = db
      .prepare(
        `SELECT id AS guru_id, nuptk, email, username, mata_pelajaran, jabatan, beban_ajar
         FROM gurus WHERE user_id = ?`
      )
      .get(base.id);
    if (profile) {
      Object.assign(user, { ...profile });
    }
  } else if (base.role === 'siswa') {
    const profile = db
      .prepare(
        `SELECT id AS siswa_id, nisn, nis, kelas, jurusan, email, username, phone
         FROM siswas WHERE user_id = ?`
      )
      .get(base.id);
    if (profile) {
      Object.assign(user, { ...profile });
    }
  }

  return user;
}

/**
 * Resolve authenticated active user from raw session token.
 * Automatically rejects expired sessions or deactivated accounts.
 */
function getAuthenticatedUserFromToken(db, rawToken) {
  if (!rawToken) return null;
  const tokenHash = hashSessionToken(rawToken);
  const session = db
    .prepare('SELECT token_hash, user_id, expires_at, remember_me FROM sessions WHERE token_hash = ?')
    .get(tokenHash);

  if (!session) return null;

  if (session.expires_at <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }

  const user = getSafeUserById(db, session.user_id);
  if (!user || user.status !== 'Aktif') {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(session.user_id);
    return null;
  }

  return {
    user,
    session: {
      expires_at: session.expires_at,
      remember_me: Boolean(session.remember_me),
    },
  };
}

/**
 * Find user record (with password_hash) by role and role-specific identifier.
 */
function findUserForLogin(db, role, rawIdentifier) {
  const identifier = String(rawIdentifier == null ? '' : rawIdentifier).trim();
  const compact = normalizeDigitsOrText(identifier);
  if (!identifier) return null;

  if (role === 'admin') {
    return db
      .prepare(
        `SELECT u.id, u.role, u.full_name, u.password_hash, u.status
         FROM users u
         JOIN admins a ON a.user_id = u.id
         WHERE u.role = 'admin'
           AND (REPLACE(a.nip, ' ', '') = ? OR lower(a.username) = lower(?))
         LIMIT 1`
      )
      .get(compact, identifier);
  }

  if (role === 'guru') {
    return db
      .prepare(
        `SELECT u.id, u.role, u.full_name, u.password_hash, u.status
         FROM users u
         JOIN gurus g ON g.user_id = u.id
         WHERE u.role = 'guru'
           AND (REPLACE(g.nuptk, ' ', '') = ? OR lower(g.email) = lower(?))
         LIMIT 1`
      )
      .get(compact, identifier);
  }

  if (role === 'siswa') {
    return db
      .prepare(
        `SELECT u.id, u.role, u.full_name, u.password_hash, u.status
         FROM users u
         JOIN siswas s ON s.user_id = u.id
         WHERE u.role = 'siswa'
           AND (REPLACE(s.nisn, ' ', '') = ? OR REPLACE(s.nis, ' ', '') = ?)
         LIMIT 1`
      )
      .get(compact, compact);
  }

  return null;
}

/**
 * Resolve the configured school email domain without inventing arbitrary domains.
 */
function getConfiguredEmailDomain() {
  const envDomain = String(process.env.SCHOOL_EMAIL_DOMAIN || '')
    .trim()
    .toLowerCase()
    .replace(/^@+/, '');
  if (envDomain && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(envDomain)) {
    return envDomain;
  }
  const adminEmail = String(process.env.SEED_ADMIN_EMAIL || 'admin@schoolplanner.sch.id')
    .trim()
    .toLowerCase();
  const atIdx = adminEmail.indexOf('@');
  if (atIdx > 0) {
    const candidate = adminEmail.slice(atIdx + 1);
    if (/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(candidate)) {
      return candidate;
    }
  }
  return 'schoolplanner.sch.id';
}

function isValidEmail(email) {
  const val = String(email || '').trim();
  if (!val) return false;
  const atMatches = val.match(/@/g);
  if (!atMatches || atMatches.length !== 1) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
}

/**
 * Normalize an account email:
 * - Preserves a complete valid official email untouched.
 * - Appends configured domain when only local-part or "local@" is provided.
 * - Rejects multiple '@' or malformed addresses.
 */
function normalizeAccountEmail(rawValue, options = {}) {
  const domain = options.domain || getConfiguredEmailDomain();
  const allowEmpty = Boolean(options.allowEmpty);
  const raw = String(rawValue == null ? '' : rawValue).trim().toLowerCase();

  if (!raw) {
    return {
      email: '',
      error: allowEmpty ? null : 'Surel resmi wajib diisi.',
    };
  }

  const atCount = (raw.match(/@/g) || []).length;
  if (atCount > 1) {
    return {
      email: '',
      error: "Format surel tidak valid: tidak boleh mengandung lebih dari satu karakter '@'.",
    };
  }

  let normalized = '';
  if (atCount === 0) {
    const localPart = raw.replace(/\s+/g, '.').replace(/^\.+|\.+$/g, '');
    if (!localPart) {
      return { email: '', error: 'Bagian nama akun surel tidak boleh kosong.' };
    }
    normalized = `${localPart}@${domain}`;
  } else {
    const [rawLocal, rawDomain] = raw.split('@');
    const localPart = rawLocal.replace(/\s+/g, '.').replace(/^\.+|\.+$/g, '');
    if (!localPart) {
      return { email: '', error: "Bagian nama akun sebelum '@' tidak boleh kosong." };
    }
    const domainPart = rawDomain.trim();
    normalized = domainPart ? `${localPart}@${domainPart}` : `${localPart}@${domain}`;
  }

  if (!isValidEmail(normalized)) {
    return { email: '', error: 'Format alamat surel tidak valid.' };
  }

  return { email: normalized, error: null };
}

/**
 * Validate password complexity for account creation and password change.
 */
function validatePasswordStrength(password) {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password minimal harus terdiri dari 8 karakter.';
  }
  if (password.trim().length === 0) {
    return 'Password tidak boleh hanya berisi spasi.';
  }
  return null;
}

module.exports = {
  SESSION_COOKIE_NAME,
  hashPassword,
  verifyPassword,
  normalizeDigitsOrText,
  getConfiguredEmailDomain,
  isValidEmail,
  normalizeAccountEmail,
  parseCookies,
  serializeSessionCookie,
  clearSessionCookie,
  createSession,
  deleteSessionByToken,
  deleteUserSessions,
  pruneExpiredSessions,
  getSafeUserById,
  getAuthenticatedUserFromToken,
  findUserForLogin,
  validatePasswordStrength,
};
