const pool = require('../config/database');
// =====================================================
// HELPER KEUANGAN EO
// =====================================================

const MIN_WITHDRAWAL = 10000;

async function getEOFinancialSummary(connection, eoId) {
  const [[revenue]] = await connection.query(
    `SELECT
       COALESCE(SUM(gross_amount), 0) AS total_gross,
       COALESCE(SUM(platform_fee_amount), 0) AS total_fee,
       COALESCE(SUM(eo_net_amount), 0) AS total_net
     FROM order_revenues
     WHERE eo_id = ?`,
    [eoId]
  );

  const [[withdrawals]] = await connection.query(
    `SELECT
       COALESCE(SUM(
         CASE WHEN status = 'SUCCESS' THEN amount ELSE 0 END
       ), 0) AS total_withdrawn,
       COALESCE(SUM(
         CASE WHEN status = 'PENDING' THEN amount ELSE 0 END
       ), 0) AS total_pending
     FROM withdrawals
     WHERE eo_id = ?`,
    [eoId]
  );

  const totalGross = Number(revenue.total_gross || 0);
  const totalFee = Number(revenue.total_fee || 0);
  const totalNet = Number(revenue.total_net || 0);
  const totalWithdrawn = Number(withdrawals.total_withdrawn || 0);
  const totalPending = Number(withdrawals.total_pending || 0);

  return {
    total_gross: totalGross,
    platform_fee: totalFee,
    total_net: totalNet,
    total_withdrawn: totalWithdrawn,
    pending_withdrawal: totalPending,
    available_to_withdraw: Math.max(
      0,
      totalNet - totalWithdrawn - totalPending
    )
  };
}

// =====================================================
// PENGAJUAN EO
// =====================================================

exports.submitApplication = async (req, res) => {
  return res.status(501).json({
    success: false,
    message: 'submitApplication belum diimplementasikan'
  });
};

exports.getMyApplication = async (req, res) => {
  return res.status(501).json({
    success: false,
    message: 'getMyApplication belum diimplementasikan'
  });
};

exports.getMyExperiences = async (req, res) => {
  return res.status(501).json({
    success: false,
    message: 'getMyExperiences belum diimplementasikan'
  });
};

exports.updateApplication = async (req, res) => {
  return res.status(501).json({
    success: false,
    message: 'updateApplication belum diimplementasikan'
  });
};

// =====================================================
// DASHBOARD DAN PROFIL EO
// =====================================================

exports.getEODashboard = async (req, res) => {
  try {
    const eoId = req.user.id;

    const [[concertStats]] = await pool.query(
      `SELECT
         COUNT(*) AS total_concerts,
         COALESCE(SUM(status = 'PUBLISHED'), 0) AS published_concerts,
         COALESCE(SUM(status = 'DRAFT'), 0) AS draft_concerts,
         COALESCE(SUM(status = 'PENDING_REVIEW'), 0) AS pending_concerts,
         COALESCE(SUM(status = 'CANCELLED'), 0) AS cancelled_concerts
       FROM concerts
       WHERE eo_id = ?`,
      [eoId]
    );

    const [[orderStats]] = await pool.query(
      `SELECT
         COUNT(*) AS total_orders,
         COALESCE(SUM(o.status = 'PAID'), 0) AS paid_orders,
         COALESCE(SUM(o.status = 'PENDING'), 0) AS pending_orders
       FROM ticket_orders o
       INNER JOIN concerts c ON c.id = o.concert_id
       WHERE c.eo_id = ?`,
      [eoId]
    );

    const [[ticketStats]] = await pool.query(
      `SELECT
         COUNT(et.id) AS total_tickets,
         COALESCE(SUM(et.status = 'CHECKED_IN'), 0) AS checked_in_tickets,
         COALESCE(SUM(et.status = 'VALID'), 0) AS valid_tickets
       FROM e_tickets et
       INNER JOIN concerts c ON c.id = et.concert_id
       WHERE c.eo_id = ?`,
      [eoId]
    );

    const balance = await getEOFinancialSummary(pool, eoId);

    const [recentOrders] = await pool.query(
      `SELECT
         o.id,
         o.booking_code,
         o.total_amount,
         o.status,
         o.created_at,
         u.name AS customer_name,
         c.title AS concert_title,
         (
           SELECT COALESCE(SUM(oi.quantity), 0)
           FROM order_items oi
           WHERE oi.order_id = o.id
         ) AS total_tickets
       FROM ticket_orders o
       INNER JOIN concerts c ON c.id = o.concert_id
       INNER JOIN users u ON u.id = o.user_id
       WHERE c.eo_id = ?
       ORDER BY o.created_at DESC
       LIMIT 5`,
      [eoId]
    );

    return res.json({
      success: true,
      data: {
        concerts: concertStats,
        orders: orderStats,
        tickets: ticketStats,
        balance,
        recent_orders: recentOrders
      }
    });
  } catch (error) {
    console.error('EO dashboard error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil dashboard EO',
      detail: error.message
    });
  }
};
exports.getEOProfile = async (req, res) => {
  return res.status(501).json({
    success: false,
    message: 'getEOProfile belum diimplementasikan'
  });
};

