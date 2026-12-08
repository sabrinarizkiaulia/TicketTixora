
const pool = require("../config/database");

// ==========================================
// HELPER IMAGE
// ==========================================
const getImageUrl = (file) => {
  if (!file) return null;

  if (file.filename) {
    return `/uploads/${file.filename}`;
  }

  if (file.path) {
    const normalized = file.path.replace(/\\/g, "/");
    const idx = normalized.indexOf("uploads/");

    return idx !== -1
      ? normalized.slice(idx + "uploads".length)
      : `/${normalized}`;
  }

  return null;
};

// ==========================================
// HELPER CEK KEPEMILIKAN EVENT
// ==========================================
const getConcertAccess = async (concertId, user) => {
  let query = `SELECT * FROM concerts WHERE id = ?`;
  const params = [concertId];

  if (user.role === "EO") {
    query += " AND eo_id = ?";
    params.push(user.id);
  }

  query += " LIMIT 1";

  const [rows] = await pool.query(query, params);

  return rows[0] || null;
};

// ==========================================
// HELPER PARSE JSON
// ==========================================
const parseJsonValue = (value, errorMessage) => {
  if (!value) return null;

  if (typeof value === "object") {
    return value;
  }

  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      throw new Error(errorMessage);
    }
  }

  throw new Error(errorMessage);
};

// ==========================================
// HELPER VALIDASI LAYOUT VENUE
// ==========================================
const parseVenueLayoutConfig = (value) => {
  const config = parseJsonValue(
    value,
    "Format konfigurasi layout venue tidak valid."
  );

  if (!config) return null;

  if (typeof config !== "object" || Array.isArray(config)) {
    throw new Error("Konfigurasi layout venue harus berupa object.");
  }

  const allowedTemplates = [
    "rectangle",
    "oval",
    "circle",
    "u-shape",
    "center",
    "runway",
  ];

  if (config.template && !allowedTemplates.includes(config.template)) {
    throw new Error("Template layout venue tidak valid.");
  }

  if (config.zones !== undefined && !Array.isArray(config.zones)) {
    throw new Error("Data zona venue harus berupa array.");
  }

  if (Array.isArray(config.zones)) {
    config.zones.forEach((zone) => {
      if (!zone || typeof zone !== "object") {
        throw new Error("Data zona venue tidak valid.");
      }

      if (!zone.name || !String(zone.name).trim()) {
        throw new Error("Nama zona venue wajib diisi.");
      }

      if (
        zone.type &&
        !["seating", "standing", "SEATING", "STANDING"].includes(zone.type)
      ) {
        throw new Error(`Jenis zona ${zone.name} tidak valid.`);
      }
    });
  }

  return config;
};

// ==========================================
// HELPER PARSE KATEGORI
// ==========================================
const parseCategories = (value) => {
  let categories = value;

  if (
    categories &&
    !Array.isArray(categories) &&
    typeof categories === "object"
  ) {
    categories = Object.values(categories);
  }

  if (typeof categories === "string") {
    try {
      categories = JSON.parse(categories);
    } catch {
      throw new Error("Format data kategori tiket tidak valid.");
    }
  }

  if (!Array.isArray(categories) || categories.length === 0) {
    throw new Error("Tambahkan minimal satu kategori tiket.");
  }

  const normalized = categories.map((category) => {
    const zoneType = String(
      category.zone_type || category.type || "SEATING"
    ).toUpperCase();

    return {
      name: String(category.name || "").trim(),
      zone: String(category.zone || "ALL").trim(),
      zone_type: zoneType,
      price: Number(category.price),
      quota: Number(category.quota),
      description: String(category.description || "").trim(),
      benefits: String(category.benefits || "").trim(),
    };
  });

  const names = normalized.map((category) =>
    category.name.toLowerCase()
  );

  if (normalized.some((category) => !category.name)) {
    throw new Error("Nama kategori tiket wajib diisi.");
  }

  if (normalized.some((category) => category.name.length > 100)) {
    throw new Error("Nama kategori maksimal 100 karakter.");
  }

  if (new Set(names).size !== names.length) {
    throw new Error("Nama kategori tiket tidak boleh sama.");
  }

  if (
    normalized.some(
      (category) =>
        !Number.isFinite(category.price) || category.price < 0
    )
  ) {
    throw new Error("Harga kategori tiket tidak valid.");
  }

  if (
    normalized.some(
      (category) =>
        !Number.isInteger(category.quota) || category.quota <= 0
    )
  ) {
    throw new Error("Kuota setiap kategori harus lebih dari 0.");
  }

  if (
    normalized.some(
      (category) =>
        !["SEATING", "STANDING"].includes(category.zone_type)
    )
  ) {
    throw new Error("Jenis kategori harus SEATING atau STANDING.");
  }

  if (normalized.some((category) => category.zone.length > 20)) {
    throw new Error("Nama zona maksimal 20 karakter.");
  }

  return normalized;
};

