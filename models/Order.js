const mongoose = require("mongoose")

const orderSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: [true, "restaurantId is required"],
      index: true
    },

    tableId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Table",
      required: [true, "tableId is required"]
    },

    tableNumber: { type: String },

    items: [
      {
        menuItemId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "MenuItem"
        },
        name:     { type: String, required: true },
        price:    { type: Number, required: true },
        quantity: { type: Number, default: 1 },
        foodType: {
          type: String,
          enum: ["veg", "non-veg", "vegan"],
          default: "veg"
        }
      }
    ],

    // Coupon / discount
    couponCode:      { type: String,  default: null },
    discountPercent: { type: Number,  default: 0 },
    discountAmount:  { type: Number,  default: 0 },

    subtotal: { type: Number, required: true },  // before discount
    total:    { type: Number, required: true },  // after discount

    tokenNumber: {
      type: Number,
      default: () => Math.floor(1000 + Math.random() * 9000)
    },

    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Preparing", "Ready", "Delivered", "Cancelled"],
      default: "Pending"
    },

    preparingTime: { type: Number, default: 15 },  // minutes

    paymentStatus: {
      type: String,
      enum: ["Unpaid", "Paid", "Refunded"],
      default: "Unpaid"
    }
  },
  { timestamps: true }
)

module.exports = mongoose.model("Order", orderSchema)