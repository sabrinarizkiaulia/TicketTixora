const pool = require('../config/database');
const { recordAuditLog } = require('../services/audit.service');

exports.getDashboard = async (req, res) => {
  try {
    const [[users]] = await pool.query(
      `SELECT
        COUNT(*) AS total_users,
        SUM(role = 'USER') AS total_customers,
        SUM(role = 'EO') AS total_eo,
        SUM(role = 'ADMIN') AS total_admin
       FROM users`
    );

    const [[concerts]] = await pool.query(
      `SELECT
        COUNT(*) AS total_concerts,
        SUM(status = 'PUBLISHED') AS published_concerts,
        SUM(status = 'DRAFT') AS draft_concerts,
        SUM(status = 'CANCELLED') AS cancelled_concerts
       FROM concerts`
    );

    const [[orders]] = await pool.query(
      `SELECT
        COUNT(*) AS total_orders,
        SUM(status = 'PENDING') AS pending_orders,
        SUM(status = 'PAID') AS paid_orders,
        SUM(status = 'EXPIRED') AS expired_orders,
        SUM(status = 'CANCELLED') AS cancelled_orders
       FROM ticket_orders`
    );

    const [[revenue]] = await pool.query(
      `SELECT COALESCE(SUM(total_amount), 0) AS total_revenue
       FROM ticket_orders
       WHERE status = 'PAID'`
    );

    const [[applications]] = await pool.query(
      `SELECT
        COUNT(*) AS total_applications,
        SUM(status = 'PENDING') AS pending_applications,
        SUM(status = 'UNDER_REVIEW') AS reviewing_applications,
        SUM(status = 'APPROVED') AS approved_applications,
        SUM(status = 'REJECTED') AS rejected_applications
       FROM eo_applications`
    );

    const [latestOrders] = await pool.query(
      `SELECT
        o.id,
        o.booking_code,
        o.total_amount,
        o.status,
        o.created_at,
        u.name AS customer_name,
        c.title AS concert_title
       FROM ticket_orders o
       JOIN users u ON u.id = o.user_id
       JOIN concerts c ON c.id = o.concert_id
       ORDER BY o.created_at DESC
       LIMIT 5`
    );

    const [recentConcerts] = await pool.query(
      `SELECT
        id,
        title,
        artist,
        genre,
        location,
        venue,
        event_date,
        event_time,
        price,
        status,
        created_at
       FROM concerts
       ORDER BY created_at DESC
       LIMIT 8`
    );

    // Format statistics yang diharapkan oleh frontend AdminDashboardPage
    const statistics = {
      totalUsers: Number(users?.total_users || 0),
      totalEO: Number(users?.total_eo || 0),
      totalAdmin: Number(users?.total_admin || 0),
      totalConcerts: Number(concerts?.total_concerts || 0),
      publishedConcerts: Number(concerts?.published_concerts || 0),
      draftConcerts: Number(concerts?.draft_concerts || 0),
      cancelledConcerts: Number(concerts?.cancelled_concerts || 0),
      pendingEO: Number(applications?.pending_applications || 0),
      totalOrders: Number(orders?.total_orders || 0),
      paidOrders: Number(orders?.paid_orders || 0),
      totalRevenue: Number(revenue?.total_revenue || 0)
    };

    res.json({
      success: true,
      statistics,
      recentConcerts,
      data: {
        statistics,
        recentConcerts,
        users,
        concerts,
        orders,
        revenue,
        applications,
        latest_orders: latestOrders
      }
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);

    res.status(500).json({
      success: false,
      message: 'Gagal mengambil dashboard admin'
    });
  }
};

exports.getUsers = async (req, res) => {
  try {
    const { search, role, page = 1, limit = 50 } = req.query;

    const currentPage = Math.max(1, Number(page));
    const perPage = Math.min(100, Math.max(1, Number(limit)));
    const offset = (currentPage - 1) * perPage;

    let where = 'WHERE 1 = 1';
    const params = [];

    if (search) {
      where += ' AND (name LIKE ? OR email LIKE ? OR id = ?)';
      params.push(`%${search}%`, `%${search}%`, search);
    }

    if (role && role !== 'SEMUA') {
      where += ' AND role = ?';
      params.push(role);
    }

    const [count] = await pool.query(
      `SELECT COUNT(*) AS total FROM users ${where}`,
      params
    );

    const [users] = await pool.query(
      `SELECT id, name, email, role, is_active, created_at
       FROM users
       ${where}
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, perPage, offset]
    );

    res.json({
      success: true,
      pagination: {
        total: count[0].total,
        page: currentPage,
        limit: perPage,
        totalPages: Math.ceil(count[0].total / perPage)
      },
      data: users,
      users: users
    });
  } catch (error) {
    console.error('Get users error:', error);

    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data pengguna'
    });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const [users] = await pool.query(
      `SELECT id, name, email, role, is_active, created_at
       FROM users
       WHERE id = ?`,
      [req.params.id]
    );

    if (!users.length) {
      return res.status(404).json({
        success: false,
        message: 'Pengguna tidak ditemukan'
      });
    }

    res.json({
      success: true,
      data: users[0]
    });
  } catch (error) {
    console.error('Get user error:', error);

    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data pengguna'
    });
  }
};

exports.updateUserStatus = async (req, res) => {
  try {
    const { is_active, role } = req.body;

    if (Number(req.params.id) === Number(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: 'Tidak dapat mengubah status akun sendiri'
      });
    }

    const [users] = await pool.query(
      'SELECT id, role, is_active FROM users WHERE id = ?',
      [req.params.id]
    );

    if (!users.length) {
      return res.status(404).json({
        success: false,
        message: 'Pengguna tidak ditemukan'
      });
    }

    const updates = [];
    const values = [];

    if (is_active !== undefined) {
      updates.push('is_active = ?');
      values.push(is_active ? 1 : 0);
    }

    if (role && ['USER', 'EO', 'ADMIN'].includes(String(role).toUpperCase())) {
      updates.push('role = ?');
      values.push(String(role).toUpperCase());
    }

    if (!updates.length) {
      return res.status(400).json({
        success: false,
        message: 'Tidak ada data perubahan yang dikirim'
      });
    }

    values.push(req.params.id);

    await pool.query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    // Catat audit log
    await recordAuditLog({
      admin_id: req.user.id,
      action: 'UPDATE_USER',
      target_type: 'USER',
      target_id: req.params.id,
      details: { updates: req.body }
    });

    res.json({
      success: true,
      message: 'Status/role akun pengguna berhasil diperbarui'
    });
  } catch (error) {
    console.error('Update user status error:', error);

    res.status(500).json({
      success: false,
      message: 'Gagal memperbarui status akun'
    });
  }
};

exports.getEOApplications = async (req, res) => {
  try {
    const { status, search } = req.query;

    let sql = `
      SELECT
        ea.*,
        u.name AS applicant_name,
        u.name AS account_name,
        u.email AS applicant_email,
        u.email AS account_email,
        u.role AS account_role,
        reviewer.name AS reviewer_name,
        (SELECT COUNT(*) FROM eo_application_experiences WHERE application_id = ea.id) AS total_experiences,
        (SELECT COUNT(*) FROM eo_application_documents WHERE application_id = ea.id) AS total_documents
      FROM eo_applications ea
      JOIN users u ON u.id = ea.user_id
      LEFT JOIN users reviewer ON reviewer.id = ea.reviewed_by
      WHERE 1 = 1
    `;

    const params = [];

    if (status && status !== 'SEMUA') {
      sql += ' AND ea.status = ?';
      params.push(status);
    }

    if (search) {
      sql += ` AND (
        ea.organization_name LIKE ?
        OR u.name LIKE ?
        OR u.email LIKE ?
        OR ea.id = ?
      )`;

      params.push(
        `%${search}%`,
        `%${search}%`,
        `%${search}%`,
        search
      );
    }

    sql += ' ORDER BY ea.created_at DESC';

    const [applications] = await pool.query(sql, params);

    res.json({
      success: true,
      total: applications.length,
      data: applications
    });
  } catch (error) {
    console.error('Get EO applications error:', error);

    res.status(500).json({
      success: false,
      message: 'Gagal mengambil pengajuan EO'
    });
  }
};

exports.getEOApplicationDetail = async (req, res) => {
  try {
    const [applications] = await pool.query(
      `SELECT
        ea.*,
        u.name AS applicant_name,
        u.name AS account_name,
        u.email AS applicant_email,
        u.email AS account_email,
        u.role AS account_role,
        reviewer.name AS reviewer_name
       FROM eo_applications ea
       JOIN users u ON u.id = ea.user_id
       LEFT JOIN users reviewer ON reviewer.id = ea.reviewed_by
       WHERE ea.id = ?`,
      [req.params.id]
    );

    if (!applications.length) {
      return res.status(404).json({
        success: false,
        message: 'Pengajuan EO tidak ditemukan'
      });
    }

    const [experiences] = await pool.query(
      `SELECT *
       FROM eo_application_experiences
       WHERE application_id = ?`,
      [req.params.id]
    );

    const [documents] = await pool.query(
      `SELECT
        id,
        application_id,
        document_type,
        original_name,
        file_path,
        file_path AS file_url,
        file_path AS url,
        created_at
       FROM eo_application_documents
       WHERE application_id = ?`,
      [req.params.id]
    );

    res.json({
      success: true,
      data: {
        ...applications[0],
        experiences,
        documents
      }
    });
  } catch (error) {
    console.error('EO application detail error:', error);

    res.status(500).json({
      success: false,
      message: 'Gagal mengambil detail pengajuan'
    });
  }
};

exports.reviewEOApplication = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    // Menerima parameter status ATAU action dari frontend
    const rawAction = req.body.status || req.body.action;
    const adminNotes = req.body.admin_notes || req.body.adminNotes || req.body.notes;

    if (!rawAction) {
      return res.status(400).json({
        success: false,
        message: 'Keputusan status/action pemeriksaan wajib diisi'
      });
    }

    // Normalisasi action
    let finalStatus = String(rawAction).toUpperCase().trim();
    if (finalStatus === 'APPROVE') finalStatus = 'APPROVED';
    if (finalStatus === 'REJECT') finalStatus = 'REJECTED';
    if (finalStatus === 'REVISION') finalStatus = 'NEED_REVISION';
    if (finalStatus === 'REVIEW') finalStatus = 'UNDER_REVIEW';

    const allowedStatuses = [
      'UNDER_REVIEW',
      'NEED_REVISION',
      'APPROVED',
      'REJECTED'
    ];

    if (!allowedStatuses.includes(finalStatus)) {
      return res.status(400).json({
        success: false,
        message: `Status/action tidak valid. Pilih antara: ${allowedStatuses.join(', ')}`
      });
    }

    await connection.beginTransaction();

    const [applications] = await connection.query(
      `SELECT *
       FROM eo_applications
       WHERE id = ?
       FOR UPDATE`,
      [req.params.id]
    );

    if (!applications.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: 'Pengajuan EO tidak ditemukan'
      });
    }

    const application = applications[0];

    // Jika sudah disetujui atau ditolak, pastikan tidak tertimpa tanpa sengaja kecuali revisi
    if (['APPROVED', 'REJECTED'].includes(application.status) && application.status === finalStatus) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: `Pengajuan ini sudah memiliki status ${application.status}`
      });
    }

    await connection.query(
      `UPDATE eo_applications
       SET status = ?,
           admin_notes = ?,
           reviewed_by = ?,
           reviewed_at = NOW()
       WHERE id = ?`,
      [
        finalStatus,
        adminNotes || null,
        req.user.id,
        req.params.id
      ]
    );

    // Jika disetujui, ubah role user menjadi EO
    if (finalStatus === 'APPROVED') {
      await connection.query(
        `UPDATE users
         SET role = 'EO'
         WHERE id = ?`,
        [application.user_id]
      );
    } else if (finalStatus === 'REJECTED' && application.status === 'APPROVED') {
      // Jika sebelumnya disetujui dan kini ditolak / dicabut, kembalikan ke USER
      await connection.query(
        `UPDATE users
         SET role = 'USER'
         WHERE id = ?`,
        [application.user_id]
      );
    }

    // Catat ke audit log
    await recordAuditLog({
      admin_id: req.user.id,
      action: `REVIEW_EO_${finalStatus}`,
      target_type: 'EO_APPLICATION',
      target_id: req.params.id,
      details: {
        applicant_user_id: application.user_id,
        new_status: finalStatus,
        notes: adminNotes
      }
    });

    await connection.commit();

    res.json({
      success: true,
      message: `Pengajuan EO berhasil diproses menjadi ${finalStatus}`
    });
  } catch (error) {
    await connection.rollback();

    console.error('Review EO error:', error);

    res.status(500).json({
      success: false,
      message: 'Gagal memproses pengajuan EO'
    });
  } finally {
    connection.release();
  }
};

exports.getAllOrders = async (req, res) => {
  try {
    const { status, search } = req.query;

    let sql = `
      SELECT
        o.*,
        u.name AS customer_name,
        u.email AS customer_email,
        c.title AS concert_title
      FROM ticket_orders o
      JOIN users u ON u.id = o.user_id
      JOIN concerts c ON c.id = o.concert_id
      WHERE 1 = 1
    `;

    const params = [];

    if (status && status !== 'SEMUA') {
      sql += ' AND o.status = ?';
      params.push(status);
    }

    if (search) {
      sql += ' AND (o.booking_code LIKE ? OR u.name LIKE ? OR c.title LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    sql += ' ORDER BY o.created_at DESC';

    const [orders] = await pool.query(sql, params);

    res.json({
      success: true,
      total: orders.length,
      orders,
      data: orders
    });
  } catch (error) {
    console.error('Admin orders error:', error);

    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data pesanan'
    });
  }
};

exports.getAuditLogs = async (req, res) => {
  try {
    let logs = [];
    try {
      const [result] = await pool.query(
        `SELECT
          l.*,
          u.name AS admin_name,
          u.email AS admin_email
         FROM admin_audit_logs l
         JOIN users u ON u.id = l.admin_id
         ORDER BY l.created_at DESC
         LIMIT 100`
      );
      logs = result;
    } catch (e) {
      logs = [];
    }

    res.json({
      success: true,
      total: logs.length,
      data: logs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil log aktivitas admin'
    });
  }
};
