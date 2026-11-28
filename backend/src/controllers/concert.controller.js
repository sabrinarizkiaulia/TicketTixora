const pool = require("../config/database");

// ==========================================
// HELPER IMAGE
// ==========================================
const getImageUrl = (file) => {
  if (!file) return null;
  if (file.filename) return `/uploads/${file.filename}`;
  if (file.path) {
    const normalized = file.path.replace(/\\/g, "/");
    const idx = normalized.indexOf("uploads/");
    return idx !== -1 ? normalized.slice(idx + "uploads".length) : `/${normalized}`;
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
// HELPER PARSE KATEGORI
// ==========================================
const parseCategories = (value) => {
  let categories = value;

  // Handle form-data bracket notation: { "0": {...}, "1": {...} }
  if (categories && !Array.isArray(categories) && typeof categories === "object") {
    categories = Object.values(categories);
  }

  // Handle JSON string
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

  const normalized = categories.map((category) => ({
    name: String(category.name || "").trim(),
    price: Number(category.price),
    quota: Number(category.quota),
    description: String(category.description || "").trim(),
    benefits: String(category.benefits || "").trim(),
  }));

  const names = normalized.map((c) => c.name.toLowerCase());

  if (normalized.some((c) => !c.name)) throw new Error("Nama kategori tiket wajib diisi.");
  if (normalized.some((c) => c.name.length > 100)) throw new Error("Nama kategori maksimal 100 karakter.");
  if (new Set(names).size !== names.length) throw new Error("Nama kategori tiket tidak boleh sama.");
  if (normalized.some((c) => !Number.isFinite(c.price) || c.price < 0)) throw new Error("Harga kategori tiket tidak valid.");
  if (normalized.some((c) => !Number.isInteger(c.quota) || c.quota <= 0)) throw new Error("Kuota setiap kategori harus lebih dari 0.");

  return normalized;
};

// ==========================================
// HELPER VALIDASI TANGGAL & WAKTU
// ==========================================
const isValidDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));
const isValidTime = (value) => /^\d{2}:\d{2}(:\d{2})?$/.test(String(value || ""));

