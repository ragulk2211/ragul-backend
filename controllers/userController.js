const bcrypt = require("bcryptjs")
const User = require("../models/User")

const canManageUser = (currentUser, targetUser) => {
  if (!currentUser || !targetUser) return false
  if (currentUser.role === "SUPERADMIN") return true
  if (currentUser.role === "ADMIN") {
    const currentRestaurantId = currentUser.restaurantId?.toString() || currentUser.ownedRestaurantId?.toString()
    const targetRestaurantId = targetUser.restaurantId?.toString()
    return targetRestaurantId && currentRestaurantId && targetRestaurantId === currentRestaurantId
  }
  return false
}

const getUsers = async (req, res) => {
  try {
    const filter = {}
    if (req.user.role === "ADMIN") {
      filter.restaurantId = req.user.restaurantId || req.user.ownedRestaurantId
    }
    if (req.query.role) {
      filter.role = String(req.query.role).toUpperCase()
    }
    const users = await User.find(filter)
      .select("-password -refreshToken")
      .sort({ createdAt: -1 })

    res.json({ success: true, data: users })
  } catch (error) {
    console.error("Get users error:", error)
    res.status(500).json({ success: false, message: "Failed to fetch users" })
  }
}

const getUser = async (req, res) => {
  try {
    const target = await User.findById(req.params.id).select("-password -refreshToken")
    if (!target) {
      return res.status(404).json({ success: false, message: "User not found" })
    }
    if (!canManageUser(req.user, target)) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }
    res.json({ success: true, data: target })
  } catch (error) {
    console.error("Get user error:", error)
    res.status(500).json({ success: false, message: "Failed to fetch user" })
  }
}

const updateUser = async (req, res) => {
  try {
    const target = await User.findById(req.params.id)
    if (!target) {
      return res.status(404).json({ success: false, message: "User not found" })
    }

    if (!canManageUser(req.user, target)) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }

    const { name, email, phone, password, status, role, restaurantId } = req.body

    if (name) target.name = name
    if (email) target.email = email
    if (phone) target.phone = phone
    if (typeof status === "string") target.status = status.toUpperCase()
    if (password) target.password = await bcrypt.hash(password, 12)

    if (role) {
      const normalizedRole = String(role).toUpperCase()
      if (normalizedRole === "SUPERADMIN" && req.user.role !== "SUPERADMIN") {
        return res.status(403).json({ success: false, message: "Only SUPERADMIN can assign SUPERADMIN role" })
      }
      if (req.user.role !== "SUPERADMIN" && target.role !== normalizedRole) {
        return res.status(403).json({ success: false, message: "Only SUPERADMIN can change roles" })
      }
      target.role = normalizedRole
    }

    if (restaurantId) {
      if (req.user.role === "ADMIN") {
        const ownRest = req.user.restaurantId?.toString() || req.user.ownedRestaurantId?.toString()
        if (restaurantId !== ownRest) {
          return res.status(403).json({ success: false, message: "ADMIN can only assign users to their own restaurant" })
        }
      }
      target.restaurantId = restaurantId
      if (target.role === "ADMIN") {
        target.ownedRestaurantId = restaurantId
      }
    }

    if (target.role !== "ADMIN") {
      target.ownedRestaurantId = null
    }

    await target.save()
    const updated = await User.findById(target._id).select("-password -refreshToken")
    res.json({ success: true, data: updated })
  } catch (error) {
    console.error("Update user error:", error)
    res.status(500).json({ success: false, message: "Failed to update user" })
  }
}

const deleteUser = async (req, res) => {
  try {
    const target = await User.findById(req.params.id)
    if (!target) {
      return res.status(404).json({ success: false, message: "User not found" })
    }
    if (!canManageUser(req.user, target)) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }
    if (target.role === "SUPERADMIN" && req.user.role !== "SUPERADMIN") {
      return res.status(403).json({ success: false, message: "Cannot delete SUPERADMIN account" })
    }
    await target.deleteOne()
    res.json({ success: true, message: "User deleted" })
  } catch (error) {
    console.error("Delete user error:", error)
    res.status(500).json({ success: false, message: "Failed to delete user" })
  }
}

module.exports = { getUsers, getUser, updateUser, deleteUser }
