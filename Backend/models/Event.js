const mongoose = require("mongoose")

const EventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Le titre est requis"],
      trim: true,
      maxlength: [200, "Le titre ne peut pas dépasser 200 caractères"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, "La description ne peut pas dépasser 1000 caractères"],
    },
    eventDate: {
      type: Date,
      required: [true, "La date est requise"],
    },
    eventTime: {
      type: String,
      trim: true,
    },
    location: {
      type: String,
      trim: true,
    },
    eventType: {
      type: String,
      enum: ["anniversaire", "reunion", "celebration", "ceremonie", "autre"],
      default: "autre",
    },
    organizerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FamilyMember",
      required: [true, "L'organisateur est requis"],
    },
    attendeesCount: {
      type: Number,
      default: 0,
      min: [0, "Le nombre de participants ne peut pas être négatif"],
    },
    attendees: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "FamilyMember",
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
)

// Index for better query performance
EventSchema.index({ eventDate: 1 })
EventSchema.index({ eventType: 1 })
EventSchema.index({ organizerId: 1 })

module.exports = mongoose.model("Event", EventSchema)
