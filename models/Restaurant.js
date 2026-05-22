const mongoose = require("mongoose")

/**
 * Organization / Restaurant
 * - Acts as the tenant container for QR codes, campaigns, staff, and users.
 * - ADMIN users own an organization; STAFF and USER members belong to one.
 * - SUPERADMINs have no organization (platform-wide access).
 */
const restaurantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Restaurant name is required"],
      trim: true
    },

    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },

    description: {
      type: String,
      default: ""
    },

    // ── Location ──
    location: {
      address: { type: String, default: "" },
      city:    { type: String, default: "" },
      state:   { type: String, default: "" },
      pincode: { type: String, default: "" },
      landmark: { type: String, default: "" }
    },

    phone: {
      type: String,
      default: "",
      validate: {
        validator: (value) => {
          if (!value) return true
          return /^\+?[0-9\-\s()]{7,20}$/.test(value)
        },
        message: "Invalid phone number"
      }
    },

    email: {
      type: String,
      default: "",
      lowercase: true,
      trim: true,
      validate: {
        validator: (value) => {
          if (!value) return true
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
        },
        message: "Invalid email format"
      }
    },

    // ── Cuisine ──
    cuisine: {
      type: [String],
      default: []
    },

    timings: {
      type: String,
      default: ""
    },

    priceRange: {
      type: Number,
      default: 0
    },

    deliveryTime: {
      type: Number,
      default: 0
    },

    // ── Plan & Status ──
    plan: {
      type: String,
      enum: ["FREE", "BASIC", "PRO", "ENTERPRISE"],
      default: "FREE"
    },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
      default: "ACTIVE"
    },

    isOpen: {
      type: Boolean,
      default: true
    },

    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },

    // ── Owner ──
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    createdById: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    // ── Images ──
    logo: {
      url:      { type: String, default: null },
      publicId: { type: String, default: null }
    },

    banner: {
      url:      { type: String, default: null },
      publicId: { type: String, default: null }
    }
  },
  { timestamps: true }
)

// ── Auto-generate slug from name before saving ──
restaurantSchema.pre("save", async function () {
  if (!this.slug && this.name) {
    this.slug = this.name
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "")
  }
})

module.exports = mongoose.model("Restaurant", restaurantSchema)