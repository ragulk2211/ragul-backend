const express = require("express")
const router = express.Router()
const upload = require("../middleware/upload")
const { body, param } = require("express-validator")
const { protect, authorizeRoles, isRestaurantOwner } = require("../middleware/rbacMiddleware")
const { validateRequest, requireBody } = require("../middleware/validationMiddleware")
const asyncHandler = require("../middleware/asyncHandler")
const {
  getMenu,
  getMenuItem,
  addMenuItem,
  updateMenuItem,
  deleteMenuItem
} = require("../controllers/menuController")

const validateMenuCreate = [
  requireBody,
  body("name").trim().notEmpty().withMessage("Food name is required"),
  body("price").notEmpty().withMessage("Price is required").isFloat({ gt: 0 }).withMessage("Price must be a positive number"),
  body("categoryId").notEmpty().withMessage("categoryId is required").isMongoId().withMessage("Valid categoryId is required"),
  body("restaurantId").notEmpty().withMessage("restaurantId is required").isMongoId().withMessage("Valid restaurantId is required"),
  body("foodType").optional().isIn(["veg", "non-veg", "vegan"]).withMessage("foodType must be veg, non-veg, or vegan"),
  validateRequest
]

const validateMenuUpdate = [
  param("id").isMongoId().withMessage("Valid menu item ID is required"),
  body("price").optional().isFloat({ gt: 0 }).withMessage("Price must be a positive number"),
  body("categoryId").optional().isMongoId().withMessage("Valid categoryId is required"),
  body("foodType").optional().isIn(["veg", "non-veg", "vegan"]).withMessage("foodType must be veg, non-veg, or vegan"),
  validateRequest
]

const validateMenuId = [
  param("id").isMongoId().withMessage("Valid menu item ID is required"),
  validateRequest
]

const validateRestaurantIdParam = [
  param("restaurantId").isMongoId().withMessage("Valid restaurantId is required"),
  validateRequest
]

// ─── Debug: verify handlers ───────────────────────────────────────────────────
const menuHandlers = { getMenu, getMenuItem, addMenuItem, updateMenuItem, deleteMenuItem }
for (const [name, fn] of Object.entries(menuHandlers)) {
  if (typeof fn !== "function") {
    console.error(`[ROUTE-ERROR] Menu handler "${name}" is not a function! Received: ${typeof fn}`)
    process.exit(1)
  }
}
console.log("[ROUTE-DEBUG] All menu route handlers verified OK.")

// GET menu for a restaurant — public, no auth required
router.get("/restaurant/:restaurantId", validateRestaurantIdParam, getMenu)
router.get("/", getMenu)

// GET single menu item — public
router.get("/:id", validateMenuId, getMenuItem)

// Protected admin routes for CRUD
// Note: upload.single() must come BEFORE controller for multipart/form-data support
router.post("/", protect, authorizeRoles("SUPERADMIN", "ADMIN"), upload.single("image"), validateMenuCreate, isRestaurantOwner, addMenuItem)
router.put("/:id", protect, authorizeRoles("SUPERADMIN", "ADMIN"), upload.single("image"), validateMenuUpdate, updateMenuItem)
router.delete("/:id", protect, authorizeRoles("SUPERADMIN", "ADMIN"), validateMenuId, deleteMenuItem)

module.exports = router
