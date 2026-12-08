
const pool = require("../config/database");

// ==========================================
// HELPER VALIDASI
// ==========================================
const isValidPositiveId = (value) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0;
};

const isValidPrice = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0;
};

const isValidQuota = (value) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0;
};

const isValidZoneType = (value) => {
  return ["SEATING", "STANDING"].includes(
    String(value || "").toUpperCase()
  );
};

const getAllowedZones = (layout) => {
  const layouts = {
    SINGLE_ZONE: ["ALL"],
    TWO_ZONES: ["FRONT", "REAR"],
    THREE_ZONES: ["FRONT", "MIDDLE", "REAR"],
  };

  return layouts[layout] || null;
};

// ==========================================
// HELPER CEK AKSES KONSER
// ==========================================
const checkConcertAccess = async (
  connection,
  concertId,
  user,
  lock = false
) => {
  let query = `
    SELECT *
    FROM concerts
    WHERE id = ?
  `;

  const params = [concertId];

  if (user.role === "EO") {
    query += " AND eo_id = ?";
    params.push(user.id);
  }

  if (lock) {
    query += " FOR UPDATE";
  }

  const [rows] = await connection.query(query, params);

  return rows[0] || null;
};

// ==========================================
// HELPER CEK STATUS KONSER
// ==========================================
const canManageCategory = (concert, user) => {
  if (user.role === "ADMIN") {
    return true;
  }

  return ["DRAFT", "PENDING_REVIEW"].includes(concert.status);
};

// ==========================================
// HELPER VALIDASI ZONA
// ==========================================
const validateZone = (zone, layout) => {
  const allowedZones = getAllowedZones(layout);

  if (!allowedZones) {
    throw new Error("Layout venue tidak valid.");
  }

  const selectedZone = String(
    zone || (layout === "SINGLE_ZONE" ? "ALL" : "")
  )
    .trim()
    .toUpperCase();

  if (!allowedZones.includes(selectedZone)) {
    throw new Error(
      `Zona harus sesuai layout venue: ${allowedZones.join(", ")}.`
    );
  }

  return selectedZone;
};

// ==========================================
// HELPER GENERATE KURSI
// ==========================================
const generateSeats = async (
  connection,
  concertId,
  categoryId,
  categoryName,
  quantity,
  startNumber = 1
) => {
  const prefix =
    String(categoryName)
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 8) || "SEAT";

  const categoryCode = String(categoryId).padStart(3, "0");

  let totalCreated = 0;

  for (let start = 0; start < quantity; start += 500) {
    const batchSize = Math.min(500, quantity - start);

    const rows = Array.from(
      { length: batchSize },
      (_, index) => {
        const seatNumber = startNumber + start + index;

        return [
          concertId,
          categoryId,
          `${prefix}-${categoryCode}-${String(seatNumber).padStart(3, "0")}`,
          "AVAILABLE",
        ];
      }
    );

    const placeholders = rows
      .map(() => "(?, ?, ?, ?)")
      .join(", ");

    await connection.query(
      `
        INSERT INTO concert_seats (
          concert_id,
          ticket_category_id,
          seat_code,
          status
        )
        VALUES ${placeholders}
      `,
      rows.flat()
    );

    totalCreated += batchSize;
  }

  return totalCreated;
};

// ==========================================
// HELPER HITUNG KURSI
// ==========================================
const getSeatStats = async (connection, categoryId) => {
  const [rows] = await connection.query(
    `
      SELECT
        COUNT(*) AS total_seats,
        COALESCE(
          SUM(
            CASE
              WHEN status <> 'AVAILABLE' THEN 1
              ELSE 0
            END
          ),
          0
        ) AS unavailable_seats
      FROM concert_seats
      WHERE ticket_category_id = ?
    `,
    [categoryId]
  );

  return {
    total: Number(rows[0].total_seats || 0),
    unavailable: Number(rows[0].unavailable_seats || 0),
  };
};

