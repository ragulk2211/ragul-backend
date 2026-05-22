const jwt = require("jsonwebtoken")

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
 * authMiddleware(roles?)
 * Pass an array of allowed roles, e.g. authMiddleware(["superadmin", "admin"])
 * Leave empty to allow any authenticated user.
 *
 * Production-ready with:
 * - Proper Authorization header validation
 * - Token format validation before verification
 * - Specific JWT error handling (expired, malformed)
 * - Prevents backend crashes
 * - Proper JSON error responses
 */
const authMiddleware = (roles = []) => {
  return (req, res, next) => {
    try {
      const authHeader = req.headers.authorization

      // Validate Authorization header exists and format
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
          success: false,
          message: "Authorization header missing or malformed. Expected format: Bearer <token>"
        })
      }

      // Extract token safely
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
          // Malformed JWT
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

      // Role-based authorization check
      if (roles.length > 0 && !roles.includes(decoded.role)) {
        return res.status(403).json({
          success: false,
          message: "Access denied: insufficient permissions"
        })
      }

      req.user = decoded
      next()

    } catch (error) {
      // Unexpected errors - log but don't crash
      console.error("Auth middleware unexpected error:", error)
      return res.status(500).json({
        success: false,
        message: "Authentication error"
      })
    }
  }
}

module.exports = authMiddleware