const mongoose = require("mongoose")

/**
 * AuditLog
 * - Platform-wide change log for SUPERADMIN oversight
 * - Records every significant action (CREATE, UPDATE, DELETE, LOGIN, LOGOUT, etc.)
 * - Stores entity type, entity ID, and optional metadata JSON for diffs
 */
const auditLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    action: {
      type: String,
      required: true,
      // e.g. "CREATE", "UPDATE", "DELETE", "LOGIN", "LOGOUT", "LOGIN_FAILED", "PASSWORD_RESET"
      uppercase: true
    },

    entity: {
      type: String,
      required: true,
      // e.g. "User", "QRCode", "Campaign", "Restaurant", "Organization", "Coupon"
      index: true
    },

    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      index: true
    },

    // Additional context: old values, new values, reason, etc.
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },

    ipAddress: {
      type: String,
      default: null
    }
  },
  { timestamps: true }
)

// Indexes for fast lookups by user, entity, and time range
auditLogSchema.index({ userId: 1, createdAt: -1 })
auditLogSchema.index({ entity: 1, entityId: 1 })
auditLogSchema.index({ createdAt: -1 })

module.exports = mongoose.model("AuditLog", auditLogSchema)