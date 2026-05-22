const express = require("express")
const router = express.Router()
const { protect, authorizeRoles } = require("../middleware/rbacMiddleware")
const asyncHandler = require("../middleware/asyncHandler")
const Coupon = require("../models/Coupon")

// GET all coupons (admin only)
router.get("/", protect, authorizeRoles("superadmin", "admin"), async (req, res) => {
  try {
    const coupons = await Coupon.find()
    res.json({ success: true, data: coupons })
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch coupons" })
  }
})

// GET single coupon
router.get("/:id", protect, authorizeRoles("superadmin", "admin"), async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id)
    if (!coupon) return res.status(404).json({ success: false, message: "Coupon not found" })
    res.json({ success: true, data: coupon })
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch coupon" })
  }
})

// POST create coupon (admin only)
router.post("/", protect, authorizeRoles("superadmin", "admin"), async (req, res) => {
  try {
    const { code, description, discountPercent, minOrderAmount, maxDiscountAmount, isActive, validFrom, validUntil, maxUsage } = req.body

    if (!code || !discountPercent) {
      return res.status(400).json({ success: false, message: "Code and discountPercent are required" })
    }

    const existing = await Coupon.findOne({ code: code.toUpperCase() })
    if (existing) {
      return res.status(409).json({ success: false, message: "Coupon code already exists" })
    }

    const coupon = new Coupon({
      code: code.toUpperCase(),
      description: description || "",
      discountPercent,
      minOrderAmount: minOrderAmount || 0,
      maxDiscountAmount: maxDiscountAmount || null,
      isActive: isActive !== undefined ? isActive : true,
      validFrom: validFrom || null,
      validUntil: validUntil || null,
      maxUsage: maxUsage || null,
      restaurantId: req.body.restaurantId || null
    })

    await coupon.save()
    res.status(201).json({ success: true, data: coupon })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || "Failed to create coupon" })
  }
})

// PUT update coupon (admin only)
router.put("/:id", protect, authorizeRoles("superadmin", "admin"), async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id)
    if (!coupon) return res.status(404).json({ success: false, message: "Coupon not found" })

    const fields = ["code", "description", "discountPercent", "minOrderAmount", "maxDiscountAmount", "isActive", "validFrom", "validUntil", "maxUsage"]
    fields.forEach(f => { if (req.body[f] !== undefined) coupon[f] = req.body[f] })

    await coupon.save()
    res.json({ success: true, data: coupon })
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to update coupon" })
  }
})

// DELETE coupon (admin only)
router.delete("/:id", protect, authorizeRoles("superadmin", "admin"), async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id)
    if (!coupon) return res.status(404).json({ success: false, message: "Coupon not found" })
    await coupon.deleteOne()
    res.json({ success: true, message: "Coupon deleted" })
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to delete coupon" })
  }
})

module.exports = router