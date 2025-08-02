const mongoose = require("mongoose")
const bcrypt = require("bcryptjs")
require("dotenv").config()

// Import models
const User = require("../models/User")
const FamilyMember = require("../models/FamilyMember")
const Event = require("../models/Event")
const Photo = require("../models/Photo")
const Document = require("../models/Document")
const Message = require("../models/Message")
const FamilyRelationship = require("../models/FamilyRelationship")

// Connect to MongoDB
mongoose
  .connect(process.env.MONGODB_URI || "mongodb://localhost:27017/famille-sidibe", {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("✅ MongoDB connecté pour l'initialisation"))
  .catch((err) => console.error("❌ Erreur MongoDB:", err))

const initDatabase = async () => {
  try {
    console.log("🌱 Initialisation de la base de données Famille Sidibé...")

    // Clear existing data
    await User.deleteMany({})
    await FamilyMember.deleteMany({})
    await Event.deleteMany({})
    await Photo.deleteMany({})
    await Document.deleteMany({})
    await Message.deleteMany({})
    await FamilyRelationship.deleteMany({})

    console.log("🗑️  Données existantes supprimées")

    // Create family members
    const familyMembers = [
      {
        name: "Mamadou Sidibé",
        email: "mamadou.sidibe@email.com",
        phone: "+223 76 12 34 56",
        birthDate: new Date("1959-03-15"),
        address: "Bamako, Mali",
        relationship: "Père",
        role: "Chef de famille",
        photoUrl: "/uploads/avatars/mamadou.jpg",
      },
      {
        name: "Aminata Sidibé",
        email: "aminata.sidibe@email.com",
        phone: "+223 76 12 34 57",
        birthDate: new Date("1966-07-22"),
        address: "Bamako, Mali",
        relationship: "Mère",
        role: "Mère de famille",
        photoUrl: "/uploads/avatars/aminata.jpg",
      },
      {
        name: "Ibrahim Sidibé",
        email: "ibrahim.sidibe@email.com",
        phone: "+223 76 12 34 58",
        birthDate: new Date("1989-11-08"),
        address: "Dakar, Sénégal",
        relationship: "Fils",
        role: "Fils aîné",
        photoUrl: "/uploads/avatars/ibrahim.jpg",
      },
      {
        name: "Fatou Sidibé",
        email: "fatou.sidibe@email.com",
        phone: "+223 76 12 34 59",
        birthDate: new Date("1996-05-12"),
        address: "Abidjan, Côte d'Ivoire",
        relationship: "Fille",
        role: "Fille",
        photoUrl: "/uploads/avatars/fatou.jpg",
      },
      {
        name: "Ousmane Sidibé",
        email: "ousmane.sidibe@email.com",
        phone: "+223 76 12 34 60",
        birthDate: new Date("1992-09-03"),
        address: "Bamako, Mali",
        relationship: "Fils",
        role: "Fils cadet",
        photoUrl: "/uploads/avatars/ousmane.jpg",
      },
      {
        name: "Aïssata Sidibé",
        email: "aissata.sidibe@email.com",
        phone: "+223 76 12 34 61",
        birthDate: new Date("1994-12-18"),
        address: "Conakry, Guinée",
        relationship: "Fille",
        role: "Fille cadette",
        photoUrl: "/uploads/avatars/aissata.jpg",
      },
    ]

    const createdMembers = await FamilyMember.insertMany(familyMembers)
    console.log("👥 Membres de famille créés:", createdMembers.length)

    // Create users with hashed passwords
    const users = [
      {
        name: "Mamadou Sidibé",
        email: "mamadou.sidibe@email.com",
        password: "password123",
        role: "admin",
        familyMemberId: createdMembers[0]._id,
      },
      {
        name: "Aminata Sidibé",
        email: "aminata.sidibe@email.com",
        password: "password123",
        role: "admin",
        familyMemberId: createdMembers[1]._id,
      },
      {
        name: "Ibrahim Sidibé",
        email: "ibrahim.sidibe@email.com",
        password: "password123",
        role: "member",
        familyMemberId: createdMembers[2]._id,
      },
      {
        name: "Fatou Sidibé",
        email: "fatou.sidibe@email.com",
        password: "password123",
        role: "member",
        familyMemberId: createdMembers[3]._id,
      },
    ]

    const createdUsers = await User.insertMany(users)
    console.log("👤 Utilisateurs créés:", createdUsers.length)

    // Create family relationships
    const relationships = [
      // Mamadou est le père de tous les enfants
      { personId: createdMembers[0]._id, relatedPersonId: createdMembers[2]._id, relationshipType: "père" },
      { personId: createdMembers[0]._id, relatedPersonId: createdMembers[3]._id, relationshipType: "père" },
      { personId: createdMembers[0]._id, relatedPersonId: createdMembers[4]._id, relationshipType: "père" },
      { personId: createdMembers[0]._id, relatedPersonId: createdMembers[5]._id, relationshipType: "père" },

      // Aminata est la mère de tous les enfants
      { personId: createdMembers[1]._id, relatedPersonId: createdMembers[2]._id, relationshipType: "mère" },
      { personId: createdMembers[1]._id, relatedPersonId: createdMembers[3]._id, relationshipType: "mère" },
      { personId: createdMembers[1]._id, relatedPersonId: createdMembers[4]._id, relationshipType: "mère" },
      { personId: createdMembers[1]._id, relatedPersonId: createdMembers[5]._id, relationshipType: "mère" },

      // Mamadou et Aminata sont conjoints
      { personId: createdMembers[0]._id, relatedPersonId: createdMembers[1]._id, relationshipType: "conjoint" },

      // Relations entre frères et sœurs
      { personId: createdMembers[2]._id, relatedPersonId: createdMembers[3]._id, relationshipType: "frère" },
      { personId: createdMembers[2]._id, relatedPersonId: createdMembers[4]._id, relationshipType: "frère" },
      { personId: createdMembers[2]._id, relatedPersonId: createdMembers[5]._id, relationshipType: "frère" },
      { personId: createdMembers[3]._id, relatedPersonId: createdMembers[4]._id, relationshipType: "sœur" },
      { personId: createdMembers[3]._id, relatedPersonId: createdMembers[5]._id, relationshipType: "sœur" },
      { personId: createdMembers[4]._id, relatedPersonId: createdMembers[5]._id, relationshipType: "frère" },
    ]

    const createdRelationships = await FamilyRelationship.insertMany(relationships)
    console.log("👨‍👩‍👧‍👦 Relations familiales créées:", createdRelationships.length)

    // Create events
    const events = [
      {
        title: "Anniversaire de Mamadou",
        description: "Célébration du 65ème anniversaire du chef de famille",
        eventDate: new Date("2024-03-15"),
        eventTime: "14:00",
        location: "Maison familiale, Bamako",
        eventType: "anniversaire",
        organizerId: createdMembers[1]._id,
        attendeesCount: 25,
      },
      {
        title: "Réunion familiale annuelle",
        description: "Réunion pour discuter des projets familiaux et prendre des décisions importantes",
        eventDate: new Date("2024-04-20"),
        eventTime: "10:00",
        location: "Centre communautaire, Bamako",
        eventType: "reunion",
        organizerId: createdMembers[2]._id,
        attendeesCount: 15,
      },
      {
        title: "Mariage de Fatou",
        description: "Cérémonie de mariage de notre chère Fatou",
        eventDate: new Date("2024-06-12"),
        eventTime: "16:00",
        location: "Abidjan, Côte d'Ivoire",
        eventType: "ceremonie",
        organizerId: createdMembers[3]._id,
        attendeesCount: 50,
      },
    ]

    const createdEvents = await Event.insertMany(events)
    console.log("📅 Événements créés:", createdEvents.length)

    // Create photos
    const photos = [
      {
        title: "Réunion familiale 2024",
        description: "Toute la famille réunie pour la nouvelle année",
        photoUrl: "/uploads/photos/reunion-2024.jpg",
        album: "Événements",
        photoDate: new Date("2024-01-01"),
        uploadedBy: createdMembers[1]._id,
        tags: ["famille", "réunion", "2024"],
      },
      {
        title: "Anniversaire de Mamadou",
        description: "Célébration du 65ème anniversaire",
        photoUrl: "/uploads/photos/anniversaire-mamadou.jpg",
        album: "Anniversaires",
        photoDate: new Date("2024-03-15"),
        uploadedBy: createdMembers[2]._id,
        tags: ["anniversaire", "mamadou", "célébration"],
      },
      {
        title: "Mariage de Fatou",
        description: "Cérémonie de mariage traditionnelle",
        photoUrl: "/uploads/photos/mariage-fatou.jpg",
        album: "Mariages",
        photoDate: new Date("2024-06-12"),
        uploadedBy: createdMembers[3]._id,
        tags: ["mariage", "fatou", "cérémonie", "tradition"],
      },
    ]

    const createdPhotos = await Photo.insertMany(photos)
    console.log("📸 Photos créées:", createdPhotos.length)

    // Create documents
    const documents = [
      {
        title: "Arbre généalogique Sidibé",
        description: "Document détaillé de notre arbre généalogique",
        documentUrl: "/uploads/documents/genealogie-sidibe.pdf",
        documentType: "Généalogie",
        fileSize: 2400000,
        mimeType: "application/pdf",
        uploadedBy: createdMembers[0]._id,
        isPrivate: false,
      },
      {
        title: "Photos historiques",
        description: "Collection de photos anciennes de la famille",
        documentUrl: "/uploads/documents/photos-historiques.pdf",
        documentType: "Photos",
        fileSize: 15700000,
        mimeType: "application/pdf",
        uploadedBy: createdMembers[1]._id,
        isPrivate: false,
      },
      {
        title: "Recettes traditionnelles",
        description: "Recettes de cuisine traditionnelle transmises de génération en génération",
        documentUrl: "/uploads/documents/recettes-famille.pdf",
        documentType: "Tradition",
        fileSize: 1800000,
        mimeType: "application/pdf",
        uploadedBy: createdMembers[1]._id,
        isPrivate: false,
      },
    ]

    const createdDocuments = await Document.insertMany(documents)
    console.log("📄 Documents créés:", createdDocuments.length)

    // Create messages
    const messages = [
      {
        senderId: createdMembers[0]._id,
        title: "Bienvenue dans notre espace familial",
        content:
          "Chers membres de la famille Sidibé, je suis heureux de vous accueillir dans notre nouvel espace numérique familial. Ici, nous pourrons partager nos moments précieux, organiser nos événements et rester connectés malgré la distance.",
        messageType: "general",
        isAnnouncement: true,
      },
      {
        senderId: createdMembers[1]._id,
        title: "Préparatifs anniversaire Mamadou",
        content:
          "N'oubliez pas que l'anniversaire de Mamadou approche ! Merci de confirmer votre présence et de me dire si vous pouvez aider pour les préparatifs.",
        messageType: "event",
        isAnnouncement: false,
      },
      {
        senderId: createdMembers[2]._id,
        title: "Nouvelles de Dakar",
        content:
          "Salut tout le monde ! Je voulais partager avec vous quelques nouvelles de mon installation à Dakar. Tout se passe bien et j'ai hâte de vous revoir bientôt.",
        messageType: "general",
        isAnnouncement: false,
      },
    ]

    const createdMessages = await Message.insertMany(messages)
    console.log("💬 Messages créés:", createdMessages.length)

    console.log("✅ Base de données initialisée avec succès!")
    console.log("\n📊 Résumé:")
    console.log(`- ${createdMembers.length} membres de famille`)
    console.log(`- ${createdUsers.length} utilisateurs`)
    console.log(`- ${createdRelationships.length} relations familiales`)
    console.log(`- ${createdEvents.length} événements`)
    console.log(`- ${createdPhotos.length} photos`)
    console.log(`- ${createdDocuments.length} documents`)
    console.log(`- ${createdMessages.length} messages`)

    console.log("\n🔐 Comptes de test créés:")
    console.log("- mamadou.sidibe@email.com / password123 (Admin)")
    console.log("- aminata.sidibe@email.com / password123 (Admin)")
    console.log("- ibrahim.sidibe@email.com / password123 (Membre)")
    console.log("- fatou.sidibe@email.com / password123 (Membre)")

    console.log("\n🌐 URL de connexion MongoDB Compass:")
    console.log("mongodb://localhost:27017/famille-sidibe")

  } catch (error) {
    console.error("❌ Erreur lors de l'initialisation:", error)
  } finally {
    mongoose.connection.close()
    console.log("🔌 Connexion MongoDB fermée")
  }
}

// Run the initialization
initDatabase() 