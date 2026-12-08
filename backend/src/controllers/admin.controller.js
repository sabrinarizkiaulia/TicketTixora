const pool = require('../config/database');
const { recordAuditLog } = require('../services/audit.service');

// =====================================================
// HELPER
// =====================================================

const toNumber = (value) => Number(value || 0);

const isValidId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0;
};

// =====================================================
// ADMIN DASHBOARD
// =====================================================

exports.getDashboard = async (req, res) => {
  try {
    const [[users]] = await pool.query(`
      SELECT
        COUNT(*) AS total_users,
        COALESCE(SUM(role = 'USER'), 0) AS total_customers,
        COALESCE(SUM(role = 'EO'), 0) AS total_eo,
        COALESCE(SUM(role = 'ADMIN'), 0) AS total_admin
      FROM users
    `);

    const [[concerts]] = await pool.query(`
      SELECT
        COUNT(*) AS total_concerts,
        COALESCE(SUM(status = 'PUBLISHED'), 0) AS published_concerts,
        COALESCE(SUM(status = 'DRAFT'), 0) AS draft_concerts,
        COALESCE(SUM(status = 'CANCELLED'), 0) AS cancelled_concerts
      FROM concerts
    `);

    const [[orders]] = await pool.query(`
      SELECT
        COUNT(*) AS total_orders,
        COALESCE(SUM(status = 'PENDING'), 0) AS pending_orders,
        COALESCE(SUM(status = 'PAID'), 0) AS paid_orders,
        COALESCE(SUM(status = 'EXPIRED'), 0) AS expired_orders,
        COALESCE(SUM(status = 'CANCELLED'), 0) AS cancelled_orders
      FROM ticket_orders
    `);

    // Sumber pendapatan resmi berasal dari order_revenues.
    const [[revenue]] = await pool.query(`
      SELECT
        COALESCE(SUM(gross_amount), 0) AS total_revenue,
        COALESCE(SUM(platform_fee_amount), 0) AS platform_revenue,
        COALESCE(SUM(eo_net_amount), 0) AS eo_revenue
      FROM order_revenues
    `);

    const [[applications]] = await pool.query(`
      SELECT
        COUNT(*) AS total_applications,
        COALESCE(SUM(status = 'PENDING'), 0) AS pending_applications,
        COALESCE(SUM(status = 'UNDER_REVIEW'), 0) AS reviewing_applications,
        COALESCE(SUM(status = 'NEED_REVISION'), 0) AS revision_applications,
        COALESCE(SUM(status = 'APPROVED'), 0) AS approved_applications,
        COALESCE(SUM(status = 'REJECTED'), 0) AS rejected_applications
      FROM eo_applications
    `);

    // Lima transaksi terbaru.
    const [latestOrders] = await pool.query(`
      SELECT
        o.id,
        o.booking_code,
        o.total_amount,
        o.status,
        o.created_at,
        u.name AS customer_name,
        c.title AS concert_title
      FROM ticket_orders o
      INNER JOIN users u ON u.id = o.user_id
      INNER JOIN concerts c ON c.id = o.concert_id
      ORDER BY o.created_at DESC
      LIMIT 5
    `);

    // Event terbaru untuk informasi dashboard.
    const [recentConcerts] = await pool.query(`
      SELECT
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
      LIMIT 8
    `);

    // Event yang benar-benar menunggu pemeriksaan Admin.
    const [pendingConcerts] = await pool.query(`
      SELECT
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
      WHERE status = 'PENDING_REVIEW'
      ORDER BY created_at DESC
      LIMIT 8
    `);

    const statistics = {
      totalUsers: toNumber(users.total_users),
      totalCustomers: toNumber(users.total_customers),
      totalEO: toNumber(users.total_eo),
      totalAdmin: toNumber(users.total_admin),

      totalConcerts: toNumber(concerts.total_concerts),
      publishedConcerts: toNumber(concerts.published_concerts),
      draftConcerts: toNumber(concerts.draft_concerts),
      cancelledConcerts: toNumber(concerts.cancelled_concerts),

      totalApplications: toNumber(applications.total_applications),
      pendingEO: toNumber(applications.pending_applications),
      reviewingEO: toNumber(applications.reviewing_applications),
      revisionEO: toNumber(applications.revision_applications),
      approvedEO: toNumber(applications.approved_applications),
      rejectedEO: toNumber(applications.rejected_applications),

      totalOrders: toNumber(orders.total_orders),
      pendingOrders: toNumber(orders.pending_orders),
      paidOrders: toNumber(orders.paid_orders),
      expiredOrders: toNumber(orders.expired_orders),
      cancelledOrders: toNumber(orders.cancelled_orders),

      // Total penjualan dan komisi Admin dipisahkan.
      totalRevenue: toNumber(revenue.total_revenue),
      platformRevenue: toNumber(revenue.platform_revenue),
      eoRevenue: toNumber(revenue.eo_revenue)
    };

    return res.json({
      success: true,
      statistics,
      recentOrders: latestOrders,
      recentConcerts,
      pendingConcerts,

      data: {
        statistics,
        recentOrders: latestOrders,
        recentConcerts,
        pendingConcerts,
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

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil dashboard admin'
    });
  }
};

// =====================================================
// MANAJEMEN PENGGUNA
// =====================================================

exports.getUsers = async (req, res) => {
  try {
    const { search, role, page = 1, limit = 50 } = req.query;

    const currentPage = Math.max(1, Number(page) || 1);
    const perPage = Math.min(100, Math.max(1, Number(limit) || 50));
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

    const [[count]] = await pool.query(
      `SELECT COUNT(*) AS total FROM users ${where}`,
      params
    );

    const [users] = await pool.query(
      `SELECT
        id,
        name,
        email,
        role,
        is_active,
        created_at
       FROM users
       ${where}
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, perPage, offset]
    );

    const total = toNumber(count.total);

    return res.json({
      success: true,
      pagination: {
        total,
        page: currentPage,
        limit: perPage,
        totalPages: Math.ceil(total / perPage)
      },
      data: users,
      users
    });
  } catch (error) {
    console.error('Get users error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data pengguna'
    });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const userId = Number(req.params.id);

    if (!isValidId(userId)) {
      return res.status(400).json({
        success: false,
        message: 'ID pengguna tidak valid'
      });
    }

    const [users] = await pool.query(
      `SELECT
        id,
        name,
        email,
        role,
        is_active,
        created_at
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [userId]
    );

    if (!users.length) {
      return res.status(404).json({
        success: false,
        message: 'Pengguna tidak ditemukan'
      });
    }

    return res.json({
      success: true,
      data: users[0]
    });
  } catch (error) {
    console.error('Get user error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data pengguna'
    });
  }
};

