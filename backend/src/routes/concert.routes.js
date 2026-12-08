const express = require("express");
const router = express.Router();

const concertController = require("../controllers/concert.controller");
const {
  authenticate,
  authorize,
} = require("../middlewares/auth.middleware");

const upload = require("../middlewares/upload.middleware");

// ==========================================
// UPLOAD FIELDS CONFIG
// Support: image (poster), venue_image (foto venue), venue_map_image (denah)
// ==========================================
let uploadFields = (req, res, next) => next();

if (upload && typeof upload.fields === 'function') {
  const mw = upload.fields([
    { name: "image", maxCount: 1 },
    { name: "venue_image", maxCount: 1 },
    { name: "venue_map_image", maxCount: 1 }, // <-- TAMBAHKAN INI
  ]);

  if (typeof mw === 'function') {
    uploadFields = mw;
  }
}

// ==========================================
// EO / ADMIN ROUTES
// ==========================================

// Daftar konser milik EO / seluruh konser ADMIN
router.get(
  "/my",
  authenticate,
  authorize("EO", "ADMIN"),
  concertController.getMyConcerts
);

// Detail konser milik EO / ADMIN
router.get(
  "/my/:id",
  authenticate,
  authorize("EO", "ADMIN"),
  concertController.getMyConcertById
);

// Tambah konser
router.post(
  "/",
  authenticate,
  authorize("EO", "ADMIN"),
  uploadFields,
  concertController.createConcert
);

// Edit konser
router.put(
  "/:id",
  authenticate,
  authorize("EO", "ADMIN"),
  uploadFields,
  concertController.updateConcert
);

// Ubah status konser
router.patch(
  "/:id/status",
  authenticate,
  authorize("EO", "ADMIN"),
  concertController.updateConcertStatus
);

// Hapus konser
router.delete(
  "/:id",
  authenticate,
  authorize("EO", "ADMIN"),
  concertController.deleteConcert
);

// ==========================================
// PUBLIC ROUTES
// ==========================================

// Daftar konser yang sudah dipublikasikan
router.get("/", concertController.getAllConcerts);

// Detail konser publik
router.get("/:id", concertController.getConcertById);

module.exports = router;