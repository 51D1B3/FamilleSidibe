const express = require("express")
const router = express.Router()
const { body, validationResult } = require("express-validator")
const Event = require("../models/Event")
const FamilyMember = require("../models/FamilyMember")
const auth = require("../middleware/auth")

// @route   GET api/events
// @desc    Get all events
// @access  Private
router.get("/", auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, type, upcoming } = req.query

    // Build query
    const query = { isActive: true }

    if (type) {
      query.eventType = type
    }

    if (upcoming === "true") {
      query.eventDate = { $gte: new Date() }
    }

    const events = await Event.find(query)
      .populate("organizerId", "name relationship")
      .populate("attendees", "name relationship")
      .sort({ eventDate: upcoming === "true" ? 1 : -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec()

    const total = await Event.countDocuments(query)

    res.json({
      events,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total,
    })
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   GET api/events/stats
// @desc    Get events statistics
// @access  Private
router.get("/stats", auth, async (req, res) => {
  try {
    const totalEvents = await Event.countDocuments({ isActive: true })
    const upcomingEvents = await Event.countDocuments({
      isActive: true,
      eventDate: { $gte: new Date() },
    })

    // Total attendees
    const eventsWithAttendees = await Event.find({ isActive: true })
    const totalAttendees = eventsWithAttendees.reduce((sum, event) => sum + event.attendeesCount, 0)

    // Events by type
    const eventsByType = await Event.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$eventType", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ])

    // Next event
    const nextEvent = await Event.findOne({
      isActive: true,
      eventDate: { $gte: new Date() },
    })
      .sort({ eventDate: 1 })
      .populate("organizerId", "name")

    res.json({
      totalEvents,
      upcomingEvents,
      totalAttendees,
      eventsByType,
      nextEvent,
    })
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   GET api/events/:id
// @desc    Get event by ID
// @access  Private
router.get("/:id", auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate("organizerId", "name relationship email phone")
      .populate("attendees", "name relationship email phone")

    if (!event || !event.isActive) {
      return res.status(404).json({ message: "Événement non trouvé" })
    }

    res.json(event)
  } catch (err) {
    console.error(err.message)
    if (err.kind === "ObjectId") {
      return res.status(404).json({ message: "Événement non trouvé" })
    }
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   POST api/events
// @desc    Create an event
// @access  Private
router.post(
  "/",
  [
    auth,
    body("title").trim().isLength({ min: 2, max: 200 }).withMessage("Le titre doit contenir entre 2 et 200 caractères"),
    body("eventDate").isISO8601().withMessage("Date invalide"),
    body("eventType")
      .isIn(["anniversaire", "reunion", "celebration", "ceremonie", "autre"])
      .withMessage("Type d'événement invalide"),
    body("organizerId").isMongoId().withMessage("ID organisateur invalide"),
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

      const { title, description, eventDate, eventTime, location, eventType, organizerId, attendeesCount } = req.body

      // Verify organizer exists
      const organizer = await FamilyMember.findById(organizerId)
      if (!organizer || !organizer.isActive) {
        return res.status(400).json({ message: "Organisateur non trouvé" })
      }

      const newEvent = new Event({
        title,
        description,
        eventDate: new Date(eventDate),
        eventTime,
        location,
        eventType,
        organizerId,
        attendeesCount: attendeesCount || 0,
      })

      const event = await newEvent.save()

      // Populate organizer info
      await event.populate("organizerId", "name relationship")

      res.status(201).json(event)
    } catch (err) {
      console.error(err.message)
      res.status(500).json({ message: "Erreur serveur" })
    }
  },
)

// @route   PUT api/events/:id
// @desc    Update an event
// @access  Private
router.put(
  "/:id",
  [
    auth,
    body("title").optional().trim().isLength({ min: 2, max: 200 }),
    body("eventDate").optional().isISO8601(),
    body("eventType").optional().isIn(["anniversaire", "reunion", "celebration", "ceremonie", "autre"]),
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

      const { title, description, eventDate, eventTime, location, eventType, attendeesCount } = req.body

      // Build event object
      const eventFields = {}
      if (title) eventFields.title = title
      if (description !== undefined) eventFields.description = description
      if (eventDate) eventFields.eventDate = new Date(eventDate)
      if (eventTime !== undefined) eventFields.eventTime = eventTime
      if (location !== undefined) eventFields.location = location
      if (eventType) eventFields.eventType = eventType
      if (attendeesCount !== undefined) eventFields.attendeesCount = attendeesCount

      let event = await Event.findById(req.params.id)

      if (!event || !event.isActive) {
        return res.status(404).json({ message: "Événement non trouvé" })
      }

      event = await Event.findByIdAndUpdate(req.params.id, { $set: eventFields }, { new: true }).populate(
        "organizerId",
        "name relationship",
      )

      res.json(event)
    } catch (err) {
      console.error(err.message)
      if (err.kind === "ObjectId") {
        return res.status(404).json({ message: "Événement non trouvé" })
      }
      res.status(500).json({ message: "Erreur serveur" })
    }
  },
)

// @route   DELETE api/events/:id
// @desc    Delete an event (soft delete)
// @access  Private
router.delete("/:id", auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)

    if (!event || !event.isActive) {
      return res.status(404).json({ message: "Événement non trouvé" })
    }

    // Soft delete
    event.isActive = false
    await event.save()

    res.json({ message: "Événement supprimé avec succès" })
  } catch (err) {
    console.error(err.message)
    if (err.kind === "ObjectId") {
      return res.status(404).json({ message: "Événement non trouvé" })
    }
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   POST api/events/:id/attend
// @desc    Add attendee to event
// @access  Private
router.post("/:id/attend", auth, async (req, res) => {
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

    const event = await Event.findById(req.params.id)
    if (!event || !event.isActive) {
      return res.status(404).json({ message: "Événement non trouvé" })
    }

    // Check if already attending
    if (event.attendees.includes(memberId)) {
      return res.status(400).json({ message: "Membre déjà inscrit à cet événement" })
    }

    // Add attendee
    event.attendees.push(memberId)
    event.attendeesCount = event.attendees.length
    await event.save()

    await event.populate("attendees", "name relationship")

    res.json({
      message: "Participant ajouté avec succès",
      attendees: event.attendees,
      attendeesCount: event.attendeesCount,
    })
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   DELETE api/events/:id/attend/:memberId
// @desc    Remove attendee from event
// @access  Private
router.delete("/:id/attend/:memberId", auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
    if (!event || !event.isActive) {
      return res.status(404).json({ message: "Événement non trouvé" })
    }

    // Remove attendee
    event.attendees = event.attendees.filter((attendee) => attendee.toString() !== req.params.memberId)
    event.attendeesCount = event.attendees.length
    await event.save()

    await event.populate("attendees", "name relationship")

    res.json({
      message: "Participant retiré avec succès",
      attendees: event.attendees,
      attendeesCount: event.attendeesCount,
    })
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: "Erreur serveur" })
  }
})

module.exports = router
