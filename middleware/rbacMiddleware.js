const jwt = require("jsonwebtoken")
const RolePermission = require("../models/RolePermission")

const normalizeRole = (role) => String(role || "").toUpperCase()
const normalizeStatus = (status) => String(status || "").toUpperCase()

/**
 * validateTokenFormat - Basic validation of JWT format
 * A valid JWT has 3 parts separated by dots: header.payload.signature
 */
const validateTokenFormat = (token) => {
  if (!token || typeof token !== "string") return false
  const parts = token.split(".")
  return parts.length === 3 && parts.every(part => part.length > 0)
}

/**
 * protect - Production-ready middleware to authenticate any user
 * Features:
 * - Validates Authorization header format
 * - Extracts token safely
 * - Validates token format before verification
 * - Handles specific JWT errors (expired, malformed, invalid signature)
 * - Prevents backend crash on invalid tokens
 * - Returns proper JSON error responses
 */
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization

    // Check if Authorization header exists and starts with "Bearer "
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authorization header missing or malformed. Expected format: Bearer <token>"
      })
    }

    // Extract token - split by space and get the second part
    const parts = authHeader.split(" ")
    if (parts.length !== 2) {
      return res.status(401).json({
        success: false,
        message: "Authorization header format incorrect. Expected: Bearer <token>"
      })
    }

    const token = parts[1].trim()

    // Validate token exists
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "No token provided"
      })
    }

    // Basic token format validation before jwt.verify
    if (!validateTokenFormat(token)) {
      return res.status(401).json({
        success: false,
        message: "Invalid token format"
      })
    }

    let decoded
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET)
    } catch (error) {
      // Handle specific JWT errors
      if (error.name === "TokenExpiredError") {
        return res.status(401).json({
          success: false,
          message: "Token expired",
          code: "TOKEN_EXPIRED"
        })
      }

      if (error.name === "JsonWebTokenError") {
        // Malformed JWT - this is the error you're seeing
        console.error("JWT verification failed - malformed token:", error.message)
        return res.status(401).json({
          success: false,
          message: "Invalid token",
          code: "INVALID_TOKEN"
        })
      }

      // Other JWT errors
      console.error("JWT verification error:", error)
      return res.status(401).json({
        success: false,
        message: "Token verification failed",
        code: "TOKEN_VERIFICATION_FAILED"
      })
    }

    // Validate required fields in decoded token
    if (!decoded.id) {
      return res.status(401).json({
        success: false,
        message: "Invalid token: missing user ID"
      })
    }

    const role = normalizeRole(decoded.role)
    const status = normalizeStatus(decoded.status)

    let restaurantId = decoded.restaurantId || null
    if (role === "SUPERADMIN" && req.headers["x-restaurant-id"]) {
      restaurantId = req.headers["x-restaurant-id"]
    }

    if (status !== "ACTIVE") {
      return res.status(403).json({
        success: false,
        message: `Account status '${status}' does not allow access`
      })
    }

    req.user = {
      id: decoded.id,
      role,
      status,
      restaurantId,
      ownedRestaurantId: decoded.ownedRestaurantId || null,
      isEmailVerified: decoded.isEmailVerified || false,
      isSuperAdmin: role === "SUPERADMIN",
      isAdmin: role === "ADMIN",
      isStaff: role === "STAFF",
      canActAsRestaurant: role === "SUPERADMIN" ? restaurantId : decoded.restaurantId || decoded.ownedRestaurantId || null
    }

    next()
  } catch (error) {
    // Unexpected errors - log but don't crash
    console.error("Protect middleware unexpected error:", error)
    return res.status(500).json({
      success: false,
      message: "Authentication error"
    })
  }
}