exports.updateUserStatus = async (req, res) => {
  try {
    const userId = Number(req.params.id);
    const { is_active, role } = req.body;

    if (!isValidId(userId)) {
      return res.status(400).json({
        success: false,
        message: 'ID pengguna tidak valid'
      });
    }

    if (userId === Number(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: 'Admin tidak dapat mengubah status akun sendiri'
      });
    }

    if (role !== undefined) {
      return res.status(400).json({
        success: false,
        message: 'Role EO hanya dapat diberikan melalui persetujuan pengajuan EO'
      });
    }

    if (is_active === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Status akun is_active wajib dikirim'
      });
    }

    const activeValue =
      is_active === true ||
      is_active === 1 ||
      is_active === '1' ||
      is_active === 'true'
        ? 1
        : is_active === false ||
          is_active === 0 ||
          is_active === '0' ||
          is_active === 'false'
          ? 0
          : null;

    if (activeValue === null) {
      return res.status(400).json({
        success: false,
        message: 'Nilai is_active harus berupa true, false, 1, atau 0'
      });
    }

    const [users] = await pool.query(
      `SELECT id, role, is_active
       FROM users
       WHERE id = ?`,
      [userId]
    );

    if (!users.length) {
      return res.status(404).json({
        success: false,
        message: 'Pengguna tidak ditemukan'
      });
    }

    await pool.query(
      `UPDATE users
       SET is_active = ?
       WHERE id = ?`,
      [activeValue, userId]
    );

    await recordAuditLog({
      admin_id: req.user.id,
      action: activeValue ? 'ACTIVATE_USER' : 'DEACTIVATE_USER',
      target_type: 'USER',
      target_id: userId,
      details: {
        previous_status: users[0].is_active,
        new_status: activeValue
      }
    });

    return res.json({
      success: true,
      message: activeValue
        ? 'Akun pengguna berhasil diaktifkan'
        : 'Akun pengguna berhasil dinonaktifkan',
      data: {
        id: userId,
        is_active: activeValue
      }
    });
  } catch (error) {
    console.error('Update user status error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui status akun'
    });
  }
};

