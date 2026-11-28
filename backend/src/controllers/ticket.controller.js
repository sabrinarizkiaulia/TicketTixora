const pool = require('../config/database');

/**
 * Scan QR Code tiket konser saat check-in di venue
 * Hanya dapat dilakukan oleh EO pemilik event atau ADMIN
 */
exports.scanTicket = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const qr_token = req.body.qr_token || req.body.qrToken || req.body.token;
    const ticket_code = req.body.ticket_code || req.body.ticketCode;
    const concert_id = req.body.concert_id || req.body.concertId;

    if (!qr_token && !ticket_code) {
      return res.status(400).json({
        success: false,
        message: 'QR Token atau Kode Tiket wajib disertakan'
      });
    }

    await connection.beginTransaction();

    // 1. Cari tiket berdasarkan qr_token atau ticket_code
    let findQuery = `
      SELECT
        et.*,
        c.title AS concert_title,
        c.artist,
        c.event_date,
        c.event_time,
        c.location,
        c.venue,
        c.eo_id,
        u.name AS attendee_name,
        u.email AS attendee_email,
        tc.name AS category_name,
        o.booking_code,
        o.status AS order_status
      FROM e_tickets et
      JOIN concerts c ON c.id = et.concert_id
      JOIN users u ON u.id = et.user_id
      JOIN ticket_categories tc ON tc.id = et.ticket_category_id
      JOIN ticket_orders o ON o.id = et.order_id
      WHERE ${qr_token ? 'et.qr_token = ?' : 'et.ticket_code = ?'}
      FOR UPDATE
    `;

    const [tickets] = await connection.query(
      findQuery,
      [qr_token || ticket_code]
    );

    if (!tickets.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        valid: false,
        message: 'Tiket tidak ditemukan. QR Code atau token tidak valid'
      });
    }

    const ticket = tickets[0];

    // 2. Validasi kesesuaian konser jika concert_id disediakan
    if (concert_id && Number(ticket.concert_id) !== Number(concert_id)) {
      await connection.rollback();

      // Catat log kesalahan event
      try {
        await pool.query(
          `INSERT INTO ticket_scan_logs (ticket_id, concert_id, scanned_by, scan_result, notes)
           VALUES (?, ?, ?, 'INVALID_EVENT', ?)`,
          [ticket.id, ticket.concert_id, req.user.id, `Tiket milik konser ${ticket.concert_id}, bukan ${concert_id}`]
        );
      } catch (e) {}

      return res.status(400).json({
        success: false,
        valid: false,
        message: `Tiket ini bukan untuk konser yang dipilih. Tiket ini milik konser: ${ticket.concert_title}`
      });
    }

    // 3. Validasi kewenangan EO (EO hanya boleh scan konser miliknya)
    if (req.user.role !== 'ADMIN' && Number(ticket.eo_id) !== Number(req.user.id)) {
      await connection.rollback();

      return res.status(403).json({
        success: false,
        valid: false,
        message: 'Kamu tidak memiliki kewenangan untuk memverifikasi tiket konser ini'
      });
    }

    // 4. Validasi status pembayaran order
    if (ticket.order_status !== 'PAID') {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        valid: false,
        message: `Pembayaran untuk tiket ini belum selesai (Status order: ${ticket.order_status})`
      });
    }

    // 5. Validasi status tiket: jika sudah pernah digunakan
    if (ticket.status === 'CHECKED_IN') {
      await connection.rollback();

      try {
        await pool.query(
          `INSERT INTO ticket_scan_logs (ticket_id, concert_id, scanned_by, scan_result, notes)
           VALUES (?, ?, ?, 'ALREADY_USED', ?)`,
          [ticket.id, ticket.concert_id, req.user.id, `Sudah check-in pada ${ticket.checked_in_at}`]
        );
      } catch (e) {}

      return res.status(409).json({
        success: false,
        valid: false,
        message: `Tiket ini SUDAH DIGUNAKAN sebelumnya pada ${ticket.checked_in_at ? new Date(ticket.checked_in_at).toLocaleString('id-ID') : '-'}`,
        data: {
          ticket_code: ticket.ticket_code,
          attendee_name: ticket.attendee_name,
          category_name: ticket.category_name,
          checked_in_at: ticket.checked_in_at
        }
      });
    }

    // 6. Validasi status tiket: jika dibatalkan
    if (ticket.status === 'CANCELLED') {
      await connection.rollback();

      try {
        await pool.query(
          `INSERT INTO ticket_scan_logs (ticket_id, concert_id, scanned_by, scan_result, notes)
           VALUES (?, ?, ?, 'TICKET_CANCELLED', 'Tiket berstatus dibatalkan')`,
          [ticket.id, ticket.concert_id, req.user.id]
        );
      } catch (e) {}

      return res.status(400).json({
        success: false,
        valid: false,
        message: 'Tiket ini telah dibatalkan dan tidak dapat digunakan'
      });
    }

    // 7. Update status tiket menjadi CHECKED_IN
    await connection.query(
      `UPDATE e_tickets
       SET status = 'CHECKED_IN',
           checked_in_at = NOW()
       WHERE id = ?`,
      [ticket.id]
    );

    // 8. Catat log scan sukses
    try {
      await connection.query(
        `INSERT INTO ticket_scan_logs (ticket_id, concert_id, scanned_by, scan_result, notes)
         VALUES (?, ?, ?, 'SUCCESS', 'Check-in berhasil')`,
        [ticket.id, ticket.concert_id, req.user.id]
      );
    } catch (e) {}

    await connection.commit();

    res.json({
      success: true,
      valid: true,
      message: 'Tiket valid! Check-in berhasil',
      data: {
        ticket_id: ticket.id,
        ticket_code: ticket.ticket_code,
        concert_title: ticket.concert_title,
        attendee_name: ticket.attendee_name,
        attendee_email: ticket.attendee_email,
        category_name: ticket.category_name,
        checked_in_at: new Date()
      }
    });
  } catch (error) {
    await connection.rollback();

    console.error('Scan ticket error:', error);

    res.status(500).json({
      success: false,
      message: 'Gagal memproses validasi tiket'
    });
  } finally {
    connection.release();
  }
};

