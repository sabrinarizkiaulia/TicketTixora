
const pool = require('../config/database');
const midtransService = require('../services/midtrans.service');

const {
  generateQRToken,
  generateTicketCode
} = require('../services/qr.service');

const {
  recordOrderRevenue
} = require('../services/revenue.service');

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

function isPaidStatus(status) {
  return (
    status?.transaction_status === 'settlement' ||
    (
      status?.transaction_status === 'capture' &&
      status?.fraud_status === 'accept'
    )
  );
}

function normalizeDate(value) {
  if (!value) return null;
  return value;
}

/**
 * Membuat e-ticket jika belum tersedia.
 * Fungsi dijalankan di dalam database transaction.
 */
async function createTicketsIfMissing(connection, order) {
  const [existingTickets] = await connection.query(
    `SELECT id
     FROM e_tickets
     WHERE order_id = ?
     LIMIT 1`,
    [order.id]
  );

  if (existingTickets.length > 0) {
    return {
      created: false,
      message: 'E-ticket sudah tersedia'
    };
  }

  const [items] = await connection.query(
    `SELECT *
     FROM order_items
     WHERE order_id = ?
     ORDER BY id ASC`,
    [order.id]
  );

  if (!items.length) {
    throw new Error('Detail tiket pesanan tidak ditemukan');
  }

  for (const item of items) {
    const quantity = Number(item.quantity);

    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new Error('Jumlah tiket pada pesanan tidak valid');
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

  return {
    created: true,
    message: 'E-ticket berhasil dibuat'
  };
}

/**
 * Memperbarui transaksi Midtrans yang terakhir.
 * Jika belum ada, transaksi dibuat agar notifikasi tetap tercatat.
 */
async function savePaymentTransaction(
  connection,
  order,
  status,
  notificationData = null
) {
  const [paymentRows] = await connection.query(
    `SELECT id
     FROM payment_transactions
     WHERE order_id = ?
     ORDER BY id DESC
     LIMIT 1
     FOR UPDATE`,
    [order.id]
  );

  const transactionStatus = status.transaction_status || 'pending';
  const grossAmount = Number(
    status.gross_amount ?? order.total_amount
  );

  if (!Number.isFinite(grossAmount) || grossAmount <= 0) {
    throw new Error('Nominal transaksi Midtrans tidak valid');
  }

  const transactionTime = normalizeDate(status.transaction_time);
  const settlementTime = normalizeDate(status.settlement_time);

  const notificationJson = notificationData
    ? JSON.stringify(notificationData)
    : null;

  if (paymentRows.length > 0) {
    await connection.query(
      `UPDATE payment_transactions
       SET transaction_status = ?,
           transaction_id = ?,
           payment_type = ?,
           fraud_status = ?,
           gross_amount = ?,
           transaction_time = COALESCE(?, transaction_time),
           settlement_time = COALESCE(?, settlement_time),
           notification_data = COALESCE(?, notification_data)
       WHERE id = ?`,
      [
        transactionStatus,
        status.transaction_id || null,
        status.payment_type || null,
        status.fraud_status || null,
        grossAmount,
        transactionTime,
        settlementTime,
        notificationJson,
        paymentRows[0].id
      ]
    );

    return paymentRows[0].id;
  }

  const [result] = await connection.query(
    `INSERT INTO payment_transactions (
      order_id,
      provider,
      transaction_id,
      transaction_status,
      payment_type,
      fraud_status,
      gross_amount,
      transaction_time,
      settlement_time,
      notification_data
    )
    VALUES (?, 'MIDTRANS', ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      order.id,
      status.transaction_id || null,
      transactionStatus,
      status.payment_type || null,
      status.fraud_status || null,
      grossAmount,
      transactionTime,
      settlementTime,
      notificationJson
    ]
  );

  return result.insertId;
}

/**
 * Mengubah pesanan menjadi PAID dan membuat e-ticket.
 * Harus dipanggil di dalam database transaction.
 */
async function processPaidOrder(connection, order, status) {
  if (!isPaidStatus(status)) {
    throw new Error('Status pembayaran belum berhasil');
  }

  if (status.order_id !== order.booking_code) {
    throw new Error('Order ID Midtrans tidak sesuai');
  }

  if (!sameAmount(status.gross_amount, order.total_amount)) {
    throw new Error('Nominal pembayaran tidak sesuai');
  }

  if (!['PENDING', 'PAID'].includes(order.status)) {
    return {
      paid: false,
      ticket_issued: false,
      message: `Pesanan berstatus ${order.status} dan tidak dapat diproses`
    };
  }

  if (order.status === 'PENDING') {
    await connection.query(
      `UPDATE ticket_orders
       SET status = 'PAID',
           paid_at = NOW()
       WHERE id = ?
         AND status = 'PENDING'`,
      [order.id]
    );

    order.status = 'PAID';
  }

  // Pendapatan Admin 10% dan EO 90%.
  await recordOrderRevenue(connection, order.id);

  // E-ticket hanya dibuat satu kali.
  const ticketResult = await createTicketsIfMissing(
    connection,
    order
  );

  return {
    paid: true,
    ticket_issued: true,
    tickets_created: ticketResult.created
  };
}

// ==========================================
// 1. CREATE PAYMENT
// ==========================================

exports.createPayment = async (req, res) => {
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
        message: 'Hanya pengguna yang dapat melakukan pembayaran'
      });
    }

    const orderId = Number(
      req.body?.order_id || req.body?.orderId
    );

    const paymentMethod = String(
      req.body?.payment_method || 'bank_transfer'
    ).trim().toLowerCase();

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID pesanan tidak valid'
      });
    }

    // Ambil pesanan milik pengguna.
    const [orders] = await pool.query(
      `SELECT
        o.id,
        o.booking_code,
        o.user_id,
        o.concert_id,
        o.total_amount,
        o.status,
        o.expires_at,
        c.title AS concert_title
       FROM ticket_orders o
       LEFT JOIN concerts c ON c.id = o.concert_id
       WHERE o.id = ?
         AND o.user_id = ?
       LIMIT 1`,
      [orderId, userId]
    );

    if (!orders.length) {
      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan'
      });
    }

    const order = orders[0];

    if (order.status !== 'PENDING') {
      return res.status(409).json({
        success: false,
        message: `Pesanan tidak dapat dibayar karena statusnya ${order.status}`
      });
    }

    // Periksa waktu kedaluwarsa pesanan.
    const [expiryRows] = await pool.query(
      `SELECT
        expires_at IS NOT NULL
        AND expires_at <= NOW() AS is_expired
       FROM ticket_orders
       WHERE id = ?`,
      [orderId]
    );

    if (Number(expiryRows[0]?.is_expired) === 1) {
      await pool.query(
        `UPDATE ticket_orders
         SET status = 'EXPIRED'
         WHERE id = ?
           AND status = 'PENDING'`,
        [orderId]
      );

      return res.status(409).json({
        success: false,
        message: 'Waktu pembayaran pesanan sudah berakhir'
      });
    }

    const totalAmount = Number(order.total_amount);

    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Total pembayaran tidak valid'
      });
    }

    // Ambil data pelanggan.
    const [users] = await pool.query(
      `SELECT id, name, email
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [userId]
    );

    if (!users.length) {
      return res.status(404).json({
        success: false,
        message: 'Data pengguna tidak ditemukan'
      });
    }

    const user = users[0];

    // Ambil detail item pesanan.
    const [items] = await pool.query(
      `SELECT
        id,
        ticket_category_id,
        category_name,
        quantity,
        unit_price,
        subtotal
       FROM order_items
       WHERE order_id = ?
       ORDER BY id ASC`,
      [orderId]
    );

    if (!items.length) {
      return res.status(409).json({
        success: false,
        message: 'Detail tiket pesanan tidak ditemukan'
      });
    }

    const itemDetails = items.map(item => ({
      id: String(item.ticket_category_id),
      price: Number(item.unit_price),
      quantity: Number(item.quantity),
      name: item.category_name || 'Tiket Konser'
    }));

    for (const item of itemDetails) {
      if (
        !Number.isFinite(item.price) ||
        item.price <= 0 ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1
      ) {
        return res.status(400).json({
          success: false,
          message: 'Detail pembayaran tidak valid'
        });
      }
    }

    const calculatedAmount = itemDetails.reduce(
      (total, item) => total + item.price * item.quantity,
      0
    );

    if (!sameAmount(calculatedAmount, totalAmount)) {
      return res.status(400).json({
        success: false,
        message: 'Total detail pesanan tidak sesuai dengan total pembayaran'
      });
    }

    // Buat transaksi Snap di Midtrans.
    const frontendUrl = (
      process.env.FRONTEND_URL ||
      process.env.CLIENT_URL ||
      'http://localhost:3000'
    ).replace(/\/+$/, '');

    const snap = await midtransService.createSnapTransaction({
      order_id: order.booking_code,
      gross_amount: totalAmount,

      customer_details: {
        first_name: user.name || 'Pelanggan',
        email: user.email
      },

      item_details: itemDetails,

      finish_url:
        `${frontendUrl}/customer/payment/success?order_id=${order.id}`,

      payment_method: paymentMethod
    });

    if (!snap?.token || !snap?.redirect_url) {
      throw new Error('Midtrans tidak memberikan Snap Token yang valid');
    }

    // Simpan transaksi pembayaran ke database.
    await pool.query(
      `INSERT INTO payment_transactions (
        order_id,
        provider,
        snap_token,
        redirect_url,
        transaction_status,
        gross_amount,
        expiry_time,
        selected_method
      )
      VALUES (?, 'MIDTRANS', ?, ?, 'pending', ?, ?, ?)`,
      [
        order.id,
        snap.token,
        snap.redirect_url,
        totalAmount,
        order.expires_at,
        paymentMethod
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Transaksi pembayaran berhasil dibuat',
      data: {
        order_id: order.id,
        booking_code: order.booking_code,
        snap_token: snap.token,
        redirect_url: snap.redirect_url,
        gross_amount: totalAmount
      },
      snap_token: snap.token,
      redirect_url: snap.redirect_url
    });

  } catch (error) {
    console.error('Create payment error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal membuat transaksi pembayaran',
      error: process.env.NODE_ENV === 'development'
        ? error.message
        : undefined
    });
  }
};

