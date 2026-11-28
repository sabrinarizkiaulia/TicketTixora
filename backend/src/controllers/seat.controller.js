
const pool = require('../config/database');

// ==========================================
// GET SEATS
// GET /api/seats?concert_id=1&ticket_category_id=1
// ==========================================
exports.getSeats = async (req, res) => {
  try {
    const concertId = Number(req.query.concert_id);
    const categoryId = Number(req.query.ticket_category_id);

    if (
      !Number.isInteger(concertId) ||
      concertId <= 0 ||
      !Number.isInteger(categoryId) ||
      categoryId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'concert_id dan ticket_category_id wajib diisi dengan benar'
      });
    }

    // Tandai order yang sudah melewati batas waktu sebagai EXPIRED.
    await pool.query(
      `UPDATE ticket_orders o
       INNER JOIN concert_seats s
         ON s.reserved_order_id = o.id
       SET o.status = 'EXPIRED'
       WHERE o.status = 'PENDING'
         AND o.expires_at <= NOW()
         AND s.concert_id = ?
         AND s.ticket_category_id = ?`,
      [concertId, categoryId]
    );

    // Lepaskan kursi yang reservasinya sudah tidak berlaku.
    // Kursi dari order PAID tidak akan dilepaskan.
    await pool.query(
      `UPDATE concert_seats s
       LEFT JOIN ticket_orders o
         ON o.id = s.reserved_order_id
       SET s.status = 'AVAILABLE',
           s.reserved_order_id = NULL,
           s.reserved_until = NULL
       WHERE s.concert_id = ?
         AND s.ticket_category_id = ?
         AND s.status = 'RESERVED'
         AND (
           s.reserved_until IS NULL
           OR s.reserved_until <= NOW()
         )
         AND (
           o.id IS NULL
           OR o.status IN ('CANCELLED', 'EXPIRED')
           OR (o.status = 'PENDING' AND o.expires_at <= NOW())
         )`,
      [concertId, categoryId]
    );

    const [seats] = await pool.query(
      `SELECT
          s.id,
          s.concert_id,
          s.ticket_category_id,
          s.seat_code,
          s.status,
          CASE
            WHEN s.status = 'RESERVED'
              AND s.reserved_until > NOW()
              THEN s.reserved_until
            ELSE NULL
          END AS reserved_until
       FROM concert_seats s
       WHERE s.concert_id = ?
         AND s.ticket_category_id = ?
       ORDER BY s.seat_code ASC`,
      [concertId, categoryId]
    );

    const summary = {
      total: seats.length,
      available: seats.filter(seat => seat.status === 'AVAILABLE').length,
      reserved: seats.filter(seat => seat.status === 'RESERVED').length,
      sold: seats.filter(seat => seat.status === 'SOLD').length
    };

    return res.json({
      success: true,
      message: 'Data kursi berhasil diambil',
      summary,
      total: seats.length,
      data: seats
    });
  } catch (error) {
    console.error('Get seats error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data kursi'
    });
  }
};


// ==========================================
// CREATE SEATS
// POST /api/seats
// ==========================================
exports.createSeats = async (req, res) => {
  let connection;

  try {
    const userId = req.user?.id;
    const role = req.user?.role;

    const concertId = Number(
      req.body.concert_id || req.body.concertId
    );

    const categoryId = Number(
      req.body.ticket_category_id || req.body.categoryId
    );

    const inputSeats = req.body.seats || req.body.seat_codes;

    if (
      !Number.isInteger(concertId) ||
      concertId <= 0 ||
      !Number.isInteger(categoryId) ||
      categoryId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'ID konser dan kategori tiket tidak valid'
      });
    }

    if (!Array.isArray(inputSeats) || inputSeats.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Daftar kursi wajib diisi'
      });
    }

    if (inputSeats.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Maksimal 500 kursi dalam satu permintaan'
      });
    }

    const seatCodes = inputSeats.map(seat => {
      const code = typeof seat === 'string'
        ? seat
        : seat?.seat_code || seat?.code;

      return String(code || '').trim().toUpperCase();
    });

    if (seatCodes.some(code => !code || code.length > 50)) {
      return res.status(400).json({
        success: false,
        message: 'Kode kursi tidak boleh kosong dan maksimal 50 karakter'
      });
    }

    const uniqueCodes = [...new Set(seatCodes)];

    if (uniqueCodes.length !== seatCodes.length) {
      return res.status(400).json({
        success: false,
        message: 'Terdapat kode kursi yang duplikat'
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [concerts] = await connection.query(
      `SELECT id, eo_id
       FROM concerts
       WHERE id = ?
       FOR UPDATE`,
      [concertId]
    );

    if (concerts.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: 'Konser tidak ditemukan'
      });
    }

    const concert = concerts[0];

    if (
      role !== 'ADMIN' &&
      Number(concert.eo_id) !== Number(userId)
    ) {
      await connection.rollback();

      return res.status(403).json({
        success: false,
        message: 'Kamu tidak memiliki akses untuk mengatur kursi konser ini'
      });
    }

    const [categories] = await connection.query(
      `SELECT id
       FROM ticket_categories
       WHERE id = ? AND concert_id = ?
       FOR UPDATE`,
      [categoryId, concertId]
    );

    if (categories.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: 'Kategori tiket tidak ditemukan pada konser ini'
      });
    }

    let inserted = 0;
    let existing = 0;

    for (const seatCode of uniqueCodes) {
      const [result] = await connection.query(
        `INSERT INTO concert_seats (
          concert_id,
          ticket_category_id,
          seat_code,
          status
        )
        VALUES (?, ?, ?, 'AVAILABLE')
        ON DUPLICATE KEY UPDATE
          seat_code = VALUES(seat_code)`,
        [concertId, categoryId, seatCode]
      );

      if (result.affectedRows === 1) {
        inserted++;
      } else {
        existing++;
      }
    }

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: 'Data kursi berhasil disimpan',
      total: uniqueCodes.length,
      inserted,
      existing
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Create seats rollback error:', rollbackError.message);
      }
    }

    console.error('Create seats error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal membuat data kursi',
      error: process.env.NODE_ENV === 'development'
        ? error.message
        : undefined
    });
  } finally {
    if (connection) connection.release();
  }
};