/**
 * Cek status/validitas QR Token tanpa mengubah status check-in (Preview)
 */
exports.verifyQRToken = async (req, res) => {
  try {
    const qr_token = req.params.qrToken;

    const [tickets] = await pool.query(
      `SELECT
        et.id,
        et.ticket_code,
        et.status,
        et.checked_in_at,
        c.title AS concert_title,
        c.artist,
        c.event_date,
        c.event_time,
        c.location,
        c.venue,
        u.name AS attendee_name,
        tc.name AS category_name
       FROM e_tickets et
       JOIN concerts c ON c.id = et.concert_id
       JOIN users u ON u.id = et.user_id
       JOIN ticket_categories tc ON tc.id = et.ticket_category_id
       WHERE et.qr_token = ?
       LIMIT 1`,
      [qr_token]
    );

    if (!tickets.length) {
      return res.status(404).json({
        success: false,
        valid: false,
        message: 'QR Code tidak terdaftar'
      });
    }

    const ticket = tickets[0];

    res.json({
      success: true,
      valid: ticket.status === 'VALID',
      data: ticket
    });
  } catch (error) {
    console.error('Verify QR error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal memverifikasi QR Code'
    });
  }
};

/**
 * Detail satu tiket berdasarkan ID
 */
exports.getTicketById = async (req, res) => {
  try {
    const [tickets] = await pool.query(
      `SELECT
        et.*,
        c.title AS concert_title,
        c.artist,
        c.image_url,
        c.event_date,
        c.event_time,
        c.location,
        c.venue,
        c.eo_id,
        tc.name AS category_name,
        tc.price AS category_price,
        u.name AS owner_name,
        u.email AS owner_email,
        o.booking_code
       FROM e_tickets et
       JOIN concerts c ON c.id = et.concert_id
       JOIN ticket_categories tc ON tc.id = et.ticket_category_id
       JOIN users u ON u.id = et.user_id
       JOIN ticket_orders o ON o.id = et.order_id
       WHERE et.id = ?
       LIMIT 1`,
      [req.params.id]
    );

    if (!tickets.length) {
      return res.status(404).json({
        success: false,
        message: 'Tiket tidak ditemukan'
      });
    }

    const ticket = tickets[0];

    // Otorisasi: Pengguna hanya boleh melihat tiket miliknya sendiri;
    // EO boleh melihat tiket untuk konsernya; Admin boleh melihat semua.
    if (
      req.user.role === 'USER' &&
      Number(ticket.user_id) !== Number(req.user.id)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Tidak memiliki izin untuk mengakses tiket ini'
      });
    }

    if (
      req.user.role === 'EO' &&
      Number(ticket.eo_id) !== Number(req.user.id) &&
      Number(ticket.user_id) !== Number(req.user.id)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Tidak memiliki izin untuk mengakses tiket ini'
      });
    }

    res.json({
      success: true,
      data: ticket
    });
  } catch (error) {
    console.error('Get ticket detail error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil detail tiket'
    });
  }
};
