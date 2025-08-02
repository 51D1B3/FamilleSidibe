const mongoose = require("mongoose")

const PhotoSchema = new mongoose.Schema(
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
      maxlength: [500, "La description ne peut pas dépasser 500 caractères"],
    },
    photoUrl: {
      type: String,
      required: [true, "L'URL de la photo est requise"],
    },
    album: {
      type: String,
      enum: ["Événements", "Anniversaires", "Mariages", "Voyages", "Réussites", "Traditions", "Autre"],
      default: "Autre",
    },
    photoDate: {
      type: Date,
      default: Date.now,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FamilyMember",
      required: [true, "L'auteur de l'upload est requis"],
    },
    tags: [
      {
        type: String,
        trim: true,
        lowercase: true,
      },
    ],
    likes: [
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
PhotoSchema.index({ album: 1 })
PhotoSchema.index({ photoDate: -1 })
PhotoSchema.index({ uploadedBy: 1 })
PhotoSchema.index({ tags: 1 })

module.exports = mongoose.model("Photo", PhotoSchema)