// ==========================================
// HELPER TANGGAL & WAKTU
// ==========================================
const isValidDate = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));

const isValidTime = (value) =>
  /^\d{2}:\d{2}(:\d{2})?$/.test(String(value || ""));

// ==========================================
// 1. GET MY CONCERTS
// ==========================================
exports.getMyConcerts = async (req, res) => {
  try {
    let query = `
      SELECT
        c.*,
        COALESCE(
          (
            SELECT SUM(tc.quota)
            FROM ticket_categories tc
            WHERE tc.concert_id = c.id
          ),
          c.available_tickets
        ) AS quota,
        COALESCE(
          (
            SELECT COUNT(*)
            FROM e_tickets et
            WHERE et.concert_id = c.id
            AND et.status IN ('VALID', 'CHECKED_IN')
          ),
          0
        ) AS tickets_sold
      FROM concerts c
    `;

    const params = [];

    if (req.user.role === "EO") {
      query += " WHERE c.eo_id = ?";
      params.push(req.user.id);
    }

    query += " ORDER BY c.created_at DESC";

    const [concerts] = await pool.query(query, params);

    return res.status(200).json({
      success: true,
      message: "Data event berhasil diambil",
      total: concerts.length,
      data: concerts,
    });
  } catch (error) {
    console.error("Get my concerts:", error);

    return res.status(500).json({
      success: false,
      message: "Gagal mengambil daftar event",
    });
  }
};

// ==========================================
// 2. GET MY CONCERT BY ID
// ==========================================
exports.getMyConcertById = async (req, res) => {
  try {
    const { id } = req.params;

    const concert = await getConcertAccess(id, req.user);

    if (!concert) {
      return res.status(404).json({
        success: false,
        message: "Event tidak ditemukan atau bukan milik kamu",
      });
    }

    const [categories] = await pool.query(
      `
        SELECT *
        FROM ticket_categories
        WHERE concert_id = ?
        ORDER BY price ASC
      `,
      [id]
    );

    const venueLayoutConfig = parseJsonValue(
      concert.venue_layout_config,
      "Konfigurasi layout venue tidak valid."
    );

    return res.status(200).json({
      success: true,
      message: "Detail event berhasil diambil",
      data: {
        ...concert,
        venue_layout_config: venueLayoutConfig,
        categories,
      },
    });
  } catch (error) {
    console.error("Get my concert detail:", error);

    return res.status(500).json({
      success: false,
      message: "Gagal mengambil detail event",
    });
  }
};

