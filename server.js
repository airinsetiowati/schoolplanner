'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { URL } = require('node:url');

const { createDatabase, withTransaction } = require('./src/db');
const {
  SESSION_COOKIE_NAME,
  hashPassword,
  verifyPassword,
  normalizeDigitsOrText,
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
  getConfiguredEmailDomain,
  isValidEmail,
  normalizeAccountEmail,
} = require('./src/auth');
const { seedInitialAdmin } = require('./src/seed');
const { handleAcademicApi } = require('./src/academic-routes');

const ROOT_DIR = path.resolve(__dirname);

function isHttpsRequest(req) {
  if (req && req.socket && req.socket.encrypted) return true;
  const forwarded = String((req && req.headers && req.headers['x-forwarded-proto']) || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  return forwarded === 'https';
}

function getAllowedOrigin(req) {
  const configured = String(process.env.CORS_ORIGIN || process.env.FRONTEND_ORIGIN || '').trim();
  const allowed = configured
    ? configured.split(',').map((value) => value.trim()).filter(Boolean)
    : ['https://airinsetiowati.github.io'];
  const origin = req && req.headers ? req.headers.origin : '';
  if (origin && allowed.includes(origin)) return origin;
  return null;
}
const DUMMY_BCRYPT_HASH = '$2b$10$CwTycUXWue0Thq9StjUM0uJ8uT8pU4sZ2F1t3lM9c9zP7tQ8u7B6e';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
};

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'same-origin',
    ...extraHeaders,
  });
  res.end(body);
  return true;
}

function redirect(res, location, extraHeaders = {}) {
  res.writeHead(302, {
    Location: location,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end();
}

function readJsonBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;

    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(Object.assign(new Error('Ukuran permintaan terlalu besar.'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        resolve(parsed && typeof parsed === 'object' ? parsed : {});
      } catch (_) {
        reject(Object.assign(new Error('Format JSON tidak valid.'), { statusCode: 400 }));
      }
    });

    req.on('error', (err) => reject(err));
  });
}

function getGuruRow(db, guruId) {
  return db
    .prepare(
      `SELECT g.id, g.user_id, u.full_name, g.nuptk, g.email, g.username,
              g.mata_pelajaran, g.jabatan, g.beban_ajar, u.status,
              u.last_login_at, u.created_at, u.updated_at
       FROM gurus g
       JOIN users u ON u.id = g.user_id
       WHERE g.id = ?`
    )
    .get(guruId);
}

function getSiswaRow(db, siswaId) {
  return db
    .prepare(
      `SELECT s.id, s.user_id, u.full_name, s.nisn, s.nis, s.kelas, s.jurusan,
              s.email, s.username, s.phone, u.status,
              u.last_login_at, u.created_at, u.updated_at
       FROM siswas s
       JOIN users u ON u.id = s.user_id
       WHERE s.id = ?`
    )
    .get(siswaId);
}

function serveStaticFile(res, filePath, { noStore = false, extraHeaders = {} } = {}) {
  const ext = path.extname(filePath).toLowerCase();
  const mimeType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT' || err.code === 'EISDIR') {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('404 Not Found');
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('500 Internal Server Error');
      }
      return;
    }

    const headers = {
      'Content-Type': mimeType,
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'same-origin',
      ...extraHeaders,
    };
    if (noStore) {
      headers['Cache-Control'] = 'no-store, no-cache, must-revalidate';
      headers.Pragma = 'no-cache';
    }
    res.writeHead(200, headers);
    res.end(content);
  });
}

function isAllowedStaticPath(pathname) {
  if (pathname === '/' || pathname === '/index.html') return true;
  if (pathname.startsWith('/assets/')) return true;
  if (pathname.startsWith('/pages/admin/') || pathname.startsWith('/pages/guru/') || pathname.startsWith('/pages/siswa/')) {
    return true;
  }
  return false;
}

