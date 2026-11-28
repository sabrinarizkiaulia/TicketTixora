const pool = require('../config/database');

/**
 * Dashboard Pengguna: Statistik, konser mendatang, pesanan terbaru, dan favorit
 */
exports.getUserDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    // 1. Hitung total pesanan
    const [[orderStat]] = await pool.query(
      `SELECT COUNT(*) AS total_orders
       FROM ticket_orders
       WHERE user_id = ?`,
      [userId]
    );

    // 2. Hitung tiket aktif (VALID)
    const [[ticketStat]] = await pool.query(
      `SELECT COUNT(*) AS active_tickets
       FROM e_tickets
       WHERE user_id = ? AND status = 'VALID'`,
      [userId]
    );

    // 3. Hitung total favorit
    let totalFavorites = 0;
    try {
      const [[favStat]] = await pool.query(
        `SELECT COUNT(*) AS total_favorites
         FROM user_favorites
         WHERE user_id = ?`,
        [userId]
      );
      totalFavorites = favStat?.total_favorites || 0;
    } catch (e) {
      // Jika tabel belum dimigrasi
      totalFavorites = 0;
    }

    // 4. Ambil 5 pesanan terbaru
    const [recentOrders] = await pool.query(
      `SELECT
        o.id,
        o.booking_code,
        o.total_amount,
        o.status,
        o.created_at,
        c.title AS concert_title,
        c.artist,
        c.event_date,
        c.location,
        c.venue
       FROM ticket_orders o
       JOIN concerts c ON c.id = o.concert_id
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC
       LIMIT 5`,
      [userId]
    );

    // 5. Ambil tiket untuk konser mendatang
    const [upcomingTickets] = await pool.query(
      `SELECT
        et.id,
        et.ticket_code,
        et.qr_token,
        et.status,
        c.id AS concert_id,
        c.title,
        c.title AS concert_title,
        c.artist,
        c.event_date,
        c.event_time,
        c.location,
        c.venue,
        tc.name AS category_name
       FROM e_tickets et
       JOIN concerts c ON c.id = et.concert_id
       JOIN ticket_categories tc ON tc.id = et.ticket_category_id
       WHERE et.user_id = ?
         AND et.status = 'VALID'
       ORDER BY c.event_date ASC
       LIMIT 5`,
      [userId]
    );

    // 6. Ambil konser favorit
    let favorites = [];
    try {
      const [favList] = await pool.query(
        `SELECT
          f.id AS favorite_id,
          c.id AS concert_id,
          c.title,
          c.artist,
          c.genre,
          c.image_url,
          c.event_date,
          c.price,
          c.location,
          c.venue
         FROM user_favorites f
         JOIN concerts c ON c.id = f.concert_id
         WHERE f.user_id = ?
         ORDER BY f.created_at DESC
         LIMIT 6`,
        [userId]
      );
      favorites = favList;
    } catch (e) {
      favorites = [];
    }

    const statistics = {
      totalOrders: Number(orderStat?.total_orders || 0),
      total_orders: Number(orderStat?.total_orders || 0),
      activeTickets: Number(ticketStat?.active_tickets || 0),
      active_tickets: Number(ticketStat?.active_tickets || 0),
      totalFavorites: Number(totalFavorites),
      total_favorites: Number(totalFavorites)
    };

    res.json({
      success: true,
      statistics,
      recentOrders,
      recent_orders: recentOrders,
      upcomingTickets,
      upcoming_tickets: upcomingTickets,
      favorites,
      data: {
        statistics,
        recentOrders,
        upcomingTickets,
        favorites
      }
    });
  } catch (error) {
    console.error('User dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data dashboard pengguna'
    });
  }
};

/**
 * Daftar seluruh pesanan milik user yang sedang login
 */
exports.getUserOrders = async (req, res) => {
  try {
    const userId = req.user.id;

    const [orders] = await pool.query(
      `SELECT
        o.id,
        o.booking_code,
        o.total_amount,
        o.status,
        o.created_at,
        o.expires_at,
        o.paid_at,
        c.id AS concert_id,
        c.title AS concert_title,
        c.artist,
        c.image_url,
        c.event_date,
        c.event_time,
        c.location,
        c.venue,
        COALESCE(
          (SELECT SUM(quantity) FROM order_items WHERE order_id = o.id),
          1
        ) AS total_tickets,
        (
          SELECT category_name FROM order_items WHERE order_id = o.id LIMIT 1
        ) AS category_name
       FROM ticket_orders o
       JOIN concerts c ON c.id = o.concert_id
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC`,
      [userId]
    );

    res.json({
      success: true,
      total: orders.length,
      orders,
      data: orders
    });
  } catch (error) {
    console.error('Get user orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil riwayat pesanan'
    });
  }
};

/**
 * Daftar e-ticket milik user yang sedang login
 */
