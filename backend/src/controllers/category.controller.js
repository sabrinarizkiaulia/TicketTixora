
const pool = require('../config/database');

// ==========================================
// HELPER: VALIDASI ANGKA
// ==========================================
function isValidPositiveId(value) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0;
}

function isValidPrice(value) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0;
}

function isValidQuota(value) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 0;
}

// ==========================================
// GET CATEGORIES BY CONCERT
// GET /api/ticket-categories/concert/:concertId
// ==========================================
exports.getCategoriesByConcert = async (req, res) => {
  try {
    const concertId = Number(req.params.concertId);

    if (!isValidPositiveId(concertId)) {
      return res.status(400).json({
        success: false,
        message: 'ID konser tidak valid'
      });
    }

    const [categories] = await pool.query(
      `SELECT
          tc.*,

          COALESCE((
            SELECT COUNT(*)
            FROM e_tickets et
            WHERE et.ticket_category_id = tc.id
              AND et.status IN ('VALID', 'CHECKED_IN')
          ), 0) AS sold_tickets,

          COALESCE((
            SELECT SUM(oi.quantity)
            FROM order_items oi
            INNER JOIN ticket_orders o
              ON o.id = oi.order_id
            WHERE oi.ticket_category_id = tc.id
              AND o.status = 'PENDING'
              AND o.expires_at > NOW()
          ), 0) AS pending_tickets,

          GREATEST(
            tc.quota
            - COALESCE((
                SELECT COUNT(*)
                FROM e_tickets et
                WHERE et.ticket_category_id = tc.id
                  AND et.status IN ('VALID', 'CHECKED_IN')
              ), 0)
            - COALESCE((
                SELECT SUM(oi.quantity)
                FROM order_items oi
                INNER JOIN ticket_orders o
                  ON o.id = oi.order_id
                WHERE oi.ticket_category_id = tc.id
                  AND o.status = 'PENDING'
                  AND o.expires_at > NOW()
              ), 0),
            0
          ) AS available_quota

       FROM ticket_categories tc
       WHERE tc.concert_id = ?
       ORDER BY tc.price ASC, tc.id ASC`,
      [concertId]
    );

    return res.json({
      success: true,
      total: categories.length,
      data: categories
    });
  } catch (error) {
    console.error('Get categories error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil kategori tiket'
    });
  }
};


// ==========================================
// GET CATEGORY BY ID
// GET /api/ticket-categories/:id
// ==========================================
exports.getCategoryById = async (req, res) => {
  try {
    const categoryId = Number(req.params.id);

    if (!isValidPositiveId(categoryId)) {
      return res.status(400).json({
        success: false,
        message: 'ID kategori tidak valid'
      });
    }

    const [categories] = await pool.query(
      `SELECT
          tc.*,
          c.title AS concert_title,

          COALESCE((
            SELECT COUNT(*)
            FROM e_tickets et
            WHERE et.ticket_category_id = tc.id
              AND et.status IN ('VALID', 'CHECKED_IN')
          ), 0) AS sold_tickets,

          COALESCE((
            SELECT SUM(oi.quantity)
            FROM order_items oi
            INNER JOIN ticket_orders o
              ON o.id = oi.order_id
            WHERE oi.ticket_category_id = tc.id
              AND o.status = 'PENDING'
              AND o.expires_at > NOW()
          ), 0) AS pending_tickets,

          GREATEST(
            tc.quota
            - COALESCE((
                SELECT COUNT(*)
                FROM e_tickets et
                WHERE et.ticket_category_id = tc.id
                  AND et.status IN ('VALID', 'CHECKED_IN')
              ), 0)
            - COALESCE((
                SELECT SUM(oi.quantity)
                FROM order_items oi
                INNER JOIN ticket_orders o
                  ON o.id = oi.order_id
                WHERE oi.ticket_category_id = tc.id
                  AND o.status = 'PENDING'
                  AND o.expires_at > NOW()
              ), 0),
            0
          ) AS available_quota

       FROM ticket_categories tc
       INNER JOIN concerts c ON c.id = tc.concert_id
       WHERE tc.id = ?
       LIMIT 1`,
      [categoryId]
    );

    if (categories.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tiket tidak ditemukan'
      });
    }

    return res.json({
      success: true,
      data: categories[0]
    });
  } catch (error) {
    console.error('Get category error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil kategori tiket'
    });
  }
};