// ==========================================
// 3. CREATE CONCERT (STATUS: PENDING_REVIEW)
// ==========================================
exports.createConcert = async (req, res) => {
  let connection;

  try {
    const {
      title,
      artist,
      genre,
      location,
      venue,
      description,
      event_date,
      event_time,
      event_time_end,
      ticket_url,
      source_url,
      categories: categoriesInput,
      latitude,
      longitude,
      venue_image,
      venue_layout,
      venue_layout_config: layoutInput,
    } = req.body;

    if (
      !title ||
      !artist ||
      !event_date ||
      !event_time ||
      !venue ||
      !location
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Informasi konser wajib diisi (title, artist, event_date, event_time, venue, location).",
      });
    }

    if (!isValidDate(event_date)) {
      return res.status(400).json({
        success: false,
        message: "Format event_date harus YYYY-MM-DD.",
      });
    }

    if (!isValidTime(event_time)) {
      return res.status(400).json({
        success: false,
        message: "Format event_time harus HH:MM atau HH:MM:SS.",
      });
    }

    if (event_time_end && !isValidTime(event_time_end)) {
      return res.status(400).json({
        success: false,
        message: "Format event_time_end harus HH:MM atau HH:MM:SS.",
      });
    }

    let categories;

    try {
      categories = parseCategories(categoriesInput);
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    let layoutConfig;

    try {
      layoutConfig = parseVenueLayoutConfig(layoutInput);
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    const totalQuota = categories.reduce(
      (total, category) => total + category.quota,
      0
    );

    const lowestPrice = Math.min(
      ...categories.map((category) => category.price)
    );

    const image_url =
      getImageUrl(req.file) ||
      getImageUrl(req.files?.image?.[0]) ||
      null;

    const venue_image_url =
      getImageUrl(req.files?.venue_image?.[0]) ||
      (typeof venue_image === "string" && venue_image.trim()
        ? venue_image.trim()
        : null);

    const venue_map_image_url =
      getImageUrl(req.files?.venue_map_image?.[0]) || null;

    const lat =
      latitude !== undefined &&
      latitude !== "" &&
      latitude !== null
        ? Number(latitude)
        : null;

    const lng =
      longitude !== undefined &&
      longitude !== "" &&
      longitude !== null
        ? Number(longitude)
        : null;

    if (
      lat !== null &&
      (!Number.isFinite(lat) || lat < -90 || lat > 90)
    ) {
      return res.status(400).json({
        success: false,
        message: "Latitude tidak valid.",
      });
    }

    if (
      lng !== null &&
      (!Number.isFinite(lng) || lng < -180 || lng > 180)
    ) {
      return res.status(400).json({
        success: false,
        message: "Longitude tidak valid.",
      });
    }

    const layoutTemplate =
      layoutConfig?.template || venue_layout || "rectangle";

    connection = await pool.getConnection();

    await connection.beginTransaction();

    const [concertResult] = await connection.query(
      `
        INSERT INTO concerts (
          eo_id, title, artist, genre, location, venue, venue_layout,
          venue_layout_config, description, image_url, venue_image,
          venue_map_image, latitude, longitude, event_date, event_time,
          event_time_end, price, available_tickets, status, ticket_url, source_url
        )
        VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, 'PENDING_REVIEW', ?, ?
        )
      `,
      [
        req.user.id,
        title.trim(),
        artist.trim(),
        genre ? String(genre).trim() : null,
        location.trim(),
        venue.trim(),
        layoutTemplate,
        layoutConfig ? JSON.stringify(layoutConfig) : null,
        description ? String(description).trim() : null,
        image_url,
        venue_image_url,
        venue_map_image_url,
        lat,
        lng,
        event_date,
        event_time,
        event_time_end || null,
        lowestPrice,
        totalQuota,
        ticket_url || null,
        source_url || null,
      ]
    );

    const concertId = concertResult.insertId;

    for (const category of categories) {
      await connection.query(
        `
          INSERT INTO ticket_categories (
            concert_id, name, zone, zone_type, price, description, benefits, quota
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          concertId,
          category.name,
          category.zone,
          category.zone_type,
          category.price,
          category.description || null,
          category.benefits || null,
          category.quota,
        ]
      );
    }

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Event berhasil dibuat dan sedang menunggu review admin.",
      data: {
        id: concertId,
        title: title.trim(),
        artist: artist.trim(),
        status: "PENDING_REVIEW",
        venue_layout: layoutTemplate,
        venue_layout_config: layoutConfig,
        total_categories: categories.length,
        total_quota: totalQuota,
        starting_price: lowestPrice,
      },
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Rollback error:", rollbackError);
      }
    }

    console.error("Create concert:", error);

    return res.status(500).json({
      success: false,
      message: "Gagal menyimpan event.",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
    });
  } finally {
    if (connection) connection.release();
  }
};

// ==========================================
// 4. UPDATE CONCERT
// ==========================================
exports.updateConcert = async (req, res) => {
  try {
    const { id } = req.params;

    const concert = await getConcertAccess(id, req.user);

    if (!concert) {
      return res.status(404).json({
        success: false,
        message: "Event tidak ditemukan atau bukan milik kamu",
      });
    }

    if (
      !["DRAFT", "PENDING_REVIEW"].includes(concert.status) &&
      req.user.role !== "ADMIN"
    ) {
      return res.status(400).json({
        success: false,
        message: "Event tidak dapat diedit pada status saat ini",
      });
    }

    const {
      title,
      artist,
      genre,
      location,
      venue,
      description,
      event_date,
      event_time,
      event_time_end,
      price,
      available_tickets,
      ticket_url,
      source_url,
      latitude,
      longitude,
      venue_image,
      venue_layout,
      venue_layout_config: layoutInput,
    } = req.body;

    if (
      event_date !== undefined &&
      event_date !== "" &&
      !isValidDate(event_date)
    ) {
      return res.status(400).json({
        success: false,
        message: "Format event_date harus YYYY-MM-DD.",
      });
    }

    if (
      event_time !== undefined &&
      event_time !== "" &&
      !isValidTime(event_time)
    ) {
      return res.status(400).json({
        success: false,
        message: "Format event_time harus HH:MM atau HH:MM:SS.",
      });
    }

    if (
      event_time_end !== undefined &&
      event_time_end !== "" &&
      !isValidTime(event_time_end)
    ) {
      return res.status(400).json({
        success: false,
        message: "Format event_time_end harus HH:MM atau HH:MM:SS.",
      });
    }

    let layoutConfig = concert.venue_layout_config;

    if (layoutInput !== undefined) {
      try {
        layoutConfig = parseVenueLayoutConfig(layoutInput);
      } catch (error) {
        return res.status(400).json({
          success: false,
          message: error.message,
        });
      }
    } else {
      layoutConfig = parseJsonValue(
        layoutConfig,
        "Konfigurasi layout venue tidak valid."
      );
    }

    const image_url =
      getImageUrl(req.files?.image?.[0]) ||
      getImageUrl(req.file) ||
      concert.image_url;

    const venue_image_url =
      getImageUrl(req.files?.venue_image?.[0]) ||
      (typeof venue_image === "string" && venue_image.trim()
        ? venue_image.trim()
        : concert.venue_image);

    const venue_map_image_url =
      getImageUrl(req.files?.venue_map_image?.[0]) ||
      concert.venue_map_image;

    const lat =
      latitude !== undefined &&
      latitude !== "" &&
      latitude !== null
        ? Number(latitude)
        : concert.latitude;

    const lng =
      longitude !== undefined &&
      longitude !== "" &&
      longitude !== null
        ? Number(longitude)
        : concert.longitude;

    if (
      lat !== null &&
      (!Number.isFinite(Number(lat)) ||
        Number(lat) < -90 ||
        Number(lat) > 90)
    ) {
      return res.status(400).json({
        success: false,
        message: "Latitude tidak valid.",
      });
    }

    if (
      lng !== null &&
      (!Number.isFinite(Number(lng)) ||
        Number(lng) < -180 ||
        Number(lng) > 180)
    ) {
      return res.status(400).json({
        success: false,
        message: "Longitude tidak valid.",
      });
    }

    const layoutTemplate =
      layoutConfig?.template ||
      venue_layout ||
      concert.venue_layout;

    const updatedPrice =
      price !== undefined && price !== ""
        ? Number(price)
        : concert.price;

    const updatedQuota =
      available_tickets !== undefined && available_tickets !== ""
        ? Number(available_tickets)
        : concert.available_tickets;

    if (!Number.isFinite(updatedPrice) || updatedPrice < 0) {
      return res.status(400).json({
        success: false,
        message: "Harga event tidak valid.",
      });
    }

    if (!Number.isInteger(Number(updatedQuota)) || updatedQuota < 0) {
      return res.status(400).json({
        success: false,
        message: "Kuota event tidak valid.",
      });
    }

    const [result] = await pool.query(
      `
        UPDATE concerts
        SET
          title = ?,
          artist = ?,
          genre = ?,
          location = ?,
          venue = ?,
          venue_layout = ?,
          venue_layout_config = ?,
          description = ?,
          image_url = ?,
          venue_image = ?,
          venue_map_image = ?,
          latitude = ?,
          longitude = ?,
          event_date = ?,
          event_time = ?,
          event_time_end = ?,
          price = ?,
          available_tickets = ?,
          ticket_url = ?,
          source_url = ?
        WHERE id = ?
      `,
      [
        title || concert.title,
        artist || concert.artist,
        genre ?? concert.genre,
        location ?? concert.location,
        venue || concert.venue,
        layoutTemplate,
        layoutConfig ? JSON.stringify(layoutConfig) : null,
        description ?? concert.description,
        image_url,
        venue_image_url,
        venue_map_image_url,
        lat,
        lng,
        event_date || concert.event_date,
        event_time || concert.event_time,
        event_time_end || concert.event_time_end,
        updatedPrice,
        updatedQuota,
        ticket_url ?? concert.ticket_url,
        source_url ?? concert.source_url,
        id,
      ]
    );

    return res.status(200).json({
      success: true,
      message: "Event berhasil diperbarui",
      data: {
        id: Number(id),
        affectedRows: result.affectedRows,
        venue_layout: layoutTemplate,
        venue_layout_config: layoutConfig,
      },
    });
  } catch (error) {
    console.error("Update concert:", error);

    return res.status(500).json({
      success: false,
      message: "Gagal memperbarui event",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
    });
  }
};

// ==========================================
// 5. UPDATE CONCERT STATUS
// ==========================================
exports.updateConcertStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // Validasi ID
    if (!id || !/^\d+$/.test(String(id))) {
      return res.status(400).json({
        success: false,
        message: "ID event tidak valid",
      });
    }

    // Status yang digunakan sistem
    const allowedStatuses = [
      "DRAFT",
      "PENDING_REVIEW",
      "PUBLISHED",
      "CANCELLED",
      "COMPLETED",
    ];

    if (
      typeof status !== "string" ||
      !allowedStatuses.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Status event tidak valid",
      });
    }

    // Periksa keberadaan dan kepemilikan event
    const concert = await getConcertAccess(id, req.user);

    if (!concert) {
      return res.status(404).json({
        success: false,
        message: "Event tidak ditemukan atau bukan milik kamu",
      });
    }

    // Aturan perubahan status untuk EO
    if (req.user.role === "EO") {
      const transitions = {
        DRAFT: ["PUBLISHED", "CANCELLED"],
        PENDING_REVIEW: ["PUBLISHED", "DRAFT", "CANCELLED"],
        PUBLISHED: ["CANCELLED"],
        CANCELLED: [],
        COMPLETED: [],
      };

      const allowedTransitions = transitions[concert.status] || [];

      if (!allowedTransitions.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Event tidak dapat diubah dari ${concert.status} menjadi ${status}`,
        });
      }
    }

    // Periksa kategori dan kuota sebelum pengajuan/publikasi
    if (["PENDING_REVIEW", "PUBLISHED"].includes(status)) {
      const [categories] = await pool.query(
        `
          SELECT
            COUNT(*) AS total_categories,
            COALESCE(SUM(quota), 0) AS total_quota
          FROM ticket_categories
          WHERE concert_id = ?
        `,
        [id]
      );

      const totalCategories = Number(
        categories[0]?.total_categories || 0
      );

      const totalQuota = Number(
        categories[0]?.total_quota || 0
      );

      if (totalCategories === 0 || totalQuota <= 0) {
        return res.status(400).json({
          success: false,
          message: "Tambahkan kategori tiket dan kuota terlebih dahulu.",
        });
      }
    }

    // Periksa definisi kolom status di database
    const [columns] = await pool.query(
      `
        SELECT COLUMN_TYPE, DATA_TYPE
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'concerts'
          AND COLUMN_NAME = 'status'
        LIMIT 1
      `
    );

    if (!columns.length) {
      console.error("Kolom concerts.status tidak ditemukan.");

      return res.status(500).json({
        success: false,
        message: "Kolom status pada tabel concerts tidak ditemukan.",
      });
    }

    // Jika status menggunakan ENUM, cocokkan dengan nilai ENUM
    if (columns[0].DATA_TYPE === "enum") {
      const enumDefinition = columns[0].COLUMN_TYPE;

      const databaseStatuses = [
        ...enumDefinition.matchAll(/'((?:[^'\\]|\\.)*)'/g),
      ].map((item) => item[1].replace(/\\'/g, "'"));

      if (!databaseStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Status ${status} belum tersedia pada ENUM database.`,
          allowedDatabaseStatuses: databaseStatuses,
        });
      }
    }

    // Update status event
    const [result] = await pool.query(
      `
        UPDATE concerts
        SET status = ?
        WHERE id = ?
      `,
      [status, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Event tidak ditemukan atau tidak ada perubahan status.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Status event berhasil diubah menjadi ${status}`,
      data: {
        id: Number(id),
        status,
      },
    });
  } catch (error) {
    console.error("Update concert status:", error);

    return res.status(500).json({
      success: false,
      message: "Gagal mengubah status event",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
    });
  }
};

