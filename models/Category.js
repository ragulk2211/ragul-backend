const mongoose = require("mongoose")

const generateSlug = (value) => {
  if (!value) return ""
  return value
    .toString()
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
}

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
      minlength: [2, "Category name must be at least 2 characters"],
      maxlength: [100, "Category name must be less than 100 characters"]
    },

    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: [true, "restaurantId is required"],
      index: true
    },

    image: {
      url: {
        type: String,
        required: [true, "Category image URL is required"],
        trim: true
      },
      publicId: {
        type: String,
        required: [true, "Category image publicId is required"],
        trim: true
      }
    },

    description: {
      type: String,
      trim: true,
      default: ""
    },

    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
      required: [true, "Category status is required"]
    },

    sortOrder: {
      type: Number,
      default: 0,
      min: [0, "sortOrder must be 0 or greater"]
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "createdBy is required"],
      index: true
    },

    ownerAdminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "ownerAdminId is required"],
      index: true
    },

    slug: {
      type: String,
      required: [true, "Category slug is required"],
      lowercase: true,
      trim: true,
      index: true
    }
  },
  { timestamps: true }
)

// Use promise-based hook (no next parameter) for Mongoose 7+
categorySchema.pre("validate", function () {
  if (this.name) {
    this.slug = generateSlug(this.name)
  }
})

categorySchema.index({ restaurantId: 1, slug: 1 }, { unique: true })
categorySchema.index({ status: 1, sortOrder: 1 })

module.exports = mongoose.model("Category", categorySchema)