// =====================================================
// PESANAN EO
// =====================================================

exports.getEOOrders = async (req, res) => {
  try {
    const {
      status,
      search,
      page = 1,
      limit = 20
    } = req.query;

    const currentPage = Math.max(1, Number(page) || 1);
    const perPage = Math.min(100, Math.max(1, Number(limit) || 20));
    const offset = (currentPage - 1) * perPage;

    let where = 'WHERE c.eo_id = ?';
    const params = [req.user.id];

    if (status && status !== 'SEMUA') {
      where += ' AND o.status = ?';
      params.push(status);
    }

    if (search) {
      where += ` AND (
        o.booking_code LIKE ?
        OR u.name LIKE ?
        OR u.email LIKE ?
        OR c.title LIKE ?
      )`;

      const keyword = `%${search}%`;
      params.push(keyword, keyword, keyword, keyword);
    }

    const [[count]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM ticket_orders o
       INNER JOIN concerts c ON c.id = o.concert_id
       INNER JOIN users u ON u.id = o.user_id
       ${where}`,
      params
    );

    const [orders] = await pool.query(
      `SELECT
         o.id,
         o.booking_code,
         o.user_id,
         o.concert_id,
         o.total_amount,
         o.status,
         o.paid_at,
         o.created_at,
         u.name AS customer_name,
         u.email AS customer_email,
         c.title AS concert_title,
         c.event_date,
         c.venue,
         (
           SELECT COALESCE(SUM(oi.quantity), 0)
           FROM order_items oi
           WHERE oi.order_id = o.id
         ) AS total_tickets
       FROM ticket_orders o
       INNER JOIN concerts c ON c.id = o.concert_id
       INNER JOIN users u ON u.id = o.user_id
       ${where}
       ORDER BY o.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, perPage, offset]
    );

    const total = Number(count.total || 0);

    return res.json({
      success: true,
      pagination: {
        total,
        page: currentPage,
        limit: perPage,
        totalPages: Math.ceil(total / perPage)
      },
      data: orders
    });
  } catch (error) {
    console.error('EO orders error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data pesanan EO',
      detail: error.message
    });
  }
};
exports.getEOSalesTickets = async (req, res) => {
  try {
    const eoId = req.user.id;
    const {
      search = '',
      ticket_status = 'SEMUA',
      page = 1,
      limit = 20
    } = req.query;

    const currentPage = Math.max(1, Number(page) || 1);
    const perPage = Math.min(100, Math.max(1, Number(limit) || 20));
    const offset = (currentPage - 1) * perPage;

    const safeLimit = Math.floor(perPage);
    const safeOffset = Math.floor(offset);

    const allowedTicketStatuses = [
      'VALID',
      'CHECKED_IN',
      'CANCELLED'
    ];

    let where = `
      WHERE c.eo_id = ?
        AND o.status = 'PAID'
    `;

    const params = [eoId];

    if (ticket_status && ticket_status !== 'SEMUA') {
      const normalizedStatus = String(ticket_status).toUpperCase();

      if (!allowedTicketStatuses.includes(normalizedStatus)) {
        return res.status(400).json({
          success: false,
          message: 'Status tiket tidak valid'
        });
      }

      where += ' AND et.status = ?';
      params.push(normalizedStatus);
    }

    const keyword = String(search).trim();

    if (keyword) {
      where += ` AND (
        et.ticket_code LIKE ?
        OR o.booking_code LIKE ?
        OR u.name LIKE ?
        OR u.email LIKE ?
        OR c.title LIKE ?
        OR tc.name LIKE ?
      )`;

      const value = `%${keyword}%`;

      params.push(
        value,
        value,
        value,
        value,
        value,
        value
      );
    }

    const paymentJoin = `
      LEFT JOIN payment_transactions p
        ON p.id = (
          SELECT p2.id
          FROM payment_transactions p2
          WHERE p2.order_id = o.id
          ORDER BY p2.id DESC
          LIMIT 1
        )
    `;

    const [[countResult]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM e_tickets et
       INNER JOIN ticket_orders o ON o.id = et.order_id
       INNER JOIN concerts c ON c.id = et.concert_id
       INNER JOIN users u ON u.id = et.user_id
       INNER JOIN ticket_categories tc
         ON tc.id = et.ticket_category_id
       ${paymentJoin}
       ${where}`,
      params
    );

    const [tickets] = await pool.query(
      `SELECT
         et.id AS ticket_id,
         et.ticket_code,
         et.status AS ticket_status,
         et.checked_in_at,
         et.created_at AS ticket_created_at,

         o.id AS order_id,
         o.booking_code,
         o.status AS payment_status,
         o.total_amount AS order_total,
         o.paid_at,

         u.id AS customer_id,
         u.name AS customer_name,
         u.email AS customer_email,

         c.id AS concert_id,
         c.title AS concert_title,
         c.event_date,
         c.event_time,
         c.venue,
         c.location,

         tc.id AS category_id,
         tc.name AS category_name,
         oi.unit_price,

         p.transaction_id,
         p.payment_type,
         p.transaction_status,
         p.fraud_status,
         p.gross_amount,
         p.transaction_time,
         p.settlement_time,

         COALESCE(
           p.settlement_time,
           p.transaction_time,
           o.paid_at
         ) AS payment_time

       FROM e_tickets et
       INNER JOIN ticket_orders o ON o.id = et.order_id
       INNER JOIN order_items oi ON oi.id = et.order_item_id
       INNER JOIN concerts c ON c.id = et.concert_id
       INNER JOIN users u ON u.id = et.user_id
       INNER JOIN ticket_categories tc
         ON tc.id = et.ticket_category_id
       ${paymentJoin}
       ${where}

       ORDER BY
         COALESCE(p.settlement_time, p.transaction_time, o.paid_at) DESC,
         et.id DESC

       LIMIT ${safeLimit} OFFSET ${safeOffset}`,
      params
    );

    return res.json({
      success: true,
      message: 'Data penjualan tiket berhasil diambil',
      pagination: {
        total: Number(countResult.total || 0),
        page: currentPage,
        limit: perPage,
        totalPages: Math.ceil(
          Number(countResult.total || 0) / perPage
        )
      },
      data: tickets
    });
  } catch (error) {
    console.error('Get EO sales tickets error:', error);
    console.error('SQL message:', error.sqlMessage || error.message);
    console.error('SQL code   :', error.code);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data penjualan tiket',
      debug: error.sqlMessage || error.message
    });
  }
};

// =====================================================
// PENJUALAN EO - DETAIL SATU E-TICKET
// =====================================================

exports.getEOSalesTicketDetail = async (req, res) => {
  try {
    const eoId = req.user.id;
    const ticketId = Number(req.params.id);

    if (!Number.isInteger(ticketId) || ticketId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID tiket tidak valid'
      });
    }

    const [tickets] = await pool.query(
      `SELECT
         et.id AS ticket_id,
         et.ticket_code,
         et.status AS ticket_status,
         et.checked_in_at,
         et.created_at AS ticket_created_at,

         o.id AS order_id,
         o.booking_code,
         o.status AS payment_status,
         o.total_amount AS order_total,
         o.paid_at,
         o.created_at AS order_created_at,

         u.id AS customer_id,
         u.name AS customer_name,
         u.email AS customer_email,

         c.id AS concert_id,
         c.title AS concert_title,
         c.event_date,
         c.event_time,
         c.venue,
         c.location,

         tc.id AS category_id,
         tc.name AS category_name,
         oi.quantity AS order_quantity,
         oi.unit_price,
         oi.subtotal AS item_subtotal,

         p.transaction_id,
         p.provider AS payment_provider,
         p.payment_type,
         p.transaction_status,
         p.fraud_status,
         p.gross_amount,
         p.transaction_time,
         p.settlement_time,

         COALESCE(
           p.settlement_time,
           p.transaction_time,
           o.paid_at
         ) AS payment_time

       FROM e_tickets et
       INNER JOIN ticket_orders o ON o.id = et.order_id
       INNER JOIN order_items oi ON oi.id = et.order_item_id
       INNER JOIN concerts c ON c.id = et.concert_id
       INNER JOIN users u ON u.id = et.user_id
       INNER JOIN ticket_categories tc
         ON tc.id = et.ticket_category_id

       LEFT JOIN payment_transactions p
         ON p.id = (
           SELECT p2.id
           FROM payment_transactions p2
           WHERE p2.order_id = o.id
           ORDER BY p2.id DESC
           LIMIT 1
         )

       WHERE et.id = ?
         AND c.eo_id = ?
         AND o.status = 'PAID'
       LIMIT 1`,
      [ticketId, eoId]
    );

    if (!tickets.length) {
      return res.status(404).json({
        success: false,
        message: 'Tiket tidak ditemukan atau bukan milik konser EO ini'
      });
    }

    return res.json({
      success: true,
      message: 'Detail tiket berhasil diambil',
      data: tickets[0]
    });
  } catch (error) {
    console.error('Get EO sales ticket detail error:', error);
    console.error('SQL message:', error.sqlMessage || error.message);
    console.error('SQL code   :', error.code);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil detail tiket',
      debug: error.sqlMessage || error.message
    });
  }
};

// =====================================================
// PESERTA DAN CHECK-IN
// =====================================================



exports.getEOAttendees = async (req, res) => {
  try {
    const eoId = req.user?.id;

    if (!eoId) {
      return res.status(401).json({
        success: false,
        message: "Identitas EO tidak ditemukan. Silakan login kembali.",
      });
    }

    const sql = `
      SELECT
        et.id AS ticket_id,
        et.ticket_code,
        et.status AS ticket_status,
        et.checked_in_at,
        et.created_at AS ticket_created_at,

        u.id AS user_id,
        u.name AS attendee_name,
        u.email AS attendee_email,

        c.id AS concert_id,
        c.title AS concert_title,
        c.event_date,
        c.event_time,
        c.venue,

        tc.name AS category_name,

        o.id AS order_id,
        o.booking_code,
        o.status AS order_status,
        o.paid_at,

        oi.unit_price

      FROM e_tickets et

      INNER JOIN ticket_orders o
        ON o.id = et.order_id

      INNER JOIN concerts c
        ON c.id = et.concert_id

      INNER JOIN users u
        ON u.id = et.user_id

      INNER JOIN ticket_categories tc
        ON tc.id = et.ticket_category_id

      LEFT JOIN order_items oi
        ON oi.id = et.order_item_id

      WHERE
        c.eo_id = ?
        AND o.status = 'PAID'

      ORDER BY
        et.created_at DESC,
        et.id DESC
    `;

    const [rows] = await pool.query(sql, [eoId]);

    return res.status(200).json({
      success: true,
      message: "Data peserta berhasil diambil.",
      data: rows,
      total: rows.length,
    });

  } catch (error) {
    console.error("[EO GET ATTENDEES ERROR]", error);

    return res.status(500).json({
      success: false,
      message: "Gagal mengambil data peserta.",
      error: process.env.NODE_ENV === "development"
        ? error.message
        : undefined,
    });
  }
};


exports.getEOScanLogs = async (req, res) => {
  try {
    const eoId = Number(req.user?.id);

    // Pastikan identitas EO tersedia.
    if (!Number.isInteger(eoId) || eoId <= 0) {
      return res.status(401).json({
        success: false,
        message: 'Identitas EO tidak ditemukan'
      });
    }

    // Filter konser bersifat opsional.
    const concertId = req.query.concert_id || req.query.concertId;

    if (
      concertId !== undefined &&
      (!/^\d+$/.test(String(concertId)) || Number(concertId) <= 0)
    ) {
      return res.status(400).json({
        success: false,
        message: 'ID konser tidak valid'
      });
    }

    let query = `
      SELECT
        tsl.id,
        tsl.ticket_id,
        tsl.concert_id,
        tsl.scanned_by,
        tsl.scan_result,
        tsl.notes,
        tsl.created_at,

        et.ticket_code,
        et.status AS ticket_status,

        attendee.name AS attendee_name,
        attendee.email AS attendee_email,

        c.title AS concert_title,
        c.artist,

        tc.name AS category_name,

        scanner.name AS scanned_by_name

      FROM ticket_scan_logs tsl

      INNER JOIN concerts c
        ON c.id = tsl.concert_id

      INNER JOIN e_tickets et
        ON et.id = tsl.ticket_id

      LEFT JOIN users attendee
        ON attendee.id = et.user_id

      LEFT JOIN ticket_categories tc
        ON tc.id = et.ticket_category_id

      LEFT JOIN users scanner
        ON scanner.id = tsl.scanned_by

      WHERE c.eo_id = ?
    `;

    const params = [eoId];

    if (concertId !== undefined) {
      query += ` AND tsl.concert_id = ?`;
      params.push(Number(concertId));
    }

    query += `
      ORDER BY tsl.created_at DESC, tsl.id DESC
    `;

    const [logs] = await pool.query(query, params);

    return res.status(200).json({
      success: true,
      message: 'Riwayat scan tiket berhasil diambil',
      data: logs
    });

  } catch (error) {
    console.error('Get EO Scan Logs Error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil riwayat scan tiket'
    });
  }
};


// =====================================================
// PENDAPATAN DAN PENARIKAN EO
// =====================================================

exports.getRevenue = async (req, res) => {
  try {
    const eoId = req.user?.id;

    if (!eoId) {
      return res.status(401).json({
        success: false,
        message: 'Identitas EO tidak ditemukan'
      });
    }

    const balance = await getEOFinancialSummary(pool, eoId);

    // Riwayat yang disembunyikan EO tidak ditampilkan.
    // Data aslinya tetap tersimpan di database.
    const [history] = await pool.query(
      `SELECT
         id,
         amount,
         status,
         bank_account,
         created_at,
         proof_of_transfer,
         rejection_reason,
         is_hidden
       FROM withdrawals
       WHERE eo_id = ?
         AND is_hidden = 0
       ORDER BY created_at DESC, id DESC`,
      [eoId]
    );

    const [revenueHistory] = await pool.query(
      `SELECT
         r.id,
         r.order_id,
         r.concert_id,
         r.gross_amount,
         r.platform_fee_rate,
         r.platform_fee_amount,
         r.eo_net_amount,
         r.created_at,
         o.booking_code,
         c.title AS concert_title
       FROM order_revenues r
       INNER JOIN ticket_orders o ON o.id = r.order_id
       INNER JOIN concerts c ON c.id = r.concert_id
       WHERE r.eo_id = ?
       ORDER BY r.created_at DESC, r.id DESC
       LIMIT 100`,
      [eoId]
    );

    return res.json({
      success: true,
      message: 'Data keuangan EO berhasil diambil',
      data: {
        balance,
        history,
        revenue_history: revenueHistory
      }
    });
  } catch (error) {
    console.error('[EO GET REVENUE ERROR]', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data pendapatan EO'
    });
  }
};

// =====================================================
// PENGAJUAN PENARIKAN
// =====================================================

exports.requestWithdrawal = async (req, res) => {
  let connection;
  let transactionStarted = false;

  try {
    connection = await pool.getConnection();

    const eoId = req.user?.id;
    const amount = Number(req.body.amount);
    const bankAccount = String(req.body.bank_account || '').trim();

    if (!eoId) {
      return res.status(401).json({
        success: false,
        message: 'Identitas EO tidak ditemukan'
      });
    }

    if (!Number.isSafeInteger(amount) || amount < MIN_WITHDRAWAL) {
      return res.status(400).json({
        success: false,
        message: 'Minimal penarikan Rp10.000 dan nominal harus berupa angka bulat'
      });
    }

    if (!bankAccount) {
      return res.status(400).json({
        success: false,
        message: 'Informasi rekening bank wajib diisi'
      });
    }

    if (bankAccount.length > 255) {
      return res.status(400).json({
        success: false,
        message: 'Informasi rekening terlalu panjang'
      });
    }

    await connection.beginTransaction();
    transactionStarted = true;

    // Mengunci akun EO agar dua pengajuan bersamaan
    // tidak menggunakan saldo yang sama.
    const [users] = await connection.query(
      `SELECT id
       FROM users
       WHERE id = ?
         AND role = 'EO'
         AND is_active = 1
       FOR UPDATE`,
      [eoId]
    );

    if (!users.length) {
      await connection.rollback();
      transactionStarted = false;

      return res.status(403).json({
        success: false,
        message: 'Akun EO tidak aktif atau tidak memiliki akses'
      });
    }

    const balance = await getEOFinancialSummary(connection, eoId);

    if (amount > balance.available_to_withdraw) {
      await connection.rollback();
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: 'Saldo tidak mencukupi untuk penarikan ini',
        data: {
          available_to_withdraw: balance.available_to_withdraw,
          requested_amount: amount
        }
      });
    }

    const [result] = await connection.query(
      `INSERT INTO withdrawals
       (eo_id, amount, bank_account, status)
       VALUES (?, ?, ?, 'PENDING')`,
      [eoId, amount, bankAccount]
    );

    await connection.commit();
    transactionStarted = false;

    return res.status(201).json({
      success: true,
      message: 'Pengajuan penarikan berhasil dikirim dan menunggu persetujuan Admin',
      data: {
        id: result.insertId,
        reference_id: `WD-${result.insertId}`,
        amount,
        status: 'PENDING'
      }
    });
  } catch (error) {
    if (connection && transactionStarted) {
      try {
        await connection.rollback();
      } catch (_) {}
    }

    console.error('[EO REQUEST WITHDRAWAL ERROR]', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal memproses penarikan dana'
    });
  } finally {
    if (connection) connection.release();
  }
};

// =====================================================
// PEMBATALAN PENARIKAN PENDING
// =====================================================

exports.cancelWithdrawal = async (req, res) => {
  let connection;
  let transactionStarted = false;

  try {
    connection = await pool.getConnection();

    const eoId = req.user?.id;
    const withdrawalId = Number(req.params.id);

    if (!Number.isInteger(withdrawalId) || withdrawalId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID penarikan tidak valid'
      });
    }

    await connection.beginTransaction();
    transactionStarted = true;

    const [rows] = await connection.query(
      `SELECT id, status
       FROM withdrawals
       WHERE id = ? AND eo_id = ?
       FOR UPDATE`,
      [withdrawalId, eoId]
    );

    if (!rows.length) {
      await connection.rollback();
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: 'Data penarikan tidak ditemukan'
      });
    }

    if (rows[0].status !== 'PENDING') {
      await connection.rollback();
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: 'Hanya penarikan PENDING yang dapat dibatalkan'
      });
    }

    await connection.query(
      `UPDATE withdrawals
       SET status = 'CANCELLED'
       WHERE id = ? AND eo_id = ?`,
      [withdrawalId, eoId]
    );

    await connection.commit();
    transactionStarted = false;

    return res.json({
      success: true,
      message: 'Pengajuan penarikan berhasil dibatalkan',
      data: {
        id: withdrawalId,
        status: 'CANCELLED'
      }
    });
  } catch (error) {
    if (connection && transactionStarted) {
      try {
        await connection.rollback();
      } catch (_) {}
    }

    console.error('[EO CANCEL WITHDRAWAL ERROR]', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal membatalkan penarikan dana'
    });
  } finally {
    if (connection) connection.release();
  }
};

// =====================================================
// SEMBUNYIKAN RIWAYAT PENARIKAN SUCCESS
// =====================================================

exports.hideWithdrawal = async (req, res) => {
  try {
    const eoId = req.user?.id;
    const withdrawalId = Number(req.params.id);

    if (!Number.isInteger(withdrawalId) || withdrawalId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID penarikan tidak valid'
      });
    }

    const [result] = await pool.query(
      `UPDATE withdrawals
       SET is_hidden = 1
       WHERE id = ?
         AND eo_id = ?
         AND status = 'SUCCESS'
         AND is_hidden = 0`,
      [withdrawalId, eoId]
    );

    if (result.affectedRows === 0) {
      const [rows] = await pool.query(
        `SELECT id, status, is_hidden
         FROM withdrawals
         WHERE id = ? AND eo_id = ?
         LIMIT 1`,
        [withdrawalId, eoId]
      );

      if (!rows.length) {
        return res.status(404).json({
          success: false,
          message: 'Data penarikan tidak ditemukan'
        });
      }

      if (rows[0].status !== 'SUCCESS') {
        return res.status(400).json({
          success: false,
          message: 'Hanya penarikan SUCCESS yang dapat disembunyikan'
        });
      }

      return res.json({
        success: true,
        message: 'Riwayat penarikan sudah disembunyikan'
      });
    }

    return res.json({
      success: true,
      message: 'Riwayat penarikan berhasil disembunyikan. Data transaksi tetap tersimpan.'
    });
  } catch (error) {
    console.error('[EO HIDE WITHDRAWAL ERROR]', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal menyembunyikan riwayat penarikan'
    });
  }
};