// ==========================================
// 1. GET MY CONCERTS
// ==========================================
exports.getMyConcerts = async (req, res) => {
  try {
    let query = `
      SELECT 
        c.*,
        COALESCE((SELECT SUM(tc.quota) FROM ticket_categories tc WHERE tc.concert_id = c.id), c.available_tickets) AS quota,
        COALESCE((SELECT COUNT(*) FROM e_tickets et WHERE et.concert_id = c.id AND et.status IN ('VALID', 'CHECKED_IN')), 0) AS tickets_sold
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
    return res.status(500).json({ success: false, message: "Gagal mengambil daftar event" });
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
      return res.status(404).json({ success: false, message: "Event tidak ditemukan atau bukan milik kamu" });
    }

    const [categories] = await pool.query(
      `SELECT * FROM ticket_categories WHERE concert_id = ? ORDER BY price ASC`,
      [id]
    );

    return res.status(200).json({
      success: true,
      message: "Detail event berhasil diambil",
      data: { ...concert, categories },
    });
  } catch (error) {
    console.error("Get my concert detail:", error);
    return res.status(500).json({ success: false, message: "Gagal mengambil detail event" });
  }
};

// ==========================================
// 3. CREATE CONCERT + KATEGORI + KURSI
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
      ticket_url,
      source_url,
      categories: categoriesInput,
      latitude,
      longitude,
      venue_image,
    } = req.body;

    // Validasi field wajib
    if (!title || !artist || !event_date || !event_time || !venue || !location) {
      return res.status(400).json({
        success: false,
        message: "Informasi konser wajib diisi (title, artist, event_date, event_time, venue, location).",
      });
    }

    // Validasi format tanggal & waktu
    if (!isValidDate(event_date)) {
      return res.status(400).json({ success: false, message: "Format event_date harus YYYY-MM-DD." });
    }
    if (!isValidTime(event_time)) {
      return res.status(400).json({ success: false, message: "Format event_time harus HH:MM atau HH:MM:SS." });
    }

    // Parse kategori
    let categories;
    try {
      categories = parseCategories(categoriesInput);
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }

    const totalQuota = categories.reduce((total, cat) => total + cat.quota, 0);
    const lowestPrice = Math.min(...categories.map((cat) => cat.price));

    // Handle file upload (single "image" atau fields)
    const image_url =
      getImageUrl(req.file) ||
      getImageUrl(req.files?.image?.[0]) ||
      null;

    const venue_image_url =
      getImageUrl(req.files?.venue_image?.[0]) ||
      (typeof venue_image === "string" && venue_image.trim() !== "" ? venue_image.trim() : null);

    // Handle latitude/longitude = 0
    const lat = latitude !== undefined && latitude !== "" && latitude !== null ? Number(latitude) : null;
    const lng = longitude !== undefined && longitude !== "" && longitude !== null ? Number(longitude) : null;

    if (lat !== null && !Number.isFinite(lat)) {
      return res.status(400).json({ success: false, message: "Latitude tidak valid." });
    }
    if (lng !== null && !Number.isFinite(lng)) {
      return res.status(400).json({ success: false, message: "Longitude tidak valid." });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    // Insert concert
    const [concertResult] = await connection.query(
      `
        INSERT INTO concerts (
          eo_id, title, artist, genre, location, venue, description,
          image_url, venue_image, latitude, longitude,
          event_date, event_time, price, available_tickets, status,
          ticket_url, source_url
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PUBLISHED', ?, ?)
      `,
      [
        req.user.id,
        title.trim(),
        artist.trim(),
        genre ? String(genre).trim() : null,
        location.trim(),
        venue.trim(),
        description ? String(description).trim() : null,
        image_url,
        venue_image_url,
        lat,
        lng,
        event_date,
        event_time,
        lowestPrice,
        totalQuota,
        ticket_url || null,
        source_url || null,
      ]
    );

    const concertId = concertResult.insertId;
    let totalSeatsCreated = 0;

    // Insert kategori + kursi
    for (const category of categories) {
      const [categoryResult] = await connection.query(
        `INSERT INTO ticket_categories (concert_id, name, price, description, benefits, quota) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          concertId,
          category.name,
          category.price,
          category.description || null,
          category.benefits || null,
          category.quota,
        ]
      );

      const categoryId = categoryResult.insertId;
      const prefix = category.name.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8) || "SEAT";
      const categoryCode = String(categoryId).padStart(3, "0");

      const seatRows = Array.from({ length: category.quota }, (_, index) => [
        concertId,
        categoryId,
        `${prefix}-${categoryCode}-${String(index + 1).padStart(3, "0")}`,
        "AVAILABLE",
      ]);

      // Batch insert 500 per query
      for (let i = 0; i < seatRows.length; i += 500) {
        const batch = seatRows.slice(i, i + 500);
        const placeholders = batch.map(() => "(?, ?, ?, ?)").join(", ");
        await connection.query(
          `INSERT INTO concert_seats (concert_id, ticket_category_id, seat_code, status) VALUES ${placeholders}`,
          batch.flat()
        );
        totalSeatsCreated += batch.length;
      }
    }

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Event berhasil dipublikasikan dan kursi berhasil dibuat.",
      data: {
        id: concertId,
        title: title.trim(),
        artist: artist.trim(),
        status: "PUBLISHED",
        total_categories: categories.length,
        total_quota: totalQuota,
        total_seats_created: totalSeatsCreated,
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
      message: "Gagal menyimpan event dan membuat kursi.",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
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
      return res.status(404).json({ success: false, message: "Event tidak ditemukan atau bukan milik kamu" });
    }

    if (!["DRAFT", "PENDING_REVIEW"].includes(concert.status) && req.user.role !== "ADMIN") {
      return res.status(400).json({ success: false, message: "Event tidak dapat diedit pada status saat ini" });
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
      price,
      available_tickets,
      ticket_url,
      source_url,
      latitude,
      longitude,
      venue_image,
    } = req.body;

    // Validasi format jika dikirim
    if (event_date !== undefined && event_date !== "" && !isValidDate(event_date)) {
      return res.status(400).json({ success: false, message: "Format event_date harus YYYY-MM-DD." });
    }
    if (event_time !== undefined && event_time !== "" && !isValidTime(event_time)) {
      return res.status(400).json({ success: false, message: "Format event_time harus HH:MM atau HH:MM:SS." });
    }

    // Handle image
    const image_url =
      getImageUrl(req.files?.image?.[0]) ||
      getImageUrl(req.file) ||
      concert.image_url;

    const venue_image_url =
      getImageUrl(req.files?.venue_image?.[0]) ||
      (typeof venue_image === "string" && venue_image.trim() !== "" ? venue_image.trim() : concert.venue_image);

    // Handle latitude/longitude
    const lat =
      latitude !== undefined && latitude !== "" && latitude !== null
        ? Number(latitude)
        : concert.latitude;
    const lng =
      longitude !== undefined && longitude !== "" && longitude !== null
        ? Number(longitude)
        : concert.longitude;

    if (lat !== null && !Number.isFinite(lat)) {
      return res.status(400).json({ success: false, message: "Latitude tidak valid." });
    }
    if (lng !== null && !Number.isFinite(lng)) {
      return res.status(400).json({ success: false, message: "Longitude tidak valid." });
    }

    const [result] = await pool.query(
      `
        UPDATE concerts
        SET
          title = ?, artist = ?, genre = ?, location = ?, venue = ?,
          description = ?, image_url = ?, venue_image = ?, latitude = ?, longitude = ?,
          event_date = ?, event_time = ?, price = ?, available_tickets = ?,
          ticket_url = ?, source_url = ?
        WHERE id = ?
      `,
      [
        title || concert.title,
        artist || concert.artist,
        genre ?? concert.genre,
        location ?? concert.location,
        venue || concert.venue,
        description ?? concert.description,
        image_url,
        venue_image_url,
        lat,
        lng,
        event_date || concert.event_date,
        event_time || concert.event_time,
        price !== undefined && price !== "" ? Number(price) : concert.price,
        available_tickets !== undefined && available_tickets !== ""
          ? Number(available_tickets)
          : concert.available_tickets,
        ticket_url ?? concert.ticket_url,
        source_url ?? concert.source_url,
        id,
      ]
    );

    return res.status(200).json({
      success: true,
      message: "Event berhasil diperbarui",
      data: { id: Number(id), affectedRows: result.affectedRows },
    });
  } catch (error) {
    console.error("Update concert:", error);
    return res.status(500).json({ success: false, message: "Gagal memperbarui event" });
  }
};

