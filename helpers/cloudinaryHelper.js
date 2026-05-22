const cloudinary = require("../config/cloudinary")
const streamifier = require("streamifier")

/**
 * Upload a buffer (from multer memoryStorage) to Cloudinary.
 * Returns { url, publicId }
 *
 * NOTE: This project uses cloudinary v2.
 * v2 upload_stream signature: upload_stream(options, callback)  ← options FIRST
 * Using the wrong order causes a TypeError: callback is not a function
 */
const uploadToCloudinary = (fileBuffer, folder = "qrhino") => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "auto"
      },
      (error, result) => {
        if (error) {
          console.error("Cloudinary Upload Error:", error)
          return reject(error)
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id
        })
      }
    )
    streamifier.createReadStream(fileBuffer).pipe(uploadStream)
  })
}

/**
 * Delete an image from Cloudinary by its publicId.
 */
const deleteFromCloudinary = async (publicId) => {
  if (!publicId) return
  try {
    await cloudinary.uploader.destroy(publicId)
  } catch (error) {
    console.error("Cloudinary delete error:", error)
    throw error
  }
}

module.exports = { uploadToCloudinary, deleteFromCloudinary }