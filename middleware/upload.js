const multer = require("multer")

// Use memoryStorage — file lives in buffer, never touches disk.
// We pipe the buffer directly to Cloudinary via uploadToCloudinary().
const storage = multer.memoryStorage()

const fileFilter = (req, file, cb) => {
  const allowed = ["image/jpeg", "image/png", "image/webp", "image/jpg"]
  if (allowed.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error("Only JPG, JPEG, PNG and WEBP images are allowed"), false)
  }
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5 MB
})

module.exports = upload
