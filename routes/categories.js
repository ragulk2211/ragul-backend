const express = require("express")
const router = express.Router()
const { body, param } = require("express-validator")
const { protect, authorizeRoles, isRestaurantOwner } = require("../middleware/rbacMiddleware")
const { validateRequest, requireBody } = require("../middleware/validationMiddleware")
const upload = require("../middleware/upload")
const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory
} = require("../controllers/categoryController")

// ─── Validation chains (NO multer here — multer is applied directly on the route) ───

const validateCategoryCreate = [
  // multer runs first on the route itself (see router.post below)
  requireBody,
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Category name is required")
    .isLength({ min: 2, max: 100 })
    .withMessage("Category name must be between 2 and 100 characters"),
  body("restaurantId")
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage("Valid restaurantId is required"),
  body("status")
    .notEmpty()
    .withMessage("Status is required")
    .isIn(["active", "inactive"])
    .withMessage("Status must be active or inactive"),
  body("description")
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 250 })
    .withMessage("Description must be less than 250 characters"),
  body("sortOrder")
    .optional()
    .isInt({ min: 0 })
    .withMessage("sortOrder must be a positive integer"),
  validateRequest
]

const validateCategoryUpdate = [
  // multer runs first on the route itself (see router.put below)
  param("id").isMongoId().withMessage("Valid category ID is required"),
  body("name")
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Category name must be between 2 and 100 characters"),
  body("status")
    .optional()
    .isIn(["active", "inactive"])
    .withMessage("Status must be active or inactive"),
  body("description")
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 250 })
    .withMessage("Description must be less than 250 characters"),
  body("sortOrder")
    .optional()
    .isInt({ min: 0 })
    .withMessage("sortOrder must be a positive integer"),
  validateRequest
]

const validateCategoryId = [
  param("id").isMongoId().withMessage("Valid category ID is required"),
  validateRequest
]

// ─── Debug: verify handlers ───────────────────────────────────────────────────
const catHandlers = { getCategories, createCategory, updateCategory, deleteCategory }
for (const [name, fn] of Object.entries(catHandlers)) {
  if (typeof fn !== "function") {
    console.error(`[ROUTE-ERROR] Category handler "${name}" is not a function! Received: ${typeof fn}`)
    process.exit(1)
  }
}
console.log("[ROUTE-DEBUG] All category route handlers verified OK.")

// ─── Routes ───────────────────────────────────────────────────────────────────

// GET all categories for a restaurant (public)
router.get("/", getCategories)

// POST — multer MUST be the very first middleware so it parses multipart
// before protect/authorizeRoles/validateCategoryCreate run
router.post(
  "/",
  upload.single("image"),   // ← FIRST: parses multipart, populates req.body + req.file
  protect,
  authorizeRoles("SUPERADMIN", "ADMIN"),
  validateCategoryCreate,   // requireBody + field validation (no multer inside anymore)
  isRestaurantOwner,
  createCategory
)

// PUT — same pattern: multer first
router.put(
  "/:id",
  upload.single("image"),   // ← FIRST
  protect,
  authorizeRoles("SUPERADMIN", "ADMIN"),
  validateCategoryUpdate,
  updateCategory
)

// DELETE — no file upload needed
router.delete(
  "/:id",
  protect,
  authorizeRoles("SUPERADMIN", "ADMIN"),
  validateCategoryId,
  deleteCategory
)

module.exports = router