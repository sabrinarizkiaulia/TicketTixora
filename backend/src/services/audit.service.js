const pool = require('../config/database');

/**
 * Catat aktivitas penting admin ke tabel admin_audit_logs
 * @param {Object} logData Informasi aktivitas
 */
async function recordAuditLog({
  admin_id,
  action,
  target_type,
  target_id = null,
  details = null,
  ip_address = null
}) {
  try {
    // Pastikan tabel admin_audit_logs ada
    await pool.query(
      `INSERT INTO admin_audit_logs (
        admin_id,
        action,
        target_type,
        target_id,
        details,
        ip_address
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        admin_id,
        action,
        target_type,
        target_id,
        details ? JSON.stringify(details) : null,
        ip_address
      ]
    );
  } catch (error) {
    // Logging kegagalan audit log tanpa menghentikan flow utama jika tabel belum dimigrasi
    console.warn('Audit log write skipped or failed:', error.message);
  }
}

module.exports = {
  recordAuditLog
};
