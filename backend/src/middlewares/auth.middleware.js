
const jwt = require('jsonwebtoken');
const pool = require('../config/database');

// ==========================================
// AUTHENTICATE
// Memeriksa token dan mengambil data user
// ==========================================
async function authenticate(req, res, next) {
  try {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Silakan login terlebih dahulu',
      });
    }

    const token = authorization.split(' ')[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    const [users] = await pool.query(
      `
      SELECT id, name, email, role, is_active
      FROM users
      WHERE id = ?
      LIMIT 1
      `,
      [decoded.id]
    );

    if (!users.length) {
      return res.status(401).json({
        success: false,
        message: 'Akun tidak ditemukan',
      });
    }

    const user = users[0];

    if (user.is_active === 0) {
      return res.status(403).json({
        success: false,
        message: 'Akun kamu sedang dinonaktifkan',
      });
    }

    req.user = user;

    next();
  } catch (error) {
    console.error('Authentication error:', error.message);

    return res.status(401).json({
      success: false,
      message: 'Token tidak valid atau sudah kedaluwarsa',
    });
  }
}

// ==========================================
// AUTHORIZE
// Memeriksa hak akses berdasarkan role
// ==========================================
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Kamu tidak memiliki hak akses',
      });
    }

    next();
  };
}

// ==========================================
// EXPORT
// ==========================================
module.exports = {
  authenticate,
  authorize,
};
