const User = require("../models/User")
const bcrypt = require("bcryptjs")
// Get all staff members for a restaurant
const getStaff = async (req, res) => {
  try {
    const { restaurantId } = req.query
    if (!restaurantId) {
      return res.status(400).json({ success: false, message: "restaurantId is required" })
    }
    // Only ADMIN of this restaurant or SUPERADMIN can access
    if (req.user.role !== "SUPERADMIN" && req.user.ownedRestaurantId?.toString() !== restaurantId) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }
    const staff = await User.find({ role: "STAFF", restaurantId })
    res.json({ success: true, data: staff })
  } catch (error) {
    console.error("Get staff error:", error)
    res.status(500).json({ success: false, message: "Failed to fetch staff" })
  }
}
// Create staff member
const createStaff = async (req, res) => {
  try {
    const { name, email, password, restaurantId } = req.body
    if (!name || !email || !password || !restaurantId) {
      return res.status(400).json({ success: false, message: "name, email, password, and restaurantId are required" })
    }
    // Check permissions: ADMIN must own the restaurant, SUPERADMIN can do any
    if (req.user.role !== "SUPERADMIN" && req.user.ownedRestaurantId?.toString() !== restaurantId) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }
    // Check if email already exists
    const existing = await User.findOne({ email })
    if (existing) {
      return res.status(409).json({ success: false, message: "Email already registered" })
    }
    const hashedPassword = await bcrypt.hash(password, 12)
    const staff = new User({
      name,
      email,
      password: hashedPassword,
      role: "STAFF",
      status: "ACTIVE",
      restaurantId
    })
    await staff.save()
    res.status(201).json({ success: true, data: staff })
  } catch (error) {
    console.error("Create staff error:", error)
    res.status(500).json({ success: false, message: error.message || "Failed to create staff" })
  }
}
// Update staff
const updateStaff = async (req, res) => {
  try {
    const staff = await User.findById(req.params.id)
    if (!staff || staff.role !== "STAFF") {
      return res.status(404).json({ success: false, message: "Staff not found" })
    }
    // Check permissions
    if (req.user.role !== "SUPERADMIN" && req.user.ownedRestaurantId?.toString() !== staff.restaurantId?.toString()) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }
    const { name, email, password, status } = req.body
    if (name) staff.name = name
    if (email) staff.email = email
    if (password) staff.password = await bcrypt.hash(password, 12)
    if (status) staff.status = status
    await staff.save()
    res.json({ success: true, data: staff })
  } catch (error) {
    console.error("Update staff error:", error)
    res.status(500).json({ success: false, message: "Failed to update staff" })
  }
}
// Delete staff
const deleteStaff = async (req, res) => {
  try {
    const staff = await User.findById(req.params.id)
    if (!staff || staff.role !== "STAFF") {
      return res.status(404).json({ success: false, message: "Staff not found" })
    }
    // Only ADMIN of the restaurant or SUPERADMIN can delete
    if (req.user.role !== "SUPERADMIN" && req.user.ownedRestaurantId?.toString() !== staff.restaurantId?.toString()) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }
    await staff.deleteOne()
    res.json({ success: true, message: "Staff deleted" })
  } catch (error) {
    console.error("Delete staff error:", error)
    res.status(500).json({ success: false, message: "Failed to delete staff" })
  }
}
module.exports = { getStaff, createStaff, updateStaff, deleteStaff }