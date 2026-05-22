const mongoose = require("mongoose")

/**
 * User
 * - SUPERADMIN : full system access, manages all orgs, admins, staff, users, settings, QR data
 * - ADMIN       : manages staff & users under their organization, manages QR codes & campaigns
 * - STAFF       : limited access, creates & manages assigned QR codes, views analytics
 * - USER        : end customer who scans QR codes, has a profile and scan history
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
      validate: {
        validator: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
        message: "Invalid email format"
      }
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false // never returned by default queries
    },

    role: {
       type: String,
       enum: ["SUPERADMIN", "ADMIN", "STAFF", "USER"],
       default: "STAFF"
     },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE", "SUSPENDED", "PENDING"],
      default: "PENDING"
    },

    phone: {
      type: String,
      default: null
    },

    avatar: {
      type: String, // URL to Cloudinary or local asset
      default: null
    },

    isEmailVerified: {
      type: Boolean,
      default: false
    },

    lastLogin: {
      type: Date,
      default: null
    },

    refreshToken: {
      type: String,
      default: null,
      select: false
    },

    // ── Relations ──

    // Restaurant this user belongs to (SUPERADMINs have null)
    // ADMIN: owns the restaurant (stored in ownedRestaurantId)
    // STAFF: assigned to restaurant (stored here)
    // USER: customer, no restaurant assignment
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      default: null,
      index: true
    },

    // For ADMIN users: the restaurant they own
    ownedRestaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      default: null,
      index: true
    }
  },
  { timestamps: true }
)

// ── Indexes for frequent queries ──
// Note: email and organizationId already have index: true in schema, so we only add the others
userSchema.index({ role: 1 })
userSchema.index({ status: 1 })

module.exports = mongoose.model("User", userSchema)