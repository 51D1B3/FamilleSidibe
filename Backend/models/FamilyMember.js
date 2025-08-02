const mongoose = require("mongoose")

const FamilyMemberSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Le nom est requis"],
      trim: true,
      maxlength: [100, "Le nom ne peut pas dépasser 100 caractères"],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, "Email invalide"],
    },
    phone: {
      type: String,
      trim: true,
    },
    birthDate: {
      type: Date,
    },
    address: {
      type: String,
      trim: true,
    },
    relationship: {
      type: String,
      enum: [
        "Père",
        "Mère",
        "Fils",
        "Fille",
        "Frère",
        "Sœur",
        "Grand-père",
        "Grand-mère",
        "Oncle",
        "Tante",
        "Cousin",
        "Cousine",
        "Autre",
      ],
      required: [true, "Le lien de parenté est requis"],
    },
    role: {
      type: String,
      trim: true,
    },
    photoUrl: {
      type: String,
      default: "/uploads/default-avatar.jpg",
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

// Virtual for age calculation
FamilyMemberSchema.virtual("age").get(function () {
  if (!this.birthDate) return null
  const today = new Date()
  const birthDate = new Date(this.birthDate)
  let age = today.getFullYear() - birthDate.getFullYear()
  const monthDiff = today.getMonth() - birthDate.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--
  }
  return age
})

// Ensure virtual fields are serialized
FamilyMemberSchema.set("toJSON", { virtuals: true })

module.exports = mongoose.model("FamilyMember", FamilyMemberSchema)
