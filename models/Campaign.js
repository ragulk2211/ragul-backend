const mongoose = require("mongoose")

/**
 * Campaign
 * - Groups QR codes under a named initiative
 * - Has lifecycle: DRAFT → ACTIVE → PAUSED/COMPLETED/CANCELLED
 * - Belongs to an Organization, created by a User
 */
const campaignSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Campaign name is required"],
      trim: true
    },

    description: {
      type: String,
      default: ""
    },

    startDate: {
      type: Date,
      default: null
    },

    endDate: {
      type: Date,
      default: null
    },

    status: {
      type: String,
      enum: ["DRAFT", "ACTIVE", "PAUSED", "COMPLETED", "CANCELLED"],
      default: "DRAFT"
    },

    // ── Relations ──
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true
    },

    createdById: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    }
  },
  { timestamps: true }
)

// Compound indexes for restaurant-scoped queries and status filtering
campaignSchema.index({ restaurantId: 1, status: 1 })
campaignSchema.index({ createdById: 1 })
campaignSchema.index({ status: 1 })

module.exports = mongoose.model("Campaign", campaignSchema)