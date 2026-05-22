const bcrypt = require("bcryptjs")
const jwt    = require("jsonwebtoken")
const User   = require("../models/User")

// ─── Register ──────────────────────────────────────────────────────────────
const register = async (req, res) => {
  try {
    const { fullName, email, phone, password } = req.body

    if (!fullName || !email || !phone || !password) {
      return res.status(400).json({ success: false, message: "Full name, email, phone and password are required" })
    }

    // Validate password length
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters" })
    }

    const existing = await User.findOne({ email })
    if (existing) {
      return res.status(409).json({ success: false, message: "Email already registered" })
    }

    const hashedPassword = await bcrypt.hash(password, 12)

     const user = new User({
       name: fullName,
       email,
       phone,
       password: hashedPassword,
       role: "STAFF", // Default role for normal users
       status: "ACTIVE", // Default status
       restaurantId: null // No restaurant for regular users
     })

    await user.save()

    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
        status: user.status,
        restaurantId: user.restaurantId,
        ownedRestaurantId: user.ownedRestaurantId,
        isEmailVerified: user.isEmailVerified
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    )

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        restaurantId: user.restaurantId,
        ownedRestaurantId: user.ownedRestaurantId,
        isEmailVerified: user.isEmailVerified,
        avatar: user.avatar,
        phone: user.phone
      }
    })

  } catch (error) {
    console.error("Register error:", error)
    res.status(500).json({ success: false, message: error.message || "Registration failed" })
  }
}

// ─── Signup (Admin/Staff creation) ─────────────────────────────────────────
const signup = async (req, res) => {
  try {
    const { name, email, password, role, restaurantId: requestedRestaurantId } = req.body
    const currentUserRole = req.user?.role || ""

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: "name, email and password are required" })
    }

    const existing = await User.findOne({ email })
    if (existing) {
      return res.status(409).json({ success: false, message: "Email already registered" })
    }

    const hashedPassword = await bcrypt.hash(password, 12)
    const normalisedRole = role ? role.toUpperCase() : "USER"
    let restaurantId = requestedRestaurantId || null

    if (normalisedRole === "SUPERADMIN") {
      return res.status(403).json({ success: false, message: "SUPERADMIN accounts cannot be created via signup" })
    }

    if (normalisedRole === "ADMIN") {
      if (currentUserRole !== "SUPERADMIN") {
        return res.status(403).json({ success: false, message: "Only SUPERADMIN can create ADMIN accounts" })
      }
      if (!restaurantId) {
        return res.status(400).json({ success: false, message: "restaurantId is required for ADMIN role" })
      }
    }

    if (normalisedRole === "STAFF") {
      if (!["SUPERADMIN", "ADMIN"].includes(currentUserRole)) {
        return res.status(403).json({ success: false, message: "Only SUPERADMIN or ADMIN can create STAFF accounts" })
      }
      if (!restaurantId) {
        return res.status(400).json({ success: false, message: "restaurantId is required for STAFF role" })
      }
      if (currentUserRole === "ADMIN" && restaurantId !== req.user.restaurantId && restaurantId !== req.user.ownedRestaurantId) {
        return res.status(403).json({ success: false, message: "ADMIN can only assign staff to their own restaurant" })
      }
    }

    if (normalisedRole === "USER" && currentUserRole === "ADMIN" && !restaurantId) {
      restaurantId = req.user.restaurantId || req.user.ownedRestaurantId
    }

    const userData = {
      name,
      email,
      password: hashedPassword,
      role: normalisedRole,
      status: "ACTIVE",
      restaurantId: restaurantId || null
    }

    if (normalisedRole === "ADMIN") {
      userData.ownedRestaurantId = restaurantId
    }

    const user = new User(userData)
    await user.save()

    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
        status: user.status,
        restaurantId: user.restaurantId,
        ownedRestaurantId: user.ownedRestaurantId,
        isEmailVerified: user.isEmailVerified
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    )

    res.status(201).json({
      success: true,
      message: "User created successfully",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        restaurantId: user.restaurantId,
        ownedRestaurantId: user.ownedRestaurantId,
        isEmailVerified: user.isEmailVerified,
        avatar: user.avatar,
        phone: user.phone
      }
    })

  } catch (error) {
    console.error("Signup error:", error)
    res.status(500).json({ success: false, message: error.message || "Signup failed" })
  }
}

// ─── Login ─────────────────────────────────────────────────────────────────
const login = async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "email and password are required" })
    }

    const user = await User.findOne({ email }).select("+password +refreshToken")
    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid credentials" })
    }

    // Check if account is active
    if (user.status !== "ACTIVE") {
      return res.status(403).json({
        success: false,
        message: `Account is ${user.status.toLowerCase()}. Please contact support.`
      })
    }

    const isMatch = await bcrypt.compare(password, user.password)
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid credentials" })
    }

    // Update lastLogin
    user.lastLogin = new Date()
    await user.save({ validateBeforeSave: false })

    const token = jwt.sign(
      {
        id:                   user._id,
        role:                 user.role,
        status:               user.status,
        restaurantId:         user.restaurantId,
        ownedRestaurantId:    user.ownedRestaurantId,
        isEmailVerified:      user.isEmailVerified
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    )

    res.status(200).json({
      success: true,
      token,
      user: {
        id:                   user._id,
        name:                 user.name,
        email:                user.email,
        role:                 user.role,
        status:               user.status,
        restaurantId:         user.restaurantId,
        ownedRestaurantId:    user.ownedRestaurantId,
        isEmailVerified:      user.isEmailVerified,
        avatar:               user.avatar,
        phone:                user.phone
      }
    })

  } catch (error) {
    console.error("Login error:", error)
    res.status(500).json({ success: false, message: "Login failed" })
  }
}

// ─── Get current user (auth/me) ──────────────────────────────────────────────
const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password -refreshToken")
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" })
    }
    res.json({ success: true, data: user })
  } catch (error) {
    console.error("Get current user error:", error)
    res.status(500).json({ success: false, message: "Failed to fetch user profile" })
  }
}

// ─── Logout ────────────────────────────────────────────────────────────────
const logout = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
    if (user) {
      user.refreshToken = null
      await user.save({ validateBeforeSave: false })
    }
    res.status(200).json({ success: true, message: "Logged out successfully" })
  } catch (error) {
    console.error("Logout error:", error)
    res.status(500).json({ success: false, message: "Logout failed" })
  }
}

module.exports = { signup, login, logout, register, getCurrentUser }