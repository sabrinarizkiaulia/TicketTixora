const db = require("../config/database"); // sesuaikan dengan koneksi kamu

// ==============================
// GET semua pengajuan EO
// ==============================
exports.getAllApplications = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        a.id,
        a.organization_name,
        a.organization_type,
        a.address,
        a.phone,
        a.status,
        a.admin_notes,
        a.created_at,
        u.name  AS applicant_name,
        u.email AS applicant_email
      FROM eo_applications a
      LEFT JOIN users u ON u.id = a.user_id
      ORDER BY a.created_at DESC
    `);

    // Ambil experiences & documents per pengajuan (kalau ada tabelnya)
    const applications = await Promise.all(
      rows.map(async (app) => {
        const [experiences] = await db.query(
          "SELECT * FROM eo_application_experiences WHERE application_id = ?",
          [app.id]
        );
        const [documents] = await db.query(
          "SELECT * FROM eo_application_documents WHERE application_id = ?",
          [app.id]
        );
        return { ...app, experiences, documents };
      })
    );

    return res.status(200).json({
      success: true,
      data: applications,
    });
  } catch (err) {
    console.error("getAllApplications error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal mengambil data pengajuan EO.",
    });
  }
};

// ==============================
// GET detail 1 pengajuan
// ==============================
exports.getApplicationById = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await db.query(
      `SELECT a.*, u.name AS applicant_name, u.email AS applicant_email
       FROM eo_applications a
       LEFT JOIN users u ON u.id = a.user_id
       WHERE a.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Pengajuan tidak ditemukan.",
      });
    }

    const app = rows[0];
    const [experiences] = await db.query(
      "SELECT * FROM eo_application_experiences WHERE application_id = ?",
      [id]
    );
    const [documents] = await db.query(
      "SELECT * FROM eo_application_documents WHERE application_id = ?",
      [id]
    );

    return res.status(200).json({
      success: true,
      data: { ...app, experiences, documents },
    });
  } catch (err) {
    console.error("getApplicationById error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal mengambil detail pengajuan.",
    });
  }
};

// ==============================
// PATCH review (approve / reject)
// ==============================
exports.reviewApplication = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, admin_notes } = req.body;

    // Validasi status
    const allowed = ["APPROVED", "REJECTED"];
    if (!allowed.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status harus APPROVED atau REJECTED.",
      });
    }

    // Validasi catatan saat reject
    if (status === "REJECTED" && (!admin_notes || !admin_notes.trim())) {
      return res.status(400).json({
        success: false,
        message: "Catatan penolakan wajib diisi.",
      });
    }

    // Cek pengajuan ada
    const [rows] = await db.query(
      "SELECT id, status FROM eo_applications WHERE id = ?",
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Pengajuan tidak ditemukan.",
      });
    }

    // Validasi transisi status
    const reviewable = ["PENDING", "UNDER_REVIEW", "NEED_REVISION"];
    if (!reviewable.includes(rows[0].status)) {
      return res.status(400).json({
        success: false,
        message: "Pengajuan ini sudah diproses dan tidak bisa direview ulang.",
      });
    }

    // Update
    await db.query(
      "UPDATE eo_applications SET status = ?, admin_notes = ?, updated_at = NOW() WHERE id = ?",
      [status, admin_notes || null, id]
    );

    // Opsional: kalau APPROVED, ubah role user jadi EO
    if (status === "APPROVED") {
      await db.query(
        `UPDATE users u
         JOIN eo_applications a ON a.user_id = u.id
         SET u.role = 'EO'
         WHERE a.id = ?`,
        [id]
      );
    }

    return res.status(200).json({
      success: true,
      message:
        status === "APPROVED"
          ? "Pengajuan EO berhasil disetujui."
          : "Pengajuan EO berhasil ditolak.",
    });
  } catch (err) {
    console.error("reviewApplication error:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal memproses pengajuan EO.",
    });
  }
};