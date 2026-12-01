const { verifyPassword } = require('./src/auth');

const testPasswords = ['password', '12345678', '123456', 'school', 'guru123', 'password123', 'admin123', 'Budi2025', 'budi123', 'test123'];

const guruHash = '$2b$10$5YlUXQ0HrLgWlKIM3VUise conjunction
';

console.log('Testing passwords against guru hash...');
for (const pwd of testPasswords) {
  const valid = await verifyPassword(pwd, guruHash);
  console.log('  ' + pwd + ': ' + valid);
}