// =====================================================
// PENGAJUAN EO
// =====================================================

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
        (
          SELECT COUNT(*)
          FROM eo_application_experiences
          WHERE application_id = ea.id
        ) AS total_experiences,
        (
          SELECT COUNT(*)
          FROM eo_application_documents
          WHERE application_id = ea.id
        ) AS total_documents
      FROM eo_applications ea
      INNER JOIN users u ON u.id = ea.user_id
      LEFT JOIN users reviewer ON reviewer.id = ea.reviewed_by
      WHERE 1 = 1
    `;

    const params = [];

    if (status && status !== 'SEMUA') {
      sql += ' AND ea.status = ?';
      params.push(status);
    }

    if (search) {
      sql += `
        AND (
          ea.organization_name LIKE ?
          OR u.name LIKE ?
          OR u.email LIKE ?
          OR ea.id = ?
        )
      `;

      params.push(
        `%${search}%`,
        `%${search}%`,
        `%${search}%`,
        search
      );
    }

    sql += ' ORDER BY ea.created_at DESC';

    const [applications] = await pool.query(sql, params);

    return res.json({
      success: true,
      total: applications.length,
      data: applications
    });
  } catch (error) {
    console.error('Get EO applications error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil pengajuan EO'
    });
  }
};

exports.getEOApplicationDetail = async (req, res) => {
  try {
    const applicationId = Number(req.params.id);

    if (!isValidId(applicationId)) {
      return res.status(400).json({
        success: false,
        message: 'ID pengajuan tidak valid'
      });
    }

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
       INNER JOIN users u ON u.id = ea.user_id
       LEFT JOIN users reviewer ON reviewer.id = ea.reviewed_by
       WHERE ea.id = ?
       LIMIT 1`,
      [applicationId]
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
       WHERE application_id = ?
       ORDER BY id ASC`,
      [applicationId]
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
       WHERE application_id = ?
       ORDER BY id ASC`,
      [applicationId]
    );

    return res.json({
      success: true,
      data: {
        ...applications[0],
        experiences,
        documents
      }
    });
  } catch (error) {
    console.error('EO application detail error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil detail pengajuan'
    });
  }
};

