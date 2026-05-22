const mongoose = require("mongoose")
const Restaurant = require("../models/Restaurant")
const User = require("../models/User")
const Category = require("../models/Category")
const { uploadToCloudinary, deleteFromCloudinary } = require("../helpers/cloudinaryHelper")

// Default categories to create for new restaurants
const DEFAULT_CATEGORIES = ["Breakfast", "Afternoon Lunch", "Dinner", "Snacks"]

// ─── Helper: Create default categories for a restaurant ───────────────────────
const createDefaultCategories = async (restaurantId) => {
  try {
    const categoryPromises = DEFAULT_CATEGORIES.map(name => 
      new Category({ name, restaurantId }).save()
    )
    await Promise.all(categoryPromises)
    console.log(`[Restaurant] Created ${DEFAULT_CATEGORIES.length} default categories for restaurant ${restaurantId}`)
  } catch (error) {
    console.error("Failed to create default categories:", error)
  }
}

// ─── Get all restaurants (public) ───────────────────────────────────────────
const getRestaurants = async (req, res) => {
   try {
     const restaurants = await Restaurant.find({ isOpen: true }).sort({ createdAt: -1 })
     res.json({ success: true, data: restaurants })
   } catch (error) {
     console.error("Get restaurants error:", error)
     res.status(500).json({ success: false, message: "Failed to fetch restaurants", error: error.message })
   }
 }

// ─── Get all restaurants for admin (includes closed ones) ───────────────────
const getAllRestaurants = async (req, res) => {
   try {
     const restaurants = await Restaurant.find().sort({ createdAt: -1 })
     res.json({ success: true, data: restaurants })
   } catch (error) {
     console.error("Get all restaurants error:", error)
     res.status(500).json({ success: false, message: "Failed to fetch restaurants", error: error.message })
   }
 }

// ─── Get single restaurant ─────────────────────────────────────────────────
const getRestaurant = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id)
    if (!restaurant) return res.status(404).json({ success: false, message: "Restaurant not found" })
    res.json({ success: true, data: restaurant })
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch restaurant" })
  }
}