// ==========================================
// 2. MIDTRANS NOTIFICATION WEBHOOK
// ==========================================

exports.handleNotification = async (req, res) => {
  let connection;

  try {
    const notification = req.body || {};

    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      fraud_status
    } = notification;

    if (
      !order_id ||
      !status_code ||
      gross_amount === undefined ||
      !signature_key
    ) {
      return res.status(400).json({
        success: false,
        message: 'Data notifikasi Midtrans tidak lengkap'
      });
    }

    // Verifikasi signature dari Midtrans.
    const signatureValid = midtransService.verifySignatureKey(
      String(order_id),
      String(status_code),
      String(gross_amount),
      signature_key
    );

    if (!signatureValid) {
      return res.status(401).json({
        success: false,
        message: 'Signature Key Midtrans tidak valid'
      });
    }

    if (!transaction_status) {
      return res.status(400).json({
        success: false,
        message: 'Status transaksi tidak ditemukan'
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    // Kunci pesanan berdasarkan booking code.
    const [orders] = await connection.query(
      `SELECT *
       FROM ticket_orders
       WHERE booking_code = ?
       LIMIT 1
       FOR UPDATE`,
      [String(order_id)]
    );

    if (!orders.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: 'Pesanan dengan booking code tersebut tidak ditemukan'
      });
    }

    const order = orders[0];

    if (!sameAmount(gross_amount, order.total_amount)) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: 'Nominal notifikasi tidak sesuai dengan pesanan'
      });
    }

    const isPaid = isPaidStatus({
      transaction_status,
      fraud_status
    });

    // Simpan informasi transaksi Midtrans.
    await savePaymentTransaction(
      connection,
      order,
      notification,
      notification
    );

    let result = {
      paid: false,
      ticket_issued: false
    };

    if (isPaid) {
      result = await processPaidOrder(
        connection,
        order,
        {
          ...notification,
          order_id: String(order_id)
        }
      );

    } else if (
      transaction_status === 'expire' &&
      order.status === 'PENDING'
    ) {
      await connection.query(
        `UPDATE ticket_orders
         SET status = 'EXPIRED'
         WHERE id = ?
           AND status = 'PENDING'`,
        [order.id]
      );

    } else if (
      ['cancel', 'deny'].includes(transaction_status) &&
      order.status === 'PENDING'
    ) {
      await connection.query(
        `UPDATE ticket_orders
         SET status = 'CANCELLED'
         WHERE id = ?
           AND status = 'PENDING'`,
        [order.id]
      );
    }

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: 'Notifikasi Midtrans berhasil diproses',
      data: {
        order_id: order.id,
        booking_code: order.booking_code,
        transaction_status,
        order_status: isPaid && result.paid
          ? 'PAID'
          : order.status,
        ticket_issued: result.ticket_issued
      }
    });

  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Notification rollback error:', rollbackError);
      }
    }

    console.error('Midtrans notification error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal memproses notifikasi Midtrans'
    });

  } finally {
    if (connection) connection.release();
  }
};

