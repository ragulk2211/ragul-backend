const Order = require("../models/Order")
const Restaurant = require("../models/Restaurant")
const Category = require("../models/Category")
const MenuItem = require("../models/MenuItem")
const User = require("../models/User")

const getAnalytics = async (req, res) => {
  try {
    const { period } = req.query
    const { role, restaurantId, ownedRestaurantId } = req.user

    // Determine date range based on period
    const now = new Date()
    let startDate = new Date()
    switch (period) {
      case "today":
        startDate.setHours(0, 0, 0, 0)
        break
      case "week":
        startDate.setDate(now.getDate() - 7)
        break
      case "month":
        startDate.setMonth(now.getMonth() - 1)
        break
      case "year":
        startDate.setFullYear(now.getFullYear() - 1)
        break
      default:
        startDate.setDate(now.getDate() - 7)
    }

    const dateFilter = { createdAt: { $gte: startDate, $lte: now } }

    let stats = {}

    if (role === "SUPERADMIN") {
      // Platform-wide analytics
      const totalRestaurants = await Restaurant.countDocuments()
      const activeRestaurants = await Restaurant.countDocuments({ status: "ACTIVE" })
      const totalUsers = await User.countDocuments({ role: { $in: ["ADMIN", "STAFF", "USER"] } })
      const totalOrders = await Order.countDocuments(dateFilter)
      const totalRevenue = await Order.aggregate([
        { $match: dateFilter },
        { $group: { _id: null, total: { $sum: "$total" } } }
      ])

      // Top restaurants by order count
      const topRestaurants = await Order.aggregate([
        { $match: dateFilter },
        { $group: { _id: "$restaurantId", orderCount: { $sum: 1 }, revenue: { $sum: "$total" } } },
        { $sort: { orderCount: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: "restaurants",
            localField: "_id",
            foreignField: "_id",
            as: "restaurant"
          }
        },
        { $unwind: "$restaurant" },
        { $project: { _id: 1, name: "$restaurant.name", orderCount: 1, revenue: 1 } }
      ])

      // Category breakdown
      const categoryBreakdown = await MenuItem.aggregate([
        {
          $lookup: {
            from: "categories",
            localField: "categoryId",
            foreignField: "_id",
            as: "category"
          }
        },
        { $unwind: "$category" },
        {
          $lookup: {
            from: "orders",
            localField: "_id",
            foreignField: "items.menuItemId",
            as: "orderItems"
          }
        },
        { $unwind: { path: "$orderItems", preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: "$category._id",
            name: { $first: "$category.name" },
            itemCount: { $sum: 1 },
            revenue: { $sum: { $ifNull: ["$orderItems.total", 0] } }
          }
        }
      ])

      // Order trends by day
      const orderTrends = await Order.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            value: { $sum: "$total" },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } },
        {
          $project: {
            _id: 0,
            label: "$_id",
            value: "$value"
          }
        }
      ])

      // Order status distribution
      const orderStatuses = await Order.aggregate([
        { $match: dateFilter },
        { $group: { _id: "$status", count: { $sum: 1 } } }
      ])

      stats = {
        totalRestaurants,
        activeRestaurants,
        totalUsers,
        totalOrders,
        totalRevenue: totalRevenue[0]?.total || 0,
        topRestaurants,
        categoryBreakdown,
        orderTrends,
        orderStatuses: orderStatuses.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {})
      }
    } else {
      // Restaurant-specific analytics
      const targetRestaurantId = ownedRestaurantId || restaurantId
      if (!targetRestaurantId) {
        return res.status(403).json({ success: false, message: "No restaurant assigned" })
      }

      const restaurant = await Restaurant.findById(targetRestaurantId)
      const totalOrders = await Order.countDocuments({ ...dateFilter, restaurantId: targetRestaurantId })
      const totalRevenue = await Order.aggregate([
        { $match: { ...dateFilter, restaurantId: targetRestaurantId } },
        { $group: { _id: null, total: { $sum: "$total" } } }
      ])
      const totalMenuItems = await MenuItem.countDocuments({ restaurantId: targetRestaurantId })
      const totalCategories = await Category.countDocuments({ restaurantId: targetRestaurantId })
      const pendingOrders = await Order.countDocuments({
        ...dateFilter,
        restaurantId: targetRestaurantId,
        status: "Pending"
      })

      // Order trends
      const orderTrends = await Order.aggregate([
        { $match: { ...dateFilter, restaurantId: targetRestaurantId } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            value: { $sum: "$total" },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } },
        { $project: { _id: 0, label: "$_id", value: "$value" } }
      ])

      // Order status distribution
      const orderStatuses = await Order.aggregate([
        { $match: { ...dateFilter, restaurantId: targetRestaurantId } },
        { $group: { _id: "$status", count: { $sum: 1 } } }
      ])

      stats = {
        restaurant: restaurant ? { name: restaurant.name, slug: restaurant.slug } : null,
        totalOrders,
        totalRevenue: totalRevenue[0]?.total || 0,
        totalMenuItems,
        totalCategories,
        pendingOrders,
        orderTrends,
        orderStatuses: orderStatuses.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {})
      }
    }

    res.json({ success: true, data: stats })
  } catch (error) {
    console.error("Analytics error:", error)
    res.status(500).json({ success: false, message: "Failed to fetch analytics", error: error.message })
  }
}

module.exports = { getAnalytics }