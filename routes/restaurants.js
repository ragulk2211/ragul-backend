const express = require("express")
const router = express.Router()
const upload = require("../middleware/upload")
const { body, param } = require("express-validator")
const { protect, authorizeRoles, isRestaurantOwner } = require("../middleware/rbacMiddleware")
const { validateRequest, requireBody } = require("../middleware/validationMiddleware")
const asyncHandler = require("../middleware/asyncHandler")
const {
  getRestaurants,
  getAllRestaurants,
  getRestaurant,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant
} = require("../controllers/restaurantController")

const validateRestaurantCreate = [
  requireBody,
  body("name").trim().notEmpty().withMessage("Restaurant name is required"),
  body("location").custom((value) => {
    if (!value) throw new Error("Location is required")
    const location = typeof value === "string" ? JSON.parse(value) : value
    if (!location?.address?.trim()) throw new Error("Address is required")
    return true
  }),
  body("phone").optional().matches(/^\+?[0-9\-\s()]{7,20}$/).withMessage("Invalid phone number"),
  body("email").optional().isEmail().withMessage("Invalid email format"),
  validateRequest
]

const validateRestaurantId = [
  param("id").isMongoId().withMessage("Valid restaurant ID is required"),
  validateRequest
]

const validateRestaurantUpdate = [
  param("id").isMongoId().withMessage("Valid restaurant ID is required"),
  body("name").optional().trim().notEmpty().withMessage("Restaurant name must not be empty"),
  body("phone").optional().matches(/^\+?[0-9\-\s()]{7,20}$/).withMessage("Invalid phone number"),
  body("email").optional().isEmail().withMessage("Invalid email format"),
  validateRequest
]

// ─── Debug: verify all handlers are defined ───────────────────────────────────
const handlers = { getRestaurants, getAllRestaurants, getRestaurant, createRestaurant, updateRestaurant, deleteRestaurant }
for (const [name, fn] of Object.entries(handlers)) {
  if (typeof fn !== "function") {
    console.error(`[ROUTE-ERROR] Handler "${name}" is not a function! Received: ${typeof fn}`)
    process.exit(1)
  }
}
console.log("[ROUTE-DEBUG] All restaurant route handlers verified OK.")

// GET all restaurants (public — no auth required)
router.get("/", getRestaurants)

// Admin-only: get all restaurants including closed ones (must be before /:id to avoid param collision)
router.get("/all", protect, authorizeRoles("SUPERADMIN", "ADMIN"), getAllRestaurants)

// GET single restaurant by ID (public)
router.get("/:id", validateRestaurantId, getRestaurant)

// Protected admin routes — superadmin can do all, admin only owns their restaurant
router.post(
  "/",
  protect,
  authorizeRoles("SUPERADMIN", "ADMIN"),
  upload.fields([{ name: "image" }, { name: "logo" }]),
  validateRestaurantCreate,
  createRestaurant
)
router.put(
  "/:id",
  protect,
  authorizeRoles("SUPERADMIN", "ADMIN"),
  validateRestaurantUpdate,
  isRestaurantOwner,
  upload.fields([{ name: "image" }, { name: "logo" }]),
  updateRestaurant
)
router.delete(
  "/:id",
  protect,
  authorizeRoles("SUPERADMIN", "ADMIN"),
  validateRestaurantId,
  isRestaurantOwner,
  deleteRestaurant
)

module.exports = router
