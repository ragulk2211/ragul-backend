const mongoose = require("mongoose")

const tableSchema = new mongoose.Schema(
  {
    tableNumber: {
      type: String,
      required: [true, "Table number is required"]
    },

    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: [true, "restaurantId is required"],
      index: true
    },

    capacity: {
      type: Number,
      default: 4
    },

    // QR code string (URL or data URI)
    qrCode: { type: String, default: null },

    status: {
      type: String,
      enum: ["available", "occupied", "reserved"],
      default: "available"
    }
  },
  { timestamps: true }
)

module.exports = mongoose.model("Table", tableSchema)