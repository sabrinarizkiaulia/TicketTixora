const pool = require('../config/database');
const crypto = require('crypto');

function generateBookingCode() {
  return `TIX-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

// ==========================================
// 1. CREATE ORDER
// ==========================================
exports.createOrder = async (req, res) => {
  let connection;

  try {
    const userId = req.user?.id;
    const role = req.user?.role;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Silakan login terlebih dahulu' });
    }

    if (role !== 'USER') {
      return res.status(403).json({ success: false, message: 'Hanya pengguna dengan role USER yang dapat membuat pesanan' });
    }

    const concertId = Number(req.body.concert_id || req.body.concertId);
    const categoryId = Number(req.body.ticket_category_id || req.body.categoryId);
    const quantity = Number(req.body.quantity);

    if (
      !Number.isInteger(concertId) || concertId <= 0 ||
      !Number.isInteger(categoryId) || categoryId <= 0 ||
      !Number.isInteger(quantity) || quantity < 1 || quantity > 5
    ) {
      return res.status(400).json({ success: false, message: 'Data konser, kategori, atau jumlah tiket tidak valid' });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [concerts] = await connection.query(`SELECT id, title, status FROM concerts WHERE id = ? FOR UPDATE`, [concertId]);

    if (concerts.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Konser tidak ditemukan' });
    }

    if (concerts[0].status !== 'PUBLISHED') {
      await connection.rollback();
      return res.status(400).json({ success: false, message: 'Konser belum tersedia untuk pembelian tiket' });
    }

    const [categories] = await connection.query(`SELECT id, concert_id, name, price, quota FROM ticket_categories WHERE id = ? AND concert_id = ? FOR UPDATE`, [categoryId, concertId]);

    if (categories.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Kategori tiket tidak ditemukan untuk konser ini' });
    }

    const category = categories[0];
    const price = Number(category.price);
    const quota = Number(category.quota);

    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(quota) || quota < 0) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: 'Harga atau kuota kategori tiket tidak valid' });
    }

    const [soldRows] = await connection.query(`SELECT COUNT(*) AS total FROM e_tickets WHERE ticket_category_id = ? AND status IN ('VALID', 'CHECKED_IN')`, [categoryId]);
    const [pendingRows] = await connection.query(`SELECT COALESCE(SUM(oi.quantity), 0) AS total FROM order_items oi INNER JOIN ticket_orders o ON o.id = oi.order_id WHERE oi.ticket_category_id = ? AND o.status = 'PENDING' AND o.expires_at > NOW()`, [categoryId]);

    const sold = Number(soldRows[0].total || 0);
    const pending = Number(pendingRows[0].total || 0);
    const available = quota - sold - pending;

    if (available < quantity) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: 'Kuota tiket tidak mencukupi', data: { quota, sold, pending, available: Math.max(available, 0), requested: quantity } });
    }

    const totalAmount = Math.round(price * quantity);
    const bookingCode = generateBookingCode();

    const [orderResult] = await connection.query(`INSERT INTO ticket_orders (booking_code, user_id, concert_id, total_amount, status, expires_at) VALUES (?, ?, ?, ?, 'PENDING', DATE_ADD(NOW(), INTERVAL 15 MINUTE))`, [bookingCode, userId, concertId, totalAmount]);
    const orderId = orderResult.insertId;

    await connection.query(`INSERT INTO order_items (order_id, concert_id, ticket_category_id, category_name, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?, ?, ?)`, [orderId, concertId, categoryId, category.name, quantity, price, totalAmount]);

    const [createdOrder] = await connection.query(`SELECT id, booking_code, concert_id, total_amount, status, expires_at, created_at FROM ticket_orders WHERE id = ?`, [orderId]);

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: 'Pesanan berhasil dibuat. Silakan lanjutkan pembayaran.',
      data: { ...createdOrder[0], quantity, ticket_category_id: categoryId, category_name: category.name, unit_price: price }
    });

  } catch (error) {
    if (connection) { try { await connection.rollback(); } catch (e) {} }
    console.error('Create order error:', error);
    return res.status(500).json({ success: false, message: 'Gagal membuat pesanan', error: process.env.NODE_ENV === 'development' ? error.message : undefined });
  } finally {
    if (connection) connection.release();
  }
};

// ==========================================
// 2. GET MY ORDERS
// ==========================================
exports.getMyOrders = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Silakan login terlebih dahulu' });
    }

    const [orders] = await pool.query(
      `SELECT o.id, o.booking_code, o.concert_id, c.title AS concert_title, c.artist, c.venue, c.location, c.event_date, c.event_time, o.total_amount, o.status, o.expires_at, o.paid_at, o.created_at
       FROM ticket_orders o
       LEFT JOIN concerts c ON c.id = o.concert_id
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC`, [userId]
    );

    if (orders.length === 0) {
      return res.json({ success: true, message: 'Belum ada pesanan', data: [] });
    }

    const orderIds = orders.map(order => order.id);
    const placeholders = orderIds.map(() => '?').join(',');

    const [items] = await pool.query(
      `SELECT id, order_id, ticket_category_id, category_name, quantity, unit_price, subtotal
       FROM order_items
       WHERE order_id IN (${placeholders})
       ORDER BY id ASC`, orderIds
    );

    const itemsByOrder = {};
    for (const item of items) {
      if (!itemsByOrder[item.order_id]) itemsByOrder[item.order_id] = [];
      itemsByOrder[item.order_id].push(item);
    }

    const result = orders.map(order => ({ ...order, items: itemsByOrder[order.id] || [] }));

    return res.json({ success: true, total: result.length, data: result });

  } catch (error) {
    console.error('Get my orders error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil data pesanan' });
  }
};

// ==========================================
// 3. GET ORDER BY ID
// ==========================================
exports.getOrderById = async (req, res) => {
  try {
    const orderId = Number(req.params.id);
    const userId = req.user?.id;
    const role = req.user?.role;

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({ success: false, message: 'ID pesanan tidak valid' });
    }

    const [orders] = await pool.query(
      `SELECT o.id, o.booking_code, o.user_id, o.concert_id, o.total_amount, o.status, o.expires_at, o.paid_at, o.created_at, u.name AS customer_name, u.email AS customer_email, c.title AS concert_title, c.artist, c.venue, c.location, c.event_date, c.event_time, c.eo_id
       FROM ticket_orders o
       INNER JOIN users u ON u.id = o.user_id
       LEFT JOIN concerts c ON c.id = o.concert_id
       WHERE o.id = ?
       LIMIT 1`, [orderId]
    );

    if (orders.length === 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }

    const order = orders[0];

    if (role === 'USER' && Number(order.user_id) !== Number(userId)) {
      return res.status(403).json({ success: false, message: 'Kamu tidak memiliki akses ke pesanan ini' });
    }

    if (role === 'EO' && Number(order.eo_id) !== Number(userId)) {
      return res.status(403).json({ success: false, message: 'Kamu tidak memiliki akses ke pesanan ini' });
    }

    const [items] = await pool.query(`SELECT oi.id, oi.ticket_category_id, oi.category_name, oi.quantity, oi.unit_price, oi.subtotal FROM order_items oi WHERE oi.order_id = ? ORDER BY oi.id ASC`, [orderId]);
    
    const [payments] = await pool.query(`SELECT id, provider, transaction_id, redirect_url, payment_type, transaction_status, gross_amount, transaction_time, settlement_time, expiry_time, created_at FROM payment_transactions WHERE order_id = ? ORDER BY id DESC LIMIT 1`, [orderId]);
    
    // Ambil tiket dengan join ke kategori & konser supaya info lengkap untuk e-ticket
    const [tickets] = await pool.query(
      `SELECT
         et.id,
         et.order_item_id,
         et.ticket_category_id,
         et.ticket_code,
         et.qr_token,
         et.status,
         et.checked_in_at,
         et.created_at,
         tc.name AS category_name,
         tc.price AS category_price,
         c.title AS concert_title,
         c.artist,
         c.venue,
         c.location,
         c.event_date,
         c.event_time
       FROM e_tickets et
       LEFT JOIN ticket_categories tc ON tc.id = et.ticket_category_id
       LEFT JOIN concerts c ON c.id = et.concert_id
       WHERE et.order_id = ?
       ORDER BY et.id ASC`,
      [orderId]
    );

    return res.json({
      success: true,
      data: { ...order, items, payment: payments[0] || null, tickets }
    });

  } catch (error) {
    console.error('Get order by ID error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil detail pesanan', error: error.message });
  }
};

// ==========================================
// 4. CANCEL ORDER
// ==========================================
exports.cancelOrder = async (req, res) => {
  let connection;

  try {
    const orderId = Number(req.params.id);
    const userId = req.user?.id;
    const role = req.user?.role;

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({ success: false, message: 'ID pesanan tidak valid' });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [orders] = await connection.query(`SELECT id, user_id, status FROM ticket_orders WHERE id = ? FOR UPDATE`, [orderId]);

    if (orders.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }

    const order = orders[0];

    if (role !== 'ADMIN' && Number(order.user_id) !== Number(userId)) {
      await connection.rollback();
      return res.status(403).json({ success: false, message: 'Kamu tidak memiliki akses untuk membatalkan pesanan ini' });
    }

    if (order.status !== 'PENDING') {
      await connection.rollback();
      return res.status(400).json({ success: false, message: `Pesanan dengan status ${order.status} tidak dapat dibatalkan` });
    }

    await connection.query(`UPDATE ticket_orders SET status = 'CANCELLED' WHERE id = ?`, [orderId]);

    await connection.commit();

    return res.json({
      success: true,
      message: 'Pesanan berhasil dibatalkan',
      data: { order_id: orderId, status: 'CANCELLED' }
    });

  } catch (error) {
    if (connection) { try { await connection.rollback(); } catch (e) {} }
    console.error('Cancel order error:', error);
    return res.status(500).json({ success: false, message: 'Gagal membatalkan pesanan' });
  } finally {
    if (connection) connection.release();
  }
};