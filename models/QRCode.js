const mongoose = require("mongoose")

/**
 * QRCode
 * - Supports multiple QR types: URL, VCARD, WIFI, TEXT, EMAIL, MENU, PAYMENT, SOCIAL, PHONE, SMS, EVENT, FEEDBACK
 * - `content` stores flexible JSON payloads depending on the QR type
 * - Belongs to an Organization and optionally to a Campaign
 * - Tracks scan count and expiration
 */
const qrCodeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "QR code title is required"],
      trim: true
    },

    type: {
      type: String,
      enum: [
        "URL",
        "VCARD",
        "WIFI",
        "TEXT",
        "EMAIL",
        "MENU",
        "PAYMENT",
        "SOCIAL",
        "PHONE",
        "SMS",
        "EVENT",
        "FEEDBACK"
      ],
      default: "URL"
    },

    // Flexible payload — shape depends on `type`
    // URL:   { url: "https://..." }
    // VCARD: { firstName, lastName, phone, email, org, title }
    // WIFI:  { ssid, password, encryption }
    // TEXT:  { text: "..." }
    // EMAIL: { to, subject, body }
    // MENU:  { restaurantId, categoryId, itemIds }
    // etc.
    content: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },

    // Unique short code for clean URLs (e.g., qrhino.co/abc123)
    shortCode: {
      type: String,
      unique: true,
      required: true,
      trim: true,
      lowercase: true,
      index: true
    },

    qrImageUrl: {
      type: String,
      default: null
    },

    scansCount: {
      type: Number,
      default: 0
    },

    status: {
      type: String,
      enum: ["DRAFT", "ACTIVE", "INACTIVE", "EXPIRED"],
      default: "DRAFT"
    },

    isActive: {
      type: Boolean,
      default: true
    },

    expiresAt: {
      type: Date,
      default: null,
      index: true
    },

    // ── Relations ──
    createdById: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true
    },

    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Campaign",
      default: null,
      index: true
    }
  },
  { timestamps: true }
)

 // Compound index for restaurant-scoped lookups
 qrCodeSchema.index({ restaurantId: 1, status: 1 })
 qrCodeSchema.index({ type: 1 })

module.exports = mongoose.model("QRCode", qrCodeSchema)
