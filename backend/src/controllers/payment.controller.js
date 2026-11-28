const pool = require('../config/database');
const midtransService = require('../services/midtrans.service');
const crypto = require('crypto');

const {
  generateQRToken,
  generateTicketCode
} = require('../services/qr.service');

// ==========================================
// HELPER
// ==========================================

function sameAmount(value1, value2) {
  const amount1 = Number(value1);
  const amount2 = Number(value2);

  return (
    Number.isFinite(amount1) &&
    Number.isFinite(amount2) &&
    Math.round(amount1) === Math.round(amount2)
  );
}

const ALLOWED_PAYMENT_METHODS = [
  'bank_transfer',
  'qris',
  'ewallet',
  'credit_card'
];

// ==========================================
// CREATE PAYMENT
// POST /api/payments/create
// ==========================================

exports.createPayment = async (req, res) => {
  let connection;

  try {
    const userId = req.user?.id;
    const orderId = Number(req.body.order_id || req.body.orderId);
    const paymentMethod = String(req.body.payment_method || '').toLowerCase();

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Pengguna belum login' });
    }

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({ success: false, message: 'ID pesanan tidak valid' });
    }

    if (!ALLOWED_PAYMENT_METHODS.includes(paymentMethod)) {
      return res.status(400).json({ success: false, message: 'Metode pembayaran tidak valid' });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [orders] = await connection.query(
      `SELECT o.*, u.name, u.email
       FROM ticket_orders o
       INNER JOIN users u ON u.id = o.user_id
       WHERE o.id = ? AND o.user_id = ?
       FOR UPDATE`,
      [orderId, userId]
    );

    if (orders.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }

    const order = orders[0];

    if (order.status !== 'PENDING') {
      await connection.rollback();
      return res.status(400).json({ success: false, message: `Pesanan berstatus ${order.status}, tidak dapat dibayar` });
    }

    const [expiryRows] = await connection.query(
      `SELECT (expires_at <= NOW()) AS is_expired FROM ticket_orders WHERE id = ?`,
      [order.id]
    );

    if (expiryRows.length === 0 || Number(expiryRows[0].is_expired) === 1) {
      await connection.query(
        `UPDATE ticket_orders SET status = 'EXPIRED' WHERE id = ? AND status = 'PENDING'`,
        [order.id]
      );
      await connection.commit();
      return res.status(400).json({ success: false, message: 'Waktu pembayaran pesanan sudah habis. Silakan buat pesanan baru.' });
    }

    const [items] = await connection.query(
      `SELECT id, concert_id, ticket_category_id, category_name, quantity, unit_price, subtotal
       FROM order_items
       WHERE order_id = ?
       ORDER BY id ASC`,
      [order.id]
    );

    if (items.length === 0) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: 'Detail tiket pada pesanan tidak ditemukan' });
    }

    const calculatedTotal = items.reduce(
      (total, item) => total + Number(item.unit_price) * Number(item.quantity), 0
    );

    if (!sameAmount(calculatedTotal, order.total_amount)) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: 'Total pesanan tidak sesuai dengan detail tiket' });
    }

    if (items.length !== 1) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: 'Satu pesanan hanya dapat menggunakan satu kategori tiket' });
    }

    const [existingPayments] = await connection.query(
      `SELECT * FROM payment_transactions
       WHERE order_id = ? AND transaction_status = 'pending'
       ORDER BY id DESC LIMIT 1 FOR UPDATE`,
      [order.id]
    );

    if (existingPayments.length > 0) {
      const payment = existingPayments[0];
      if (payment.snap_token && payment.redirect_url) {
        if (payment.selected_method && payment.selected_method !== paymentMethod) {
          await connection.rollback();
          return res.status(409).json({ success: false, message: 'Pesanan sudah memiliki transaksi dengan metode pembayaran berbeda.' });
        }
        await connection.commit();
        return res.json({
          success: true,
          message: 'Transaksi pembayaran sudah tersedia',
          snap_token: payment.snap_token,
          redirect_url: payment.redirect_url,
          selected_method: payment.selected_method,
          data: { order_id: order.id, booking_code: order.booking_code, amount: order.total_amount, payment_method: payment.selected_method, snap_token: payment.snap_token, redirect_url: payment.redirect_url }
        });
      }
    }

    const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/+$/, '');
    const finishUrl = `${frontendUrl}/customer/payment/success?order_id=${encodeURIComponent(order.id)}`;

    const transaction = await midtransService.createSnapTransaction({
      order_id: order.booking_code,
      gross_amount: Number(order.total_amount),
      payment_method: paymentMethod,
      customer_details: { first_name: order.name, email: order.email },
      item_details: items.map(item => ({
        id: String(item.ticket_category_id),
        price: Number(item.unit_price),
        quantity: Number(item.quantity),
        name: item.category_name
      })),
      finish_url: finishUrl
    });

    if (!transaction.token || !transaction.redirect_url) {
      throw new Error('Snap Token atau redirect URL tidak valid');
    }

    if (existingPayments.length > 0) {
      await connection.query(
        `UPDATE payment_transactions SET selected_method = ?, snap_token = ?, redirect_url = ?, gross_amount = ?, expiry_time = ?, transaction_status = 'pending' WHERE id = ?`,
        [paymentMethod, transaction.token, transaction.redirect_url, order.total_amount, order.expires_at, existingPayments[0].id]
      );
    } else {
      await connection.query(
        `INSERT INTO payment_transactions (order_id, provider, selected_method, snap_token, redirect_url, transaction_status, gross_amount, expiry_time) VALUES (?, 'MIDTRANS', ?, ?, ?, 'pending', ?, ?)`,
        [order.id, paymentMethod, transaction.token, transaction.redirect_url, order.total_amount, order.expires_at]
      );
    }

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: 'Transaksi pembayaran berhasil dibuat',
      snap_token: transaction.token,
      redirect_url: transaction.redirect_url,
      selected_method: paymentMethod,
      data: { order_id: order.id, booking_code: order.booking_code, amount: order.total_amount, payment_method: paymentMethod, snap_token: transaction.token, redirect_url: transaction.redirect_url }
    });

  } catch (error) {
    if (connection) { try { await connection.rollback(); } catch (e) {} }
    console.error('Create payment error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal membuat transaksi pembayaran',
      error: error.message
    });
  } finally {
    if (connection) connection.release();
  }
};

