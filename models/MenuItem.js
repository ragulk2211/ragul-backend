const mongoose = require("mongoose")

const menuItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Item name is required"],
      trim: true
    },

    description: { type: String, default: "" },

    price: {
      type: Number,
      required: [true, "Price is required"],
      min: 0
    },

    discount: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },

    kcal: { type: Number, default: 0 },

    prepTime: { type: Number, default: 15 },

    foodType: {
      type: String,
      enum: ["veg", "non-veg", "vegan"],
      default: "veg"
    },

    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "categoryId is required"],
      index: true
    },

    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: [true, "restaurantId is required"],
      index: true
    },

    image: {
      url:      { type: String, default: null },
      publicId: { type: String, default: null }
    },

    available: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
)

menuItemSchema.index({ restaurantId: 1, categoryId: 1, name: 1 }, { unique: true })

module.exports = mongoose.model("MenuItem", menuItemSchema)
