const mongoose = require("mongoose")

const FamilyRelationshipSchema = new mongoose.Schema(
  {
    personId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FamilyMember",
      required: [true, "La personne est requise"],
    },
    relatedPersonId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FamilyMember",
      required: [true, "La personne liée est requise"],
    },
    relationshipType: {
      type: String,
      required: [true, "Le type de relation est requis"],
      enum: [
        "père",
        "mère",
        "enfant",
        "conjoint",
        "frère",
        "sœur",
        "grand-parent",
        "petit-enfant",
        "oncle",
        "tante",
        "neveu",
        "nièce",
        "cousin",
        "cousine",
      ],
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

// Prevent duplicate relationships
FamilyRelationshipSchema.index({ personId: 1, relatedPersonId: 1, relationshipType: 1 }, { unique: true })

// Index for better query performance
FamilyRelationshipSchema.index({ personId: 1 })
FamilyRelationshipSchema.index({ relatedPersonId: 1 })

module.exports = mongoose.model("FamilyRelationship", FamilyRelationshipSchema)
