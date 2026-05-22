const express = require("express")
const router = express.Router()
const { protect, authorizeRoles } = require("../middleware/rbacMiddleware")
const asyncHandler = require("../middleware/asyncHandler")
const {
  getAllOrders,
  getOrder,
  createOrder,
  updateOrderStatus,
  deleteOrder
} = require("../controllers/orderController")

// ─── Debug: verify handlers ───────────────────────────────────────────────────
const orderHandlers = { getAllOrders, getOrder, createOrder, updateOrderStatus, deleteOrder }
for (const [name, fn] of Object.entries(orderHandlers)) {
  if (typeof fn !== "function") {
    console.error(`[ROUTE-ERROR] Order handler "${name}" is not a function! Received: ${typeof fn}`)
    process.exit(1)
  }
}
console.log("[ROUTE-DEBUG] All order route handlers verified OK.")

// GET all orders for a restaurant (admin/staff only)
router.get("/all", protect, authorizeRoles("SUPERADMIN", "ADMIN", "STAFF"), getAllOrders)

// GET single order (admin/staff only)
router.get("/:id", protect, authorizeRoles("SUPERADMIN", "ADMIN", "STAFF"), getOrder)

// POST create new order (public — no auth required)
router.post("/", createOrder)

// PUT update order status (staff: Confirmed/Preparing/Ready, admin: all)
router.put("/:id", protect, authorizeRoles("SUPERADMIN", "ADMIN", "STAFF"), updateOrderStatus)

// DELETE cancel order (admin only)
router.delete("/:id", protect, authorizeRoles("superadmin", "admin"), deleteOrder)

module.exports = router