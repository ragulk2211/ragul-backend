const mongoose = require("mongoose")

const cartSchema = new mongoose.Schema(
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
      required: [true, "tableId is required"],
      index: true
    },

    items: [
      {
        menuItemId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "MenuItem",
          required: true
        },
        name:     { type: String, required: true },   // snapshot at time of add
        price:    { type: Number, required: true },   // finalPrice snapshot
        quantity: { type: Number, required: true, min: 1 }
      }
    ],

    // Sum of (price * quantity) for all items
    subtotal: { type: Number, default: 0 }
  },
  { timestamps: true }
)

// Recalculate subtotal before saving
cartSchema.pre("save", function (next) {
  this.subtotal = this.items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  next()
})

module.exports = mongoose.model("Cart", cartSchema)