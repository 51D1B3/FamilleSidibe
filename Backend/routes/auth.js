const express = require("express")
const router = express.Router()
const jwt = require("jsonwebtoken")
const { body, validationResult } = require("express-validator")
const User = require("../models/User")
const FamilyMember = require("../models/FamilyMember")
const auth = require("../middleware/auth")

// @route   POST api/auth/register
// @desc    Register a user
// @access  Public
router.post(
  "/register",
  [
    body("name").trim().isLength({ min: 2, max: 100 }).withMessage("Le nom doit contenir entre 2 et 100 caractères"),
    body("email").isEmail().normalizeEmail().withMessage("Email invalide"),
    body("password").isLength({ min: 6 }).withMessage("Le mot de passe doit contenir au moins 6 caractères"),
    body("relationship").notEmpty().withMessage("Le lien de parenté est requis"),
  ],
  async (req, res) => {
    try {
      // Check for validation errors
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({
          message: "Données invalides",
          errors: errors.array(),
        })
      }

      const { name, email, password, relationship, phone, address } = req.body

      // Check if user already exists
      let user = await User.findOne({ email })
      if (user) {
        return res.status(400).json({ 
          message: "Cet email est déjà utilisé par un autre compte",
          errors: [{ msg: "Cet email est déjà utilisé par un autre compte" }]
        })
      }

      // Create a new family member
      const familyMember = new FamilyMember({
        name,
        email,
        phone,
        address,
        relationship,
      })

      await familyMember.save()

      // Create a new user
      user = new User({
        name,
        email,
        password,
        familyMemberId: familyMember._id,
      })

      await user.save()

      // Create and return JWT token
      const payload = {
        user: {
          id: user.id,
          role: user.role,
        },
      }

      jwt.sign(payload, process.env.JWT_SECRET || "fallback_secret", { expiresIn: "24h" }, (err, token) => {
        if (err) throw err
        res.json({
          token,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
          },
        })
      })
    } catch (err) {
      console.error("Erreur lors de l'inscription:", err.message)
      if (err.code === 11000) {
        return res.status(400).json({ 
          message: "Cet email est déjà utilisé",
          errors: [{ msg: "Cet email est déjà utilisé" }]
        })
      }
      res.status(500).json({ 
        message: "Erreur serveur lors de l'inscription",
        errors: [{ msg: "Erreur serveur lors de l'inscription" }]
      })
    }
  },
)

// @route   POST api/auth/login
// @desc    Authenticate user & get token
// @access  Public
router.post(
  "/login",
  [
    body("email").isEmail().normalizeEmail().withMessage("Email invalide"),
    body("password").exists().withMessage("Mot de passe requis"),
  ],
  async (req, res) => {
    try {
      // Check for validation errors
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({
          message: "Données invalides",
          errors: errors.array(),
        })
      }

      const { email, password } = req.body

      // Check if user exists
      const user = await User.findOne({ email })
      if (!user) {
        return res.status(400).json({ 
          message: "Email ou mot de passe incorrect",
          errors: [{ msg: "Email ou mot de passe incorrect" }]
        })
      }

      // Check if user is active
      if (!user.isActive) {
        return res.status(400).json({ 
          message: "Compte désactivé. Contactez l'administrateur.",
          errors: [{ msg: "Compte désactivé" }]
        })
      }

      // Check password
      const isMatch = await user.comparePassword(password)
      if (!isMatch) {
        return res.status(400).json({ 
          message: "Email ou mot de passe incorrect",
          errors: [{ msg: "Email ou mot de passe incorrect" }]
        })
      }

      // Update last login
      user.lastLogin = Date.now()
      await user.save()

      // Create and return JWT token
      const payload = {
        user: {
          id: user.id,
          role: user.role,
        },
      }

      jwt.sign(payload, process.env.JWT_SECRET || "fallback_secret", { expiresIn: "24h" }, (err, token) => {
        if (err) throw err
        res.json({
          token,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            lastLogin: user.lastLogin,
          },
        })
      })
    } catch (err) {
      console.error("Erreur lors de la connexion:", err.message)
      res.status(500).json({ 
        message: "Erreur serveur lors de la connexion",
        errors: [{ msg: "Erreur serveur lors de la connexion" }]
      })
    }
  },
)

// @route   GET api/auth/user
// @desc    Get user data
// @access  Private
router.get("/user", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password").populate("familyMemberId")

    if (!user) {
      return res.status(404).json({ message: "Utilisateur non trouvé" })
    }

    res.json(user)
  } catch (err) {
    console.error("Erreur lors de la récupération de l'utilisateur:", err.message)
    res.status(500).json({ 
      message: "Erreur serveur lors de la récupération de l'utilisateur",
      errors: [{ msg: "Erreur serveur lors de la récupération de l'utilisateur" }]
    })
  }
})

// @route   PUT api/auth/profile
// @desc    Update user profile
// @access  Private
router.put(
  "/profile",
  [
    auth,
    body("name").optional().trim().isLength({ min: 2, max: 100 }),
    body("email").optional().isEmail().normalizeEmail(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({
          message: "Données invalides",
          errors: errors.array(),
        })
      }

      const { name, email } = req.body
      const updateFields = {}

      if (name) updateFields.name = name
      if (email) {
        // Check if email is already taken by another user
        const existingUser = await User.findOne({
          email,
          _id: { $ne: req.user.id },
        })
        if (existingUser) {
          return res.status(400).json({ message: "Cet email est déjà utilisé" })
        }
        updateFields.email = email
      }

      const user = await User.findByIdAndUpdate(req.user.id, { $set: updateFields }, { new: true }).select("-password")

      res.json(user)
    } catch (err) {
      console.error("Erreur lors de la mise à jour du profil:", err.message)
      res.status(500).json({ 
        message: "Erreur serveur lors de la mise à jour du profil",
        errors: [{ msg: "Erreur serveur lors de la mise à jour du profil" }]
      })
    }
  },
)

// @route   POST api/auth/change-password
// @desc    Change user password
// @access  Private
router.post(
  "/change-password",
  [
    auth,
    body("currentPassword").exists().withMessage("Mot de passe actuel requis"),
    body("newPassword").isLength({ min: 6 }).withMessage("Le nouveau mot de passe doit contenir au moins 6 caractères"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({
          message: "Données invalides",
          errors: errors.array(),
        })
      }

      const { currentPassword, newPassword } = req.body

      const user = await User.findById(req.user.id)
      if (!user) {
        return res.status(404).json({ message: "Utilisateur non trouvé" })
      }

      // Check current password
      const isMatch = await user.comparePassword(currentPassword)
      if (!isMatch) {
        return res.status(400).json({ message: "Mot de passe actuel incorrect" })
      }

      // Update password
      user.password = newPassword
      await user.save()

      res.json({ message: "Mot de passe modifié avec succès" })
    } catch (err) {
      console.error("Erreur lors du changement de mot de passe:", err.message)
      res.status(500).json({ 
        message: "Erreur serveur lors du changement de mot de passe",
        errors: [{ msg: "Erreur serveur lors du changement de mot de passe" }]
      })
    }
  },
)

module.exports = router