exports.getUserTickets = async (req, res) => {
  try {
    const userId = req.user.id;

    const [tickets] = await pool.query(
      `SELECT
        et.id,
        et.order_id,
        et.ticket_code,
        et.qr_token,
        et.status,
        et.checked_in_at,
        et.created_at,
        o.booking_code,
        c.id AS concert_id,
        c.title AS concert_title,
        c.artist,
        c.image_url,
        c.event_date,
        c.event_time,
        c.location,
        c.venue,
        tc.name AS category_name,
        tc.price AS category_price
       FROM e_tickets et
       JOIN ticket_orders o ON o.id = et.order_id
       JOIN concerts c ON c.id = et.concert_id
       JOIN ticket_categories tc ON tc.id = et.ticket_category_id
       WHERE et.user_id = ?
       ORDER BY et.created_at DESC`,
      [userId]
    );

    res.json({
      success: true,
      total: tickets.length,
      tickets,
      data: tickets
    });
  } catch (error) {
    console.error('Get user tickets error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil e-ticket'
    });
  }
};

/**
 * Daftar konser favorit user
 */
exports.getUserFavorites = async (req, res) => {
  try {
    const userId = req.user.id;

    const [favorites] = await pool.query(
      `SELECT
        f.id AS favorite_id,
        c.id AS concert_id,
        c.title,
        c.artist,
        c.genre,
        c.image_url,
        c.event_date,
        c.price,
        c.location,
        c.venue,
        c.status
       FROM user_favorites f
       JOIN concerts c ON c.id = f.concert_id
       WHERE f.user_id = ?
       ORDER BY f.created_at DESC`,
      [userId]
    );

    res.json({
      success: true,
      total: favorites.length,
      favorites,
      data: favorites
    });
  } catch (error) {
    // Jika tabel user_favorites belum dibuat, fallback kosong tanpa error
    res.json({
      success: true,
      total: 0,
      favorites: [],
      data: []
    });
  }
};

/**
 * Tambah konser ke favorit
 */
exports.addFavorite = async (req, res) => {
  try {
    const userId = req.user.id;
    const concertId = req.params.concertId || req.body.concertId || req.body.concert_id;

    if (!concertId) {
      return res.status(400).json({
        success: false,
        message: 'ID konser wajib diisi'
      });
    }

    await pool.query(
      `INSERT IGNORE INTO user_favorites (user_id, concert_id)
       VALUES (?, ?)`,
      [userId, concertId]
    );

    res.status(201).json({
      success: true,
      message: 'Konser berhasil ditambahkan ke favorit'
    });
  } catch (error) {
    console.error('Add favorite error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menambahkan konser ke favorit'
    });
  }
};

/**
 * Hapus konser dari favorit
 */
exports.removeFavorite = async (req, res) => {
  try {
    const userId = req.user.id;
    const concertId = req.params.concertId;

    await pool.query(
      `DELETE FROM user_favorites
       WHERE user_id = ? AND concert_id = ?`,
      [userId, concertId]
    );

    res.json({
      success: true,
      message: 'Konser berhasil dihapus dari favorit'
    });
  } catch (error) {
    console.error('Remove favorite error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus konser dari favorit'
    });
  }
};

/**
 * Profil user
 */
exports.getUserProfile = async (req, res) => {
  try {
    const [users] = await pool.query(
      `SELECT id, name, email, role, is_active, created_at
       FROM users
       WHERE id = ?`,
      [req.user.id]
    );

    if (!users.length) {
      return res.status(404).json({
        success: false,
        message: 'Pengguna tidak ditemukan'
      });
    }

    res.json({
      success: true,
      user: users[0],
      data: users[0]
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil profil'
    });
  }
};

/**
 * Update profil user
 */
exports.updateUserProfile = async (req, res) => {
  try {
    const { name, email } = req.body;

    if (!name || !email) {
      return res.status(400).json({
        success: false,
        message: 'Nama dan email wajib diisi'
      });
    }

    const trimmedName = String(name).trim();
    const normalizedEmail = String(email).toLowerCase().trim();

    const [existing] = await pool.query(
      'SELECT id FROM users WHERE email = ? AND id != ?',
      [normalizedEmail, req.user.id]
    );

    if (existing.length) {
      return res.status(409).json({
        success: false,
        message: 'Email sudah digunakan akun lain'
      });
    }

    await pool.query(
      'UPDATE users SET name = ?, email = ? WHERE id = ?',
      [trimmedName, normalizedEmail, req.user.id]
    );

    const [users] = await pool.query(
      `SELECT id, name, email, role, is_active, created_at
       FROM users
       WHERE id = ?`,
      [req.user.id]
    );

    res.json({
      success: true,
      message: 'Profil berhasil diperbarui',
      user: users[0],
      data: users[0]
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Gagal memperbarui profil'
    });
  }
};
