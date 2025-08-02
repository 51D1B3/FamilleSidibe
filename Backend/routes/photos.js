const express = require("express")
const router = express.Router()
const { body, validationResult } = require("express-validator")
const Photo = require("../models/Photo")
const FamilyMember = require("../models/FamilyMember")
const auth = require("../middleware/auth")
const upload = require("../middleware/upload")

// @route   GET api/photos
// @desc    Get all photos
// @access  Private
router.get("/", auth, async (req, res) => {
  try {
    const { page = 1, limit = 12, album, tags, search } = req.query

    // Build query
    const query = { isActive: true }

    if (album && album !== "Tous") {
      query.album = album
    }

    if (tags) {
      const tagArray = tags.split(",").map((tag) => tag.trim())
      query.tags = { $in: tagArray }
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { tags: { $in: [new RegExp(search, "i")] } },
      ]
    }

    const photos = await Photo.find(query)
      .populate("uploadedBy", "name relationship")
      .sort({ photoDate: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec()

    const total = await Photo.countDocuments(query)

    res.json({
      photos,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total,
    })
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   GET api/photos/stats
// @desc    Get photos statistics
// @access  Private
router.get("/stats", auth, async (req, res) => {
  try {
    const totalPhotos = await Photo.countDocuments({ isActive: true })

    // Photos by album
    const photosByAlbum = await Photo.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$album", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ])

    // Photos this year
    const currentYear = new Date().getFullYear()
    const photosThisYear = await Photo.countDocuments({
      isActive: true,
      photoDate: {
        $gte: new Date(currentYear, 0, 1),
        $lt: new Date(currentYear + 1, 0, 1),
      },
    })

    // Most used tags
    const tagStats = await Photo.aggregate([
      { $match: { isActive: true } },
      { $unwind: "$tags" },
      { $group: { _id: "$tags", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ])

    res.json({
      totalPhotos,
      photosByAlbum,
      photosThisYear,
      tagStats,
    })
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   GET api/photos/albums
// @desc    Get all albums
// @access  Private
router.get("/albums", auth, async (req, res) => {
  try {
    const albums = await Photo.distinct("album", { isActive: true })
    res.json(albums)
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   GET api/photos/:id
// @desc    Get photo by ID
// @access  Private
router.get("/:id", auth, async (req, res) => {
  try {
    const photo = await Photo.findById(req.params.id)
      .populate("uploadedBy", "name relationship email")
      .populate("likes", "name relationship")

    if (!photo || !photo.isActive) {
      return res.status(404).json({ message: "Photo non trouvée" })
    }

    res.json(photo)
  } catch (err) {
    console.error(err.message)
    if (err.kind === "ObjectId") {
      return res.status(404).json({ message: "Photo non trouvée" })
    }
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   POST api/photos
// @desc    Upload a photo
// @access  Private
router.post(
  "/",
  [
    auth,
    upload.single("photo"),
    body("title").trim().isLength({ min: 2, max: 200 }).withMessage("Le titre doit contenir entre 2 et 200 caractères"),
    body("album")
      .isIn(["Événements", "Anniversaires", "Mariages", "Voyages", "Réussites", "Traditions", "Autre"])
      .withMessage("Album invalide"),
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

      const { title, description, album, photoDate, uploadedBy, tags } = req.body

      // Verify uploader exists
      const uploader = await FamilyMember.findById(uploadedBy)
      if (!uploader || !uploader.isActive) {
        return res.status(400).json({ message: "Uploader non trouvé" })
      }

      // Process tags
      let tagArray = []
      if (tags) {
        tagArray = tags
          .split(",")
          .map((tag) => tag.trim().toLowerCase())
          .filter((tag) => tag.length > 0)
      }

      const newPhoto = new Photo({
        title,
        description,
        photoUrl: `/uploads/photos/${req.file.filename}`,
        album,
        photoDate: photoDate ? new Date(photoDate) : new Date(),
        uploadedBy,
        tags: tagArray,
      })

      const photo = await newPhoto.save()

      // Populate uploader info
      await photo.populate("uploadedBy", "name relationship")

      res.status(201).json(photo)
    } catch (err) {
      console.error(err.message)
      res.status(500).json({ message: "Erreur serveur" })
    }
  },
)

// @route   PUT api/photos/:id
// @desc    Update a photo
// @access  Private
router.put(
  "/:id",
  [
    auth,
    body("title")
      .optional()
      .trim()
      .isLength({ min: 2, max: 200 })
      .withMessage("Le titre doit contenir entre 2 et 200 caractères"),
    body("album")
      .optional()
      .isIn(["Événements", "Anniversaires", "Mariages", "Voyages", "Réussites", "Traditions", "Autre"])
      .withMessage("Album invalide"),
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

      const { title, description, album, photoDate, tags } = req.body

      // Build photo object
      const photoFields = {}
      if (title) photoFields.title = title
      if (description !== undefined) photoFields.description = description
      if (album) photoFields.album = album
      if (photoDate) photoFields.photoDate = new Date(photoDate)

      // Process tags
      if (tags !== undefined) {
        if (tags) {
          photoFields.tags = tags
            .split(",")
            .map((tag) => tag.trim().toLowerCase())
            .filter((tag) => tag.length > 0)
        } else {
          photoFields.tags = []
        }
      }

      let photo = await Photo.findById(req.params.id)

      if (!photo || !photo.isActive) {
        return res.status(404).json({ message: "Photo non trouvée" })
      }

      photo = await Photo.findByIdAndUpdate(req.params.id, { $set: photoFields }, { new: true }).populate(
        "uploadedBy",
        "name relationship",
      )

      res.json(photo)
    } catch (err) {
      console.error(err.message)
      if (err.kind === "ObjectId") {
        return res.status(404).json({ message: "Photo non trouvée" })
      }
      res.status(500).json({ message: "Erreur serveur" })
    }
  },
)

// @route   DELETE api/photos/:id
// @desc    Delete a photo (soft delete)
// @access  Private
router.delete("/:id", auth, async (req, res) => {
  try {
    const photo = await Photo.findById(req.params.id)

    if (!photo || !photo.isActive) {
      return res.status(404).json({ message: "Photo non trouvée" })
    }

    // Soft delete
    photo.isActive = false
    await photo.save()

    res.json({ message: "Photo supprimée avec succès" })
  } catch (err) {
    console.error(err.message)
    if (err.kind === "ObjectId") {
      return res.status(404).json({ message: "Photo non trouvée" })
    }
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   POST api/photos/:id/like
// @desc    Like/unlike a photo
// @access  Private
router.post("/:id/like", auth, async (req, res) => {
  try {
    const { memberId } = req.body

    if (!memberId) {
      return res.status(400).json({ message: "ID du membre requis" })
    }

    // Verify member exists
    const member = await FamilyMember.findById(memberId)
    if (!member || !member.isActive) {
      return res.status(400).json({ message: "Membre non trouvé" })
    }

    const photo = await Photo.findById(req.params.id)
    if (!photo || !photo.isActive) {
      return res.status(404).json({ message: "Photo non trouvée" })
    }

    // Check if already liked
    const likeIndex = photo.likes.indexOf(memberId)

    if (likeIndex > -1) {
      // Unlike
      photo.likes.splice(likeIndex, 1)
    } else {
      // Like
      photo.likes.push(memberId)
    }

    await photo.save()
    await photo.populate("likes", "name relationship")

    res.json({
      message: likeIndex > -1 ? "Like retiré" : "Photo likée",
      likes: photo.likes,
      likesCount: photo.likes.length,
    })
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: "Erreur serveur" })
  }
})

module.exports = router
