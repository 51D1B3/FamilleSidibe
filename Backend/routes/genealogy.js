const express = require("express")
const router = express.Router()
const FamilyMember = require("../models/FamilyMember")
const FamilyRelationship = require("../models/FamilyRelationship")
const auth = require("../middleware/auth")

// @route   GET api/genealogy/tree
// @desc    Get family tree
// @access  Private
router.get("/tree", auth, async (req, res) => {
  try {
    // Get all active family members
    const members = await FamilyMember.find({ isActive: true }).sort({ name: 1 })

    // Get all relationships
    const relationships = await FamilyRelationship.find({ isActive: true })
      .populate("personId", "name relationship")
      .populate("relatedPersonId", "name relationship")

    // Build tree structure
    const tree = members.map((member) => ({
      id: member._id,
      name: member.name,
      relationship: member.relationship,
      role: member.role,
      age: member.age,
      birthDate: member.birthDate,
      address: member.address,
      photoUrl: member.photoUrl,
      // Find relationships for this member
      relationships: relationships
        .filter(
          (rel) =>
            rel.personId._id.toString() === member._id.toString() ||
            rel.relatedPersonId._id.toString() === member._id.toString(),
        )
        .map((rel) => ({
          type: rel.relationshipType,
          relatedPerson: rel.personId._id.toString() === member._id.toString() ? rel.relatedPersonId : rel.personId,
        })),
    }))

    res.json({
      members: tree,
      totalMembers: members.length,
      totalRelationships: relationships.length,
    })
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   GET api/genealogy/stats
// @desc    Get genealogy statistics
// @access  Private
router.get("/stats", auth, async (req, res) => {
  try {
    const totalMembers = await FamilyMember.countDocuments({ isActive: true })

    // Count by generation (based on relationship)
    const generationStats = await FamilyMember.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$relationship", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ])

    // Calculate average age
    const members = await FamilyMember.find({
      isActive: true,
      birthDate: { $exists: true },
    })

    let totalAge = 0
    let membersWithAge = 0

    members.forEach((member) => {
      const age = member.age
      if (age !== null) {
        totalAge += age
        membersWithAge++
      }
    })

    const averageAge = membersWithAge > 0 ? Math.round(totalAge / membersWithAge) : 0

    // Geographic distribution
    const locations = await FamilyMember.distinct("address", {
      isActive: true,
      address: { $exists: true, $ne: "" },
    })

    const countries = new Set()
    const cities = new Set()

    locations.forEach((address) => {
      const parts = address.split(", ")
      if (parts.length >= 2) {
        cities.add(parts[0].trim())
        countries.add(parts[parts.length - 1].trim())
      }
    })

    // Age distribution
    const ageRanges = {
      "0-18": 0,
      "19-35": 0,
      "36-50": 0,
      "51-65": 0,
      "65+": 0,
    }

    members.forEach((member) => {
      const age = member.age
      if (age !== null) {
        if (age <= 18) ageRanges["0-18"]++
        else if (age <= 35) ageRanges["19-35"]++
        else if (age <= 50) ageRanges["36-50"]++
        else if (age <= 65) ageRanges["51-65"]++
        else ageRanges["65+"]++
      }
    })

    // Relationship types count
    const relationshipTypes = await FamilyRelationship.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$relationshipType", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ])

    res.json({
      totalMembers,
      averageAge,
      generationStats,
      geographicDistribution: {
        countries: Array.from(countries),
        cities: Array.from(cities),
        countriesCount: countries.size,
        citiesCount: cities.size,
      },
      ageDistribution: ageRanges,
      relationshipTypes,
      totalRelationships: await FamilyRelationship.countDocuments({ isActive: true }),
    })
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   POST api/genealogy/relationship
// @desc    Create a family relationship
// @access  Private
router.post("/relationship", auth, async (req, res) => {
  try {
    const { personId, relatedPersonId, relationshipType } = req.body

    // Validate input
    if (!personId || !relatedPersonId || !relationshipType) {
      return res.status(400).json({ message: "Tous les champs sont requis" })
    }

    if (personId === relatedPersonId) {
      return res.status(400).json({ message: "Une personne ne peut pas avoir une relation avec elle-même" })
    }

    // Verify both members exist
    const person = await FamilyMember.findById(personId)
    const relatedPerson = await FamilyMember.findById(relatedPersonId)

    if (!person || !person.isActive || !relatedPerson || !relatedPerson.isActive) {
      return res.status(400).json({ message: "Un ou plusieurs membres non trouvés" })
    }

    // Check if relationship already exists
    const existingRelationship = await FamilyRelationship.findOne({
      personId,
      relatedPersonId,
      relationshipType,
      isActive: true,
    })

    if (existingRelationship) {
      return res.status(400).json({ message: "Cette relation existe déjà" })
    }

    // Create the relationship
    const newRelationship = new FamilyRelationship({
      personId,
      relatedPersonId,
      relationshipType,
    })

    const relationship = await newRelationship.save()

    // Populate the relationship
    await relationship.populate("personId", "name relationship")
    await relationship.populate("relatedPersonId", "name relationship")

    res.status(201).json(relationship)
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   DELETE api/genealogy/relationship/:id
// @desc    Delete a family relationship
// @access  Private
router.delete("/relationship/:id", auth, async (req, res) => {
  try {
    const relationship = await FamilyRelationship.findById(req.params.id)

    if (!relationship || !relationship.isActive) {
      return res.status(404).json({ message: "Relation non trouvée" })
    }

    // Soft delete
    relationship.isActive = false
    await relationship.save()

    res.json({ message: "Relation supprimée avec succès" })
  } catch (err) {
    console.error(err.message)
    if (err.kind === "ObjectId") {
      return res.status(404).json({ message: "Relation non trouvée" })
    }
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// @route   GET api/genealogy/member/:id/relatives
// @desc    Get all relatives of a specific member
// @access  Private
router.get("/member/:id/relatives", auth, async (req, res) => {
  try {
    const memberId = req.params.id

    // Verify member exists
    const member = await FamilyMember.findById(memberId)
    if (!member || !member.isActive) {
      return res.status(404).json({ message: "Membre non trouvé" })
    }

    // Find all relationships for this member
    const relationships = await FamilyRelationship.find({
      $or: [{ personId: memberId }, { relatedPersonId: memberId }],
      isActive: true,
    })
      .populate("personId", "name relationship photoUrl")
      .populate("relatedPersonId", "name relationship photoUrl")

    // Format the relatives data
    const relatives = relationships.map((rel) => {
      const isMainPerson = rel.personId._id.toString() === memberId
      const relative = isMainPerson ? rel.relatedPersonId : rel.personId

      return {
        id: relative._id,
        name: relative.name,
        relationship: relative.relationship,
        photoUrl: relative.photoUrl,
        relationshipType: rel.relationshipType,
        // Determine the reverse relationship type
        reverseRelationshipType: getReverseRelationship(rel.relationshipType, isMainPerson),
      }
    })

    res.json({
      member: {
        id: member._id,
        name: member.name,
        relationship: member.relationship,
        photoUrl: member.photoUrl,
      },
      relatives,
      relativesCount: relatives.length,
    })
  } catch (err) {
    console.error(err.message)
    if (err.kind === "ObjectId") {
      return res.status(404).json({ message: "Membre non trouvé" })
    }
    res.status(500).json({ message: "Erreur serveur" })
  }
})

// Helper function to get reverse relationship
function getReverseRelationship(relationshipType, isMainPerson) {
  const reverseMap = {
    père: "enfant",
    mère: "enfant",
    enfant: "parent",
    conjoint: "conjoint",
    frère: "frère/sœur",
    sœur: "frère/sœur",
    "grand-parent": "petit-enfant",
    "petit-enfant": "grand-parent",
    oncle: "neveu/nièce",
    tante: "neveu/nièce",
    neveu: "oncle/tante",
    nièce: "oncle/tante",
    cousin: "cousin/cousine",
    cousine: "cousin/cousine",
  }

  return isMainPerson ? reverseMap[relationshipType] || relationshipType : relationshipType
}

module.exports = router
