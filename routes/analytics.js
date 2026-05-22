const express = require("express")
const router = express.Router()
const { protect, authorizeRoles } = require("../middleware/rbacMiddleware")
const asyncHandler = require("../middleware/asyncHandler")
const { getAnalytics } = require("../controllers/analyticsController")

// Analytics endpoint - accessible by all authenticated roles
router.get("/", protect, authorizeRoles("SUPERADMIN", "ADMIN", "STAFF"), getAnalytics)

module.exports = router