function createAppServer(options = {}) {
  const db = options.db || createDatabase(options.dbPath);
  const ownsDb = !options.db;

  // Periodic cleanup of expired sessions
  const cleanupTimer = setInterval(() => {
    try {
      pruneExpiredSessions(db);
    } catch (_) {
      // ignore background cleanup error
    }
  }, 15 * 60 * 1000);
  cleanupTimer.unref();

  const server = http.createServer(async (req, res) => {
    try {
      const requestOrigin = req.headers.origin || '';
      const allowedOrigin = getAllowedOrigin(req);
      if (requestOrigin && allowedOrigin) {
        res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Vary', 'Origin');
      }
      if (req.method === 'OPTIONS') {
        if (requestOrigin && allowedOrigin) {
          res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
          res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        }
        res.statusCode = 204;
        res.end();
        return;
      }

      const secureRequest = isHttpsRequest(req);
      const crossSiteRequest = Boolean(requestOrigin) && (() => {
        try {
          return new URL(requestOrigin).host !== String(req.headers.host || '').split(':')[0];
        } catch (_) {
          return false;
        }
      })();
      const cookieSameSite = crossSiteRequest ? 'None' : 'Lax';
      const cookieOptions = { secure: secureRequest, sameSite: cookieSameSite };

      const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = decodeURIComponent(reqUrl.pathname);
      const cookies = parseCookies(req.headers.cookie);
      const rawToken = cookies[SESSION_COOKIE_NAME] || '';
      const authContext = getAuthenticatedUserFromToken(db, rawToken);

      // ---------------------- API ROUTES ----------------------
      if (pathname.startsWith('/api/')) {
        if (pathname === '/api/health' && req.method === 'GET') {
          return sendJson(res, 200, { ok: true });
        }

        if (pathname === '/api/auth/register') {
          return sendJson(res, 403, {
            error: 'Registrasi publik tidak tersedia. Hubungi Administrator sekolah.',
          });
        }

        if (pathname === '/api/auth/login' && req.method === 'POST') {
          const body = await readJsonBody(req);
          const role = String(body.role || '').trim().toLowerCase();
          const identifier = String(body.identifier || '').trim();
          const password = typeof body.password === 'string' ? body.password : '';
          const rememberMe = Boolean(body.rememberMe);

          if (!['admin', 'guru', 'siswa'].includes(role)) {
            return sendJson(res, 400, { error: 'Peran pengguna tidak valid.' });
          }
          if (!identifier || !password) {
            return sendJson(res, 400, { error: 'Identitas login dan kata sandi wajib diisi.' });
          }

          const candidate = findUserForLogin(db, role, identifier);
          if (!candidate) {
            await verifyPassword(password, DUMMY_BCRYPT_HASH);
            return sendJson(res, 404, { error: 'Akun tidak ditemukan untuk peran yang dipilih.' });
          }

          const passwordValid = await verifyPassword(password, candidate.password_hash);
          if (!passwordValid) {
            return sendJson(res, 401, { error: 'Kata sandi tidak sesuai.' });
          }

          if (candidate.status !== 'Aktif') {
            return sendJson(res, 403, {
              error: 'Akun Anda berstatus nonaktif. Hubungi Administrator sekolah.',
            });
          }

          if (rawToken) {
            deleteSessionByToken(db, rawToken);
          }

          db.prepare("UPDATE users SET last_login_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").run(
            candidate.id
          );

          const session = createSession(db, candidate.id, {
            rememberMe,
            userAgent: req.headers['user-agent'] || '',
          });

          const safeUser = getSafeUserById(db, candidate.id);
          const cookieHeader = serializeSessionCookie(session.token, {
            maxAgeSeconds: session.maxAgeSeconds,
             secure: cookieOptions.secure,
             sameSite: cookieOptions.sameSite,
          });

          return sendJson(
            res,
            200,
            {
              user: safeUser,
              redirectTo: `/pages/${safeUser.role}/dashboard.html`,
            },
            { 'Set-Cookie': cookieHeader }
          );
        }

        if (pathname === '/api/auth/logout' && req.method === 'POST') {
          if (rawToken) {
            deleteSessionByToken(db, rawToken);
          }
          return sendJson(res, 200, { ok: true }, { 'Set-Cookie': clearSessionCookie(cookieOptions) });
        }

        if (pathname === '/api/config' && req.method === 'GET') {
          return sendJson(res, 200, { emailDomain: getConfiguredEmailDomain() });
        }

        if (pathname === '/api/auth/me' && req.method === 'GET') {
          if (!authContext) {
            return sendJson(
              res,
              401,
              { error: 'Sesi tidak valid atau telah berakhir.' },
              { 'Set-Cookie': clearSessionCookie(cookieOptions) }
            );
          }
          return sendJson(res, 200, { user: authContext.user, emailDomain: getConfiguredEmailDomain() });
        }

        // All routes below require authentication
        if (!authContext) {
          return sendJson(res, 401, { error: 'Anda harus masuk terlebih dahulu.' });
        }

        const currentUser = authContext.user;

        if (pathname === '/api/profile' && req.method === 'PUT') {
          const body = await readJsonBody(req);
          const fullName = String(body.full_name || '').trim();
          const rawEmail = body.email != null ? String(body.email).trim() : null;
          const username = body.username != null ? String(body.username).trim().replace(/^@+/, '') : null;
          const phone = body.phone != null ? String(body.phone).trim() : null;

          if (!fullName) {
            return sendJson(res, 400, { error: 'Nama lengkap wajib diisi.' });
          }

          if (currentUser.role === 'admin') {
            if (!username) {
              return sendJson(res, 400, { error: 'Username admin wajib diisi.' });
            }
            let email = null;
            if (rawEmail) {
              const norm = normalizeAccountEmail(rawEmail, { allowEmpty: true });
              if (norm.error) {
                return sendJson(res, 400, { error: norm.error });
              }
              email = norm.email;
            }
            const dupUsername = db
              .prepare('SELECT id FROM admins WHERE lower(username) = lower(?) AND user_id != ?')
              .get(username, currentUser.id);
            if (dupUsername) {
              return sendJson(res, 409, { error: 'Username admin sudah digunakan.' });
            }
            if (email) {
              const dupEmail = db
                .prepare('SELECT id FROM admins WHERE lower(email) = lower(?) AND user_id != ?')
                .get(email, currentUser.id);
              if (dupEmail) {
                return sendJson(res, 409, { error: 'Surel admin sudah digunakan.' });
              }
            }
            withTransaction(db, () => {
              db.prepare("UPDATE users SET full_name = ?, updated_at = datetime('now') WHERE id = ?").run(
                fullName,
                currentUser.id
              );
              db.prepare(
                `UPDATE admins
                 SET username = ?,
                     email = COALESCE(?, email),
                     phone = COALESCE(?, phone)
                 WHERE user_id = ?`
              ).run(username, email || null, phone, currentUser.id);
            });
          } else if (currentUser.role === 'guru') {
            const norm = normalizeAccountEmail(rawEmail || '', { allowEmpty: false });
            if (norm.error) {
              return sendJson(res, 400, { error: norm.error });
            }
            const email = norm.email;
            const dupEmail = db
              .prepare('SELECT id FROM gurus WHERE lower(email) = lower(?) AND user_id != ?')
              .get(email, currentUser.id);
            if (dupEmail) {
              return sendJson(res, 409, { error: 'Surel resmi sudah digunakan guru lain.' });
            }
            const cleanUsername = username || email.split('@')[0];
            withTransaction(db, () => {
              db.prepare("UPDATE users SET full_name = ?, updated_at = datetime('now') WHERE id = ?").run(
                fullName,
                currentUser.id
              );
              db.prepare(
                `UPDATE gurus
                 SET email = ?,
                     username = COALESCE(?, username)
                 WHERE user_id = ?`
              ).run(email, cleanUsername, currentUser.id);
            });
          } else if (currentUser.role === 'siswa') {
            let email = null;
            if (rawEmail) {
              const norm = normalizeAccountEmail(rawEmail, { allowEmpty: true });
              if (norm.error) {
                return sendJson(res, 400, { error: norm.error });
              }
              email = norm.email;
            }
            withTransaction(db, () => {
              db.prepare("UPDATE users SET full_name = ?, updated_at = datetime('now') WHERE id = ?").run(
                fullName,
                currentUser.id
              );
              db.prepare(
                `UPDATE siswas
                 SET email = CASE WHEN ? IS NULL AND ? = '' THEN NULL ELSE COALESCE(?, email) END,
                     username = COALESCE(?, username),
                     phone = COALESCE(?, phone)
                 WHERE user_id = ?`
              ).run(email, rawEmail == null ? 'keep' : rawEmail, email, username, phone, currentUser.id);
            });
          }

          return sendJson(res, 200, { user: getSafeUserById(db, currentUser.id) });
        }

        if (pathname === '/api/profile/password' && req.method === 'PUT') {
          const body = await readJsonBody(req);
          const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
          const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
          const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';

          if (!currentPassword || !newPassword || !confirmPassword) {
            return sendJson(res, 400, { error: 'Semua kolom kata sandi wajib diisi.' });
          }
          if (newPassword !== confirmPassword) {
            return sendJson(res, 400, { error: 'Konfirmasi kata sandi baru tidak cocok.' });
          }

          const strengthError = validatePasswordStrength(newPassword);
          if (strengthError) {
            return sendJson(res, 400, { error: strengthError });
          }

          const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(currentUser.id);
          const validCurrent = row && (await verifyPassword(currentPassword, row.password_hash));
          if (!validCurrent) {
            return sendJson(res, 401, { error: 'Kata sandi lama tidak sesuai.' });
          }

          const newHash = await hashPassword(newPassword);
          db.prepare(
            `UPDATE users
             SET password_hash = ?, password_updated_at = datetime('now'), updated_at = datetime('now')
             WHERE id = ?`
          ).run(newHash, currentUser.id);

          // Revoke any other active sessions of this user
          deleteUserSessions(db, currentUser.id, rawToken);

          return sendJson(res, 200, { ok: true, message: 'Kata sandi berhasil diperbarui.' });
        }

        // ---------------------- ADMIN-ONLY ROUTES ----------------------
        if (pathname.startsWith('/api/admin/')) {
          if (currentUser.role !== 'admin') {
            return sendJson(res, 403, { error: 'Akses ditolak. Halaman ini khusus Administrator.' });
          }

          if (pathname === '/api/admin/dashboard-stats' && req.method === 'GET') {
            const siswaStats = db
              .prepare(
                `SELECT COUNT(*) AS total,
                        SUM(CASE WHEN u.status = 'Aktif' THEN 1 ELSE 0 END) AS aktif,
                        SUM(CASE WHEN u.status = 'Nonaktif' THEN 1 ELSE 0 END) AS nonaktif
                 FROM siswas s JOIN users u ON u.id = s.user_id`
              )
              .get();
            const guruStats = db
              .prepare(
                `SELECT COUNT(*) AS total,
                        SUM(CASE WHEN u.status = 'Aktif' THEN 1 ELSE 0 END) AS aktif,
                        SUM(CASE WHEN u.status = 'Nonaktif' THEN 1 ELSE 0 END) AS nonaktif
                 FROM gurus g JOIN users u ON u.id = g.user_id`
              )
              .get();
            const kelasStats = db
              .prepare(
                `SELECT COUNT(*) AS total,
                        SUM(CASE WHEN status = 'Aktif' THEN 1 ELSE 0 END) AS aktif,
                        SUM(CASE WHEN status = 'Nonaktif' THEN 1 ELSE 0 END) AS nonaktif
                 FROM kelas`
              )
              .get();
            const jurusanStats = db
              .prepare(
                `SELECT COUNT(*) AS total,
                        SUM(CASE WHEN status = 'Aktif' THEN 1 ELSE 0 END) AS aktif
                 FROM jurusans`
              )
              .get();
            const mapelStats = db
              .prepare(
                `SELECT COUNT(*) AS total,
                        SUM(CASE WHEN status = 'Aktif' THEN 1 ELSE 0 END) AS aktif,
                        SUM(CASE WHEN kategori LIKE '%Kejuruan%' THEN 1 ELSE 0 END) AS kejuruan
                 FROM mata_pelajaran`
              )
              .get();
            const ujianTotal = db.prepare('SELECT COUNT(*) AS total FROM ujians').get().total;
            const kegiatanTotal = db.prepare('SELECT COUNT(*) AS total FROM kegiatans').get().total;
            const jadwalTotal = db.prepare('SELECT COUNT(*) AS total FROM jadwals').get().total;

            const recentJadwals = db.prepare('SELECT * FROM jadwals ORDER BY id DESC LIMIT 6').all();
            const recentKegiatans = db.prepare('SELECT * FROM kegiatans ORDER BY id DESC LIMIT 4').all();
            const recentUjians = db.prepare('SELECT * FROM ujians ORDER BY id DESC LIMIT 4').all();

            return sendJson(res, 200, {
              siswa: {
                total: Number(siswaStats.total || 0),
                aktif: Number(siswaStats.aktif || 0),
                nonaktif: Number(siswaStats.nonaktif || 0),
              },
              guru: {
                total: Number(guruStats.total || 0),
                aktif: Number(guruStats.aktif || 0),
                nonaktif: Number(guruStats.nonaktif || 0),
              },
              kelas: {
                total: Number(kelasStats.total || 0),
                aktif: Number(kelasStats.aktif || 0),
                nonaktif: Number(kelasStats.nonaktif || 0),
              },
              jurusan: {
                total: Number(jurusanStats.total || 0),
                aktif: Number(jurusanStats.aktif || 0),
              },
              mapel: {
                total: Number(mapelStats.total || 0),
                aktif: Number(mapelStats.aktif || 0),
                kejuruan: Number(mapelStats.kejuruan || 0),
                umum: Number(mapelStats.total || 0) - Number(mapelStats.kejuruan || 0),
              },
              ujian: { total: Number(ujianTotal || 0) },
              kegiatan: { total: Number(kegiatanTotal || 0) },
              jadwal: { total: Number(jadwalTotal || 0) },
              recentJadwals,
              recentKegiatans,
              recentUjians,
            });
          }

          // --- GURU CRUD ---
          if (pathname === '/api/admin/gurus' && req.method === 'GET') {
            const gurus = db
              .prepare(
                `SELECT g.id, g.user_id, u.full_name, g.nuptk, g.email, g.username,
                        g.mata_pelajaran, g.jabatan, g.beban_ajar, u.status,
                        u.last_login_at, u.created_at, u.updated_at
                 FROM gurus g
                 JOIN users u ON u.id = g.user_id
                 ORDER BY g.id DESC`
              )
              .all();
            const mapels = db.prepare('SELECT id, kode, nama FROM mata_pelajaran ORDER BY nama ASC').all();
            const aktifCount = gurus.filter((g) => g.status === 'Aktif').length;
            return sendJson(res, 200, {
              gurus,
              emailDomain: getConfiguredEmailDomain(),
              options: { mapels },
              stats: {
                total: gurus.length,
                aktif: aktifCount,
                nonaktif: gurus.length - aktifCount,
              },
            });
          }

          if (pathname === '/api/admin/gurus' && req.method === 'POST') {
            const body = await readJsonBody(req);
            const fullName = String(body.full_name || '').trim();
            const nuptk = normalizeDigitsOrText(body.nuptk);
            const password = typeof body.password === 'string' ? body.password : '';
            const status = body.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';
            const mataPelajaran = String(body.mata_pelajaran || 'Umum').trim() || 'Umum';
            const jabatan = String(body.jabatan || 'Guru Mata Pelajaran').trim() || 'Guru Mata Pelajaran';
            const bebanAjar = String(body.beban_ajar || '24 JP / Minggu').trim() || '24 JP / Minggu';

            const normEmail = normalizeAccountEmail(body.email, { allowEmpty: false });
            if (!fullName || !nuptk || normEmail.error) {
              return sendJson(res, 400, {
                error: !fullName || !nuptk ? 'Nama lengkap, NUPTK, dan surel resmi wajib diisi.' : normEmail.error,
              });
            }
            const email = normEmail.email;
            const pwdErr = validatePasswordStrength(password);
            if (pwdErr) {
              return sendJson(res, 400, { error: pwdErr });
            }

            const dupNuptk = db
              .prepare("SELECT id FROM gurus WHERE REPLACE(nuptk, ' ', '') = ?")
              .get(nuptk);
            if (dupNuptk) {
              return sendJson(res, 409, { error: 'NUPTK sudah terdaftar pada akun guru lain.' });
            }
            const dupEmail = db.prepare('SELECT id FROM gurus WHERE lower(email) = lower(?)').get(email);
            if (dupEmail) {
              return sendJson(res, 409, { error: 'Surel resmi sudah terdaftar pada akun guru lain.' });
            }

            const passwordHash = await hashPassword(password);
            const username = String(body.username || email.split('@')[0]).trim().replace(/^@+/, '') || email.split('@')[0];

            const createdId = withTransaction(db, () => {
              const userRow = db
                .prepare(
                  `INSERT INTO users (role, full_name, password_hash, status)
                   VALUES ('guru', ?, ?, ?)
                   RETURNING id`
                )
                .get(fullName, passwordHash, status);

              const guruRow = db
                .prepare(
                  `INSERT INTO gurus (user_id, nuptk, email, username, mata_pelajaran, jabatan, beban_ajar)
                   VALUES (?, ?, ?, ?, ?, ?, ?)
                   RETURNING id`
                )
                .get(userRow.id, nuptk, email, username, mataPelajaran, jabatan, bebanAjar);

              return guruRow.id;
            });

            return sendJson(res, 201, { guru: getGuruRow(db, createdId) });
          }

          const guruMatch = pathname.match(/^\/api\/admin\/gurus\/(\d+)$/);
          if (guruMatch) {
            const guruId = Number(guruMatch[1]);
            const existing = getGuruRow(db, guruId);
            if (!existing) {
              return sendJson(res, 404, { error: 'Data guru tidak ditemukan.' });
            }

            if (req.method === 'PUT') {
              const body = await readJsonBody(req);
              const fullName = String(body.full_name || '').trim();
              const nuptk = normalizeDigitsOrText(body.nuptk);
              const status = body.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';
              const mataPelajaran = String(body.mata_pelajaran || existing.mata_pelajaran).trim();
              const jabatan = String(body.jabatan || existing.jabatan).trim();
              const bebanAjar = String(body.beban_ajar || existing.beban_ajar).trim();
              const newPassword = typeof body.password === 'string' ? body.password : '';

              const normEmail = normalizeAccountEmail(body.email, { allowEmpty: false });
              if (!fullName || !nuptk || normEmail.error) {
                return sendJson(res, 400, {
                  error: !fullName || !nuptk ? 'Nama lengkap, NUPTK, dan surel resmi wajib diisi.' : normEmail.error,
                });
              }
              const email = normEmail.email;
              const username =
                body.username != null
                  ? String(body.username).trim().replace(/^@+/, '') || email.split('@')[0]
                  : email.split('@')[0];

              let passwordHash = null;
              if (newPassword.length > 0) {
                const pwdErr = validatePasswordStrength(newPassword);
                if (pwdErr) {
                  return sendJson(res, 400, { error: pwdErr });
                }
                passwordHash = await hashPassword(newPassword);
              }

              const dupNuptk = db
                .prepare("SELECT id FROM gurus WHERE REPLACE(nuptk, ' ', '') = ? AND id != ?")
                .get(nuptk, guruId);
              if (dupNuptk) {
                return sendJson(res, 409, { error: 'NUPTK sudah digunakan akun guru lain.' });
              }
              const dupEmail = db
                .prepare('SELECT id FROM gurus WHERE lower(email) = lower(?) AND id != ?')
                .get(email, guruId);
              if (dupEmail) {
                return sendJson(res, 409, { error: 'Surel resmi sudah digunakan akun guru lain.' });
              }

              withTransaction(db, () => {
                if (passwordHash) {
                  db.prepare(
                    `UPDATE users
                     SET full_name = ?, status = ?, password_hash = ?,
                         password_updated_at = datetime('now'), updated_at = datetime('now')
                     WHERE id = ?`
                  ).run(fullName, status, passwordHash, existing.user_id);
                } else {
                  db.prepare(
                    `UPDATE users
                     SET full_name = ?, status = ?, updated_at = datetime('now')
                     WHERE id = ?`
                  ).run(fullName, status, existing.user_id);
                }

                db.prepare(
                  `UPDATE gurus
                   SET nuptk = ?, email = ?, username = ?, mata_pelajaran = ?, jabatan = ?, beban_ajar = ?
                   WHERE id = ?`
                ).run(nuptk, email, username, mataPelajaran, jabatan, bebanAjar, guruId);

                db.prepare('UPDATE kelas SET wali_nama = ? WHERE wali_guru_id = ?').run(fullName, guruId);
                db.prepare('UPDATE mata_pelajaran SET guru_nama = ? WHERE guru_id = ?').run(fullName, guruId);
                db.prepare('UPDATE jadwals SET guru_nama = ? WHERE guru_id = ?').run(fullName, guruId);

                if (status !== 'Aktif') {
                  deleteUserSessions(db, existing.user_id);
                }
              });

              return sendJson(res, 200, { guru: getGuruRow(db, guruId) });
            }

            if (req.method === 'DELETE') {
              withTransaction(db, () => {
                db.prepare("UPDATE kelas SET wali_guru_id = NULL, wali_nama = '' WHERE wali_guru_id = ?").run(guruId);
                db.prepare("UPDATE mata_pelajaran SET guru_id = NULL, guru_nama = '' WHERE guru_id = ?").run(guruId);
                db.prepare("UPDATE jadwals SET guru_id = NULL, guru_nama = '' WHERE guru_id = ?").run(guruId);
                db.prepare('UPDATE ujians SET guru_id = NULL WHERE guru_id = ?').run(guruId);
                db.prepare('UPDATE tugas SET guru_id = NULL WHERE guru_id = ?').run(guruId);
                db.prepare('DELETE FROM users WHERE id = ?').run(existing.user_id);
              });
              return sendJson(res, 200, { ok: true });
            }
          }

          // --- SISWA CRUD ---
          if (pathname === '/api/admin/siswas' && req.method === 'GET') {
            const siswas = db
              .prepare(
                `SELECT s.id, s.user_id, u.full_name, s.nisn, s.nis, s.kelas, s.jurusan,
                        s.email, s.username, s.phone, u.status,
                        u.last_login_at, u.created_at, u.updated_at
                 FROM siswas s
                 JOIN users u ON u.id = s.user_id
                 ORDER BY s.id DESC`
              )
              .all();
            const kelasOpts = db.prepare('SELECT id, nama, tingkat, jurusan_nama, jurusan_kode FROM kelas ORDER BY nama ASC').all();
            const jurusanOpts = db.prepare('SELECT id, kode, nama FROM jurusans ORDER BY nama ASC').all();
            const aktifCount = siswas.filter((s) => s.status === 'Aktif').length;
            return sendJson(res, 200, {
              siswas,
              emailDomain: getConfiguredEmailDomain(),
              options: { kelas: kelasOpts, jurusans: jurusanOpts },
              stats: {
                total: siswas.length,
                aktif: aktifCount,
                nonaktif: siswas.length - aktifCount,
              },
            });
          }

          if (pathname === '/api/admin/siswas' && req.method === 'POST') {
            const body = await readJsonBody(req);
            const fullName = String(body.full_name || '').trim();
            const nisn = normalizeDigitsOrText(body.nisn);
            const nis = normalizeDigitsOrText(body.nis);
            const kelas = String(body.kelas || '').trim();
            const jurusan = String(body.jurusan || '').trim();
            const rawEmail = String(body.email || '').trim();
            const phone = String(body.phone || '').trim();
            const password = typeof body.password === 'string' ? body.password : '';
            const status = body.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';

            if (!fullName || !nisn || !nis || !kelas || !jurusan) {
              return sendJson(res, 400, {
                error: 'Nama lengkap, NISN, Nomor Induk Siswa, kelas, dan jurusan wajib diisi.',
              });
            }

            let finalEmail = null;
            if (rawEmail) {
              const normEmail = normalizeAccountEmail(rawEmail, { allowEmpty: true });
              if (normEmail.error) {
                return sendJson(res, 400, { error: normEmail.error });
              }
              finalEmail = normEmail.email;
            }

            const pwdErr = validatePasswordStrength(password);
            if (pwdErr) {
              return sendJson(res, 400, { error: pwdErr });
            }

            const dupNisn = db.prepare("SELECT id FROM siswas WHERE REPLACE(nisn, ' ', '') = ?").get(nisn);
            if (dupNisn) {
              return sendJson(res, 409, { error: 'NISN sudah terdaftar pada akun siswa lain.' });
            }
            const dupNis = db.prepare("SELECT id FROM siswas WHERE REPLACE(nis, ' ', '') = ?").get(nis);
            if (dupNis) {
              return sendJson(res, 409, { error: 'Nomor Induk Siswa sudah terdaftar pada akun siswa lain.' });
            }

            const passwordHash = await hashPassword(password);
            const username = nis;

            const createdId = withTransaction(db, () => {
              const userRow = db
                .prepare(
                  `INSERT INTO users (role, full_name, password_hash, status)
                   VALUES ('siswa', ?, ?, ?)
                   RETURNING id`
                )
                .get(fullName, passwordHash, status);

              const siswaRow = db
                .prepare(
                  `INSERT INTO siswas (user_id, nisn, nis, kelas, jurusan, email, username, phone)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                   RETURNING id`
                )
                .get(userRow.id, nisn, nis, kelas, jurusan, finalEmail, username, phone);

              return siswaRow.id;
            });

            return sendJson(res, 201, { siswa: getSiswaRow(db, createdId) });
          }

          const siswaMatch = pathname.match(/^\/api\/admin\/siswas\/(\d+)$/);
          if (siswaMatch) {
            const siswaId = Number(siswaMatch[1]);
            const existing = getSiswaRow(db, siswaId);
            if (!existing) {
              return sendJson(res, 404, { error: 'Data siswa tidak ditemukan.' });
            }

            if (req.method === 'PUT') {
              const body = await readJsonBody(req);
              const fullName = String(body.full_name || '').trim();
              const nisn = normalizeDigitsOrText(body.nisn);
              const nis = normalizeDigitsOrText(body.nis);
              const kelas = String(body.kelas || '').trim();
              const jurusan = String(body.jurusan || '').trim();
              const rawEmail = body.email !== undefined ? String(body.email || '').trim() : existing.email || '';
              const phone = body.phone != null ? String(body.phone).trim() : existing.phone;
              const status = body.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';
              const newPassword = typeof body.password === 'string' ? body.password : '';

              if (!fullName || !nisn || !nis || !kelas || !jurusan) {
                return sendJson(res, 400, {
                  error: 'Nama lengkap, NISN, Nomor Induk Siswa, kelas, dan jurusan wajib diisi.',
                });
              }

              let finalEmail = null;
              if (rawEmail) {
                const normEmail = normalizeAccountEmail(rawEmail, { allowEmpty: true });
                if (normEmail.error) {
                  return sendJson(res, 400, { error: normEmail.error });
                }
                finalEmail = normEmail.email;
              }

              let passwordHash = null;
              if (newPassword.length > 0) {
                const pwdErr = validatePasswordStrength(newPassword);
                if (pwdErr) {
                  return sendJson(res, 400, { error: pwdErr });
                }
                passwordHash = await hashPassword(newPassword);
              }

              const dupNisn = db
                .prepare("SELECT id FROM siswas WHERE REPLACE(nisn, ' ', '') = ? AND id != ?")
                .get(nisn, siswaId);
              if (dupNisn) {
                return sendJson(res, 409, { error: 'NISN sudah digunakan akun siswa lain.' });
              }
              const dupNis = db
                .prepare("SELECT id FROM siswas WHERE REPLACE(nis, ' ', '') = ? AND id != ?")
                .get(nis, siswaId);
              if (dupNis) {
                return sendJson(res, 409, { error: 'Nomor Induk Siswa sudah digunakan akun siswa lain.' });
              }

              withTransaction(db, () => {
                if (passwordHash) {
                  db.prepare(
                    `UPDATE users
                     SET full_name = ?, status = ?, password_hash = ?,
                         password_updated_at = datetime('now'), updated_at = datetime('now')
                     WHERE id = ?`
                  ).run(fullName, status, passwordHash, existing.user_id);
                } else {
                  db.prepare(
                    `UPDATE users
                     SET full_name = ?, status = ?, updated_at = datetime('now')
                     WHERE id = ?`
                  ).run(fullName, status, existing.user_id);
                }

                db.prepare(
                  `UPDATE siswas
                   SET nisn = ?, nis = ?, kelas = ?, jurusan = ?, email = ?, phone = ?
                   WHERE id = ?`
                ).run(nisn, nis, kelas, jurusan, finalEmail, phone, siswaId);

                if (status !== 'Aktif') {
                  deleteUserSessions(db, existing.user_id);
                }
              });

              return sendJson(res, 200, { siswa: getSiswaRow(db, siswaId) });
            }

            if (req.method === 'DELETE') {
              db.prepare('DELETE FROM users WHERE id = ?').run(existing.user_id);
              return sendJson(res, 200, { ok: true });
            }
          }
        }

        const handled = await handleAcademicApi(req, res, pathname, currentUser, db, { sendJson, readJsonBody });
        if (handled !== null && handled !== undefined) {
          return handled;
        }

        return sendJson(res, 404, { error: 'Endpoint API tidak ditemukan.' });
      }

      // ---------------------- STATIC & PROTECTED HTML ROUTES ----------------------
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Method Not Allowed');
        return;
      }

      // Handle logout query on login page
      if ((pathname === '/' || pathname === '/index.html') && reqUrl.searchParams.get('logout') === '1') {
        if (rawToken) {
          deleteSessionByToken(db, rawToken);
        }
        const indexPath = path.join(ROOT_DIR, 'index.html');
        return serveStaticFile(res, indexPath, {
          noStore: true,
          extraHeaders: rawToken ? { 'Set-Cookie': clearSessionCookie(cookieOptions) } : {},
        });
      }

      // If visiting login page while already logged in, redirect to user's dashboard
      if ((pathname === '/' || pathname === '/index.html') && authContext) {
        return redirect(res, `/pages/${authContext.user.role}/dashboard.html`);
      }

      // Role-protected dashboard & subpages
      const protectedMatch = pathname.match(/^\/pages\/(admin|guru|siswa)\//);
      if (protectedMatch) {
        const requiredRole = protectedMatch[1];
        if (!authContext) {
          const headers = rawToken ? { 'Set-Cookie': clearSessionCookie(cookieOptions) } : {};
          return redirect(res, '/index.html?auth=required', headers);
        }
        if (authContext.user.role !== requiredRole) {
          return redirect(res, `/pages/${authContext.user.role}/dashboard.html?denied=1`);
        }
      }

      const cleanPath = pathname === '/' ? '/index.html' : pathname;
      if (!isAllowedStaticPath(cleanPath)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('404 Not Found');
        return;
      }

      const resolvedPath = path.resolve(ROOT_DIR, '.' + cleanPath);
      if (!resolvedPath.startsWith(ROOT_DIR)) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('403 Forbidden');
        return;
      }

      const isProtectedHtml = Boolean(protectedMatch);
      serveStaticFile(res, resolvedPath, { noStore: isProtectedHtml });
    } catch (err) {
      const status = err.statusCode || 500;
      if (req.url && req.url.startsWith('/api/')) {
        return sendJson(res, status, { error: err.message || 'Terjadi kesalahan pada server.' });
      }
      res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(err.message || 'Internal Server Error');
    }
  });

  server.on('close', () => {
    clearInterval(cleanupTimer);
    if (ownsDb) {
      try {
        db.close();
      } catch (_) {
        // ignore close error
      }
    }
  });

  server.db = db;
  return server;
}

async function startServer() {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '0.0.0.0';
  const db = createDatabase();

  // Initialize first Admin once if none exists (idempotent)
  const seedResult = await seedInitialAdmin(db);
  if (seedResult.created) {
    console.log(`[init] Akun Admin pertama diinisialisasi (username: ${seedResult.admin.username}, NIP: ${seedResult.admin.nip}).`);
  }

  const server = createAppServer({ db });
  server.on('close', () => {
    try {
      db.close();
    } catch (_) {}
  });

  server.listen(port, host, () => {
    console.log(`SchoolPlanner server berjalan di http://${host}:${port}`);
  });
  return server;
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Gagal menjalankan server:', err);
    process.exit(1);
  });
}

module.exports = {
  createAppServer,
  startServer,
};
