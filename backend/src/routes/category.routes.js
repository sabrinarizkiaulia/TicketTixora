const express = require("express");
const router = express.Router();

const categoryController = require("../controllers/category.controller");
const {
  authenticate,
  authorize,
} = require("../middlewares/auth.middleware");

// PUBLIC
router.get("/concert/:concertId", categoryController.getCategoriesByConcert);
router.get("/:id", categoryController.getCategoryById);

// EO & ADMIN
router.post(
  "/",
  authenticate,
  authorize("EO", "ADMIN"),
  categoryController.createCategory
);

router.put(
  "/:id",
  authenticate,
  authorize("EO", "ADMIN"),
  categoryController.updateCategory
);

router.delete(
  "/:id",
  authenticate,
  authorize("EO", "ADMIN"),
  categoryController.deleteCategory
);

module.exports = router;