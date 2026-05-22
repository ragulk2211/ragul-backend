const express = require("express")
const router = express.Router()
const { protect, authorizeRoles } = require("../middleware/rbacMiddleware")
const asyncHandler = require("../middleware/asyncHandler")
const { getDashboardStats } = require("../controllers/dashboardController")
// Dashboard stats - accessible by all authenticated roles
router.get("/stats", protect, authorizeRoles("SUPERADMIN", "ADMIN", "STAFF"), getDashboardStats)
module.exports = router