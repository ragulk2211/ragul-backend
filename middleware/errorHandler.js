const mongoose = require("mongoose")

const errorHandler = (err, req, res, next) => {
  console.error("Unhandled error:", err)

  if (res.headersSent) {
    return next(err)
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const messages = Object.values(err.errors).map((error) => error.message)
    return res.status(400).json({ success: false, message: "Validation error", errors: messages })
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {}).join(", ")
    return res.status(409).json({
      success: false,
      message: `Duplicate entry for ${field}.`,
      fields: err.keyValue
    })
  }

  if (err.message && err.message.includes("Invalid file type")) {
    return res.status(400).json({ success: false, message: err.message })
  }

  return res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error"
  })
}

module.exports = errorHandler
