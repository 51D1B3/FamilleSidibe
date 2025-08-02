const mongoose = require("mongoose")

const DocumentSchema = new mongoose.Schema(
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
    documentUrl: {
      type: String,
      required: [true, "L'URL du document est requise"],
    },
    documentType: {
      type: String,
      enum: ["Généalogie", "Photos", "Tradition", "Contacts", "Officiel", "Histoire", "Autre"],
      default: "Autre",
    },
    fileSize: {
      type: Number,
      default: 0,
    },
    mimeType: {
      type: String,
      trim: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FamilyMember",
      required: [true, "L'auteur de l'upload est requis"],
    },
    isPrivate: {
      type: Boolean,
      default: false,
    },
    accessibleBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "FamilyMember",
      },
    ],
    downloadCount: {
      type: Number,
      default: 0,
    },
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
DocumentSchema.index({ documentType: 1 })
DocumentSchema.index({ uploadedBy: 1 })
DocumentSchema.index({ isPrivate: 1 })

module.exports = mongoose.model("Document", DocumentSchema)
