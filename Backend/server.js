const express = require("express")
mongoose.connect("mongodb+srv://51D1B3:Sidibe2004@cluster0.i2yw1cl.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0", {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
const mongoose = require("mongoose")
const cors = require("cors")
const path = require("path")
const helmet = require("helmet")
const rateLimit = require("express-rate-limit")


require("dotenv").config()

// Import routes
const authRoutes = require("./routes/auth")
const membersRoutes = require("./routes/members")
const eventsRoutes = require("./routes/events")
const documentsRoutes = require("./routes/documents")
const photosRoutes = require("./routes/photos")
const messagesRoutes = require("./routes/messages")
const genealogyRoutes = require("./routes/genealogy")

// Initialize Express app
const app = express()
const PORT = process.env.PORT || 5002

// Security middleware
app.use(helmet())

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
})
app.use(limiter)

// Middleware
app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "http://localhost:5500",
      "http://localhost:8080",
      "http://127.0.0.1:5500",
      "http://127.0.0.1:3000",
      "http://127.0.0.1:8080",
      "file://"
    ],
    credentials: true,
  }),
)
app.use(express.json({ limit: "10mb" }))
app.use(express.urlencoded({ extended: true, limit: "10mb" }))

// Serve uploaded files
app.use("/uploads", express.static(path.join(__dirname, "uploads")))

// Import database configuration
const connectDB = require("./config/database")

// Connect to MongoDB
connectDB()

// API Routes
app.use("/api/auth", authRoutes)
app.use("/api/members", membersRoutes)
app.use("/api/events", eventsRoutes)
app.use("/api/documents", documentsRoutes)
app.use("/api/photos", photosRoutes)
app.use("/api/messages", messagesRoutes)
app.use("/api/genealogy", genealogyRoutes)

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "API Famille Sidibé fonctionne correctement",
    timestamp: new Date().toISOString(),
  })
})

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).json({
    message: "Erreur serveur interne",
    error: process.env.NODE_ENV === "development" ? err.message : {},
  })
})

// 404 handler
app.use("*", (req, res) => {
  res.status(404).json({ message: "Route non trouvée" })
})

// Start the server
app.listen(PORT, () => {
  console.log(`🚀 Serveur démarré sur le port ${PORT}`)
  console.log(`📱 API disponible sur http://localhost:${PORT}`)
})

module.exports = app