// ==========================================
// HELPER SINKRONISASI TOTAL KONSER
// ==========================================
const syncConcertTotals = async (connection, concertId) => {
  await connection.query(
    `
      UPDATE concerts
      SET
        available_tickets = (
          SELECT COALESCE(SUM(quota), 0)
          FROM ticket_categories
          WHERE concert_id = ?
        ),
        price = (
          SELECT COALESCE(MIN(price), 0)
          FROM ticket_categories
          WHERE concert_id = ?
        )
      WHERE id = ?
    `,
    [concertId, concertId, concertId]
  );
};

// ==========================================
// HELPER HITUNG TIKET TERJUAL DAN PENDING
// ==========================================
const getCommittedTickets = async (connection, categoryId) => {
  const [soldRows] = await connection.query(
    `
      SELECT COUNT(*) AS total
      FROM e_tickets
      WHERE ticket_category_id = ?
        AND status IN ('VALID', 'CHECKED_IN')
    `,
    [categoryId]
  );

  const [pendingRows] = await connection.query(
    `
      SELECT COALESCE(SUM(oi.quantity), 0) AS total
      FROM order_items oi
      INNER JOIN ticket_orders o ON o.id = oi.order_id
      WHERE oi.ticket_category_id = ?
        AND o.status = 'PENDING'
        AND o.expires_at > NOW()
    `,
    [categoryId]
  );

  return {
    sold: Number(soldRows[0].total || 0),
    pending: Number(pendingRows[0].total || 0),
  };
};

// ==========================================
// HELPER SINKRONISASI KURSI SEATING
// ==========================================
const syncSeatingSeats = async (
  connection,
  concertId,
  categoryId,
  categoryName,
  quota
) => {
  const stats = await getSeatStats(connection, categoryId);

  const requiredAvailable = quota - stats.unavailable;
  const existingAvailable = stats.total - stats.unavailable;

  if (requiredAvailable < 0) {
    throw new Error(
      "Kuota tidak boleh lebih kecil dari jumlah kursi yang sudah digunakan."
    );
  }

  if (requiredAvailable < existingAvailable) {
    const seatsToDelete =
      existingAvailable - requiredAvailable;

    await connection.query(
      `
        DELETE FROM concert_seats
        WHERE ticket_category_id = ?
          AND status = 'AVAILABLE'
        ORDER BY id DESC
        LIMIT ?
      `,
      [categoryId, seatsToDelete]
    );
  }

  if (requiredAvailable > existingAvailable) {
    const seatsToCreate =
      requiredAvailable - existingAvailable;

    const [lastSeat] = await connection.query(
      `
        SELECT COALESCE(
          MAX(
            CAST(
              SUBSTRING_INDEX(seat_code, '-', -1)
              AS UNSIGNED
            )
          ),
          0
        ) AS last_number
        FROM concert_seats
        WHERE ticket_category_id = ?
      `,
      [categoryId]
    );

    const startNumber =
      Number(lastSeat[0].last_number) + 1;

    await generateSeats(
      connection,
      concertId,
      categoryId,
      categoryName,
      seatsToCreate,
      startNumber
    );
  }

  return quota;
};