exports.reviewEOApplication = async (req, res) => {
  let connection;
  let transactionStarted = false;

  try {
    const applicationId = Number(req.params.id);

    const rawAction = req.body.status || req.body.action;
    const adminNotes =
      req.body.admin_notes ||
      req.body.adminNotes ||
      req.body.notes ||
      null;

    if (!isValidId(applicationId)) {
      return res.status(400).json({
        success: false,
        message: 'ID pengajuan tidak valid'
      });
    }

    if (!rawAction) {
      return res.status(400).json({
        success: false,
        message: 'Keputusan pemeriksaan wajib diisi'
      });
    }

    let finalStatus = String(rawAction).toUpperCase().trim();

    const statusAliases = {
      APPROVE: 'APPROVED',
      REJECT: 'REJECTED',
      REVISION: 'NEED_REVISION',
      REVIEW: 'UNDER_REVIEW'
    };

    finalStatus = statusAliases[finalStatus] || finalStatus;

    const allowedStatuses = [
      'UNDER_REVIEW',
      'NEED_REVISION',
      'APPROVED',
      'REJECTED'
    ];

    if (!allowedStatuses.includes(finalStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Status pemeriksaan tidak valid'
      });
    }

    if (
      ['NEED_REVISION', 'REJECTED'].includes(finalStatus) &&
      !String(adminNotes || '').trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Catatan Admin wajib diisi untuk revisi atau penolakan'
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;

    const [applications] = await connection.query(
      `SELECT *
       FROM eo_applications
       WHERE id = ?
       FOR UPDATE`,
      [applicationId]
    );

    if (!applications.length) {
      await connection.rollback();
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: 'Pengajuan EO tidak ditemukan'
      });
    }

    const application = applications[0];

    if (
      ['APPROVED', 'REJECTED'].includes(application.status) &&
      application.status === finalStatus
    ) {
      await connection.rollback();
      transactionStarted = false;

      return res.status(409).json({
        success: false,
        message: `Pengajuan ini sudah berstatus ${application.status}`
      });
    }

    await connection.query(
      `UPDATE eo_applications
       SET status = ?,
           admin_notes = ?,
           reviewed_by = ?,
           reviewed_at = NOW()
       WHERE id = ?`,
      [finalStatus, adminNotes, req.user.id, applicationId]
    );

    if (finalStatus === 'APPROVED') {
      await connection.query(
        `UPDATE users
         SET role = 'EO'
         WHERE id = ?
           AND role IN ('USER', 'EO')`,
        [application.user_id]
      );
    } else if (application.status === 'APPROVED') {
      await connection.query(
        `UPDATE users
         SET role = 'USER'
         WHERE id = ?
           AND role = 'EO'`,
        [application.user_id]
      );
    }

    await recordAuditLog({
      admin_id: req.user.id,
      action: `REVIEW_EO_${finalStatus}`,
      target_type: 'EO_APPLICATION',
      target_id: applicationId,
      details: {
        applicant_user_id: application.user_id,
        previous_status: application.status,
        new_status: finalStatus,
        notes: adminNotes
      }
    });

    await connection.commit();
    transactionStarted = false;

    return res.json({
      success: true,
      message: `Pengajuan EO berhasil diproses menjadi ${finalStatus}`,
      data: {
        id: applicationId,
        user_id: application.user_id,
        previous_status: application.status,
        status: finalStatus
      }
    });
  } catch (error) {
    if (connection && transactionStarted) {
      try {
        await connection.rollback();
      } catch (_) {}
    }

    console.error('Review EO error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal memproses pengajuan EO'
    });
  } finally {
    if (connection) connection.release();
  }
};
// =====================================================
// MANAJEMEN PESANAN
// =====================================================

exports.getAllOrders = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 50 } = req.query;

    const currentPage = Math.max(1, Number(page) || 1);
    const perPage = Math.min(100, Math.max(1, Number(limit) || 50));
    const offset = (currentPage - 1) * perPage;

    let where = 'WHERE 1 = 1';
    const params = [];

    if (status && status !== 'SEMUA') {
      where += ' AND o.status = ?';
      params.push(status);
    }

    if (search) {
      where += `
        AND (
          o.booking_code LIKE ?
          OR u.name LIKE ?
          OR u.email LIKE ?
          OR c.title LIKE ?
        )
      `;

      params.push(
        `%${search}%`,
        `%${search}%`,
        `%${search}%`,
        `%${search}%`
      );
    }

    const [[count]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM ticket_orders o
       INNER JOIN users u ON u.id = o.user_id
       INNER JOIN concerts c ON c.id = o.concert_id
       ${where}`,
      params
    );

    const [orders] = await pool.query(
      `SELECT
        o.*,
        u.name AS customer_name,
        u.email AS customer_email,
        c.title AS concert_title
       FROM ticket_orders o
       INNER JOIN users u ON u.id = o.user_id
       INNER JOIN concerts c ON c.id = o.concert_id
       ${where}
       ORDER BY o.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, perPage, offset]
    );

    return res.json({
      success: true,
      total: toNumber(count.total),
      pagination: {
        total: toNumber(count.total),
        page: currentPage,
        limit: perPage,
        totalPages: Math.ceil(toNumber(count.total) / perPage)
      },
      orders,
      data: orders
    });
  } catch (error) {
    console.error('Admin orders error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data pesanan'
    });
  }
};

