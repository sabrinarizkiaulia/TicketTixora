const pool = require('../config/database');

/**
 * USER mengajukan diri sebagai Event Organizer
 */
exports.submitApplication = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const {
      organization_name,
      organization_type,
      responsible_name,
      phone,
      address,
      website,
      social_media,
      description,
      experiences
    } = req.body;

    if (
      !organization_name ||
      !responsible_name ||
      !phone ||
      !address
    ) {
      return res.status(400).json({
        success: false,
        message: 'Data pengajuan wajib belum lengkap (Nama Organisasi, Penanggung Jawab, Telepon, dan Alamat)'
      });
    }

    await connection.beginTransaction();

    // Periksa apakah sudah ada pengajuan yang aktif
    const [existing] = await connection.query(
      `SELECT id, status
       FROM eo_applications
       WHERE user_id = ?
       ORDER BY id DESC
       LIMIT 1
       FOR UPDATE`,
      [req.user.id]
    );

    if (
      existing.length &&
      ['PENDING', 'UNDER_REVIEW', 'APPROVED'].includes(existing[0].status)
    ) {
      await connection.rollback();

      return res.status(409).json({
        success: false,
        message: `Kamu sudah memiliki pengajuan EO dengan status ${existing[0].status}`
      });
    }

    const [result] = await connection.query(
      `INSERT INTO eo_applications (
        user_id,
        organization_name,
        organization_type,
        responsible_name,
        phone,
        address,
        website,
        social_media,
        description,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING')`,
      [
        req.user.id,
        String(organization_name).trim(),
        organization_type ? String(organization_type).trim() : null,
        String(responsible_name).trim(),
        String(phone).trim(),
        String(address).trim(),
        website ? String(website).trim() : null,
        social_media ? String(social_media).trim() : null,
        description ? String(description).trim() : null
      ]
    );

    const applicationId = result.insertId;

    // Simpan data pengalaman event
    let experienceList = experiences || [];
    if (typeof experienceList === 'string') {
      try {
        experienceList = JSON.parse(experienceList);
      } catch (e) {
        experienceList = [];
      }
    }

    if (Array.isArray(experienceList)) {
      for (const item of experienceList) {
        if (item && item.event_name) {
          await connection.query(
            `INSERT INTO eo_application_experiences (
              application_id,
              event_name,
              event_date,
              event_location,
              organizer_role,
              evidence_url,
              description
            ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              applicationId,
              item.event_name,
              item.event_date || null,
              item.event_location || null,
              item.organizer_role || null,
              item.evidence_url || null,
              item.description || null
            ]
          );
        }
      }
    }

    // Simpan file dokumen yang diunggah
    const files = req.files || [];
    for (const file of files) {
      await connection.query(
        `INSERT INTO eo_application_documents (
          application_id,
          document_type,
          original_name,
          file_path
        ) VALUES (?, ?, ?, ?)`,
        [
          applicationId,
          file.fieldname || 'document',
          file.originalname,
          `/uploads/${file.filename}`
        ]
      );
    }

    await connection.commit();

    res.status(201).json({
      success: true,
      message: 'Pengajuan EO berhasil dikirim dan menunggu verifikasi Admin',
      data: {
        application_id: applicationId,
        status: 'PENDING'
      }
    });
  } catch (error) {
    await connection.rollback();

    console.error('Submit EO application error:', error);

    res.status(500).json({
      success: false,
      message: 'Gagal mengirim pengajuan EO'
    });
  } finally {
    connection.release();
  }
};

/**
 * Ambil pengajuan EO milik user yang sedang login
 */
exports.getMyApplication = async (req, res) => {
  try {
    const [applications] = await pool.query(
      `SELECT *
       FROM eo_applications
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 1`,
      [req.user.id]
    );

    if (!applications.length) {
      return res.json({
        success: true,
        message: 'Belum ada pengajuan EO',
        data: null
      });
    }

    const application = applications[0];

    const [experiences] = await pool.query(
      `SELECT *
       FROM eo_application_experiences
       WHERE application_id = ?`,
      [application.id]
    );

    const [documents] = await pool.query(
      `SELECT id, application_id, document_type, original_name, file_path, file_path AS file_url, created_at
       FROM eo_application_documents
       WHERE application_id = ?`,
      [application.id]
    );

    res.json({
      success: true,
      data: {
        ...application,
        experiences,
        documents
      }
    });
  } catch (error) {
    console.error('Get my application error:', error);

    res.status(500).json({
      success: false,
      message: 'Gagal mengambil pengajuan EO'
    });
  }
};

/**
 * Ambil profil EO yang sudah terverifikasi
 */
exports.getEOProfile = async (req, res) => {
  try {
    const [applications] = await pool.query(
      `SELECT
        ea.*,
        u.name AS user_name,
        u.email AS user_email
       FROM eo_applications ea
       JOIN users u ON u.id = ea.user_id
       WHERE ea.user_id = ?
         AND ea.status = 'APPROVED'
       ORDER BY ea.id DESC
       LIMIT 1`,
      [req.user.id]
    );

    if (!applications.length) {
      return res.status(404).json({
        success: false,
        message: 'Profil EO belum tersedia atau belum disetujui'
      });
    }

    res.json({
      success: true,
      data: applications[0]
    });
  } catch (error) {
    console.error('Get EO profile error:', error);

    res.status(500).json({
      success: false,
      message: 'Gagal mengambil profil EO'
    });
  }
};

/**
 * Perbarui pengajuan EO jika status NEED_REVISION atau REJECTED
 */
exports.updateApplication = async (req, res) => {
  try {
    const {
      organization_name,
      organization_type,
      responsible_name,
      phone,
      address,
      website,
      social_media,
      description
    } = req.body;

    const [applications] = await pool.query(
      `SELECT *
       FROM eo_applications
       WHERE id = ? AND user_id = ?`,
      [req.params.id, req.user.id]
    );

    if (!applications.length) {
      return res.status(404).json({
        success: false,
        message: 'Pengajuan tidak ditemukan'
      });
    }

    if (
      !['PENDING', 'NEED_REVISION', 'REJECTED'].includes(
        applications[0].status
      )
    ) {
      return res.status(400).json({
        success: false,
        message: 'Pengajuan tidak dapat diubah pada status ini'
      });
    }

    await pool.query(
      `UPDATE eo_applications
       SET organization_name = COALESCE(?, organization_name),
           organization_type = COALESCE(?, organization_type),
           responsible_name = COALESCE(?, responsible_name),
           phone = COALESCE(?, phone),
           address = COALESCE(?, address),
           website = COALESCE(?, website),
           social_media = COALESCE(?, social_media),
           description = COALESCE(?, description),
           status = 'PENDING'
       WHERE id = ?`,
      [
        organization_name ?? null,
        organization_type ?? null,
        responsible_name ?? null,
        phone ?? null,
        address ?? null,
        website ?? null,
        social_media ?? null,
        description ?? null,
        req.params.id
      ]
    );

    res.json({
      success: true,
      message: 'Pengajuan EO berhasil diperbarui dan dikirim ulang untuk ditinjau'
    });
  } catch (error) {
    console.error('Update EO application error:', error);

    res.status(500).json({
      success: false,
      message: 'Gagal memperbarui pengajuan'
    });
  }
};

/**
 * Ambil daftar pengalaman EO
 */
exports.getMyExperiences = async (req, res) => {
  try {
    const [experiences] = await pool.query(
      `SELECT e.*
       FROM eo_application_experiences e
       JOIN eo_applications a ON a.id = e.application_id
       WHERE a.user_id = ?
       ORDER BY e.created_at DESC`,
      [req.user.id]
    );

    res.json({
      success: true,
      data: experiences
    });
  } catch (error) {
    console.error('Get experiences error:', error);

    res.status(500).json({
      success: false,
      message: 'Gagal mengambil pengalaman EO'
    });
  }
};

/**
 * Dashboard Statistik EO: Total event, tiket terjual, pendapatan, dan transaksi terbaru
 */
exports.getEODashboard = async (req, res) => {
  try {
    const eoId = req.user.id;

    // 1. Total konser milik EO
    const [[concertCount]] = await pool.query(
      `SELECT
        COUNT(*) AS total_concerts,
        SUM(status = 'PUBLISHED') AS published_concerts,
        SUM(status = 'DRAFT') AS draft_concerts,
        SUM(status = 'CANCELLED') AS cancelled_concerts
       FROM concerts
       WHERE eo_id = ?`,
      [eoId]
    );

    // 2. Total tiket terjual dan total peserta untuk konser milik EO
    const [[ticketStat]] = await pool.query(
      `SELECT
        COUNT(et.id) AS tickets_sold,
        SUM(et.status = 'CHECKED_IN') AS checked_in_attendees
       FROM e_tickets et
       JOIN concerts c ON c.id = et.concert_id
       WHERE c.eo_id = ?
         AND et.status IN ('VALID', 'CHECKED_IN')`,
      [eoId]
    );

    // 3. Total pesanan dan total pendapatan konser milik EO
    const [[orderStat]] = await pool.query(
      `SELECT
        COUNT(DISTINCT o.id) AS total_orders,
        COALESCE(SUM(o.total_amount), 0) AS total_revenue
       FROM ticket_orders o
       JOIN concerts c ON c.id = o.concert_id
       WHERE c.eo_id = ?
         AND o.status = 'PAID'`,
      [eoId]
    );

    // 4. Progress penjualan per konser milik EO
    const [salesProgress] = await pool.query(
      `SELECT
        c.id,
        c.title AS event,
        c.status,
        c.event_date,
        COALESCE(
          (SELECT SUM(tc.quota) FROM ticket_categories tc WHERE tc.concert_id = c.id),
          c.available_tickets
        ) AS capacity,
        COALESCE(
          (SELECT COUNT(*) FROM e_tickets et WHERE et.concert_id = c.id AND et.status IN ('VALID', 'CHECKED_IN')),
          0
        ) AS sold
       FROM concerts c
       WHERE c.eo_id = ?
       ORDER BY c.created_at DESC
       LIMIT 6`,
      [eoId]
    );

    // 5. Transaksi / Pesanan terbaru untuk konser milik EO
    const [recentOrders] = await pool.query(
      `SELECT
        o.id,
        o.booking_code,
        u.name AS customer,
        u.email AS customer_email,
        c.title AS event,
        o.total_amount AS total,
        o.status,
        o.created_at AS date
       FROM ticket_orders o
       JOIN concerts c ON c.id = o.concert_id
       JOIN users u ON u.id = o.user_id
       WHERE c.eo_id = ?
       ORDER BY o.created_at DESC
       LIMIT 6`,
      [eoId]
    );

    // PERBAIKAN: Menyelaraskan key (nama properti) dengan yang diminta Frontend
    const statistics = {
      totalRevenue: Number(orderStat?.total_revenue || 0),
      totalTicketsSold: Number(ticketStat?.tickets_sold || 0),
      totalOrders: Number(orderStat?.total_orders || 0),
      totalConcerts: Number(concertCount?.total_concerts || 0),
    };

    res.json({
      success: true,
      // Frontend mengambil data dari dashboardResult.data, jadi kita bungkus di sini
      data: {
        statistics: statistics,
        upcomingConcerts: salesProgress, // Memasukkan progress konser ke sini agar terbaca
        recentOrders: recentOrders,
      },
      // Tetap pertahankan format lama agar jika ada file lain yang memakainya tidak rusak
      stats: {
        totalKonser: statistics.totalConcerts,
        tiketTerjual: statistics.totalTicketsSold,
        totalPesanan: statistics.totalOrders,
        pendapatan: statistics.totalRevenue,
        checkedIn: Number(ticketStat?.checked_in_attendees || 0)
      },
      salesProgress: salesProgress,
      recentOrders: recentOrders
    });
  } catch (error) {
    console.error('EO dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil dashboard EO'
    });
  }
};

/**
 * Daftar pesanan untuk konser-konser milik EO ini
 */
exports.getEOOrders = async (req, res) => {
  try {
    const eoId = req.user.id;
    const { status, concert_id } = req.query;

    let sql = `
      SELECT
        o.*,
        u.name AS customer_name,
        u.email AS customer_email,
        c.title AS concert_title,
        c.event_date
      FROM ticket_orders o
      JOIN concerts c ON c.id = o.concert_id
      JOIN users u ON u.id = o.user_id
      WHERE c.eo_id = ?
    `;

    const params = [eoId];

    if (status) {
      sql += ' AND o.status = ?';
      params.push(status);
    }

    if (concert_id) {
      sql += ' AND o.concert_id = ?';
      params.push(concert_id);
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
    console.error('EO orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data pesanan EO'
    });
  }
};

/**
 * Daftar peserta konser milik EO (untuk absensi / check-in list)
 */
exports.getEOAttendees = async (req, res) => {
  try {
    const eoId = req.user.id;
    const { concert_id, status } = req.query;

    let sql = `
      SELECT
        et.id,
        et.ticket_code,
        et.status AS ticket_status,
        et.checked_in_at,
        u.name AS attendee_name,
        u.email AS attendee_email,
        c.id AS concert_id,
        c.title AS concert_title,
        tc.name AS category_name,
        o.booking_code
      FROM e_tickets et
      JOIN concerts c ON c.id = et.concert_id
      JOIN users u ON u.id = et.user_id
      JOIN ticket_categories tc ON tc.id = et.ticket_category_id
      JOIN ticket_orders o ON o.id = et.order_id
      WHERE c.eo_id = ?
    `;

    const params = [eoId];

    if (concert_id) {
      sql += ' AND c.id = ?';
      params.push(concert_id);
    }

    if (status) {
      sql += ' AND et.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY et.created_at DESC';

    const [attendees] = await pool.query(sql, params);

    res.json({
      success: true,
      total: attendees.length,
      attendees,
      data: attendees
    });
  } catch (error) {
    console.error('EO attendees error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil daftar peserta'
    });
  }
};

/**
 * Riwayat scan check-in untuk konser milik EO
 */
exports.getEOScanLogs = async (req, res) => {
  try {
    const eoId = req.user.id;

    let scanLogs = [];
    try {
      const [logs] = await pool.query(
        `SELECT
          sl.*,
          c.title AS concert_title,
          et.ticket_code,
          u.name AS attendee_name,
          scanner.name AS scanner_name
         FROM ticket_scan_logs sl
         JOIN concerts c ON c.id = sl.concert_id
         JOIN e_tickets et ON et.id = sl.ticket_id
         JOIN users u ON u.id = et.user_id
         LEFT JOIN users scanner ON scanner.id = sl.scanned_by
         WHERE c.eo_id = ?
         ORDER BY sl.scanned_at DESC
         LIMIT 50`,
        [eoId]
      );
      scanLogs = logs;
    } catch (e) {
      scanLogs = [];
    }

    res.json({
      success: true,
      total: scanLogs.length,
      data: scanLogs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil riwayat scan'
    });
  }
};