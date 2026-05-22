require("dotenv").config()
const dns = require("dns");
dns.setDefaultResultOrder("ipv4first");

const express = require("express")
const cors    = require("cors")
const  connectDB  = require("./config/db")

const app = express()

// ─── Middleware ──────────────────────────────────────────────────────────────
const allowedOrigins = [
  process.env.CLIENT_URL || "http://localhost:5173",
  process.env.ADMIN_URL || "http://localhost:5174",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174",
  "http://127.0.0.1:3000",
  "http://localhost:3000"
].filter(Boolean)

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true)
    }
    console.warn(`CORS blocked request from origin: ${origin}`)
    return callback(new Error(`CORS denied for origin ${origin}`), false)
  },
  credentials: true
}))

app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// ─── Response standardization middleware ──────────────────────────────────────
const responseFormatter = require("./middleware/responseFormatter")
app.use(responseFormatter)

// ─── Routes ────────────────────────────────────────────────────────────────
app.use("/api/auth",        require("./routes/auth"))
app.use("/api/restaurants", require("./routes/restaurants"))
app.use("/api/menu",        require("./routes/menu"))
app.use("/api/categories",  require("./routes/categories"))
app.use("/api/orders",      require("./routes/orders"))
app.use("/api/coupons",     require("./routes/coupons"))
app.use("/api/tables",      require("./routes/tables"))
app.use("/api/cart",        require("./routes/cart"))
app.use("/api/payments",    require("./routes/payments"))
app.use("/api/qr",          require("./routes/qr"))
app.use("/api/staff",       require("./routes/staff"))
app.use("/api/users",       require("./routes/users"))
app.use("/api/dashboard",   require("./routes/dashboard"))
app.use("/api/analytics",   require("./routes/analytics"))

// ─── Health check ──────────────────────────────────────────────────────────
app.get("/", (req, res) => res.json({ status: "ok", message: "QRhino API running" }))

// ─── Error handling middleware ──────────────────────────────────────────────
const errorHandler = require("./middleware/errorHandler")
app.use(errorHandler)

// ─── Start ─────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`)
  })
})