const pool = require('../config/database');
const midtransService = require('../services/midtrans.service');
const crypto = require('crypto');

const {
  generateQRToken,
  generateTicketCode
} = require('../services/qr.service');

const {
  recordOrderRevenue
} = require('../services/revenue.service');

function generateBookingCode() {
  return `TIX-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function sameAmount(value1, value2) {
  const amount1 = Number(value1);
  const amount2 = Number(value2);

  return (
    Number.isFinite(amount1) &&
    Number.isFinite(amount2) &&
    Math.round(amount1) === Math.round(amount2)
  );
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
      return res.status(401).json({
        success: false,
        message: 'Silakan login terlebih dahulu'
      });
    }

    if (role !== 'USER') {
      return res.status(403).json({
        success: false,
        message: 'Hanya pengguna dengan role USER yang dapat membuat pesanan'
      });
    }

    const concertId = Number(req.body.concert_id || req.body.concertId);
    const categoryId = Number(req.body.ticket_category_id || req.body.categoryId);
    const quantity = Number(req.body.quantity);

    if (
      !Number.isInteger(concertId) || concertId <= 0 ||
      !Number.isInteger(categoryId) || categoryId <= 0 ||
      !Number.isInteger(quantity) || quantity < 1 || quantity > 5
    ) {
      return res.status(400).json({
        success: false,
        message: 'Data konser, kategori, atau jumlah tiket tidak valid'
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [concerts] = await connection.query(
      `SELECT id, title, status
       FROM concerts
       WHERE id = ?
       FOR UPDATE`,
      [concertId]
    );

    if (!concerts.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: 'Konser tidak ditemukan'
      });
    }

    if (concerts[0].status !== 'PUBLISHED') {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: 'Konser belum tersedia untuk pembelian tiket'
      });
    }

    const [categories] = await connection.query(
      `SELECT id, concert_id, name, price, quota
       FROM ticket_categories
       WHERE id = ? AND concert_id = ?
       FOR UPDATE`,
      [categoryId, concertId]
    );

    if (!categories.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: 'Kategori tiket tidak ditemukan untuk konser ini'
      });
    }

    const category = categories[0];
    const price = Number(category.price);
    const quota = Number(category.quota);

    if (
      !Number.isFinite(price) || price <= 0 ||
      !Number.isFinite(quota) || quota < 0
    ) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: 'Harga atau kuota kategori tiket tidak valid'
      });
    }

    const [soldRows] = await connection.query(
      `SELECT COUNT(*) AS total
       FROM e_tickets
       WHERE ticket_category_id = ?
         AND status IN ('VALID', 'CHECKED_IN')`,
      [categoryId]
    );

    const [pendingRows] = await connection.query(
      `SELECT COALESCE(SUM(oi.quantity), 0) AS total
       FROM order_items oi
       INNER JOIN ticket_orders o ON o.id = oi.order_id
       WHERE oi.ticket_category_id = ?
         AND o.status = 'PENDING'
         AND o.expires_at > NOW()`,
      [categoryId]
    );

    const sold = Number(soldRows[0].total || 0);
    const pending = Number(pendingRows[0].total || 0);
    const available = quota - sold - pending;

    if (available < quantity) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: 'Kuota tiket tidak mencukupi',
        data: {
          quota,
          sold,
          pending,
          available: Math.max(available, 0),
          requested: quantity
        }
      });
    }

    const totalAmount = Math.round(price * quantity);
    const bookingCode = generateBookingCode();

    const [orderResult] = await connection.query(
      `INSERT INTO ticket_orders (
        booking_code,
        user_id,
        concert_id,
        total_amount,
        status,
        expires_at
      )
      VALUES (?, ?, ?, ?, 'PENDING', DATE_ADD(NOW(), INTERVAL 15 MINUTE))`,
      [bookingCode, userId, concertId, totalAmount]
    );

    const orderId = orderResult.insertId;

    await connection.query(
      `INSERT INTO order_items (
        order_id,
        concert_id,
        ticket_category_id,
        category_name,
        quantity,
        unit_price,
        subtotal
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        concertId,
        categoryId,
        category.name,
        quantity,
        price,
        totalAmount
      ]
    );

    const [createdOrder] = await connection.query(
      `SELECT
        id,
        booking_code,
        concert_id,
        total_amount,
        status,
        expires_at,
        created_at
       FROM ticket_orders
       WHERE id = ?`,
      [orderId]
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: 'Pesanan berhasil dibuat. Silakan lanjutkan pembayaran.',
      data: {
        ...createdOrder[0],
        quantity,
        ticket_category_id: categoryId,
        category_name: category.name,
        unit_price: price
      }
    });

  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (e) {}
    }

    console.error('Create order error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal membuat pesanan',
      error: process.env.NODE_ENV === 'development'
        ? error.message
        : undefined
    });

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
      return res.status(401).json({
        success: false,
        message: 'Silakan login terlebih dahulu'
      });
    }

    const [orders] = await pool.query(
      `SELECT
        o.id,
        o.booking_code,
        o.concert_id,
        c.title AS concert_title,
        c.artist,
        c.venue,
        c.location,
        c.event_date,
        c.event_time,
        o.total_amount,
        o.status,
        o.expires_at,
        o.paid_at,
        o.created_at
       FROM ticket_orders o
       LEFT JOIN concerts c ON c.id = o.concert_id
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC`,
      [userId]
    );

    if (!orders.length) {
      return res.json({
        success: true,
        message: 'Belum ada pesanan',
        data: []
      });
    }

    const orderIds = orders.map(order => order.id);
    const placeholders = orderIds.map(() => '?').join(',');

    const [items] = await pool.query(
      `SELECT
        id,
        order_id,
        ticket_category_id,
        category_name,
        quantity,
        unit_price,
        subtotal
       FROM order_items
       WHERE order_id IN (${placeholders})
       ORDER BY id ASC`,
      orderIds
    );

    const itemsByOrder = {};

    for (const item of items) {
      if (!itemsByOrder[item.order_id]) {
        itemsByOrder[item.order_id] = [];
      }

      itemsByOrder[item.order_id].push(item);
    }

    const result = orders.map(order => ({
      ...order,
      items: itemsByOrder[order.id] || []
    }));

    return res.json({
      success: true,
      total: result.length,
      data: result
    });

  } catch (error) {
    console.error('Get my orders error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data pesanan'
    });
  }
};

