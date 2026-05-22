const express = require("express")
const router = express.Router()

// GET all payments
router.get("/", (req, res) => {
  res.json({ success: true, data: [] })
})

// GET single payment
router.get("/:id", (req, res) => {
  res.json({ success: true, data: {} })
})

// POST create payment
router.post("/", (req, res) => {
  res.json({ success: true, data: {} })
})

// PUT update payment
router.put("/:id", (req, res) => {
  res.json({ success: true, data: {} })
})

// DELETE payment
router.delete("/:id", (req, res) => {
  res.json({ success: true, message: "Payment deleted" })
})

module.exports = router