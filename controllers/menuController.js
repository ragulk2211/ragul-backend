const MenuItem = require("../models/MenuItem")
const { uploadToCloudinary, deleteFromCloudinary } = require("../helpers/cloudinaryHelper")

// ─── Get menu for a restaurant ─────────────────────────────────────────────
 const getMenu = async (req, res) => {
   try {
     // Support both /restaurant/:restaurantId and /?restaurantId=xxx
     const restaurantId = req.params.restaurantId || req.query.restaurantId
     if (!restaurantId) {
       return res.status(400).json({ success: false, message: "restaurantId is required" })
     }

     // For authenticated users, ensure they can only access their own restaurant
     if (req.user) {
       const userRestaurantId = req.user.ownedRestaurantId || req.user.restaurantId
       if (req.user.role !== "SUPERADMIN" && restaurantId !== userRestaurantId?.toString()) {
         return res.status(403).json({ success: false, message: "Access denied" })
       }
     }

     const filter = { restaurantId }
     if (req.query.categoryId) filter.categoryId = req.query.categoryId
     if (req.query.foodType)   filter.foodType   = req.query.foodType
     if (req.query.available)  filter.available  = req.query.available === "true"

     const items = await MenuItem.find(filter)
       .populate("categoryId", "name")
       .populate("restaurantId", "name")
       .sort({ createdAt: -1 })

     res.json({ success: true, data: items })
   } catch (error) {
     console.error("Get menu error:", error)
     res.status(500).json({ success: false, message: "Failed to fetch menu" })
   }
 }

// ─── Get single item ───────────────────────────────────────────────────────
 const getMenuItem = async (req, res) => {
   try {
     const item = await MenuItem.findById(req.params.id)
       .populate("categoryId", "name")
       .populate("restaurantId", "name")
     if (!item) return res.status(404).json({ success: false, message: "Item not found" })

     // Check restaurant access for authenticated users
     if (req.user) {
       const userRestaurantId = req.user.ownedRestaurantId || req.user.restaurantId
       if (req.user.role !== "SUPERADMIN" && item.restaurantId.toString() !== userRestaurantId?.toString()) {
         return res.status(403).json({ success: false, message: "Access denied" })
       }
     }

     res.json({ success: true, data: item })
   } catch (error) {
     console.error("Get menu item error:", error)
     res.status(500).json({ success: false, message: "Failed to fetch item" })
   }
 }

// ─── Add menu item ─────────────────────────────────────────────────────────
 const addMenuItem = async (req, res) => {
   try {
     const { name, description, price, discount, kcal, prepTime, foodType, categoryId, restaurantId } = req.body

     // For non-SUPERADMIN, use their owned restaurant
     let targetRestaurantId = restaurantId
     if (req.user.role !== "SUPERADMIN") {
       targetRestaurantId = req.user.ownedRestaurantId || req.user.restaurantId
     }

     if (!name || !price || !categoryId || !targetRestaurantId) {
       return res.status(400).json({ success: false, message: "name, price, categoryId and restaurantId are required" })
     }

     const normalizedName = name.trim()
     const existingItem = await MenuItem.findOne({
       restaurantId: targetRestaurantId,
       categoryId,
       name: { $regex: `^${normalizedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" }
     })
     if (existingItem) {
       return res.status(409).json({ success: false, message: "A menu item with this name already exists in the selected category" })
     }

     // For non-SUPERADMIN, ensure they can only add to their own restaurant
     if (req.user.role !== "SUPERADMIN" && targetRestaurantId !== (req.user.ownedRestaurantId || req.user.restaurantId)) {
       return res.status(403).json({ success: false, message: "Access denied" })
     }

     const itemData = { name, description, price, discount, kcal, prepTime, foodType, categoryId, restaurantId: targetRestaurantId }

     // Upload image to Cloudinary if provided
     if (req.file) {
       const { url, publicId } = await uploadToCloudinary(req.file.buffer, "qrhino/menu")
       itemData.image = { url, publicId }
     }

     const item = new MenuItem(itemData)
     await item.save()

     res.status(201).json({ success: true, data: item })

   } catch (error) {
     console.error("Add menu item error:", error)
     res.status(500).json({ success: false, message: error.message || "Failed to add menu item" })
   }
 }

// ─── Update menu item ──────────────────────────────────────────────────────
 const updateMenuItem = async (req, res) => {
   try {
     const item = await MenuItem.findById(req.params.id)
     if (!item) return res.status(404).json({ success: false, message: "Item not found" })

     // Check restaurant ownership - use ownedRestaurantId for ADMIN
     const userRestaurantId = req.user.ownedRestaurantId || req.user.restaurantId
     if (req.user.role !== "SUPERADMIN" && item.restaurantId.toString() !== userRestaurantId?.toString()) {
       return res.status(403).json({ success: false, message: "Access denied" })
     }

     const fields = ["name", "description", "price", "discount", "kcal", "prepTime", "foodType", "available", "categoryId"]
     if (req.body.name || req.body.categoryId) {
       const newName = req.body.name ? req.body.name.trim() : item.name
       const newCategoryId = req.body.categoryId || item.categoryId
       const duplicateItem = await MenuItem.findOne({
         _id: { $ne: item._id },
         restaurantId: item.restaurantId,
         categoryId: newCategoryId,
         name: { $regex: `^${newName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" }
       })
       if (duplicateItem) {
         return res.status(409).json({ success: false, message: "A menu item with this name already exists in the selected category" })
       }
     }
     fields.forEach(f => { if (req.body[f] !== undefined) item[f] = req.body[f] })

     // Replace image on Cloudinary
     if (req.file) {
       if (item.image?.publicId) await deleteFromCloudinary(item.image.publicId)
       const { url, publicId } = await uploadToCloudinary(req.file.buffer, "qrhino/menu")
       item.image = { url, publicId }
     }

     await item.save()
     res.json({ success: true, data: item })

   } catch (error) {
     console.error("Update menu item error:", error)
     res.status(500).json({ success: false, message: "Failed to update menu item" })
   }
 }

// ─── Delete menu item ──────────────────────────────────────────────────────
 const deleteMenuItem = async (req, res) => {
   try {
     const item = await MenuItem.findById(req.params.id)
     if (!item) return res.status(404).json({ success: false, message: "Item not found" })

     // Check restaurant ownership (only ADMIN can delete)
     const userRestaurantId = req.user.ownedRestaurantId || req.user.restaurantId
     if (req.user.role !== "SUPERADMIN" && item.restaurantId.toString() !== userRestaurantId?.toString()) {
       return res.status(403).json({ success: false, message: "Access denied" })
     }

     if (item.image?.publicId) await deleteFromCloudinary(item.image.publicId)

     await item.deleteOne()
     res.json({ success: true, message: "Menu item deleted" })
   } catch (error) {
     res.status(500).json({ success: false, message: "Failed to delete menu item" })
   }
 }

module.exports = { getMenu, getMenuItem, addMenuItem, updateMenuItem, deleteMenuItem }