// ==========================================
// 3. GET PAYMENT STATUS
// ==========================================

exports.getPaymentStatus = async (req, res) => {
  try {
    const orderId = Number(req.params.orderId);
    const userId = req.user?.id;

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID pesanan tidak valid'
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Silakan login terlebih dahulu'
      });
    }

    const [orders] = await pool.query(
      `SELECT
        id,
        booking_code,
        user_id,
        total_amount,
        status,
        expires_at,
        paid_at,
        created_at
       FROM ticket_orders
       WHERE id = ?
         AND user_id = ?
       LIMIT 1`,
      [orderId, userId]
    );

    if (!orders.length) {
      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan'
      });
    }

    const [payments] = await pool.query(
      `SELECT
        id,
        provider,
        transaction_id,
        snap_token,
        redirect_url,
        payment_type,
        transaction_status,
        fraud_status,
        gross_amount,
        transaction_time,
        settlement_time,
        expiry_time,
        selected_method,
        created_at,
        updated_at
       FROM payment_transactions
       WHERE order_id = ?
       ORDER BY id DESC
       LIMIT 1`,
      [orderId]
    );

    return res.json({
      success: true,
      data: {
        order: orders[0],
        payment: payments[0] || null
      }
    });

  } catch (error) {
    console.error('Get payment status error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil status pembayaran'
    });
  }
};

