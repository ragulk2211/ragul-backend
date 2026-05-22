const express = require("express")
const router = express.Router()

// GET cart
router.get("/", (req, res) => {
  res.json({ success: true, data: [] })
})

// POST add to cart
router.post("/", (req, res) => {
  res.json({ success: true, data: {} })
})

// PUT update cart item
router.put("/:id", (req, res) => {
  res.json({ success: true, data: {} })
})

// DELETE cart item
router.delete("/:id", (req, res) => {
  res.json({ success: true, message: "Item removed from cart" })
})

module.exports = router