const express = require("express")
const router  = express.Router()
const { body, validationResult } = require("express-validator")
const { protect, authorizeRoles } = require("../middleware/rbacMiddleware")
const asyncHandler = require("../middleware/asyncHandler")
const { signup, login, logout, register, getCurrentUser } = require("../controllers/authController")

// ─── Debug: verify handlers are defined ───────────────────────────────────────
const authHandlers = { signup, login, logout, register, getCurrentUser }
for (const [name, fn] of Object.entries(authHandlers)) {
  if (typeof fn !== "function") {
    console.error(`[ROUTE-ERROR] Auth handler "${name}" is not a function! Received: ${typeof fn}`)
    process.exit(1)
  }
}
console.log("[ROUTE-DEBUG] All auth route handlers verified OK.")

const validateSignup = [
  body("name").trim().notEmpty().withMessage("Name is required").isLength({ max: 100 }),
  body("email").normalizeEmail().isEmail().withMessage("Valid email required"),
  body("password").isLength({ min: 8, max: 128 }).withMessage("Password must be 8–128 chars"),
  body("role")
    .optional()
    .isIn(["SUPERADMIN", "ADMIN", "STAFF", "USER"])
    .withMessage("Role must be SUPERADMIN, ADMIN, STAFF, or USER"),
  body("restaurantId")
    .optional()
    .isMongoId()
    .withMessage("Valid restaurantId is required for ADMIN/STAFF roles"),
  (req, res, next) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() })
    next()
  }
]

const validateLogin = [
  body("email").normalizeEmail().isEmail(),
  body("password").notEmpty(),
  (req, res, next) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() })
    next()
  }
]

const validateRegister = [
  body("fullName").trim().notEmpty().withMessage("Full name is required"),
  body("email").normalizeEmail().isEmail().withMessage("Valid email required"),
  body("phone").trim().notEmpty().withMessage("Phone number is required"),
  body("password").isLength({ min: 6, max: 128 }).withMessage("Password must be 6–128 chars"),
  (req, res, next) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() })
    next()
  }
]

router.post("/signup", protect, authorizeRoles("SUPERADMIN", "ADMIN"), validateSignup, signup)
router.post("/login", validateLogin, login)
router.post("/register", validateRegister, register)
router.post("/logout", protect, logout)
router.get("/me", protect, getCurrentUser)

module.exports = router