// ==========================================
// CREATE CATEGORY
// POST /api/ticket-categories
// ==========================================
exports.createCategory = async (req, res) => {
  let connection;

  try {
    const concertId = Number(req.body.concert_id);
    const name = String(req.body.name || '').trim();
    const price = Number(req.body.price);
    const quota = Number(req.body.quota);
    const description = req.body.description || null;
    const benefits = req.body.benefits || null;

    if (
      !isValidPositiveId(concertId) ||
      !name ||
      name.length > 100 ||
      req.body.price === undefined ||
      req.body.quota === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: 'Data kategori belum lengkap atau tidak valid'
      });
    }

    if (!isValidPrice(price)) {
      return res.status(400).json({
        success: false,
        message: 'Harga harus berupa angka dan tidak boleh negatif'
      });
    }

    if (!isValidQuota(quota)) {
      return res.status(400).json({
        success: false,
        message: 'Kuota harus berupa bilangan bulat dan tidak boleh negatif'
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    // Kunci konser untuk menjaga konsistensi perubahan kategori.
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
      req.user.role !== 'ADMIN' &&
      Number(concert.eo_id) !== Number(req.user.id)
    ) {
      await connection.rollback();

      return res.status(403).json({
        success: false,
        message: 'Tidak memiliki akses ke konser ini'
      });
    }

    const [result] = await connection.query(
      `INSERT INTO ticket_categories
        (concert_id, name, price, description, benefits, quota)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        concertId,
        name,
        price,
        description,
        benefits,
        quota
      ]
    );

    await connection.query(
      `UPDATE concerts
       SET available_tickets = (
         SELECT COALESCE(SUM(quota), 0)
         FROM ticket_categories
         WHERE concert_id = ?
       )
       WHERE id = ?`,
      [concertId, concertId]
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: 'Kategori tiket berhasil ditambahkan',
      data: {
        id: result.insertId,
        concert_id: concertId,
        name,
        price,
        quota,
        available_quota: quota
      }
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Create category rollback error:', rollbackError.message);
      }
    }

    console.error('Create category error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal menambahkan kategori tiket'
    });
  } finally {
    if (connection) connection.release();
  }
};


// ==========================================
// UPDATE CATEGORY
// PUT /api/ticket-categories/:id
// ==========================================
exports.updateCategory = async (req, res) => {
  let connection;

  try {
    const categoryId = Number(req.params.id);

    if (!isValidPositiveId(categoryId)) {
      return res.status(400).json({
        success: false,
        message: 'ID kategori tidak valid'
      });
    }

    const { name, price, description, benefits, quota } = req.body;

    if (name !== undefined && (
      typeof name !== 'string' ||
      !name.trim() ||
      name.trim().length > 100
    )) {
      return res.status(400).json({
        success: false,
        message: 'Nama kategori tidak valid'
      });
    }

    if (price !== undefined && !isValidPrice(price)) {
      return res.status(400).json({
        success: false,
        message: 'Harga harus berupa angka dan tidak boleh negatif'
      });
    }

    if (quota !== undefined && !isValidQuota(quota)) {
      return res.status(400).json({
        success: false,
        message: 'Kuota harus berupa bilangan bulat dan tidak boleh negatif'
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    // Cari konser pemilik kategori.
    const [categoryInfo] = await connection.query(
      `SELECT id, concert_id
       FROM ticket_categories
       WHERE id = ?`,
      [categoryId]
    );

    if (categoryInfo.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: 'Kategori tiket tidak ditemukan'
      });
    }

    const concertId = categoryInfo[0].concert_id;

    // Urutan penguncian dibuat sama dengan createOrder:
    // konser terlebih dahulu, kemudian kategori.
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

    if (
      req.user.role !== 'ADMIN' &&
      Number(concerts[0].eo_id) !== Number(req.user.id)
    ) {
      await connection.rollback();

      return res.status(403).json({
        success: false,
        message: 'Tidak memiliki akses ke kategori ini'
      });
    }

    const [categories] = await connection.query(
      `SELECT *
       FROM ticket_categories
       WHERE id = ?
       FOR UPDATE`,
      [categoryId]
    );

    if (categories.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: 'Kategori tiket tidak ditemukan'
      });
    }

    const category = categories[0];

    if (quota !== undefined) {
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
      const committedTickets = sold + pending;

      if (quota < committedTickets) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: 'Kuota tidak boleh lebih kecil dari tiket terjual ditambah pesanan yang masih pending',
          data: {
            tiket_terjual: sold,
            pesanan_pending: pending,
            minimal_kuota: committedTickets,
            kuota_diminta: quota
          }
        });
      }
    }

    await connection.query(
      `UPDATE ticket_categories
       SET name = ?,
           price = ?,
           description = ?,
           benefits = ?,
           quota = ?
       WHERE id = ?`,
      [
        name !== undefined ? name.trim() : category.name,
        price !== undefined ? price : category.price,
        description !== undefined ? description : category.description,
        benefits !== undefined ? benefits : category.benefits,
        quota !== undefined ? quota : category.quota,
        categoryId
      ]
    );

    await connection.query(
      `UPDATE concerts
       SET available_tickets = (
         SELECT COALESCE(SUM(quota), 0)
         FROM ticket_categories
         WHERE concert_id = ?
       )
       WHERE id = ?`,
      [concertId, concertId]
    );

    await connection.commit();

    return res.json({
      success: true,
      message: 'Kategori tiket berhasil diperbarui'
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Update category rollback error:', rollbackError.message);
      }
    }

    console.error('Update category error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui kategori tiket'
    });
  } finally {
    if (connection) connection.release();
  }
};


// ==========================================
// DELETE CATEGORY
// DELETE /api/ticket-categories/:id
// ==========================================
exports.deleteCategory = async (req, res) => {
  let connection;

  try {
    const categoryId = Number(req.params.id);

    if (!isValidPositiveId(categoryId)) {
      return res.status(400).json({
        success: false,
        message: 'ID kategori tidak valid'
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [categoryInfo] = await connection.query(
      `SELECT id, concert_id
       FROM ticket_categories
       WHERE id = ?`,
      [categoryId]
    );

    if (categoryInfo.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: 'Kategori tiket tidak ditemukan'
      });
    }

    const concertId = categoryInfo[0].concert_id;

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

    if (
      req.user.role !== 'ADMIN' &&
      Number(concerts[0].eo_id) !== Number(req.user.id)
    ) {
      await connection.rollback();

      return res.status(403).json({
        success: false,
        message: 'Tidak memiliki akses ke kategori ini'
      });
    }

    const [categories] = await connection.query(
      `SELECT id
       FROM ticket_categories
       WHERE id = ?
       FOR UPDATE`,
      [categoryId]
    );

    if (categories.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: 'Kategori tiket tidak ditemukan'
      });
    }

    const [tickets] = await connection.query(
      `SELECT COUNT(*) AS total
       FROM e_tickets
       WHERE ticket_category_id = ?`,
      [categoryId]
    );

    if (Number(tickets[0].total) > 0) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: 'Kategori tidak dapat dihapus karena sudah memiliki riwayat e-ticket'
      });
    }

    const [orders] = await connection.query(
      `SELECT COUNT(*) AS total
       FROM order_items
       WHERE ticket_category_id = ?`,
      [categoryId]
    );

    if (Number(orders[0].total) > 0) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: 'Kategori tidak dapat dihapus karena sudah digunakan dalam pesanan'
      });
    }

    // Hapus data kursi yang masih tersedia untuk kategori ini.
    const [seats] = await connection.query(
      `SELECT COUNT(*) AS total
       FROM concert_seats
       WHERE ticket_category_id = ?
         AND status <> 'AVAILABLE'`,
      [categoryId]
    );

    if (Number(seats[0].total) > 0) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: 'Kategori tidak dapat dihapus karena masih memiliki kursi yang direservasi atau terjual'
      });
    }

    await connection.query(
      `DELETE FROM concert_seats
       WHERE ticket_category_id = ?
         AND status = 'AVAILABLE'`,
      [categoryId]
    );

    await connection.query(
      `DELETE FROM ticket_categories
       WHERE id = ?`,
      [categoryId]
    );

    await connection.query(
      `UPDATE concerts
       SET available_tickets = (
         SELECT COALESCE(SUM(quota), 0)
         FROM ticket_categories
         WHERE concert_id = ?
       )
       WHERE id = ?`,
      [concertId, concertId]
    );

    await connection.commit();

    return res.json({
      success: true,
      message: 'Kategori tiket berhasil dihapus'
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Delete category rollback error:', rollbackError.message);
      }
    }

    console.error('Delete category error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal menghapus kategori tiket'
    });
  } finally {
    if (connection) connection.release();
  }
};