const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    const upperAllowed = allowedRoles.map((role) => normalizeRole(role))

    if (!req.user || !req.user.role) {
      return res.status(401).json({ success: false, message: "Authentication required" })
    }

    if (!upperAllowed.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not authorized to access this resource. Required: ${upperAllowed.join(", ")}`
      })
    }

    next()
  }
}

const authorize = (...roles) => authorizeRoles(...roles)
const authorizeSuperAdmin = () => authorizeRoles("SUPERADMIN")
const authorizeAdmin = () => authorizeRoles("ADMIN")
const authorizeStaff = () => authorizeRoles("STAFF")

const authorizePermission = (permission) => {
  return async (req, res, next) => {
    try {
      const { role, restaurantId } = req.user

      if (!role) {
        return res.status(401).json({ success: false, message: "Authentication required" })
      }

      if (role === "SUPERADMIN") {
        return next()
      }

      const restaurantPermission = await RolePermission.findOne({
        role,
        permission,
        restaurantId: { $in: [restaurantId, null] }
      })

      if (!restaurantPermission) {
        return res.status(403).json({
          success: false,
          message: `Permission '${permission}' not granted for role '${role}'`
        })
      }

      next()
    } catch (error) {
      console.error("Permission check error:", error)
      res.status(500).json({ success: false, message: "Permission check failed" })
    }
  }
}

const checkRestaurantAccess = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Authentication required" })
    }

    const restaurantId =
      req.body?.restaurantId ||
      req.params?.restaurantId ||
      req.query?.restaurantId ||
      req.params?.id

    if (!restaurantId) {
      return res.status(400).json({ success: false, message: "restaurantId is required" })
    }

    const mongoose = require("mongoose")
    if (!mongoose.Types.ObjectId.isValid(restaurantId)) {
      return res.status(400).json({ success: false, message: "Invalid restaurantId" })
    }

    const Restaurant = require("../models/Restaurant")
    const restaurant = await Restaurant.findById(restaurantId)
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Restaurant not found" })
    }

    if (req.user.role === "SUPERADMIN") {
      return next()
    }

    if (req.user.role === "ADMIN") {
      if (restaurant.ownerId?.toString() !== req.user.id) {
        return res.status(403).json({ success: false, message: "Admin may only access owned restaurants" })
      }
      return next()
    }

    if (req.user.role === "STAFF") {
      const assignedRest = req.user.restaurantId || req.user.ownedRestaurantId
      if (!assignedRest || assignedRest.toString() !== restaurant._id.toString()) {
        return res.status(403).json({ success: false, message: "Staff may only access their assigned restaurant" })
      }
      return next()
    }

    return res.status(403).json({ success: false, message: "Role not permitted to access this restaurant" })
  } catch (error) {
    console.error("Restaurant access check error:", error)
    return res.status(500).json({ success: false, message: "Authorization check failed" })
  }
}

const isRestaurantOwner = async (req, res, next) => {
  try {
    // Debug logging
    console.log('BODY:', req.body)
    console.log('PARAMS:', req.params)
    console.log('QUERY:', req.query)

    // Check if user is authenticated
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Authentication required" })
    }

    // Check if user has a valid role
    if (!req.user.role) {
      return res.status(401).json({ success: false, message: "User role not found" })
    }

    // SUPERADMIN can access any restaurant
    if (req.user.role === "SUPERADMIN") {
      // For SUPERADMIN, use the X-Restaurant-Id header if provided
      if (req.headers["x-restaurant-id"]) {
        req.body = req.body || {}
        req.body.restaurantId = req.headers["x-restaurant-id"]
      }
      return next()
    }

    const userId = req.user.id
    const userRestaurantId = req.user.restaurantId
    const userOwnedRestaurantId = req.user.ownedRestaurantId

    // For ADMIN and STAFF, they must have a restaurant assigned
    if (!userRestaurantId && !userOwnedRestaurantId) {
      return res.status(403).json({ success: false, message: "No restaurant assigned to your account" })
    }

    // Safe extraction of restaurantId from multiple sources
    // Supports: POST/PUT body, GET params, DELETE params, multipart/form-data
    let restaurantId =
      req.body?.restaurantId ||
      req.params?.restaurantId ||
      req.query?.restaurantId ||
      req.params?.id

    // Fall back to the user's assigned or owned restaurant if no explicit restaurantId is provided
    if (!restaurantId && (req.user.ownedRestaurantId || req.user.restaurantId)) {
      restaurantId = req.user.ownedRestaurantId || req.user.restaurantId
    }

    // Validate restaurantId is present
    if (!restaurantId) {
      return res.status(400).json({
        success: false,
        message: "Restaurant ID is required"
      })
    }

    // Verify restaurant exists
    const Restaurant = require("../models/Restaurant")
    const restaurant = await Restaurant.findById(restaurantId)

    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Restaurant not found" })
    }

    // Validate ownership based on role
    if (req.user.role === "ADMIN") {
      const ownsRestaurant = restaurant.ownerId?.toString() === userId
      if (!ownsRestaurant) {
        return res.status(403).json({ success: false, message: "You can only access your own restaurant" })
      }
    } else if (req.user.role === "STAFF") {
      const userRestId = userOwnedRestaurantId || userRestaurantId
      if (userRestId?.toString() !== restaurantId.toString()) {
        return res.status(403).json({ success: false, message: "You can only access your assigned restaurant" })
      }
    }

    // Set restaurantId in body for downstream use (ensure body exists)
    req.body = req.body || {}
    req.body.restaurantId = restaurantId

    next()
  } catch (error) {
    console.error("Restaurant ownership check error:", error)
    return res.status(500).json({ success: false, message: error.message })
   }
}

const isQRCodeOwner = async (req, res, next) => {
    try {
     // Check if user is authenticated
     if (!req.user) {
       return res.status(401).json({ success: false, message: "Authentication required" })
     }

     const { id } = req.params
     const QRCode = require("../models/QRCode")

     const qrCode = await QRCode.findById(id)
     if (!qrCode) {
       return res.status(404).json({ success: false, message: "QR code not found" })
     }

     if (req.user.role === "SUPERADMIN") {
       req.qrCode = qrCode
       return next()
     }

     if (qrCode.createdById && qrCode.createdById.toString() === req.user.id) {
       req.qrCode = qrCode
       return next()
     }

     const userRestaurantId = req.user.ownedRestaurantId || req.user.restaurantId
     if (userRestaurantId && qrCode.restaurantId && userRestaurantId.toString() === qrCode.restaurantId.toString()) {
       req.qrCode = qrCode
       return next()
     }

     return res.status(403).json({ success: false, message: "You do not have access to this QR code" })
   } catch (error) {
     console.error("QR code ownership check error:", error)
     res.status(500).json({ success: false, message: "Authorization check failed" })
   }
 }

const restaurantScoped = (ModelName) => {
   return async (req, res, next) => {
     try {
       // Check if user is authenticated
       if (!req.user) {
         return res.status(401).json({ success: false, message: "Authentication required" })
       }

       if (req.user.role === "SUPERADMIN") {
         return next()
       }

       const targetId = req.params.id || req.body.id
       if (!targetId) {
         return res.status(400).json({ success: false, message: "Resource ID is required" })
       }

       const Model = require(`../models/${ModelName}`)
       const resource = await Model.findById(targetId)

       if (!resource) {
         return res.status(404).json({ success: false, message: `${ModelName} not found` })
       }

       const userRestaurantId = req.user.restaurantId || req.user.ownedRestaurantId
       const resourceRestaurantId = resource.restaurantId?.toString()

       if (!resourceRestaurantId || resourceRestaurantId !== userRestaurantId?.toString()) {
         return res.status(403).json({ success: false, message: `You do not have access to this ${ModelName}` })
       }

       req.resource = resource
       next()
     } catch (error) {
       console.error("Restaurant scoped check error:", error)
       res.status(500).json({ success: false, message: "Authorization check failed" })
     }
   }
 }

module.exports = {
  protect,
  authorizeRoles,
  authorize,
  authorizeSuperAdmin,
  authorizeAdmin,
  authorizeStaff,
  authorizePermission,
  checkRestaurantAccess,
  isRestaurantOwner,
  isQRCodeOwner,
  restaurantScoped
}