// ─── Create restaurant ─────────────────────────────────────────────────────
const createRestaurant = async (req, res) => {
  try {
    const {
      name, description, phone, email,
      timings, priceRange, deliveryTime, isOpen, rating
    } = req.body

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: "name is required" })
    }

    // ─── FIX: Parse location — frontend sends JSON.stringify({...}) ────────
    let location = {}
    if (req.body.location) {
      try {
        location = typeof req.body.location === "string"
          ? JSON.parse(req.body.location)
          : req.body.location
      } catch (e) {
        location = { address: req.body.location }
      }
    }

    // ─── FIX: Parse cuisine — frontend sends comma-joined string ───────────
    let cuisine = []
    if (req.body.cuisine) {
      cuisine = typeof req.body.cuisine === "string"
        ? req.body.cuisine.split(",").map(c => c.trim()).filter(Boolean)
        : req.body.cuisine
    }

    // Prevent duplicate restaurant names in the same system
    const normalizedName = name.trim()
    const duplicateRestaurant = await Restaurant.findOne({
      name: new RegExp(`^${normalizedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i")
    })
    if (duplicateRestaurant) {
      return res.status(409).json({ success: false, message: "Restaurant name already exists" })
    }

    // Generate slug and handle collisions
    let slug = normalizedName.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "")
    const existingSlug = await Restaurant.findOne({ slug })
    if (existingSlug) {
      slug = slug + "-" + Date.now()
    }

    // Set owner from authenticated user
    const ownerId = req.user ? req.user.id : null

    const restaurantData = {
      name: normalizedName,
      description,
      location,
      phone,
      email,
      cuisine,
      timings,
      priceRange: priceRange ? Number(priceRange) : 0,
      deliveryTime: deliveryTime ? Number(deliveryTime) : 0,
      isOpen: isOpen === "false" ? false : true,
      rating: rating ? Number(rating) : 0,
      ownerId,
      createdById: ownerId,
      slug
    }

    // Handle uploaded images (multer fields: image, logo)
    if (req.files?.image?.[0]) {
      const { url, publicId } = await uploadToCloudinary(req.files.image[0].buffer, "qrhino/restaurants")
      restaurantData.image = { url, publicId }
    }

    if (req.files?.logo?.[0]) {
      const { url, publicId } = await uploadToCloudinary(req.files.logo[0].buffer, "qrhino/restaurants/logos")
      restaurantData.logo = { url, publicId }
    }

    const restaurant = new Restaurant(restaurantData)
    await restaurant.save()

    // If ADMIN user, link restaurant to user (both restaurantId and ownedRestaurantId)
     if (ownerId && req.user.role === "ADMIN") {
       await User.findByIdAndUpdate(ownerId, {
         restaurantId: restaurant._id,
         ownedRestaurantId: restaurant._id
       })
     }

     // Auto-create default categories for the new restaurant
     await createDefaultCategories(restaurant._id)

     res.status(201).json({ success: true, data: restaurant })

  } catch (error) {
    console.error("Create restaurant error:", error)
    res.status(500).json({ success: false, message: error.message || "Failed to create restaurant" })
  }
}

// ─── Update restaurant ─────────────────────────────────────────────────────
const updateRestaurant = async (req, res) => {
  try {
    if (!req.params.id || !mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid restaurant ID" })
    }

    const restaurant = await Restaurant.findById(req.params.id)
    if (!restaurant) return res.status(404).json({ success: false, message: "Restaurant not found" })

    const originalName = restaurant.name
    const scalarFields = ["name", "description", "phone", "email", "timings", "priceRange", "deliveryTime", "rating"]
    scalarFields.forEach((f) => {
      if (req.body[f] !== undefined) {
        restaurant[f] = req.body[f]
      }
    })

    if (req.body.isOpen !== undefined) {
      restaurant.isOpen = req.body.isOpen === "false" || req.body.isOpen === false ? false : true
    }

    // ─── Parse location updates ───────────────────────────────────────────
    if (req.body.location) {
      try {
        restaurant.location = typeof req.body.location === "string"
          ? JSON.parse(req.body.location)
          : req.body.location
      } catch (e) {
        restaurant.location = { address: req.body.location }
      }
    }

    // ─── Parse cuisine updates ────────────────────────────────────────────
    if (req.body.cuisine) {
      restaurant.cuisine = typeof req.body.cuisine === "string"
        ? req.body.cuisine.split(",").map((c) => c.trim()).filter(Boolean)
        : req.body.cuisine
    }

    // ─── Regenerate slug when the restaurant name changes ────────────────
    if (req.body.name && req.body.name.trim() && req.body.name.trim() !== originalName) {
      const normalizedNameUpdate = req.body.name.trim()
      const duplicate = await Restaurant.findOne({
        _id: { $ne: restaurant._id },
        name: new RegExp(`^${normalizedNameUpdate.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i")
      })
      if (duplicate) {
        return res.status(409).json({ success: false, message: "Restaurant name already exists" })
      }

      const newSlug = normalizedNameUpdate
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, "")
      const collision = await Restaurant.findOne({ slug: newSlug, _id: { $ne: restaurant._id } })
      restaurant.slug = collision ? `${newSlug}-${Date.now()}` : newSlug
    }

    // ─── Replace images on Cloudinary if new files are uploaded ─────────
    if (req.files?.image?.[0]) {
      if (restaurant.image?.publicId) await deleteFromCloudinary(restaurant.image.publicId)
      const { url, publicId } = await uploadToCloudinary(req.files.image[0].buffer, "qrhino/restaurants")
      restaurant.image = { url, publicId }
    }

    if (req.files?.logo?.[0]) {
      if (restaurant.logo?.publicId) await deleteFromCloudinary(restaurant.logo.publicId)
      const { url, publicId } = await uploadToCloudinary(req.files.logo[0].buffer, "qrhino/restaurants/logos")
      restaurant.logo = { url, publicId }
    }

    await restaurant.save()
    res.json({ success: true, data: restaurant })
  } catch (error) {
    console.error("Update restaurant error:", error)
    res.status(500).json({ success: false, message: error.message || "Failed to update restaurant" })
  }
}

// ─── Delete restaurant ─────────────────────────────────────────────────────
const deleteRestaurant = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id)
    if (!restaurant) return res.status(404).json({ success: false, message: "Restaurant not found" })

    if (restaurant.image?.publicId) await deleteFromCloudinary(restaurant.image.publicId)
    if (restaurant.logo?.publicId)  await deleteFromCloudinary(restaurant.logo.publicId)

    await restaurant.deleteOne()

    // Disassociate users from the deleted restaurant
    await User.updateMany(
      { restaurantId: restaurant._id },
      { $set: { restaurantId: null, ownedRestaurantId: null } }
    )

    res.json({ success: true, message: "Restaurant deleted" })

  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to delete restaurant" })
  }
}

module.exports = { getRestaurants, getAllRestaurants, getRestaurant, createRestaurant, updateRestaurant, deleteRestaurant }