const mongoose = require("mongoose")

/**
 * RolePermission
 * - Maps each role to specific permissions, optionally scoped to a restaurant
 * - SUPERADMIN permissions have no restaurantId (global/platform-wide)
 * - ADMIN/STAFF permissions are scoped to their restaurant
 * - Used by rbacMiddleware to gate API endpoints
 */
const rolePermissionSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["SUPERADMIN", "ADMIN", "STAFF", "USER"],
      required: true,
      index: true
    },

    permission: {
      type: String,
      required: true,
      index: true,
      // ── SUPERADMIN ──
      // MANAGE_USERS, MANAGE_RESTAURANTS, MANAGE_ALL_QR_CODES,
      // VIEW_ALL_ANALYTICS, MANAGE_SUBSCRIPTIONS, MANAGE_SETTINGS
      // ── ADMIN ──
      // MANAGE_STAFF, MANAGE_MENU, MANAGE_CATEGORIES,
      // MANAGE_QR_CODES, VIEW_ANALYTICS, MANAGE_RESTAURANT_SETTINGS
      // ── STAFF ──
      // CREATE_MENU_ITEMS, EDIT_MENU_ITEMS, MANAGE_CATEGORIES,
      // VIEW_QR_CODES, VIEW_ANALYTICS_LIMITED
    },

    // null = global (SUPERADMIN); set for restaurant-scoped roles
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      default: null,
      index: true
    },

    // Optional: override for a specific user (template when null)
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    }
  },
  { timestamps: true }
)

// One permission per role per restaurant (or global)
rolePermissionSchema.index({ role: 1, permission: 1, restaurantId: 1 }, { unique: true })

module.exports = mongoose.model("RolePermission", rolePermissionSchema)