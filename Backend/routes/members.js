const express = require("express")
const router = express.Router()
const { body, validationResult } = require("express-validator")
const FamilyMember = require("../models/FamilyMember")
const FamilyRelationship = require("../models/FamilyRelationship")
const auth = require("../middleware/auth")
const upload = require("../middleware/upload")

// @route   GET api/members
// @desc    Get all family members
// @access  Private
router.get("/", auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, search, relationship } = req.query

    // Build query
    const query = { isActive: true }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { address: { $regex: search, $options: "i" } },
      ]
    }

    if (relationship) {
      query.relationship = relationship
    }

    const members = await FamilyMember.find(query)
      .sort({ name: 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec()

    const total = await FamilyMember.countDocuments(query)

    res.json({
      members,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total,
    })
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   GET api/members/stats
// @desc    Get family members statistics
// @access  Private
router.get("/stats", auth, async (req, res) => {
  try {
    const totalMembers = await FamilyMember.countDocuments({ isActive: true })

    // Calculate average age
    const members = await FamilyMember.find({ isActive: true, birthDate: { $exists: true } })
    let totalAge = 0
    let membersWithAge = 0

    members.forEach((member) => {
      if (member.birthDate) {
        const age = member.age
        if (age !== null) {
          totalAge += age
          membersWithAge++
        }
      }
    })

    const averageAge = membersWithAge > 0 ? Math.round(totalAge / membersWithAge) : 0

    // Count countries
    const countries = await FamilyMember.distinct("address", {
      isActive: true,
      address: { $exists: true, $ne: "" },
    })

    const uniqueCountries = new Set()
    countries.forEach((address) => {
      const country = address.split(", ").pop()
      if (country) {
        uniqueCountries.add(country.trim())
      }
    })

    // Count by relationship
    const relationshipStats = await FamilyMember.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$relationship", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ])

    res.json({
      totalMembers,
      averageAge,
      countriesCount: uniqueCountries.size,
      countries: Array.from(uniqueCountries),
      relationshipStats,
    })
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   GET api/members/:id
// @desc    Get family member by ID
// @access  Private
router.get("/:id", auth, async (req, res) => {
  try {
    const member = await FamilyMember.findById(req.params.id)

    if (!member || !member.isActive) {
      return res.status(404).json({ message: "Membre non trouvé" })
    }

    // Get relationships
    const relationships = await FamilyRelationship.find({
      $or: [{ personId: req.params.id }, { relatedPersonId: req.params.id }],
      isActive: true,
    }).populate("personId relatedPersonId", "name relationship")

    res.json({
      member,
      relationships,
    })
  } catch (err) {
    console.error(err.message)
    if (err.kind === "ObjectId") {
      return res.status(404).json({ message: "Membre non trouvé" })
    }
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   POST api/members
// @desc    Create a family member
// @access  Private
router.post(
  "/",
  [
    auth,
    body("name").trim().isLength({ min: 2, max: 100 }).withMessage("Le nom doit contenir entre 2 et 100 caractères"),
    body("email").optional().isEmail().normalizeEmail().withMessage("Email invalide"),
    body("relationship").notEmpty().withMessage("Le lien de parenté est requis"),
    body("phone").optional().isMobilePhone().withMessage("Numéro de téléphone invalide"),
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

      const { name, email, phone, birthDate, address, relationship, role } = req.body

      // Check if email is already used
      if (email) {
        const existingMember = await FamilyMember.findOne({ email, isActive: true })
        if (existingMember) {
          return res.status(400).json({ message: "Cet email est déjà utilisé" })
        }
      }

      const newMember = new FamilyMember({
        name,
        email,
        phone,
        birthDate: birthDate ? new Date(birthDate) : undefined,
        address,
        relationship,
        role,
      })

      const member = await newMember.save()
      res.status(201).json(member)
    } catch (err) {
      console.error(err.message)
      res.status(500).json({ message: "Erreur serveur" })
    }
  },
)

// @route   PUT api/members/:id
// @desc    Update a family member
// @access  Private
router.put(
  "/:id",
  [
    auth,
    body("name").optional().trim().isLength({ min: 2, max: 100 }),
    body("email").optional().isEmail().normalizeEmail(),
    body("phone").optional().isMobilePhone(),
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

      const { name, email, phone, birthDate, address, relationship, role } = req.body

      // Build member object
      const memberFields = {}
      if (name) memberFields.name = name
      if (email) {
        // Check if email is already used by another member
        const existingMember = await FamilyMember.findOne({
          email,
          _id: { $ne: req.params.id },
          isActive: true,
        })
        if (existingMember) {
          return res.status(400).json({ message: "Cet email est déjà utilisé" })
        }
        memberFields.email = email
      }
      if (phone) memberFields.phone = phone
      if (birthDate) memberFields.birthDate = new Date(birthDate)
      if (address) memberFields.address = address
      if (relationship) memberFields.relationship = relationship
      if (role) memberFields.role = role

      let member = await FamilyMember.findById(req.params.id)

      if (!member || !member.isActive) {
        return res.status(404).json({ message: "Membre non trouvé" })
      }

      member = await FamilyMember.findByIdAndUpdate(req.params.id, { $set: memberFields }, { new: true })

      res.json(member)
    } catch (err) {
      console.error(err.message)
      if (err.kind === "ObjectId") {
        return res.status(404).json({ message: "Membre non trouvé" })
      }
      res.status(500).json({ message: "Erreur serveur" })
    }
  },
)

// @route   DELETE api/members/:id
// @desc    Delete a family member (soft delete)
// @access  Private
router.delete("/:id", auth, async (req, res) => {
  try {
    const member = await FamilyMember.findById(req.params.id)

    if (!member || !member.isActive) {
      return res.status(404).json({ message: "Membre non trouvé" })
    }

    // Soft delete
    member.isActive = false
    await member.save()

    // Also soft delete relationships
    await FamilyRelationship.updateMany(
      {
        $or: [{ personId: req.params.id }, { relatedPersonId: req.params.id }],
      },
      { isActive: false },
    )

    res.json({ message: "Membre supprimé avec succès" })
  } catch (err) {
    console.error(err.message)
    if (err.kind === "ObjectId") {
      return res.status(404).json({ message: "Membre non trouvé" })
    }
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   POST api/members/:id/photo
// @desc    Upload member photo
// @access  Private
router.post("/:id/photo", auth, upload.single("avatar"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Aucun fichier uploadé" })
    }

    const member = await FamilyMember.findById(req.params.id)
    if (!member || !member.isActive) {
      return res.status(404).json({ message: "Membre non trouvé" })
    }

    // Update photo URL
    member.photoUrl = `/uploads/avatars/${req.file.filename}`
    await member.save()

    res.json({
      message: "Photo uploadée avec succès",
      photoUrl: member.photoUrl,
    })
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: "Erreur serveur" })
  }
})

module.exports = router
