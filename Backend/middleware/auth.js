const jwt = require("jsonwebtoken")
const User = require("../models/User")

const auth = async (req, res, next) => {
  try {
    // Get token from header
    const token = req.header("Authorization")?.replace("Bearer ", "") || req.header("x-auth-token")

    // Check if no token
    if (!token) {
      return res.status(401).json({ message: "Pas de token, autorisation refusée" })
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "fallback_secret")

    // Get user from database
    const user = await User.findById(decoded.user.id).select("-password")
    if (!user) {
      return res.status(401).json({ message: "Utilisateur non trouvé" })
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({ message: "Compte désactivé" })
    }

    req.user = user
    next()
  } catch (err) {
    console.error("Erreur d'authentification:", err.message)
    res.status(401).json({ message: "Token invalide" })
  }
}

module.exports = auth