// ==========================================
// GET CATEGORIES BY CONCERT
// ==========================================
exports.getCategoriesByConcert = async (req, res) => {
  try {
    const concertId = Number(req.params.concertId);

    if (!isValidPositiveId(concertId)) {
      return res.status(400).json({
        success: false,
        message: "ID konser tidak valid.",
      });
    }

    const [categories] = await pool.query(
      `
        SELECT
          tc.*,

          COALESCE(
            (
              SELECT COUNT(*)
              FROM e_tickets et
              WHERE et.ticket_category_id = tc.id
                AND et.status IN ('VALID', 'CHECKED_IN')
            ),
            0
          ) AS sold_tickets,

          COALESCE(
            (
              SELECT SUM(oi.quantity)
              FROM order_items oi
              INNER JOIN ticket_orders o ON o.id = oi.order_id
              WHERE oi.ticket_category_id = tc.id
                AND o.status = 'PENDING'
                AND o.expires_at > NOW()
            ),
            0
          ) AS pending_tickets,

          GREATEST(
            tc.quota
            - COALESCE(
                (
                  SELECT COUNT(*)
                  FROM e_tickets et
                  WHERE et.ticket_category_id = tc.id
                    AND et.status IN ('VALID', 'CHECKED_IN')
                ),
                0
              )
            - COALESCE(
                (
                  SELECT SUM(oi.quantity)
                  FROM order_items oi
                  INNER JOIN ticket_orders o ON o.id = oi.order_id
                  WHERE oi.ticket_category_id = tc.id
                    AND o.status = 'PENDING'
                    AND o.expires_at > NOW()
                ),
                0
              ),
            0
          ) AS available_quota,

          (
            SELECT COUNT(*)
            FROM concert_seats cs
            WHERE cs.ticket_category_id = tc.id
              AND cs.status = 'AVAILABLE'
          ) AS available_seats,

          (
            SELECT COUNT(*)
            FROM concert_seats cs
            WHERE cs.ticket_category_id = tc.id
              AND cs.status = 'RESERVED'
          ) AS reserved_seats,

          (
            SELECT COUNT(*)
            FROM concert_seats cs
            WHERE cs.ticket_category_id = tc.id
              AND cs.status = 'SOLD'
          ) AS sold_seats

        FROM ticket_categories tc
        WHERE tc.concert_id = ?
        ORDER BY tc.price ASC, tc.id ASC
      `,
      [concertId]
    );

    return res.status(200).json({
      success: true,
      total: categories.length,
      data: categories,
    });
  } catch (error) {
    console.error("Get categories error:", error);

    return res.status(500).json({
      success: false,
      message: "Gagal mengambil kategori tiket.",
    });
  }
};

// ==========================================
// GET CATEGORY BY ID
// ==========================================
exports.getCategoryById = async (req, res) => {
  try {
    const categoryId = Number(req.params.id);

    if (!isValidPositiveId(categoryId)) {
      return res.status(400).json({
        success: false,
        message: "ID kategori tidak valid.",
      });
    }

    const [categories] = await pool.query(
      `
        SELECT
          tc.*,
          c.title AS concert_title,
          c.venue_layout,
          c.venue_layout_config,
          c.status AS concert_status,

          COALESCE(
            (
              SELECT COUNT(*)
              FROM e_tickets et
              WHERE et.ticket_category_id = tc.id
                AND et.status IN ('VALID', 'CHECKED_IN')
            ),
            0
          ) AS sold_tickets,

          COALESCE(
            (
              SELECT SUM(oi.quantity)
              FROM order_items oi
              INNER JOIN ticket_orders o ON o.id = oi.order_id
              WHERE oi.ticket_category_id = tc.id
                AND o.status = 'PENDING'
                AND o.expires_at > NOW()
            ),
            0
          ) AS pending_tickets,

          GREATEST(
            tc.quota
            - COALESCE(
                (
                  SELECT COUNT(*)
                  FROM e_tickets et
                  WHERE et.ticket_category_id = tc.id
                    AND et.status IN ('VALID', 'CHECKED_IN')
                ),
                0
              )
            - COALESCE(
                (
                  SELECT SUM(oi.quantity)
                  FROM order_items oi
                  INNER JOIN ticket_orders o ON o.id = oi.order_id
                  WHERE oi.ticket_category_id = tc.id
                    AND o.status = 'PENDING'
                    AND o.expires_at > NOW()
                ),
                0
              ),
            0
          ) AS available_quota

        FROM ticket_categories tc
        INNER JOIN concerts c ON c.id = tc.concert_id
        WHERE tc.id = ?
        LIMIT 1
      `,
      [categoryId]
    );

    if (!categories.length) {
      return res.status(404).json({
        success: false,
        message: "Kategori tiket tidak ditemukan.",
      });
    }

    return res.status(200).json({
      success: true,
      data: categories[0],
    });
  } catch (error) {
    console.error("Get category error:", error);

    return res.status(500).json({
      success: false,
      message: "Gagal mengambil kategori tiket.",
    });
  }
};

