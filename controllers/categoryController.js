const Category = require("../models/Category")
const Restaurant = require("../models/Restaurant")
const { uploadToCloudinary, deleteFromCloudinary } = require("../helpers/cloudinaryHelper")
const asyncHandler = require("../middleware/asyncHandler")

const generateSlug = (value) => {
  if (!value) return ""
  return value
    .toString()
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
}

// --- Get all categories for a restaurant --------------------------------------
const getCategories = asyncHandler(async (req, res) => {
  const { restaurantId, status } = req.query

  if (!restaurantId) {
    return res.status(400).json({ success: false, message: "restaurantId query parameter is required" })
  }

  if (req.user && req.user.role !== "SUPERADMIN") {
    const userRestaurantId = req.user.ownedRestaurantId || req.user.restaurantId
    if (restaurantId !== userRestaurantId?.toString()) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }
  }

  const filter = { restaurantId }
  if (status) {
    filter.status = status
  }

  const categories = await Category.find(filter).sort({ sortOrder: 1, createdAt: -1 })

  res.json({ success: true, data: categories })
})

// --- Create category (admin only) --------------------------------------------
const createCategory = asyncHandler(async (req, res) => {
  const { name, restaurantId, description, status, sortOrder } = req.body

  let targetRestaurantId = restaurantId
  if (req.user.role !== "SUPERADMIN") {
    targetRestaurantId = req.user.ownedRestaurantId || req.user.restaurantId
  }

  if (!name || !targetRestaurantId) {
    return res.status(400).json({ success: false, message: "name and restaurantId are required" })
  }

  if (!req.file) {
    return res.status(400).json({ success: false, message: "Image is required" })
  }

  const restaurant = await Restaurant.findById(targetRestaurantId)
  if (!restaurant) {
    return res.status(404).json({ success: false, message: "Restaurant not found" })
  }

  if (req.user.role === "ADMIN" && targetRestaurantId.toString() !== (req.user.ownedRestaurantId || req.user.restaurantId)?.toString()) {
    return res.status(403).json({ success: false, message: "Admin can only create categories for their own restaurant" })
  }

  if (req.user.role === "STAFF" && targetRestaurantId.toString() !== req.user.restaurantId?.toString()) {
    return res.status(403).json({ success: false, message: "Staff can only create categories for their assigned restaurant" })
  }

  const normalizedName = name.trim()
  const slug = generateSlug(normalizedName)

  const existingCategory = await Category.findOne({ restaurantId: targetRestaurantId, slug })
  if (existingCategory) {
    return res.status(409).json({ success: false, message: "Category already exists for this restaurant" })
  }

  const uploadResult = await uploadToCloudinary(req.file.buffer, "category_images")

  const category = new Category({
    name: normalizedName,
    restaurantId: targetRestaurantId,
    description: description?.trim() || "",
    status: status || "active",
    sortOrder: sortOrder != null ? Number(sortOrder) : 0,
    image: {
      url: uploadResult.url,
      publicId: uploadResult.publicId
    },
    createdBy: req.user.id,
    ownerAdminId: restaurant.ownerId || req.user.id,
    slug
  })

  await category.save()

  res.status(201).json({ success: true, data: category })
})

// --- Update category (admin/staff) -------------------------------------------
const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params
  const { name, description, status, sortOrder } = req.body

  const category = await Category.findById(id)
  if (!category) {
    return res.status(404).json({ success: false, message: "Category not found" })
  }

  const userRestaurantId = req.user.ownedRestaurantId || req.user.restaurantId
  if (req.user.role !== "SUPERADMIN" && category.restaurantId.toString() !== userRestaurantId?.toString()) {
    return res.status(403).json({ success: false, message: "Access denied" })
  }

  if (name) {
    const normalizedName = name.trim()
    const slug = generateSlug(normalizedName)
    const duplicateCategory = await Category.findOne({
      _id: { $ne: category._id },
      restaurantId: category.restaurantId,
      slug
    })
    if (duplicateCategory) {
      return res.status(409).json({ success: false, message: "Category name already exists for this restaurant" })
    }
    category.name = normalizedName
    category.slug = slug
  }

  if (description !== undefined) {
    category.description = description?.trim() || ""
  }

  if (status) {
    category.status = status
  }

  if (sortOrder !== undefined) {
    category.sortOrder = Number(sortOrder)
  }

  if (req.file) {
    const uploadResult = await uploadToCloudinary(req.file.buffer, "category_images")
    if (category.image?.publicId) {
      await deleteFromCloudinary(category.image.publicId)
    }
    category.image = {
      url: uploadResult.url,
      publicId: uploadResult.publicId
    }
  }

  await category.save()

  res.json({ success: true, data: category })
})

// --- Delete category (admin only) --------------------------------------------
const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params

  const category = await Category.findById(id)
  if (!category) {
    return res.status(404).json({ success: false, message: "Category not found" })
  }

  const userRestaurantId = req.user.ownedRestaurantId || req.user.restaurantId
  if (req.user.role !== "SUPERADMIN" && category.restaurantId.toString() !== userRestaurantId?.toString()) {
    return res.status(403).json({ success: false, message: "Access denied" })
  }

  if (category.image?.publicId) {
    await deleteFromCloudinary(category.image.publicId)
  }

  await category.deleteOne()
  res.json({ success: true, message: "Category deleted" })
})

module.exports = { getCategories, createCategory, updateCategory, deleteCategory }