// =====================================================
// AUDIT LOG
// =====================================================

exports.getAuditLogs = async (req, res) => {
  try {
    const [logs] = await pool.query(`
      SELECT
        l.*,
        u.name AS admin_name,
        u.email AS admin_email
      FROM admin_audit_logs l
      INNER JOIN users u ON u.id = l.admin_id
      ORDER BY l.created_at DESC
      LIMIT 100
    `);

    return res.json({
      success: true,
      total: logs.length,
      data: logs
    });
  } catch (error) {
    console.error('Get audit logs error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil log aktivitas admin'
    });
  }
};

// =====================================================
// LAPORAN PENDAPATAN PLATFORM
// =====================================================

exports.getPlatformRevenue = async (req, res) => {
  try {
    const [[summary]] = await pool.query(`
      SELECT
        COUNT(DISTINCT order_id) AS total_transactions,
        COALESCE(SUM(gross_amount), 0) AS gross_revenue,
        COALESCE(SUM(platform_fee_amount), 0) AS platform_revenue,
        COALESCE(SUM(eo_net_amount), 0) AS eo_revenue
      FROM order_revenues
    `);

    const [concerts] = await pool.query(`
      SELECT
        c.id AS concert_id,
        c.title AS concert_title,
        c.artist,
        c.image_url,
        c.event_date,
        c.event_time,
        c.venue,
        c.location,
        COUNT(DISTINCT r.order_id) AS total_orders,
        COALESCE(SUM(r.gross_amount), 0) AS gross_revenue,
        COALESCE(SUM(r.platform_fee_amount), 0) AS platform_revenue,
        COALESCE(SUM(r.eo_net_amount), 0) AS eo_revenue,
        COALESCE(MAX(r.platform_fee_rate), 10) AS platform_fee_rate,
        eo.name AS organizer_name
      FROM order_revenues r
      INNER JOIN concerts c ON c.id = r.concert_id
      LEFT JOIN users eo ON eo.id = r.eo_id
      GROUP BY
        c.id,
        c.title,
        c.artist,
        c.image_url,
        c.event_date,
        c.event_time,
        c.venue,
        c.location,
        eo.name
      ORDER BY MAX(r.created_at) DESC
    `);

    const [transactions] = await pool.query(`
      SELECT
        r.id,
        r.order_id,
        o.booking_code,
        o.user_id,
        u.name AS customer_name,
        u.email AS customer_email,
        r.concert_id,
        c.title AS concert_title,
        c.artist,
        r.gross_amount,
        r.platform_fee_rate,
        r.platform_fee_amount,
        r.eo_net_amount,
        r.created_at
      FROM order_revenues r
      INNER JOIN ticket_orders o ON o.id = r.order_id
      INNER JOIN users u ON u.id = o.user_id
      INNER JOIN concerts c ON c.id = r.concert_id
      ORDER BY r.created_at DESC
      LIMIT 100
    `);

    return res.json({
      success: true,
      summary: {
        totalTransactions: toNumber(summary.total_transactions),
        grossRevenue: toNumber(summary.gross_revenue),
        platformRevenue: toNumber(summary.platform_revenue),
        eoRevenue: toNumber(summary.eo_revenue)
      },
      concerts: concerts.map((item) => ({
        ...item,
        total_orders: toNumber(item.total_orders),
        gross_revenue: toNumber(item.gross_revenue),
        platform_revenue: toNumber(item.platform_revenue),
        eo_revenue: toNumber(item.eo_revenue),
        platform_fee_rate: toNumber(item.platform_fee_rate)
      })),
      transactions: transactions.map((item) => ({
        ...item,
        gross_amount: toNumber(item.gross_amount),
        platform_fee_rate: toNumber(item.platform_fee_rate),
        platform_fee_amount: toNumber(item.platform_fee_amount),
        eo_net_amount: toNumber(item.eo_net_amount)
      }))
    });
  } catch (error) {
    console.error('Get platform revenue error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data pendapatan platform'
    });
  }

};

