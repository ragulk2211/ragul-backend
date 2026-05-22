const mongoose = require("mongoose")

/**
 * Invitation
 * - Handles org member onboarding
 * - An ADMIN creates an invitation with email, role, and an expiry token
 * - When the invited user accepts, `invitedUserId` is populated and status becomes ACCEPTED
 */
const invitationSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true
    },

    role: {
      type: String,
      enum: ["SUPERADMIN", "ADMIN", "STAFF", "USER"],
      required: true
    },

    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true
    },

    // Unique token for the invitation link
    token: {
      type: String,
      unique: true,
      required: true,
      index: true
    },

    status: {
      type: String,
      enum: ["PENDING", "ACCEPTED", "EXPIRED", "REVOKED"],
      default: "PENDING",
      index: true
    },

    // Who sent the invitation
    invitedById: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    // Populated after the invited user accepts
    invitedUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    expiresAt: {
      type: Date,
      required: true,
      index: true
    }
  },
  { timestamps: true }
)

// Compound indexes for restaurant-scoped lookups
invitationSchema.index({ restaurantId: 1, status: 1 })
invitationSchema.index({ email: 1, restaurantId: 1 }, { unique: true })

module.exports = mongoose.model("Invitation", invitationSchema)