const express = require("express")
const router = express.Router()

// GET all tables
router.get("/", (req, res) => {
  res.json({ success: true, data: [] })
})

// GET single table
router.get("/:id", (req, res) => {
  res.json({ success: true, data: {} })
})

// POST create table
router.post("/", (req, res) => {
  res.json({ success: true, data: {} })
})

// PUT update table
router.put("/:id", (req, res) => {
  res.json({ success: true, data: {} })
})

// DELETE table
router.delete("/:id", (req, res) => {
  res.json({ success: true, message: "Table deleted" })
})

module.exports = router