// ==========================================
// CREATE CATEGORY
// SEATING = AUTO GENERATE KURSI
// STANDING = TANPA KURSI BERNOMOR
// ==========================================
exports.createCategory = async (req, res) => {
  let connection;

  try {
    const concertId = Number(req.body.concert_id);
    const name = String(req.body.name || "").trim();
    const price = Number(req.body.price);
    const quota = Number(req.body.quota);
    const description = req.body.description || null;
    const benefits = req.body.benefits || null;

    const zoneType = String(
      req.body.zone_type || "SEATING"
    ).toUpperCase();

    if (
      !isValidPositiveId(concertId) ||
      !name ||
      name.length > 100 ||
      req.body.price === undefined ||
      req.body.quota === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Data kategori belum lengkap atau tidak valid.",
      });
    }

    if (!isValidPrice(price)) {
      return res.status(400).json({
        success: false,
        message: "Harga harus berupa angka dan tidak boleh negatif.",
      });
    }

    if (!isValidQuota(quota)) {
      return res.status(400).json({
        success: false,
        message: "Kuota harus berupa bilangan bulat lebih dari 0.",
      });
    }

    if (!isValidZoneType(zoneType)) {
      return res.status(400).json({
        success: false,
        message: "Jenis area harus SEATING atau STANDING.",
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const concert = await checkConcertAccess(
      connection,
      concertId,
      req.user,
      true
    );

    if (!concert) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Konser tidak ditemukan atau bukan milik kamu.",
      });
    }

    if (!canManageCategory(concert, req.user)) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Kategori tidak dapat ditambahkan pada status event ini.",
      });
    }

    const zone = validateZone(
      req.body.zone,
      concert.venue_layout || "SINGLE_ZONE"
    );

    const [duplicate] = await connection.query(
      `
        SELECT id
        FROM ticket_categories
        WHERE concert_id = ?
          AND LOWER(name) = LOWER(?)
        LIMIT 1
      `,
      [concertId, name]
    );

    if (duplicate.length) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Nama kategori sudah digunakan pada event ini.",
      });
    }

    const [result] = await connection.query(
      `
        INSERT INTO ticket_categories (
          concert_id,
          name,
          zone,
          zone_type,
          price,
          description,
          benefits,
          quota
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        concertId,
        name,
        zone,
        zoneType,
        price,
        description,
        benefits,
        quota,
      ]
    );

    const categoryId = result.insertId;

    let totalSeatsCreated = 0;

    if (zoneType === "SEATING") {
      totalSeatsCreated = await generateSeats(
        connection,
        concertId,
        categoryId,
        name,
        quota
      );
    }

    await syncConcertTotals(connection, concertId);

    await connection.commit();

    return res.status(201).json({
      success: true,
      message:
        zoneType === "SEATING"
          ? "Kategori dan kursi berhasil ditambahkan."
          : "Kategori Standing berhasil ditambahkan.",
      data: {
        id: categoryId,
        concert_id: concertId,
        name,
        zone,
        zone_type: zoneType,
        price,
        quota,
        available_quota: quota,
        total_seats_created: totalSeatsCreated,
      },
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Create category rollback:", rollbackError);
      }
    }

    console.error("Create category error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Gagal menambahkan kategori tiket.",
    });
  } finally {
    if (connection) connection.release();
  }
};

// ==========================================
// UPDATE CATEGORY
// SINKRONISASI SEATING / STANDING
// ==========================================
exports.updateCategory = async (req, res) => {
  let connection;

  try {
    const categoryId = Number(req.params.id);

    if (!isValidPositiveId(categoryId)) {
      return res.status(400).json({
        success: false,
        message: "ID kategori tidak valid.",
      });
    }

    const {
      name,
      price,
      description,
      benefits,
      quota,
      zone,
      zone_type,
    } = req.body;

    if (
      name !== undefined &&
      (
        typeof name !== "string" ||
        !name.trim() ||
        name.trim().length > 100
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Nama kategori tidak valid.",
      });
    }

    if (price !== undefined && !isValidPrice(price)) {
      return res.status(400).json({
        success: false,
        message: "Harga kategori tidak valid.",
      });
    }

    if (quota !== undefined && !isValidQuota(quota)) {
      return res.status(400).json({
        success: false,
        message: "Kuota harus berupa bilangan bulat lebih dari 0.",
      });
    }

    if (
      zone_type !== undefined &&
      !isValidZoneType(zone_type)
    ) {
      return res.status(400).json({
        success: false,
        message: "Jenis area harus SEATING atau STANDING.",
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [categoryRows] = await connection.query(
      `
        SELECT *
        FROM ticket_categories
        WHERE id = ?
        FOR UPDATE
      `,
      [categoryId]
    );

    if (!categoryRows.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Kategori tiket tidak ditemukan.",
      });
    }

    const category = categoryRows[0];
    const concertId = category.concert_id;

    const concert = await checkConcertAccess(
      connection,
      concertId,
      req.user,
      true
    );

    if (!concert) {
      await connection.rollback();

      return res.status(403).json({
        success: false,
        message: "Tidak memiliki akses ke kategori ini.",
      });
    }

    if (!canManageCategory(concert, req.user)) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Kategori tidak dapat diedit pada status event ini.",
      });
    }

    const updatedName =
      name !== undefined ? name.trim() : category.name;

    const updatedPrice =
      price !== undefined ? Number(price) : Number(category.price);

    const updatedQuota =
      quota !== undefined ? Number(quota) : Number(category.quota);

    const updatedZone = validateZone(
      zone !== undefined ? zone : category.zone,
      concert.venue_layout || "SINGLE_ZONE"
    );

    const updatedZoneType = String(
      zone_type !== undefined
        ? zone_type
        : category.zone_type || "SEATING"
    ).toUpperCase();

    if (!isValidZoneType(updatedZoneType)) {
      throw new Error("Jenis area harus SEATING atau STANDING.");
    }

    const [duplicate] = await connection.query(
      `
        SELECT id
        FROM ticket_categories
        WHERE concert_id = ?
          AND LOWER(name) = LOWER(?)
          AND id <> ?
        LIMIT 1
      `,
      [concertId, updatedName, categoryId]
    );

    if (duplicate.length) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Nama kategori sudah digunakan pada event ini.",
      });
    }

    const committed = await getCommittedTickets(
      connection,
      categoryId
    );

    const seatStats = await getSeatStats(
      connection,
      categoryId
    );

    const minimumCommitted =
      committed.sold + committed.pending;

    if (updatedQuota < minimumCommitted) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message:
          "Kuota tidak boleh lebih kecil dari tiket terjual dan pesanan pending.",
        data: {
          tiket_terjual: committed.sold,
          pesanan_pending: committed.pending,
          minimal_kuota: minimumCommitted,
          kuota_diminta: updatedQuota,
        },
      });
    }

    // ======================================
    // JIKA STANDING
    // Tidak boleh ada kursi RESERVED / SOLD
    // ======================================
    if (updatedZoneType === "STANDING") {
      if (seatStats.unavailable > 0) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message:
            "Jenis area tidak dapat diubah menjadi Standing karena masih ada kursi yang direservasi atau terjual.",
          data: {
            kursi_terpakai: seatStats.unavailable,
          },
        });
      }

      // Hapus kursi AVAILABLE karena Standing
      // menggunakan kuota tanpa nomor kursi.
      await connection.query(
        `
          DELETE FROM concert_seats
          WHERE ticket_category_id = ?
            AND status = 'AVAILABLE'
        `,
        [categoryId]
      );
    }

    // ======================================
    // JIKA SEATING
    // Sinkronkan jumlah kursi dengan kuota
    // ======================================
    if (updatedZoneType === "SEATING") {
      if (updatedQuota < seatStats.unavailable) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message:
            "Kuota tidak boleh lebih kecil dari jumlah kursi yang sudah direservasi atau terjual.",
          data: {
            kursi_terpakai: seatStats.unavailable,
            kuota_diminta: updatedQuota,
          },
        });
      }

      await syncSeatingSeats(
        connection,
        concertId,
        categoryId,
        updatedName,
        updatedQuota
      );
    }

    // ======================================
    // UPDATE DATA KATEGORI
    // ======================================
    await connection.query(
      `
        UPDATE ticket_categories
        SET
          name = ?,
          zone = ?,
          zone_type = ?,
          price = ?,
          description = ?,
          benefits = ?,
          quota = ?
        WHERE id = ?
      `,
      [
        updatedName,
        updatedZone,
        updatedZoneType,
        updatedPrice,
        description !== undefined
          ? description
          : category.description,
        benefits !== undefined
          ? benefits
          : category.benefits,
        updatedQuota,
        categoryId,
      ]
    );

    await syncConcertTotals(connection, concertId);

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: "Kategori tiket berhasil diperbarui.",
      data: {
        id: categoryId,
        concert_id: concertId,
        name: updatedName,
        zone: updatedZone,
        zone_type: updatedZoneType,
        price: updatedPrice,
        quota: updatedQuota,
        total_seats:
          updatedZoneType === "SEATING"
            ? updatedQuota
            : 0,
      },
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Update category rollback:", rollbackError);
      }
    }

    console.error("Update category error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Gagal memperbarui kategori tiket.",
    });
  } finally {
    if (connection) connection.release();
  }
};

// ==========================================
// DELETE CATEGORY
// ==========================================
exports.deleteCategory = async (req, res) => {
  let connection;

  try {
    const categoryId = Number(req.params.id);

    if (!isValidPositiveId(categoryId)) {
      return res.status(400).json({
        success: false,
        message: "ID kategori tidak valid.",
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [categoryRows] = await connection.query(
      `
        SELECT *
        FROM ticket_categories
        WHERE id = ?
        FOR UPDATE
      `,
      [categoryId]
    );

    if (!categoryRows.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Kategori tiket tidak ditemukan.",
      });
    }

    const category = categoryRows[0];
    const concertId = category.concert_id;

    const concert = await checkConcertAccess(
      connection,
      concertId,
      req.user,
      true
    );

    if (!concert) {
      await connection.rollback();

      return res.status(403).json({
        success: false,
        message: "Tidak memiliki akses ke kategori ini.",
      });
    }

    if (!canManageCategory(concert, req.user)) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Kategori tidak dapat dihapus pada status event ini.",
      });
    }

    const [tickets] = await connection.query(
      `
        SELECT COUNT(*) AS total
        FROM e_tickets
        WHERE ticket_category_id = ?
      `,
      [categoryId]
    );

    if (Number(tickets[0].total) > 0) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message:
          "Kategori tidak dapat dihapus karena sudah memiliki riwayat e-ticket.",
      });
    }

    const [orders] = await connection.query(
      `
        SELECT COUNT(*) AS total
        FROM order_items
        WHERE ticket_category_id = ?
      `,
      [categoryId]
    );

    if (Number(orders[0].total) > 0) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message:
          "Kategori tidak dapat dihapus karena sudah digunakan dalam pesanan.",
      });
    }

    const [seats] = await connection.query(
      `
        SELECT COUNT(*) AS total
        FROM concert_seats
        WHERE ticket_category_id = ?
          AND status <> 'AVAILABLE'
      `,
      [categoryId]
    );

    if (Number(seats[0].total) > 0) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message:
          "Kategori tidak dapat dihapus karena masih memiliki kursi yang direservasi atau terjual.",
      });
    }

    await connection.query(
      `
        DELETE FROM concert_seats
        WHERE ticket_category_id = ?
          AND status = 'AVAILABLE'
      `,
      [categoryId]
    );

    await connection.query(
      `
        DELETE FROM ticket_categories
        WHERE id = ?
      `,
      [categoryId]
    );

    await syncConcertTotals(connection, concertId);

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: "Kategori tiket dan kursi berhasil dihapus.",
      data: {
        id: categoryId,
        concert_id: concertId,
      },
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Delete category rollback:", rollbackError);
      }
    }

    console.error("Delete category error:", error);

    return res.status(500).json({
      success: false,
      message: "Gagal menghapus kategori tiket.",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
    });
  } finally {
    if (connection) connection.release();
  }
};
