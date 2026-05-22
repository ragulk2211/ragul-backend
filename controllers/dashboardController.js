const Restaurant = require("../models/Restaurant")
const User = require("../models/User")
const Order = require("../models/Order")
const MenuItem = require("../models/MenuItem")
const Category = require("../models/Category")
const QRCode = require("../models/QRCode")
// Get dashboard stats based on user role
const getDashboardStats = async (req, res) => {
  try {
    const { role, restaurantId, ownedRestaurantId } = req.user
    let stats = {}
    if (role === "SUPERADMIN") {
      // Platform-wide stats
      const totalRestaurants = await Restaurant.countDocuments()
      const totalUsers = await User.countDocuments({ role: { $in: ["ADMIN", "STAFF", "USER"] } })
      const activeRestaurants = await Restaurant.countDocuments({ status: "ACTIVE" })
      const totalOrders = await Order.countDocuments()
      const totalRevenue = await Order.aggregate([
        { $group: { _id: null, total: { $sum: "$total" } } }
      ])
      stats = {
        totalRestaurants,
        activeRestaurants,
        totalUsers,
        totalOrders,
        totalRevenue: totalRevenue[0]?.total || 0
      }
    } else if (role === "ADMIN" && ownedRestaurantId) {
      // Restaurant-specific stats for ADMIN
      const restaurant = await Restaurant.findById(ownedRestaurantId)
      const totalOrders = await Order.countDocuments({ restaurantId: ownedRestaurantId })
      const totalRevenue = await Order.aggregate([
        { $match: { restaurantId: ownedRestaurantId } },
        { $group: { _id: null, total: { $sum: "$total" } } }
      ])
      const totalMenuItems = await MenuItem.countDocuments({ restaurantId: ownedRestaurantId })
      const totalCategories = await Category.countDocuments({ restaurantId: ownedRestaurantId })
      const totalQRs = await QRCode.countDocuments({ restaurantId: ownedRestaurantId })
      const pendingOrders = await Order.countDocuments({ restaurantId: ownedRestaurantId, status: "Pending" })
      stats = {
        restaurant: restaurant ? { name: restaurant.name, slug: restaurant.slug } : null,
        totalOrders,
        totalRevenue: totalRevenue[0]?.total || 0,
        totalMenuItems,
        totalCategories,
        totalQRs,
        pendingOrders
      }
    } else if (role === "STAFF" && restaurantId) {
      // Limited stats for STAFF
      const restaurant = await Restaurant.findById(restaurantId)
      const totalMenuItems = await MenuItem.countDocuments({ restaurantId: restaurantId })
      const totalCategories = await Category.countDocuments({ restaurantId: restaurantId })
      const totalQRs = await QRCode.countDocuments({ restaurantId: restaurantId, createdById: req.user.id })
      stats = {
        restaurant: restaurant ? { name: restaurant.name } : null,
        totalMenuItems,
        totalCategories,
        totalQRs
      }
    }
    res.json({ success: true, data: stats })
  } catch (error) {
    console.error("Dashboard stats error:", error)
    res.status(500).json({ success: false, message: "Failed to fetch dashboard stats" })
  }
}
module.exports = { getDashboardStats }