const express = require("express")
const router = express.Router()
const { body, validationResult } = require("express-validator")
const Message = require("../models/Message")
const FamilyMember = require("../models/FamilyMember")
const auth = require("../middleware/auth")

// @route   GET api/messages
// @desc    Get all messages
// @access  Private
router.get("/", auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, type, search } = req.query

    // Build query
    const query = { isActive: true }

    if (type && type !== "all") {
      query.messageType = type
    }

    if (search) {
      query.$or = [{ title: { $regex: search, $options: "i" } }, { content: { $regex: search, $options: "i" } }]
    }

    const messages = await Message.find(query)
      .populate("senderId", "name relationship")
      .populate("replies.senderId", "name relationship")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec()

    const total = await Message.countDocuments(query)

    res.json({
      messages,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total,
    })
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   GET api/messages/stats
// @desc    Get messages statistics
// @access  Private
router.get("/stats", auth, async (req, res) => {
  try {
    const totalMessages = await Message.countDocuments({ isActive: true })
    const announcements = await Message.countDocuments({ isActive: true, isAnnouncement: true })

    // Messages this month
    const currentMonth = new Date()
    currentMonth.setDate(1)
    currentMonth.setHours(0, 0, 0, 0)

    const messagesThisMonth = await Message.countDocuments({
      isActive: true,
      createdAt: { $gte: currentMonth },
    })

    // Messages by type
    const messagesByType = await Message.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$messageType", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ])

    // Most active senders
    const activeSenders = await Message.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$senderId", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: "familymembers",
          localField: "_id",
          foreignField: "_id",
          as: "sender",
        },
      },
      { $unwind: "$sender" },
      {
        $project: {
          name: "$sender.name",
          relationship: "$sender.relationship",
          count: 1,
        },
      },
    ])

    res.json({
      totalMessages,
      announcements,
      messagesThisMonth,
      messagesByType,
      activeSenders,
    })
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   GET api/messages/:id
// @desc    Get message by ID
// @access  Private
router.get("/:id", auth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id)
      .populate("senderId", "name relationship email")
      .populate("replies.senderId", "name relationship")
      .populate("readBy.member", "name relationship")

    if (!message || !message.isActive) {
      return res.status(404).json({ message: "Message non trouvé" })
    }

    res.json(message)
  } catch (err) {
    console.error(err.message)
    if (err.kind === "ObjectId") {
      return res.status(404).json({ message: "Message non trouvé" })
    }
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   POST api/messages
// @desc    Create a message
// @access  Private
router.post(
  "/",
  [
    auth,
    body("content")
      .trim()
      .isLength({ min: 1, max: 2000 })
      .withMessage("Le contenu doit contenir entre 1 et 2000 caractères"),
    body("messageType").isIn(["general", "event", "announcement"]).withMessage("Type de message invalide"),
    body("senderId").isMongoId().withMessage("ID expéditeur invalide"),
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

      const { senderId, title, content, messageType, isAnnouncement } = req.body

      // Verify sender exists
      const sender = await FamilyMember.findById(senderId)
      if (!sender || !sender.isActive) {
        return res.status(400).json({ message: "Expéditeur non trouvé" })
      }

      const newMessage = new Message({
        senderId,
        title,
        content,
        messageType,
        isAnnouncement: isAnnouncement === true,
      })

      const message = await newMessage.save()

      // Populate sender info
      await message.populate("senderId", "name relationship")

      res.status(201).json(message)
    } catch (err) {
      console.error(err.message)
      res.status(500).json({ message: "Erreur serveur" })
    }
  },
)

// @route   PUT api/messages/:id
// @desc    Update a message
// @access  Private
router.put(
  "/:id",
  [
    auth,
    body("content").optional().trim().isLength({ min: 1, max: 2000 }),
    body("messageType").optional().isIn(["general", "event", "announcement"]),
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

      const { title, content, messageType, isAnnouncement } = req.body

      // Build message object
      const messageFields = {}
      if (title !== undefined) messageFields.title = title
      if (content) messageFields.content = content
      if (messageType) messageFields.messageType = messageType
      if (isAnnouncement !== undefined) messageFields.isAnnouncement = isAnnouncement

      let message = await Message.findById(req.params.id)

      if (!message || !message.isActive) {
        return res.status(404).json({ message: "Message non trouvé" })
      }

      message = await Message.findByIdAndUpdate(req.params.id, { $set: messageFields }, { new: true }).populate(
        "senderId",
        "name relationship",
      )

      res.json(message)
    } catch (err) {
      console.error(err.message)
      if (err.kind === "ObjectId") {
        return res.status(404).json({ message: "Message non trouvé" })
      }
      res.status(500).json({ message: "Erreur serveur" })
    }
  },
)

// @route   DELETE api/messages/:id
// @desc    Delete a message (soft delete)
// @access  Private
router.delete("/:id", auth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id)

    if (!message || !message.isActive) {
      return res.status(404).json({ message: "Message non trouvé" })
    }

    // Soft delete
    message.isActive = false
    await message.save()

    res.json({ message: "Message supprimé avec succès" })
  } catch (err) {
    console.error(err.message)
    if (err.kind === "ObjectId") {
      return res.status(404).json({ message: "Message non trouvé" })
    }
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   POST api/messages/:id/reply
// @desc    Reply to a message
// @access  Private
router.post(
  "/:id/reply",
  [
    auth,
    body("content")
      .trim()
      .isLength({ min: 1, max: 1000 })
      .withMessage("La réponse doit contenir entre 1 et 1000 caractères"),
    body("senderId").isMongoId().withMessage("ID expéditeur invalide"),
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

      const { senderId, content } = req.body

      // Verify sender exists
      const sender = await FamilyMember.findById(senderId)
      if (!sender || !sender.isActive) {
        return res.status(400).json({ message: "Expéditeur non trouvé" })
      }

      const message = await Message.findById(req.params.id)
      if (!message || !message.isActive) {
        return res.status(404).json({ message: "Message non trouvé" })
      }

      // Add reply
      message.replies.push({
        senderId,
        content,
      })

      await message.save()
      await message.populate("replies.senderId", "name relationship")

      res.json({
        message: "Réponse ajoutée avec succès",
        replies: message.replies,
      })
    } catch (err) {
      console.error(err.message)
      res.status(500).json({ message: "Erreur serveur" })
    }
  },
)

// @route   POST api/messages/:id/read
// @desc    Mark message as read
// @access  Private
router.post("/:id/read", auth, async (req, res) => {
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

    const message = await Message.findById(req.params.id)
    if (!message || !message.isActive) {
      return res.status(404).json({ message: "Message non trouvé" })
    }

    // Check if already read
    const alreadyRead = message.readBy.some((read) => read.member.toString() === memberId)

    if (!alreadyRead) {
      message.readBy.push({
        member: memberId,
        readAt: new Date(),
      })
      await message.save()
    }

    res.json({
      message: "Message marqué comme lu",
      readBy: message.readBy,
    })
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: "Erreur serveur" })
  }
})

module.exports = router