// ==========================================
// 4. GET MY E-TICKETS
// ==========================================

exports.getMyTickets = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Silakan login terlebih dahulu'
      });
    }

    const [tickets] = await pool.query(
      `SELECT
        et.id,
        et.order_id,
        et.order_item_id,
        et.user_id,
        et.concert_id,
        et.ticket_category_id,
        et.ticket_code,
        et.qr_token,
        et.status,
        et.checked_in_at,
        et.created_at,

        o.booking_code,

        oi.category_name,
        oi.unit_price,

        c.title AS concert_title,
        c.artist,
        c.venue,
        c.location,
        c.event_date,
        c.event_time,

        tc.name AS current_category_name

       FROM e_tickets et

       INNER JOIN ticket_orders o
         ON o.id = et.order_id

       LEFT JOIN order_items oi
         ON oi.id = et.order_item_id

       LEFT JOIN concerts c
         ON c.id = et.concert_id

       LEFT JOIN ticket_categories tc
         ON tc.id = et.ticket_category_id

       WHERE et.user_id = ?

       ORDER BY et.created_at DESC, et.id DESC`,
      [userId]
    );

    return res.json({
      success: true,
      total: tickets.length,
      data: tickets
    });

  } catch (error) {
    console.error('Get my tickets error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data e-ticket'
    });
  }
};

