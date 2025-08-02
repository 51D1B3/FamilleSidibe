const express = require("express")
const router = express.Router()
const { body, validationResult } = require("express-validator")
const Document = require("../models/Document")
const FamilyMember = require("../models/FamilyMember")
const auth = require("../middleware/auth")
const upload = require("../middleware/upload")

// @route   GET api/documents
// @desc    Get all documents
// @access  Private
router.get("/", auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, type, isPrivate, search } = req.query

    // Build query
    const query = { isActive: true }

    if (type && type !== "Tous") {
      query.documentType = type
    }

    if (isPrivate !== undefined) {
      query.isPrivate = isPrivate === "true"
    }

    if (search) {
      query.$or = [{ title: { $regex: search, $options: "i" } }, { description: { $regex: search, $options: "i" } }]
    }

    const documents = await Document.find(query)
      .populate("uploadedBy", "name relationship")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec()

    const total = await Document.countDocuments(query)

    res.json({
      documents,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total,
    })
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   GET api/documents/stats
// @desc    Get documents statistics
// @access  Private
router.get("/stats", auth, async (req, res) => {
  try {
    const totalDocuments = await Document.countDocuments({ isActive: true })
    const publicDocuments = await Document.countDocuments({ isActive: true, isPrivate: false })
    const privateDocuments = await Document.countDocuments({ isActive: true, isPrivate: true })

    // Documents this month
    const currentMonth = new Date()
    currentMonth.setDate(1)
    currentMonth.setHours(0, 0, 0, 0)

    const documentsThisMonth = await Document.countDocuments({
      isActive: true,
      createdAt: { $gte: currentMonth },
    })

    // Documents by type
    const documentsByType = await Document.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$documentType", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ])

    // Total file size
    const sizeStats = await Document.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: null, totalSize: { $sum: "$fileSize" } } },
    ])

    res.json({
      totalDocuments,
      publicDocuments,
      privateDocuments,
      documentsThisMonth,
      documentsByType,
      totalSize: sizeStats[0]?.totalSize || 0,
    })
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   GET api/documents/:id
// @desc    Get document by ID
// @access  Private
router.get("/:id", auth, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id)
      .populate("uploadedBy", "name relationship email")
      .populate("accessibleBy", "name relationship")

    if (!document || !document.isActive) {
      return res.status(404).json({ message: "Document non trouvé" })
    }

    res.json(document)
  } catch (err) {
    console.error(err.message)
    if (err.kind === "ObjectId") {
      return res.status(404).json({ message: "Document non trouvé" })
    }
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   POST api/documents
// @desc    Upload a document
// @access  Private
router.post(
  "/",
  [
    auth,
    upload.single("document"),
    body("title").trim().isLength({ min: 2, max: 200 }).withMessage("Le titre doit contenir entre 2 et 200 caractères"),
    body("documentType")
      .isIn(["Généalogie", "Photos", "Tradition", "Contacts", "Officiel", "Histoire", "Autre"])
      .withMessage("Type de document invalide"),
    body("uploadedBy").isMongoId().withMessage("ID uploader invalide"),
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

      if (!req.file) {
        return res.status(400).json({ message: "Aucun fichier uploadé" })
      }

      const { title, description, documentType, uploadedBy, isPrivate } = req.body

      // Verify uploader exists
      const uploader = await FamilyMember.findById(uploadedBy)
      if (!uploader || !uploader.isActive) {
        return res.status(400).json({ message: "Uploader non trouvé" })
      }

      const newDocument = new Document({
        title,
        description,
        documentUrl: `/uploads/documents/${req.file.filename}`,
        documentType,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        uploadedBy,
        isPrivate: isPrivate === "true",
      })

      const document = await newDocument.save()

      // Populate uploader info
      await document.populate("uploadedBy", "name relationship")

      res.status(201).json(document)
    } catch (err) {
      console.error(err.message)
      res.status(500).json({ message: "Erreur serveur" })
    }
  },
)

// @route   PUT api/documents/:id
// @desc    Update a document
// @access  Private
router.put(
  "/:id",
  [
    auth,
    body("title").optional().trim().isLength({ min: 2, max: 200 }),
    body("documentType")
      .optional()
      .isIn(["Généalogie", "Photos", "Tradition", "Contacts", "Officiel", "Histoire", "Autre"]),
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

      const { title, description, documentType, isPrivate } = req.body

      // Build document object
      const documentFields = {}
      if (title) documentFields.title = title
      if (description !== undefined) documentFields.description = description
      if (documentType) documentFields.documentType = documentType
      if (isPrivate !== undefined) documentFields.isPrivate = isPrivate === "true"

      let document = await Document.findById(req.params.id)

      if (!document || !document.isActive) {
        return res.status(404).json({ message: "Document non trouvé" })
      }

      document = await Document.findByIdAndUpdate(req.params.id, { $set: documentFields }, { new: true }).populate(
        "uploadedBy",
        "name relationship",
      )

      res.json(document)
    } catch (err) {
      console.error(err.message)
      if (err.kind === "ObjectId") {
        return res.status(404).json({ message: "Document non trouvé" })
      }
      res.status(500).json({ message: "Erreur serveur" })
    }
  },
)

// @route   DELETE api/documents/:id
// @desc    Delete a document (soft delete)
// @access  Private
router.delete("/:id", auth, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id)

    if (!document || !document.isActive) {
      return res.status(404).json({ message: "Document non trouvé" })
    }

    // Soft delete
    document.isActive = false
    await document.save()

    res.json({ message: "Document supprimé avec succès" })
  } catch (err) {
    console.error(err.message)
    if (err.kind === "ObjectId") {
      return res.status(404).json({ message: "Document non trouvé" })
    }
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   POST api/documents/:id/download
// @desc    Track document download
// @access  Private
router.post("/:id/download", auth, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id)
    if (!document || !document.isActive) {
      return res.status(404).json({ message: "Document non trouvé" })
    }

    // Increment download count
    document.downloadCount += 1
    await document.save()

    res.json({
      message: "Téléchargement enregistré",
      downloadCount: document.downloadCount,
    })
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: "Erreur serveur" })
  }
})

module.exports = router