// ==========================================
// 5. UPDATE CONCERT STATUS
// ==========================================
exports.updateConcertStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = ["DRAFT", "PENDING_REVIEW", "PUBLISHED", "CANCELLED", "COMPLETED"];
    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Status event tidak valid" });
    }

    const concert = await getConcertAccess(id, req.user);
    if (!concert) {
      return res.status(404).json({ success: false, message: "Event tidak ditemukan atau bukan milik kamu" });
    }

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

    if (["PENDING_REVIEW", "PUBLISHED"].includes(status)) {
      const [categories] = await pool.query(
        `SELECT COUNT(*) AS total_categories, COALESCE(SUM(quota), 0) AS total_quota FROM ticket_categories WHERE concert_id = ?`,
        [id]
      );
      if (Number(categories[0].total_categories) === 0 || Number(categories[0].total_quota) <= 0) {
        return res.status(400).json({
          success: false,
          message: "Tambahkan kategori tiket dan kuota terlebih dahulu.",
        });
      }
    }

    await pool.query(`UPDATE concerts SET status = ? WHERE id = ?`, [status, id]);

    return res.status(200).json({
      success: true,
      message: `Status event berhasil diubah menjadi ${status}`,
      data: { id: Number(id), status },
    });
  } catch (error) {
    console.error("Update concert status:", error);
    return res.status(500).json({ success: false, message: "Gagal mengubah status event" });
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
      return res.status(404).json({ success: false, message: "Event tidak ditemukan atau bukan milik kamu" });
    }

    if (concert.status !== "DRAFT" && req.user.role !== "ADMIN") {
      return res.status(400).json({
        success: false,
        message: "Hanya event Draft yang dapat dihapus oleh EO",
      });
    }

    const [result] = await pool.query(`DELETE FROM concerts WHERE id = ?`, [id]);

    return res.status(200).json({
      success: true,
      message: "Event berhasil dihapus",
      data: { id: Number(id), affectedRows: result.affectedRows },
    });
  } catch (error) {
    console.error("Delete concert:", error);
    return res.status(500).json({ success: false, message: "Gagal menghapus event" });
  }
};

// ==========================================
// 7. GET ALL PUBLIC CONCERTS
// ==========================================
exports.getAllConcerts = async (req, res) => {
  try {
    const [concerts] = await pool.query(
      `SELECT * FROM concerts WHERE status = 'PUBLISHED' ORDER BY event_date ASC, event_time ASC`
    );
    return res.status(200).json({
      success: true,
      message: "Daftar event berhasil diambil",
      total: concerts.length,
      data: concerts,
    });
  } catch (error) {
    console.error("Get all concerts:", error);
    return res.status(500).json({ success: false, message: "Gagal mengambil daftar event" });
  }
};

// ==========================================
// 8. GET PUBLIC CONCERT DETAIL
// ==========================================
exports.getConcertById = async (req, res) => {
  try {
    const { id } = req.params;
    const [concerts] = await pool.query(
      `SELECT * FROM concerts WHERE id = ? AND status = 'PUBLISHED' LIMIT 1`,
      [id]
    );

    if (!concerts.length) {
      return res.status(404).json({
        success: false,
        message: "Event tidak ditemukan atau belum dipublikasikan",
      });
    }

    const [categories] = await pool.query(
      `SELECT * FROM ticket_categories WHERE concert_id = ? ORDER BY price ASC`,
      [id]
    );

    return res.status(200).json({
      success: true,
      message: "Detail event berhasil diambil",
      data: { ...concerts[0], categories },
    });
  } catch (error) {
    console.error("Get public concert detail:", error);
    return res.status(500).json({ success: false, message: "Gagal mengambil detail event" });
  }
};