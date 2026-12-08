
const express = require("express");
const router = express.Router();

const adminController = require("../controllers/admin.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

const paymentRoutes = require("./payment.routes");
const concertRoutes = require("./concert.routes");

// CEK CONCERT ROUTES
console.log("====================================");
console.log("CEK CONCERT ROUTES");
console.log("Lokasi:", require.resolve("./concert.routes"));
console.log("Tipe:", typeof concertRoutes);
console.log("Isi:", Object.keys(concertRoutes || {}));
console.log("Method use:", typeof concertRoutes?.use);
console.log("Method get:", typeof concertRoutes?.get);
console.log("====================================");

// Modul Rute Utama
router.use("/auth", require("./auth.routes"));
router.use("/user", require("./user.routes"));
router.use("/concerts", concertRoutes);
router.use("/ticket-categories", require("./category.routes"));
router.use("/eo", require("./eo.routes"));
router.use("/admin", require("./admin.routes"));
router.use("/orders", require("./order.routes"));
router.use("/payments", paymentRoutes);
router.use("/tickets", require("./ticket.routes"));
router.use("/favorites", require("./favorite.routes"));
router.use("/seats", require("./seat.routes"));

// Kompatibilitas frontend admin
router.get("/users", authenticate, authorize("ADMIN"), adminController.getUsers);
router.get("/users/:id", authenticate, authorize("ADMIN"), adminController.getUserById);
router.patch("/users/:id/status", authenticate, authorize("ADMIN"), adminController.updateUserStatus);

module.exports = router;