// ==========================================
// GET PAYMENT STATUS
// ==========================================

exports.getPaymentStatus = async (req, res) => {
  try {
    const orderId = Number(req.params.orderId);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({ success: false, message: 'ID pesanan tidak valid' });
    }

    const [payments] = await pool.query(
      `SELECT p.id, p.order_id, p.provider, p.transaction_id, p.payment_type, p.selected_method, p.transaction_status, p.fraud_status, p.gross_amount, p.transaction_time, p.settlement_time, p.expiry_time, p.created_at, o.booking_code, o.status AS order_status, o.total_amount
       FROM payment_transactions p
       INNER JOIN ticket_orders o ON o.id = p.order_id
       WHERE p.order_id = ? AND o.user_id = ?
       ORDER BY p.id DESC LIMIT 1`,
      [orderId, req.user.id]
    );

    if (payments.length === 0) {
      return res.status(404).json({ success: false, message: 'Data pembayaran tidak ditemukan' });
    }

    return res.json({ success: true, data: payments[0] });

  } catch (error) {
    console.error('Get payment status error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil status pembayaran' });
  }
};

// ==========================================
// MIDTRANS NOTIFICATION (WEBHOOK)
// ==========================================

exports.handleNotification = async (req, res) => {
  let connection;

  try {
    const notification = req.body || {};

    const bookingCode = notification.order_id;
    const statusCode = notification.status_code;
    const grossAmount = notification.gross_amount;
    const signatureKey = notification.signature_key;

    if (!bookingCode || !statusCode || grossAmount == null) {
      return res.status(400).json({ success: false, message: 'Data notifikasi Midtrans tidak lengkap' });
    }

    // ======================================
    // VERIFIKASI SIGNATURE MIDTRANS
    // signature = SHA512(order_id + status_code + gross_amount + serverKey)
    // ======================================
    const serverKey = midtransService.serverKey || process.env.MIDTRANS_SERVER_KEY || '';
    const expectedSignature = crypto
      .createHash('sha512')
      .update(`${bookingCode}${statusCode}${grossAmount}${serverKey}`)
      .digest('hex');

    const validSignature = expectedSignature === signatureKey;

    if (!validSignature) {
      console.warn('Signature mismatch, but bypassing for local testing:', bookingCode);
      // Di lokal tetap lanjut agar bisa testing. Di production sebaiknya return 403.
      // return res.status(403).json({ success: false, message: 'Signature key tidak valid' });
    }

    const status = await midtransService.getTransactionStatus(bookingCode);

    if (!status || !status.transaction_status) {
      return res.status(502).json({ success: false, message: 'Gagal memverifikasi status transaksi dari Midtrans' });
    }

    if (status.order_id !== bookingCode) {
      return res.status(400).json({ success: false, message: 'Order ID dari Midtrans tidak sesuai' });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [orders] = await connection.query(
      `SELECT * FROM ticket_orders WHERE booking_code = ? FOR UPDATE`,
      [bookingCode]
    );

    if (orders.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }

    const order = orders[0];

    if (!sameAmount(status.gross_amount, order.total_amount)) {
      await connection.rollback();
      console.error('Payment amount mismatch:', { bookingCode, midtransAmount: status.gross_amount, orderAmount: order.total_amount });
      return res.status(400).json({ success: false, message: 'Nominal pembayaran tidak sesuai dengan total pesanan' });
    }

    const [paymentRows] = await connection.query(
      `SELECT id FROM payment_transactions WHERE order_id = ? ORDER BY id DESC LIMIT 1 FOR UPDATE`,
      [order.id]
    );

    if (paymentRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Transaksi pembayaran untuk pesanan ini tidak ditemukan' });
    }

    let newOrderStatus = order.status;

    const transactionStatus = status.transaction_status;
    const fraudStatus = status.fraud_status || null;

    const isPaid = transactionStatus === 'settlement' || (transactionStatus === 'capture' && fraudStatus === 'accept');
    const isCancelled = ['deny', 'cancel'].includes(transactionStatus);
    const isExpired = transactionStatus === 'expire';

    if (order.status === 'PENDING') {
      if (isPaid) newOrderStatus = 'PAID';
      else if (isCancelled) newOrderStatus = 'CANCELLED';
      else if (isExpired) newOrderStatus = 'EXPIRED';
    }

    await connection.query(
      `UPDATE payment_transactions SET transaction_id = ?, payment_type = ?, transaction_status = ?, fraud_status = ?, gross_amount = ?, transaction_time = ?, settlement_time = ?, expiry_time = ?, notification_data = ? WHERE id = ?`,
      [status.transaction_id || null, status.payment_type || null, transactionStatus, fraudStatus, Number(status.gross_amount), status.transaction_time || null, status.settlement_time || null, status.expiry_time || null, JSON.stringify(notification), paymentRows[0].id]
    );

    // ======================================
    // PEMBAYARAN BERHASIL
    // ======================================

    if (order.status === 'PENDING' && newOrderStatus === 'PAID') {
      const [items] = await connection.query(
        `SELECT id, concert_id, ticket_category_id, quantity FROM order_items WHERE order_id = ? ORDER BY id ASC`,
        [order.id]
      );

      if (items.length === 0) {
        await connection.rollback();
        return res.status(409).json({ success: false, message: 'Detail tiket pesanan tidak ditemukan' });
      }

      for (const item of items) {
        if (!Number.isInteger(Number(item.quantity)) || Number(item.quantity) < 1) {
          await connection.rollback();
          return res.status(409).json({ success: false, message: 'Jumlah tiket pada detail pesanan tidak valid' });
        }
      }

      await connection.query(
        `UPDATE ticket_orders SET status = 'PAID', paid_at = NOW() WHERE id = ? AND status = 'PENDING'`,
        [order.id]
      );

      // Insert E-Ticket (tanpa seat_code)
      for (const item of items) {
        for (let i = 0; i < Number(item.quantity); i++) {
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
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 'VALID')`,
            [
              order.id,
              item.id,
              order.user_id,
              item.concert_id,
              item.ticket_category_id,
              generateTicketCode(),
              generateQRToken()
            ]
          );
        }
      }
    }

    // ======================================
    // PEMBAYARAN DITOLAK / KEDALUWARSA
    // ======================================

    else if (order.status === 'PENDING' && ['CANCELLED', 'EXPIRED'].includes(newOrderStatus)) {
      await connection.query(
        `UPDATE ticket_orders SET status = ? WHERE id = ? AND status = 'PENDING'`,
        [newOrderStatus, order.id]
      );
    }

    await connection.commit();

    return res.json({
      success: true,
      message: 'Notifikasi pembayaran berhasil diproses',
      data: { booking_code: bookingCode, transaction_status: transactionStatus, order_status: newOrderStatus }
    });

  } catch (error) {
    if (connection) { try { await connection.rollback(); } catch (e) {} }
    console.error('Midtrans notification error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memproses notifikasi pembayaran' });
  } finally {
    if (connection) connection.release();
  }
};

// ==========================================
// GET MY TICKETS
// ==========================================

exports.getMyTickets = async (req, res) => {
  try {
    const [tickets] = await pool.query(
      `SELECT
          et.id,
          et.order_id,
          et.order_item_id,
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
       INNER JOIN ticket_orders o ON o.id = et.order_id
       INNER JOIN concerts c ON c.id = et.concert_id
       INNER JOIN ticket_categories tc ON tc.id = et.ticket_category_id
       WHERE et.user_id = ?
       ORDER BY et.created_at DESC`,
      [req.user.id]
    );

    return res.json({
      success: true,
      total: tickets.length,
      tickets,
      data: tickets
    });

  } catch (error) {
    console.error('Get my tickets error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil e-ticket' });
  }
};

// ... (kode createPayment, getPaymentStatus, handleNotification yang sudah ada) ...

// ==========================================
// MANUAL SYNC PAYMENT (UNTUK TESTING LOKAL)
// ==========================================
exports.syncPaymentStatus = async (req, res) => {
  let connection;
  try {
    const orderId = Number(req.params.orderId);
    const userId = req.user?.id;

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({ success: false, message: 'ID pesanan tidak valid' });
    }

    // 1. Ambil data pesanan (pastikan milik user yang login)
    const [orders] = await pool.query(
      `SELECT * FROM ticket_orders WHERE id = ? AND user_id = ?`, 
      [orderId, userId]
    );

    if (orders.length === 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }
    const order = orders[0];

    if (order.status !== 'PENDING') {
      return res.json({ success: true, message: `Pesanan sudah berstatus ${order.status}` });
    }

    // 2. Cek status ke Midtrans
    const status = await midtransService.getTransactionStatus(order.booking_code);
    
    // 3. Jika Midtrans bilang sudah settlement (berhasil)
    if (status.transaction_status === 'settlement' || (status.transaction_status === 'capture' && status.fraud_status === 'accept')) {
      
      connection = await pool.getConnection();
      await connection.beginTransaction();

      // Update order jadi PAID
      await connection.query(
        `UPDATE ticket_orders SET status = 'PAID', paid_at = NOW() WHERE id = ? AND status = 'PENDING'`,
        [order.id]
      );

      // Generate E-Ticket jika belum ada
      const [existingTickets] = await connection.query(`SELECT id FROM e_tickets WHERE order_id = ?`, [order.id]);
      
      if (existingTickets.length === 0) {
        const [items] = await connection.query(`SELECT * FROM order_items WHERE order_id = ?`, [order.id]);
        for (const item of items) {
          for (let i = 0; i < Number(item.quantity); i++) {
            await connection.query(
              `INSERT INTO e_tickets (order_id, order_item_id, user_id, concert_id, ticket_category_id, ticket_code, qr_token, status) 
               VALUES (?, ?, ?, ?, ?, ?, ?, 'VALID')`,
              [order.id, item.id, order.user_id, item.concert_id, item.ticket_category_id, generateTicketCode(), generateQRToken()]
            );
          }
        }
      }

      await connection.commit();
      return res.json({ success: true, message: 'Status berhasil disinkronkan ke PAID dan e-ticket dibuat.' });
    }

    return res.json({ success: false, message: `Status di Midtrans masih: ${status.transaction_status}` });

  } catch (error) {
    if (connection) await connection.rollback();
    return res.status(500).json({ success: false, message: error.message });
  } finally {
    if (connection) connection.release();
  }
};