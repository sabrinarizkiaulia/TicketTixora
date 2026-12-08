
const pool = require('../config/database');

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
    if (connection) {
      throw error;
    }

    console.warn(
      'Audit log write skipped or failed:',
      error.message
    );
  }
}

module.exports = {
  recordAuditLog
};