// =====================================================
// MANAJEMEN PENARIKAN DANA EO
// =====================================================

exports.getAllWithdrawals = async (req, res) => {
  try {
    const { status, search } = req.query;

    let sql = `
      SELECT
        w.id,
        w.eo_id,
        w.amount,
        w.bank_account,
        w.status,
        w.created_at,
        w.proof_of_transfer,
        w.rejection_reason,
        u.name AS eo_name,
        u.email AS eo_email
      FROM withdrawals w
      INNER JOIN users u ON u.id = w.eo_id
      WHERE 1 = 1
    `;

    const params = [];

    // Status harus sesuai ENUM pada tabel withdrawals.
    if (status && status !== 'SEMUA') {
      const allowedStatuses = [
        'PENDING',
        'SUCCESS',
        'REJECTED',
        'CANCELLED'
      ];

      const normalizedStatus = String(status).toUpperCase().trim();

      if (!allowedStatuses.includes(normalizedStatus)) {
        return res.status(400).json({
          success: false,
          message: 'Filter status penarikan tidak valid'
        });
      }

      sql += ' AND w.status = ?';
      params.push(normalizedStatus);
    }

    if (search) {
      const keyword = String(search).trim();

      sql += `
        AND (
          u.name LIKE ?
          OR u.email LIKE ?
          OR w.bank_account LIKE ?
          OR w.id = ?
        )
      `;

      params.push(
        `%${keyword}%`,
        `%${keyword}%`,
        `%${keyword}%`,
        keyword
      );
    }

    sql += ' ORDER BY w.created_at DESC';

    const [withdrawals] = await pool.query(sql, params);

    return res.json({
      success: true,
      total: withdrawals.length,
      data: withdrawals
    });
  } catch (error) {
    console.error('Get all withdrawals error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data penarikan'
    });
  }
};

