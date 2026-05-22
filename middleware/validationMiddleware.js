const { validationResult } = require("express-validator")
const mongoose = require("mongoose")

// Handle express-validator errors
const validateRequest = (req, res, next) => {
  const errors = validationResult(req)

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map(({ msg, path, location }) => ({
        field: path,
        location,
        message: msg
      }))
    })
  }

  next()
}

// Safe request body validation
// Supports both JSON and multipart/form-data
const requireBody = (req, res, next) => {
  const hasBody =
    req.body &&
    typeof req.body === "object" &&
    Object.keys(req.body).length > 0

  const hasFile = !!req.file
  const hasFiles = Array.isArray(req.files) && req.files.length > 0

  if (!hasBody && !hasFile && !hasFiles) {
    return res.status(400).json({
      success: false,
      message: "Request body or file is required"
    })
  }

  next()
}

// Validate MongoDB ObjectIds
const validateMongoId = (...fields) => {
  return (req, res, next) => {
    for (const field of fields) {
      const value =
        req.params?.[field] ??
        req.body?.[field] ??
        req.query?.[field]

      if (
        value !== undefined &&
        value !== null &&
        value !== "" &&
        !mongoose.Types.ObjectId.isValid(value)
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid ${field}`
        })
      }
    }

    next()
  }
}

module.exports = {
  validateRequest,
  requireBody,
  validateMongoId
}