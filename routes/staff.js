const express = require("express")
const router = express.Router()
const { protect, authorizeRoles } = require("../middleware/rbacMiddleware")
const asyncHandler = require("../middleware/asyncHandler")
const { getStaff, createStaff, updateStaff, deleteStaff } = require("../controllers/staffController")
// All routes require authentication
router.use(protect)
// Staff management: ADMIN (own restaurant only) and SUPERADMIN
router.get("/", authorizeRoles("ADMIN", "SUPERADMIN"), getStaff)
router.post("/", authorizeRoles("ADMIN", "SUPERADMIN"), createStaff)
router.put("/:id", authorizeRoles("ADMIN", "SUPERADMIN"), updateStaff)
router.delete("/:id", authorizeRoles("ADMIN", "SUPERADMIN"), deleteStaff)
module.exports = router