const Order = require("../models/Order")
const Coupon = require("../models/Coupon")

// ─── Get all orders for a restaurant (admin/kitchen) ──────────────────────────
const getAllOrders = async (req, res) => {
  try {
    // SUPERADMIN can see all orders, ADMIN/STAFF only see their restaurant
    let filter = {}
    if (req.user.role === "SUPERADMIN") {
      const { restaurantId } = req.query
      if (restaurantId) filter.restaurantId = restaurantId
    } else {
      filter.restaurantId = req.user.restaurantId
    }

    const orders = await Order.find(filter)
      .populate("items.menuItemId", "name price image")
      .sort({ createdAt: -1 })

    res.json({ success: true, data: orders })
  } catch (error) {
    console.error("Get all orders error:", error)
    res.status(500).json({ success: false, message: "Failed to fetch orders" })
  }
}

// ─── Get single order ────────────────────────────────────────────────────────
const getOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("items.menuItemId", "name price image")

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" })
    }

    // Non-SUPERADMIN users can only access their restaurant's orders
    if (req.user.role !== "SUPERADMIN" && order.restaurantId.toString() !== req.user.restaurantId?.toString()) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }

    res.json({ success: true, data: order })
  } catch (error) {
    console.error("Get order error:", error)
    res.status(500).json({ success: false, message: "Failed to fetch order" })
  }
}

// ─── Create new order (public — customer placing order) ──────────────────────
const createOrder = async (req, res) => {
  try {
    const { restaurantId, tableId, tableNumber, items, couponCode } = req.body

    if (!restaurantId || !tableId || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "restaurantId, tableId, and items array are required"
      })
    }

    // Calculate subtotal from items
    let subtotal = 0
    const populatedItems = items.map(item => {
      const itemTotal = (item.price || 0) * (item.quantity || 1)
      subtotal += itemTotal
      return {
        menuItemId: item.menuItemId || null,
        name: item.name || "Unknown",
        price: item.price || 0,
        quantity: item.quantity || 1,
        foodType: item.foodType || "veg"
      }
    })

    // Apply coupon/discount if provided
    let discountPercent = 0
    let discountAmount = 0

    if (couponCode) {
      const coupon = await Coupon.findOne({
        code: couponCode,
        isActive: true,
        expiresAt: { $gte: new Date() }
      })
      if (!coupon) {
        return res.status(400).json({ success: false, message: "Invalid or expired coupon" })
      }
      discountPercent = coupon.discountPercent
      discountAmount = subtotal * (discountPercent / 100)
    }

    const total = subtotal - discountAmount

    const orderData = {
      restaurantId,
      tableId,
      tableNumber: tableNumber || null,
      items: populatedItems,
      couponCode: couponCode || null,
      discountPercent,
      discountAmount,
      subtotal,
      total
    }

    const order = new Order(orderData)
    await order.save()

    res.status(201).json({ success: true, data: order })
  } catch (error) {
    console.error("Create order error:", error)
    res.status(500).json({ success: false, message: error.message || "Failed to create order" })
  }
}

// ─── Update order status (kitchen: Confirmed/Preparing/Ready, admin: all) ────
const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params
    const { status } = req.body

    const order = await Order.findById(id)
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" })
    }

    // Check restaurant ownership for non-SUPERADMIN
    if (req.user.role !== "SUPERADMIN" && order.restaurantId.toString() !== req.user.restaurantId?.toString()) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }

    const kitchenAllowed = ["Confirmed", "Preparing", "Ready"]
    const adminAllowed = ["Confirmed", "Preparing", "Ready", "Delivered", "Cancelled"]
    const role = req.user.role
    const allowed = role === "STAFF" ? kitchenAllowed : adminAllowed

    if (!allowed.includes(status)) {
      return res.status(403).json({
        success: false,
        message: `Role '${role}' is not allowed to set status '${status}'`
      })
    }

    order.status = status

    // Mark payment as Paid when order is Delivered
    if (status === "Delivered") {
      order.paymentStatus = "Paid"
    }

    await order.save()

    res.json({ success: true, data: order })
  } catch (error) {
    console.error("Update order status error:", error)
    res.status(500).json({ success: false, message: "Failed to update order status" })
  }
}

// ─── Cancel order (admin only) ───────────────────────────────────────────────
const deleteOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" })
    }

    // Check restaurant ownership for non-SUPERADMIN
    if (req.user.role !== "SUPERADMIN" && order.restaurantId.toString() !== req.user.restaurantId?.toString()) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }

    await order.deleteOne()
    res.json({ success: true, message: "Order cancelled" })
  } catch (error) {
    console.error("Delete order error:", error)
    res.status(500).json({ success: false, message: "Failed to cancel order" })
  }
}

module.exports = { getAllOrders, getOrder, createOrder, updateOrderStatus, deleteOrder }