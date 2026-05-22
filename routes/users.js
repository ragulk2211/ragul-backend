const express = require("express")
const router = express.Router()
const { param, body, query } = require("express-validator")
const { protect, authorizeRoles } = require("../middleware/rbacMiddleware")
const { validateRequest } = require("../middleware/validationMiddleware")
const { getUsers, getUser, updateUser, deleteUser } = require("../controllers/userController")

// ─── Validators ───────────────────────────────────────────────────────────────

// Allows the restaurantId query param the SUPERADMIN interceptor always appends
const validateListQuery = [
  query("restaurantId")
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage("Valid restaurantId is required"),
  query("role")
    .optional({ checkFalsy: true })
    .isIn(["SUPERADMIN", "ADMIN", "STAFF", "USER"])
    .withMessage("Invalid role filter"),
  validateRequest
]

const validateUserId = [
  param("id").isMongoId().withMessage("Valid user ID is required"),
  validateRequest
]

const validateUserUpdate = [
  param("id").isMongoId().withMessage("Valid user ID is required"),
  body("email").optional().isEmail().withMessage("Invalid email format"),
  body("role")
    .optional()
    .isIn(["SUPERADMIN", "ADMIN", "STAFF", "USER"])
    .withMessage("Invalid role"),
  body("restaurantId")
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage("Valid restaurantId is required"),
  validateRequest
]

// ─── All routes require authentication ───────────────────────────────────────
router.use(protect)

// GET /users/all — all users (scoped by role in controller)
router.get("/all", authorizeRoles("SUPERADMIN", "ADMIN"), validateListQuery, getUsers)

// GET /users/staff — staff only (injects role=STAFF before getUsers)
router.get(
  "/staff",
  authorizeRoles("SUPERADMIN", "ADMIN"),
  validateListQuery,
  (req, res, next) => {
    req.query.role = "STAFF"
    next()
  },
  getUsers
)

// GET /users/:id
router.get("/:id", authorizeRoles("SUPERADMIN", "ADMIN"), validateUserId, getUser)

// PUT /users/:id
router.put("/:id", authorizeRoles("SUPERADMIN", "ADMIN"), validateUserUpdate, updateUser)

// DELETE /users/:id
router.delete("/:id", authorizeRoles("SUPERADMIN", "ADMIN"), validateUserId, deleteUser)

module.exports = router