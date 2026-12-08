const express = require("express");
const router = express.Router();
const {
  getAllApplications,
  reviewApplication,
  getApplicationById,
} = require("../controllers/adminEoApplicationController");
const { verifyToken, isAdmin } = require("../middlewares/authMiddleware");

// Semua route wajib login + role admin
router.use(verifyToken, isAdmin);

router.get("/", getAllApplications);
router.get("/:id", getApplicationById);
router.patch("/:id/review", reviewApplication);

module.exports = router;