// ==========================================
// 6. DELETE CONCERT
// ==========================================
exports.deleteConcert = async (req, res) => {
  try {
    const { id } = req.params;

    const concert = await getConcertAccess(id, req.user);

    if (!concert) {
      return res.status(404).json({
        success: false,
        message: "Event tidak ditemukan atau bukan milik kamu",
      });
    }

    if (
      concert.status !== "DRAFT" &&
      req.user.role !== "ADMIN"
    ) {
      return res.status(400).json({
        success: false,
        message: "Hanya event Draft yang dapat dihapus oleh EO",
      });
    }

    const [result] = await pool.query(
      `DELETE FROM concerts WHERE id = ?`,
      [id]
    );

    return res.status(200).json({
      success: true,
      message: "Event berhasil dihapus",
      data: {
        id: Number(id),
        affectedRows: result.affectedRows,
      },
    });
  } catch (error) {
    console.error("Delete concert:", error);

    return res.status(500).json({
      success: false,
      message: "Gagal menghapus event",
    });
  }
};

// ==========================================
// 7. GET ALL PUBLIC CONCERTS
// ==========================================
exports.getAllConcerts = async (req, res) => {
  try {
    const [concerts] = await pool.query(
      `
        SELECT *
        FROM concerts
        WHERE status = 'PUBLISHED'
        ORDER BY event_date ASC, event_time ASC
      `
    );

    return res.status(200).json({
      success: true,
      message: "Daftar event berhasil diambil",
      total: concerts.length,
      data: concerts,
    });
  } catch (error) {
    console.error("Get all concerts:", error);

    return res.status(500).json({
      success: false,
      message: "Gagal mengambil daftar event",
    });
  }
};

// ==========================================
// 8. GET PUBLIC CONCERT DETAIL
// ==========================================
exports.getConcertById = async (req, res) => {
  try {
    const { id } = req.params;

    const [concerts] = await pool.query(
      `
        SELECT *
        FROM concerts
        WHERE id = ?
        AND status = 'PUBLISHED'
        LIMIT 1
      `,
      [id]
    );

    if (!concerts.length) {
      return res.status(404).json({
        success: false,
        message: "Event tidak ditemukan atau belum dipublikasikan",
      });
    }

    const [categories] = await pool.query(
      `
        SELECT *
        FROM ticket_categories
        WHERE concert_id = ?
        ORDER BY price ASC
      `,
      [id]
    );

    const concert = concerts[0];

    const venueLayoutConfig = parseJsonValue(
      concert.venue_layout_config,
      "Konfigurasi layout venue tidak valid."
    );

    return res.status(200).json({
      success: true,
      message: "Detail event berhasil diambil",
      data: {
        ...concert,
        venue_layout_config: venueLayoutConfig,
        categories,
      },
    });
  } catch (error) {
    console.error("Get public concert detail:", error);

    return res.status(500).json({
      success: false,
      message: "Gagal mengambil detail event",
    });
  }
};
