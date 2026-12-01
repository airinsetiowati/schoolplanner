const fs = require('fs');

let c = fs.readFileSync('server.js','utf8');

// Find and replace the target pattern
const target = '}\n\nif (pathname === \'/api/profile/password\' && req.method === \'PUT\') {';

const replacement = '}\n\n// --- PROFILE PHOTO UPLOAD ---\nif (pathname === \'/api/profile/photo\' && req.method === \'POST\') {\n  const body = await readJsonBody(req);\n  const photoData = body.photo != null ? String(body.photo).trim() : '';\n  if (!photoData) {\n    return sendJson(res, 400, { error: \\'Data foto tidak ditemukan.\\' });\n  }\n  const base64Regex = /^data:image\\/([a-z]+);base64,/i;\n  const match = photoData.match(base64Regex);\n  if (!match) {\n    return sendJson(res, 400, { error: \\'Format foto tidak valid. Harus berupa data base64 dengan prefix data:image/\\' });\n  }\n  const ext = match[1].toLowerCase();\n  const allowedExtensions = [\\'png\\', \\'jpg\\', \\'jpeg\\', \\'webp\\'];\n  if (!allowedExtensions.includes(ext)) {\n    return sendJson(res, 400, { error: \\'Format file tidak didukung. Gunakan PNG, JPG, JPEG, atau WEBP.\\' });\n  }\n  const base64Data = photoData.replace(base64Regex, \\'');\n  const buffer = Buffer.from(base64Data, \\'base64\\');\n  const maxSize = 2 * 1024 * 1024;\n  if (buffer.length > maxSize) {\n    return sendJson(res, 400, { error: \\'Ukuran file terlalu besar. Maksimal 2MB.\\' });\n  }\n  const timestamp = Date.now();\n  const safeFilename = \\`\${currentUser.id}-\${timestamp}.\\${ext}\\`;\n  const uploadDir = path.join(ROOT_DIR, \\'public\\', \\'uploads\\', \\'profiles\\');\n  try {\n    if (!fs.existsSync(uploadDir)) {\n      fs.mkdirSync(uploadDir, { recursive: true });\n    }\n  } catch (e) {\n    return sendJson(res, 500, { error: \\'Gagal membuat direktori unggah.\\' });\n  }\n  const filePath = path.join(uploadDir, safeFilename);\n  fs.writeFileSync(filePath, buffer);\n  const photoUrl = \\\`\${options.protocol || \\'http\\'://\\${req.headers.host}}/uploads/profiles/\${safeFilename}\\\`;\n  db.prepare(\\\"UPDATE users SET profile_photo = ? WHERE id = ?\\\").run(photoUrl, currentUser.id);\n  return sendJson(res, 200, {\n    success: true,\n    photoUrl: photoUrl,\n    message: \\'Foto profil berhasil diunggah.\\'\n  });\n}\n\nif (pathname === \\'/api/profile/password\\' && req.method === \\'PUT\\') {';

if (c.includes(target)) {
  c = c.replace(target, replacement);
  fs.writeFileSync('server.js', c);
  console.log('SUCCESS: Photo upload endpoint added');
} else {
  console.log('FAILED: Target string not found');
  // Try to find what's there
  const idx = c.indexOf('if (pathname === \\'/api/profile/password\\'');
  console.log('Found at:', idx);
  if (idx > -1) {
    console.log('Context:', c.substring(idx-20, idx+50));
  }
}