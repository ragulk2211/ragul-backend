const QRCode = require("../models/QRCode")

// Get all QR codes for a restaurant
const getQRCodes = async (req, res) => {
  try {
    const { restaurantId } = req.query
    const userRestaurantId = req.user.ownedRestaurantId || req.user.restaurantId

    let filter = {}
    if (req.user.role !== "SUPERADMIN") {
      filter.restaurantId = userRestaurantId
    } else if (restaurantId) {
      filter.restaurantId = restaurantId
    }

    const qrCodes = await QRCode.find(filter)
      .populate("createdById", "name email")
      .sort({ createdAt: -1 })

    res.json({ success: true, data: qrCodes })
  } catch (error) {
    console.error("Get QR codes error:", error)
    res.status(500).json({ success: false, message: "Failed to fetch QR codes" })
  }
}

// Get single QR code
const getQRCode = async (req, res) => {
  try {
    const qrCode = await QRCode.findById(req.params.id)
      .populate("createdById", "name email")

    if (!qrCode) {
      return res.status(404).json({ success: false, message: "QR code not found" })
    }

    const userRestaurantId = req.user.ownedRestaurantId || req.user.restaurantId
    if (req.user.role !== "SUPERADMIN" && qrCode.restaurantId.toString() !== userRestaurantId) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }

    res.json({ success: true, data: qrCode })
  } catch (error) {
    console.error("Get QR code error:", error)
    res.status(500).json({ success: false, message: "Failed to fetch QR code" })
  }
}

// Create QR code
const createQRCode = async (req, res) => {
  try {
    const { title, type, content, restaurantId } = req.body

    if (!title || !type || !content || !restaurantId) {
      return res.status(400).json({
        success: false,
        message: "title, type, content, and restaurantId are required"
      })
    }

    const userRestaurantId = req.user.ownedRestaurantId || req.user.restaurantId
    if (req.user.role === "ADMIN" && restaurantId !== userRestaurantId) {
      return res.status(403).json({ success: false, message: "Admin can only create QR codes for their own restaurant" })
    }
    if (req.user.role === "STAFF" && restaurantId !== req.user.restaurantId) {
      return res.status(403).json({ success: false, message: "Staff can only create QR codes for their assigned restaurant" })
    }

    const shortCode = title.toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "")
      + "-" + Math.random().toString(36).substring(2, 8)

    const existingCode = await QRCode.findOne({ shortCode })
    if (existingCode) {
      return res.status(409).json({ success: false, message: "Short code already exists" })
    }

    const qr = new QRCode({
      title,
      type,
      content,
      shortCode,
      createdById: req.user.id,
      restaurantId,
      status: "ACTIVE"
    })

    await qr.save()
    res.status(201).json({ success: true, data: qr })
  } catch (error) {
    console.error("Create QR code error:", error)
    res.status(500).json({ success: false, message: error.message || "Failed to create QR code" })
  }
}

// Update QR code
const updateQRCode = async (req, res) => {
  try {
    const qr = await QRCode.findById(req.params.id)
    if (!qr) {
      return res.status(404).json({ success: false, message: "QR code not found" })
    }

    const userRestaurantId = req.user.ownedRestaurantId || req.user.restaurantId
    if (req.user.role !== "SUPERADMIN" && qr.restaurantId.toString() !== userRestaurantId) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }

    const { title, type, content, status } = req.body
    if (title) qr.title = title
    if (type) qr.type = type
    if (content) qr.content = content
    if (status) qr.status = status

    await qr.save()
    res.json({ success: true, data: qr })
  } catch (error) {
    console.error("Update QR code error:", error)
    res.status(500).json({ success: false, message: "Failed to update QR code" })
  }
}

// Delete QR code
const deleteQRCode = async (req, res) => {
  try {
    const qr = await QRCode.findById(req.params.id)
    if (!qr) {
      return res.status(404).json({ success: false, message: "QR code not found" })
    }

    const userRestaurantId = req.user.ownedRestaurantId || req.user.restaurantId
    if (req.user.role !== "SUPERADMIN" && qr.createdById.toString() !== req.user.id && qr.restaurantId.toString() !== userRestaurantId) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }

    await qr.deleteOne()
    res.json({ success: true, message: "QR code deleted" })
  } catch (error) {
    console.error("Delete QR code error:", error)
    res.status(500).json({ success: false, message: "Failed to delete QR code" })
  }
}

module.exports = {
  getQRCodes,
  getQRCode,
  createQRCode,
  updateQRCode,
  deleteQRCode
}