// ==========================================
// 3. GET ORDER BY ID (SUDAH DIPERBAIKI TOTAL)
// ==========================================

exports.getOrderById = async (req, res) => {
  try {
    const orderId = Number(req.params.id);
    const userId = req.user?.id;
    const role = req.user?.role;

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID pesanan tidak valid'
      });
    }

    // DETEKTIF GAMBAR: Mencari nama kolom gambar di tabel concerts
    let posterColumn = 'NULL AS concert_poster';
    try {
      const [columns] = await pool.query(`SHOW COLUMNS FROM concerts`);
      const colNames = columns.map(c => c.Field);
      
      if (colNames.includes('poster')) posterColumn = 'c.poster AS concert_poster';
      else if (colNames.includes('image_url')) posterColumn = 'c.image_url AS concert_poster';
      else if (colNames.includes('image')) posterColumn = 'c.image AS concert_poster';
      else if (colNames.includes('poster_url')) posterColumn = 'c.poster_url AS concert_poster';
      else if (colNames.includes('gambar')) posterColumn = 'c.gambar AS concert_poster';
    } catch (e) {
      console.log("Gagal cek kolom DB:", e.message);
    }

    const [orders] = await pool.query(
      `SELECT
        o.id,
        o.booking_code,
        o.user_id,
        o.concert_id,
        o.total_amount,
        o.status,
        o.expires_at,
        o.paid_at,
        o.created_at,
        u.name AS customer_name,
        u.email AS customer_email,
        c.title AS concert_title,
        c.artist,
        c.venue,
        c.location,
        c.event_date,
        c.event_time,
        c.eo_id,
        ${posterColumn}
       FROM ticket_orders o
       INNER JOIN users u ON u.id = o.user_id
       LEFT JOIN concerts c ON c.id = o.concert_id
       WHERE o.id = ?
       LIMIT 1`,
      [orderId]
    );

    if (!orders.length) {
      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan'
      });
    }

    const order = orders[0];

    if (
      role === 'USER' &&
      Number(order.user_id) !== Number(userId)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Kamu tidak memiliki akses ke pesanan ini'
      });
    }

    if (
      role === 'EO' &&
      Number(order.eo_id) !== Number(userId)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Kamu tidak memiliki akses ke pesanan ini'
      });
    }

    const [items] = await pool.query(
      `SELECT
        oi.id,
        oi.ticket_category_id,
        oi.category_name,
        oi.quantity,
        oi.unit_price,
        oi.subtotal
       FROM order_items oi
       WHERE oi.order_id = ?
       ORDER BY oi.id ASC`,
      [orderId]
    );

    const [payments] = await pool.query(
      `SELECT
        id,
        provider,
        transaction_id,
        redirect_url,
        payment_type,
        transaction_status,
        gross_amount,
        transaction_time,
        settlement_time,
        expiry_time,
        created_at
       FROM payment_transactions
       WHERE order_id = ?
       ORDER BY id DESC
       LIMIT 1`,
      [orderId]
    );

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
        c.event_time,
        ${posterColumn}
       FROM e_tickets et
       LEFT JOIN ticket_categories tc
         ON tc.id = et.ticket_category_id
       LEFT JOIN concerts c ON c.id = et.concert_id
       WHERE et.order_id = ?
       ORDER BY et.id ASC`,
      [orderId]
    );

    return res.json({
      success: true,
      data: {
        ...order,
        items,
        payment: payments[0] || null,
        tickets
      }
    });

  } catch (error) {
    console.error('Get order by ID error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil detail pesanan',
      error: error.message
    });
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
      return res.status(400).json({
        success: false,
        message: 'ID pesanan tidak valid'
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [orders] = await connection.query(
      `SELECT id, user_id, status
       FROM ticket_orders
       WHERE id = ?
       FOR UPDATE`,
      [orderId]
    );

    if (!orders.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan'
      });
    }

    const order = orders[0];

    if (
      role !== 'ADMIN' &&
      Number(order.user_id) !== Number(userId)
    ) {
      await connection.rollback();

      return res.status(403).json({
        success: false,
        message: 'Kamu tidak memiliki akses untuk membatalkan pesanan ini'
      });
    }

    if (order.status !== 'PENDING') {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: `Pesanan dengan status ${order.status} tidak dapat dibatalkan`
      });
    }

    await connection.query(
      `UPDATE ticket_orders
       SET status = 'CANCELLED'
       WHERE id = ?`,
      [orderId]
    );

    await connection.commit();

    return res.json({
      success: true,
      message: 'Pesanan berhasil dibatalkan',
      data: {
        order_id: orderId,
        status: 'CANCELLED'
      }
    });

  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (e) {}
    }

    console.error('Cancel order error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal membatalkan pesanan'
    });

  } finally {
    if (connection) connection.release();
  }
};

// ==========================================
// 5. CHECK STATUS & CREATE TICKETS
// ==========================================

exports.checkAndCreateTickets = async (req, res) => {
  let connection;

  try {
    const orderId = Number(req.params.id);
    const userId = req.user?.id;

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID pesanan tidak valid'
      });
    }

    const [orders] = await pool.query(
      `SELECT *
       FROM ticket_orders
       WHERE id = ? AND user_id = ?`,
      [orderId, userId]
    );

    if (!orders.length) {
      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan'
      });
    }

    const order = orders[0];

    if (!['PENDING', 'PAID'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Pesanan berstatus ${order.status} dan tidak dapat diproses`
      });
    }

    const status = await midtransService.getTransactionStatus(
      order.booking_code
    );

    if (!status || !status.transaction_status) {
      return res.status(502).json({
        success: false,
        message: 'Gagal memverifikasi status pembayaran dari Midtrans'
      });
    }

    const isPaid =
      status.transaction_status === 'settlement' ||
      (
        status.transaction_status === 'capture' &&
        status.fraud_status === 'accept'
      );

    if (!isPaid) {
      return res.json({
        success: false,
        message: `Status pembayaran di Midtrans masih: ${status.transaction_status}. Silakan selesaikan pembayaran terlebih dahulu.`
      });
    }

    if (!sameAmount(status.gross_amount, order.total_amount)) {
      return res.status(400).json({
        success: false,
        message: 'Nominal pembayaran tidak sesuai dengan total pesanan'
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [lockedOrders] = await connection.query(
      `SELECT *
       FROM ticket_orders
       WHERE id = ?
       FOR UPDATE`,
      [order.id]
    );

    if (!lockedOrders.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan'
      });
    }

    const lockedOrder = lockedOrders[0];

    if (!['PENDING', 'PAID'].includes(lockedOrder.status)) {
      await connection.rollback();

      return res.status(409).json({
        success: false,
        message: `Pesanan sudah berstatus ${lockedOrder.status} dan tidak dapat diproses menjadi tiket.`
      });
    }

    if (lockedOrder.status === 'PENDING') {
      await connection.query(
        `UPDATE ticket_orders
         SET status = 'PAID', paid_at = NOW()
         WHERE id = ? AND status = 'PENDING'`,
        [lockedOrder.id]
      );
    }

    await recordOrderRevenue(connection, lockedOrder.id);

    const [existingTickets] = await connection.query(
      `SELECT id
       FROM e_tickets
       WHERE order_id = ?`,
      [lockedOrder.id]
    );

    if (existingTickets.length === 0) {
      const [items] = await connection.query(
        `SELECT *
         FROM order_items
         WHERE order_id = ?
         ORDER BY id ASC`,
        [lockedOrder.id]
      );

      if (!items.length) {
        await connection.rollback();

        return res.status(409).json({
          success: false,
          message: 'Detail tiket pesanan tidak ditemukan'
        });
      }

      for (const item of items) {
        const quantity = Number(item.quantity);

        if (!Number.isInteger(quantity) || quantity < 1) {
          await connection.rollback();

          return res.status(409).json({
            success: false,
            message: 'Jumlah tiket pada detail pesanan tidak valid'
          });
        }

        for (let i = 0; i < quantity; i++) {
          await connection.query(
            `INSERT INTO e_tickets (
              order_id,
              order_item_id,
              user_id,
              concert_id,
              ticket_category_id,
              ticket_code,
              qr_token,
              status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, 'VALID')`,
            [
              lockedOrder.id,
              item.id,
              lockedOrder.user_id,
              item.concert_id,
              item.ticket_category_id,
              generateTicketCode(),
              generateQRToken()
            ]
          );
        }
      }
    }

    await connection.query(
      `UPDATE payment_transactions
       SET transaction_status = 'settlement',
           transaction_id = ?,
           payment_type = ?,
           settlement_time = COALESCE(settlement_time, NOW())
       WHERE order_id = ?`,
      [
        status.transaction_id || null,
        status.payment_type || null,
        lockedOrder.id
      ]
    );

    await connection.commit();

    return res.json({
      success: true,
      message: 'Pembayaran berhasil diverifikasi. E-ticket telah tersedia.'
    });

  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (e) {}
    }

    console.error('Check and create tickets error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal memverifikasi pembayaran dan membuat e-ticket',
      error: process.env.NODE_ENV === 'development'
        ? error.message
        : undefined
    });

  } finally {
    if (connection) connection.release();
  }
};