exports.reviewWithdrawal = async (req, res) => {
  let connection;
  let transactionStarted = false;

  try {
    const withdrawalId = Number(req.params.id);

    const action = String(req.body.action || '')
      .toUpperCase()
      .trim();

    const proofOfTransfer = String(
      req.body.proof_of_transfer || ''
    ).trim();

    const rejectionReason = String(
      req.body.rejection_reason || ''
    ).trim();

    if (!isValidId(withdrawalId)) {
      return res.status(400).json({
        success: false,
        message: 'ID penarikan tidak valid'
      });
    }

    if (!['APPROVE', 'REJECT'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Aksi harus APPROVE atau REJECT'
      });
    }

    if (action === 'APPROVE' && !proofOfTransfer) {
      return res.status(400).json({
        success: false,
        message: 'Bukti transfer wajib diisi sebelum penarikan disetujui'
      });
    }

    if (action === 'REJECT' && !rejectionReason) {
      return res.status(400).json({
        success: false,
        message: 'Alasan penolakan wajib diisi'
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;

    // Kunci baris agar dua Admin tidak memproses pengajuan yang sama.
    const [withdrawals] = await connection.query(
      `SELECT
         id,
         eo_id,
         amount,
         bank_account,
         status
       FROM withdrawals
       WHERE id = ?
       FOR UPDATE`,
      [withdrawalId]
    );

    if (!withdrawals.length) {
      await connection.rollback();
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: 'Data penarikan tidak ditemukan'
      });
    }

    const withdrawal = withdrawals[0];

    if (withdrawal.status !== 'PENDING') {
      await connection.rollback();
      transactionStarted = false;

      return res.status(409).json({
        success: false,
        message: 'Pengajuan penarikan sudah diproses sebelumnya'
      });
    }

    // Harus cocok dengan ENUM: PENDING, SUCCESS, REJECTED, CANCELLED.
    const newStatus = action === 'APPROVE'
      ? 'SUCCESS'
      : 'REJECTED';

    let updateResult;

    if (action === 'APPROVE') {
      [updateResult] = await connection.query(
        `UPDATE withdrawals
         SET
           status = 'SUCCESS',
           proof_of_transfer = ?,
           rejection_reason = NULL
         WHERE id = ?
           AND status = 'PENDING'`,
        [proofOfTransfer, withdrawalId]
      );
    } else {
      [updateResult] = await connection.query(
        `UPDATE withdrawals
         SET
           status = 'REJECTED',
           rejection_reason = ?,
           proof_of_transfer = NULL
         WHERE id = ?
           AND status = 'PENDING'`,
        [rejectionReason, withdrawalId]
      );
    }

    // Pengaman tambahan jika status berubah sebelum UPDATE.
    if (!updateResult || updateResult.affectedRows !== 1) {
      await connection.rollback();
      transactionStarted = false;

      return res.status(409).json({
        success: false,
        message: 'Pengajuan sudah berubah atau telah diproses Admin lain'
      });
    }

    // Audit log tetap dicatat dalam alur pemeriksaan yang sama.
    await recordAuditLog({
      admin_id: req.user.id,
      action: action === 'APPROVE'
        ? 'APPROVE_EO_WITHDRAWAL'
        : 'REJECT_EO_WITHDRAWAL',
      target_type: 'WITHDRAWAL',
      target_id: withdrawalId,
      details: {
        eo_id: withdrawal.eo_id,
        amount: toNumber(withdrawal.amount),
        previous_status: withdrawal.status,
        new_status: newStatus,
        proof_of_transfer: action === 'APPROVE'
          ? proofOfTransfer
          : null,
        rejection_reason: action === 'REJECT'
          ? rejectionReason
          : null
      }
    });

    await connection.commit();
    transactionStarted = false;

    return res.json({
      success: true,
      message: action === 'APPROVE'
        ? 'Penarikan berhasil disetujui'
        : 'Pengajuan penarikan berhasil ditolak',
      data: {
        id: withdrawalId,
        eo_id: withdrawal.eo_id,
        amount: toNumber(withdrawal.amount),
        status: newStatus
      }
    });
  } catch (error) {
    if (connection && transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Rollback withdrawal error:', rollbackError);
      }
    }

    console.error('Review withdrawal error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal memproses persetujuan penarikan'
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// =====================================================
// MANAJEMEN E-TIKET (TAMBAHAN BARU)
// =====================================================

exports.getAllTickets = async (req, res) => {
  try {
    const [tickets] = await pool.query(`
      SELECT 
        et.id,
        et.ticket_code,
        et.qr_token AS qr_code_url,
        et.status,
        et.created_at,
        et.checked_in_at,
        o.booking_code,
        u.name AS customer_name,
        u.email AS customer_email,
        c.title AS concert_title,
        c.event_date,
        c.event_time,
        c.venue,
        tc.name AS category_name,
        eo.name AS organizer_name
      FROM e_tickets et
      INNER JOIN ticket_orders o ON o.id = et.order_id
      INNER JOIN users u ON u.id = et.user_id
      INNER JOIN concerts c ON c.id = et.concert_id
      INNER JOIN ticket_categories tc ON tc.id = et.ticket_category_id
      LEFT JOIN users eo ON eo.id = c.eo_id
      ORDER BY et.created_at DESC
    `);

    return res.json({
      success: true,
      total: tickets.length,
      data: tickets
    });
  } catch (error) {
    console.error('Get all tickets error:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data E-Tiket'
    });
  }
};