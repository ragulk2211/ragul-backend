const express = require("express")
const router = express.Router()
const { body, param, query } = require("express-validator")
const { protect, authorizeRoles } = require("../middleware/rbacMiddleware")
const { validateRequest } = require("../middleware/validationMiddleware")
const asyncHandler = require("../middleware/asyncHandler")
const { getQRCodes, getQRCode, createQRCode, updateQRCode, deleteQRCode } = require("../controllers/qrController")

const validateQrId = [
  param("id").isMongoId().withMessage("Valid QR ID is required"),
  validateRequest
]

const validateQrCreate = [
  body("title").trim().notEmpty().withMessage("Title is required"),
  body("type").notEmpty().withMessage("Type is required").isIn(["URL","VCARD","WIFI","TEXT","EMAIL","MENU","PAYMENT","SOCIAL","PHONE","SMS","EVENT","FEEDBACK"]).withMessage("Invalid QR type"),
  body("content").notEmpty().withMessage("Content is required"),
  body("restaurantId").notEmpty().withMessage("restaurantId is required").isMongoId().withMessage("Valid restaurantId is required"),
  validateRequest
]

const validateQrUpdate = [
  param("id").isMongoId().withMessage("Valid QR ID is required"),
  body("title").optional().trim().notEmpty().withMessage("Title must not be empty"),
  body("type").optional().isIn(["URL","VCARD","WIFI","TEXT","EMAIL","MENU","PAYMENT","SOCIAL","PHONE","SMS","EVENT","FEEDBACK"]).withMessage("Invalid QR type"),
  body("restaurantId").optional().isMongoId().withMessage("Valid restaurantId is required"),
  validateRequest
]

// All routes require authentication
router.use(protect)
// QR codes accessible by SUPERADMIN, ADMIN, STAFF
router.get("/", authorizeRoles("SUPERADMIN", "ADMIN", "STAFF"), getQRCodes)
router.get("/:id", authorizeRoles("SUPERADMIN", "ADMIN", "STAFF"), validateQrId, getQRCode)
router.post("/", authorizeRoles("SUPERADMIN", "ADMIN", "STAFF"), validateQrCreate, createQRCode)
router.put("/:id", authorizeRoles("SUPERADMIN", "ADMIN", "STAFF"), validateQrUpdate, updateQRCode)
router.delete("/:id", authorizeRoles("SUPERADMIN", "ADMIN"), validateQrId, deleteQRCode)
module.exports = router