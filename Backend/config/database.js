// Configuration de la base de données MongoDB
const mongoose = require("mongoose")
mongoose.connect("mongodb+srv://51D1B3:Sidibe2004@cluster0.i2yw1cl.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0", {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(
      process.env.MONGODB_URI || "mongodb://localhost:27017/famille-sidibe",
      {
        useNewUrlParser: true,
        useUnifiedTopology: true,
      }
    )

    console.log(`✅ MongoDB connecté: ${conn.connection.host}`)
    console.log(`📊 Base de données: ${conn.connection.name}`)
    
    return conn
  } catch (error) {
    console.error("❌ Erreur de connexion MongoDB:", error.message)
    process.exit(1)
  }
}

module.exports = connectDB 