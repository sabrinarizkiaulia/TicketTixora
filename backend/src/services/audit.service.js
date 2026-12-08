
const pool = require('../config/database');

/**
 * Mencatat aktivitas Admin.
 *
 * Jika connection diberikan, audit log menggunakan
 * koneksi transaksi yang sama.
 *
 * Jika tidak diberikan, menggunakan pool biasa.
 */
async function recordAuditLog({
  admin_id,
  action,
  target_type,
  target_id = null,
  details = null,
  ip_address = null,
  connection = null
}) {
  const db = connection || pool;

  try {
    await db.query(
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
    // Jika memakai transaksi, kegagalan audit harus
    // diteruskan agar transaksi utama dapat di-rollback.
    if (connection) {
      throw error;
    }

    // Proses audit non-transaksional tetap best-effort.
    console.warn(
      'Audit log write skipped or failed:',
      error.message
    );
  }
}

module.exports = {
  recordAuditLog
};
