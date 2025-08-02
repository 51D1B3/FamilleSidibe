const mongoose = require("mongoose")

const MessageSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FamilyMember",
      required: [true, "L'expéditeur est requis"],
    },
    title: {
      type: String,
      trim: true,
      maxlength: [200, "Le titre ne peut pas dépasser 200 caractères"],
    },
    content: {
      type: String,
      required: [true, "Le contenu est requis"],
      trim: true,
      maxlength: [2000, "Le contenu ne peut pas dépasser 2000 caractères"],
    },
    messageType: {
      type: String,
      enum: ["general", "event", "announcement"],
      default: "general",
    },
    isAnnouncement: {
      type: Boolean,
      default: false,
    },
    readBy: [
      {
        member: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "FamilyMember",
        },
        readAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    replies: [
      {
        senderId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "FamilyMember",
        },
        content: {
          type: String,
          required: true,
          maxlength: [1000, "La réponse ne peut pas dépasser 1000 caractères"],
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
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
MessageSchema.index({ senderId: 1 })
MessageSchema.index({ messageType: 1 })
MessageSchema.index({ createdAt: -1 })

module.exports = mongoose.model("Message", MessageSchema)