// ==========================================
// 5. SYNC PAYMENT STATUS
// ==========================================

exports.syncPaymentStatus = async (req, res) => {
  let connection;

  try {
    const orderId = Number(req.params.orderId);
    const userId = req.user?.id;

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID pesanan tidak valid'
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Pengguna belum login'
      });
    }

    // Pastikan pesanan milik pengguna yang sedang login.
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
      return res.status(409).json({
        success: false,
        message: `Pesanan sudah berstatus ${order.status} dan tidak dapat disinkronkan menjadi PAID`
      });
    }

    // Ambil status transaksi langsung dari Midtrans.
    const status =
      await midtransService.getTransactionStatus(order.booking_code);

    if (!status || !status.transaction_status) {
      return res.status(502).json({
        success: false,
        message: 'Gagal mengambil status pembayaran dari Midtrans'
      });
    }

    if (status.order_id !== order.booking_code) {
      return res.status(400).json({
        success: false,
        message: 'Order ID dari Midtrans tidak sesuai'
      });
    }

    const isPaid = isPaidStatus(status);

    if (!isPaid) {
      return res.json({
        success: false,
        message: `Pembayaran belum berhasil. Status Midtrans: ${status.transaction_status}`
      });
    }

    if (!sameAmount(status.gross_amount, order.total_amount)) {
      return res.status(400).json({
        success: false,
        message: 'Nominal pembayaran tidak sesuai'
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    // Kunci ulang pesanan untuk mencegah perubahan status bersamaan.
    const [lockedOrders] = await connection.query(
      `SELECT *
       FROM ticket_orders
       WHERE id = ? AND user_id = ?
       FOR UPDATE`,
      [orderId, userId]
    );

    if (!lockedOrders.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan'
      });
    }

    const lockedOrder = lockedOrders[0];

    // Pesanan EXPIRED/CANCELLED/REFUNDED tidak boleh menjadi PAID.
    if (!['PENDING', 'PAID'].includes(lockedOrder.status)) {
      await connection.rollback();

      return res.status(409).json({
        success: false,
        message: `Status pesanan sudah berubah menjadi ${lockedOrder.status}. E-ticket tidak dibuat.`
      });
    }

    // Pastikan detail tiket tersedia.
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
        message: 'Detail tiket pada pesanan tidak ditemukan'
      });
    }

    for (const item of items) {
      if (
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) < 1
      ) {
        await connection.rollback();

        return res.status(409).json({
          success: false,
          message: 'Jumlah tiket pada pesanan tidak valid'
        });
      }
    }

    // Ubah status hanya jika masih PENDING.
    if (lockedOrder.status === 'PENDING') {
      await connection.query(
        `UPDATE ticket_orders
         SET status = 'PAID',
             paid_at = NOW()
         WHERE id = ?
           AND status = 'PENDING'`,
        [lockedOrder.id]
      );

      lockedOrder.status = 'PAID';
    }

    // Catat pendapatan Admin 10% dan EO 90%.
    await recordOrderRevenue(connection, lockedOrder.id);

    // Buat e-ticket hanya jika belum tersedia.
    const ticketResult = await createTicketsIfMissing(
      connection,
      lockedOrder
    );

    // Perbarui transaksi pembayaran.
    await savePaymentTransaction(
      connection,
      lockedOrder,
      status
    );

    await connection.commit();

    return res.json({
      success: true,
      message: 'Status pembayaran berhasil disinkronkan. E-ticket tersedia.',
      data: {
        order_id: lockedOrder.id,
        booking_code: lockedOrder.booking_code,
        order_status: 'PAID',
        transaction_status: status.transaction_status,
        tickets_created: ticketResult.created
      }
    });

  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Sync payment rollback error:', rollbackError);
      }
    }

    console.error('Sync payment error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal menyinkronkan status pembayaran',
      error: process.env.NODE_ENV === 'development'
        ? error.message
        : undefined
    });

  } finally {
    if (connection) connection.release();
  }
};