// ==========================================
// RESERVE SEATS
// POST /api/seats/reserve
// ==========================================
exports.reserveSeats = async (req, res) => {
  let connection;

  try {
    const userId = req.user?.id;
    const orderId = Number(req.body.order_id || req.body.orderId);
    const seatIds = req.body.seat_ids || req.body.seatIds;

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID pesanan tidak valid'
      });
    }

    if (!Array.isArray(seatIds) || seatIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Pilih minimal satu kursi'
      });
    }

    const normalizedIds = seatIds.map(Number);

    if (
      normalizedIds.some(id => !Number.isInteger(id) || id <= 0) ||
      new Set(normalizedIds).size !== normalizedIds.length
    ) {
      return res.status(400).json({
        success: false,
        message: 'Daftar ID kursi tidak valid atau duplikat'
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    // Kunci order dan pastikan order milik user yang login.
    const [orders] = await connection.query(
      `SELECT *
       FROM ticket_orders
       WHERE id = ?
         AND user_id = ?
       FOR UPDATE`,
      [orderId, userId]
    );

    if (orders.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan'
      });
    }

    const order = orders[0];

    if (order.status !== 'PENDING') {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: `Pesanan berstatus ${order.status} dan tidak dapat melakukan reservasi`
      });
    }

    // Periksa masa berlaku order menggunakan waktu database.
    const [expiryRows] = await connection.query(
      `SELECT (expires_at <= NOW()) AS is_expired
       FROM ticket_orders
       WHERE id = ?`,
      [orderId]
    );

    if (Number(expiryRows[0].is_expired) === 1) {
      await connection.query(
        `UPDATE ticket_orders
         SET status = 'EXPIRED'
         WHERE id = ? AND status = 'PENDING'`,
        [orderId]
      );

      await connection.query(
        `UPDATE concert_seats
         SET status = 'AVAILABLE',
             reserved_order_id = NULL,
             reserved_until = NULL
         WHERE reserved_order_id = ?
           AND status = 'RESERVED'`,
        [orderId]
      );

      await connection.commit();

      return res.status(400).json({
        success: false,
        message: 'Pesanan sudah kedaluwarsa. Silakan buat pesanan baru.'
      });
    }

    // Sistem saat ini menggunakan satu kategori untuk satu order.
    const [items] = await connection.query(
      `SELECT
          id,
          concert_id,
          ticket_category_id,
          quantity
       FROM order_items
       WHERE order_id = ?
       FOR UPDATE`,
      [orderId]
    );

    if (items.length !== 1) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: 'Pesanan harus memiliki tepat satu kategori tiket'
      });
    }

    const item = items[0];
    const quantity = Number(item.quantity);

    if (normalizedIds.length !== quantity) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: 'Jumlah kursi harus sama dengan jumlah tiket',
        data: {
          jumlah_tiket: quantity,
          jumlah_kursi_dipilih: normalizedIds.length
        }
      });
    }

    // Bersihkan kursi pilihan yang sudah kedaluwarsa.
    const placeholders = normalizedIds.map(() => '?').join(',');

    await connection.query(
      `UPDATE concert_seats s
       LEFT JOIN ticket_orders old_order
         ON old_order.id = s.reserved_order_id
       SET s.status = 'AVAILABLE',
           s.reserved_order_id = NULL,
           s.reserved_until = NULL
       WHERE s.id IN (${placeholders})
         AND s.status = 'RESERVED'
         AND (
           s.reserved_until IS NULL
           OR s.reserved_until <= NOW()
         )
         AND (
           old_order.id IS NULL
           OR old_order.status IN ('CANCELLED', 'EXPIRED')
           OR (
             old_order.status = 'PENDING'
             AND old_order.expires_at <= NOW()
           )
         )`,
      normalizedIds
    );

    // Kunci seluruh kursi yang dipilih.
    const [seats] = await connection.query(
      `SELECT
          id,
          concert_id,
          ticket_category_id,
          seat_code,
          status,
          reserved_order_id,
          reserved_until
       FROM concert_seats
       WHERE id IN (${placeholders})
       ORDER BY id ASC
       FOR UPDATE`,
      normalizedIds
    );

    if (seats.length !== normalizedIds.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: 'Sebagian kursi tidak ditemukan'
      });
    }

    for (const seat of seats) {
      if (
        Number(seat.concert_id) !== Number(item.concert_id) ||
        Number(seat.ticket_category_id) !==
          Number(item.ticket_category_id)
      ) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: `Kursi ${seat.seat_code} tidak sesuai dengan konser atau kategori tiket`
        });
      }

      const isReservedByAnotherOrder =
        seat.status === 'RESERVED' &&
        Number(seat.reserved_order_id) !== orderId;

      const isUnavailable =
        seat.status === 'SOLD' ||
        isReservedByAnotherOrder ||
        !['AVAILABLE', 'RESERVED'].includes(seat.status);

      if (isUnavailable) {
        await connection.rollback();

        return res.status(409).json({
          success: false,
          message: `Kursi ${seat.seat_code} sudah tidak tersedia`,
          seat_code: seat.seat_code
        });
      }
    }

    // Lepaskan kursi lama milik order ini yang tidak dipilih lagi.
    await connection.query(
      `UPDATE concert_seats
       SET status = 'AVAILABLE',
           reserved_order_id = NULL,
           reserved_until = NULL
       WHERE reserved_order_id = ?
         AND status = 'RESERVED'
         AND id NOT IN (${placeholders})`,
      [orderId, ...normalizedIds]
    );

    // Reservasi kursi pilihan untuk order ini.
    await connection.query(
      `UPDATE concert_seats
       SET status = 'RESERVED',
           reserved_order_id = ?,
           reserved_until = ?
       WHERE id IN (${placeholders})`,
      [orderId, order.expires_at, ...normalizedIds]
    );

    await connection.commit();

    return res.json({
      success: true,
      message: 'Kursi berhasil direservasi',
      data: {
        order_id: orderId,
        jumlah_kursi: seats.length,
        seats: seats.map(seat => ({
          id: seat.id,
          seat_code: seat.seat_code,
          status: 'RESERVED'
        }))
      }
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Reserve seats rollback error:', rollbackError.message);
      }
    }

    console.error('Reserve seats error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal melakukan reservasi kursi',
      error: process.env.NODE_ENV === 'development'
        ? error.message
        : undefined
    });
  } finally {
    if (connection) connection.release();
  }
};


// ==========================================
// RELEASE SEATS
// POST /api/seats/release
// ==========================================
exports.releaseSeats = async (req, res) => {
  let connection;

  try {
    const userId = req.user?.id;
    const orderId = Number(req.body.order_id || req.body.orderId);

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
         AND user_id = ?
       FOR UPDATE`,
      [orderId, userId]
    );

    if (orders.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan'
      });
    }

    if (orders[0].status !== 'PENDING') {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: `Kursi hanya dapat dilepas untuk pesanan yang masih pending`
      });
    }

    const [result] = await connection.query(
      `UPDATE concert_seats
       SET status = 'AVAILABLE',
           reserved_order_id = NULL,
           reserved_until = NULL
       WHERE reserved_order_id = ?
         AND status = 'RESERVED'`,
      [orderId]
    );

    await connection.commit();

    return res.json({
      success: true,
      message: 'Reservasi kursi berhasil dilepaskan',
      data: {
        order_id: orderId,
        released_seats: result.affectedRows
      }
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Release seats rollback error:', rollbackError.message);
      }
    }

    console.error('Release seats error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal melepaskan reservasi kursi'
    });
  } finally {
    if (connection) connection.release();
  }
};
