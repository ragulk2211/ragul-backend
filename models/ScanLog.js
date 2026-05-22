const mongoose = require("mongoose")

/**
 * ScanLog
 * - Immutable record of every QR code scan
 * - Captures device info, geo-location, IP, and optionally links to an authenticated user
 */
const scanLogSchema = new mongoose.Schema(
  {
    qrCodeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "QRCode",
      required: true,
      index: true
    },

    scannedAt: {
      type: Date,
      default: Date.now,
      index: true
    },

    // ── Device / Network ──
    ipAddress: {
      type: String,
      default: null,
      index: true
    },

    userAgent: {
      type: String,
      default: null
    },

    // Geo data: { lat, lng, city, country, region }
    location: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },

    deviceType: {
      type: String, // mobile | tablet | desktop
      default: null
    },

    browser: {
      type: String,
      default: null
    },

    os: {
      type: String,
      default: null
    },

    // ── Optional: authenticated user who scanned ──
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true
    }
  },
  { timestamps: true }
)

// Indexes for analytics queries
scanLogSchema.index({ qrCodeId: 1, scannedAt: -1 })
scanLogSchema.index({ userId: 1 })

module.exports = mongoose.model("ScanLog", scanLogSchema)