const mongoose = require("mongoose")
const path = require("path")

// Load .env from parent directory (FYP folder)
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") })

const mongoURI =
  process.env.MONGODB_URI ||
  "mongodb+srv://admin:admin%40123@hospital-cluster.vg3n0mz.mongodb.net/onlinecomplaintsystem?retryWrites=true&w=majority&appName=hospital-cluster"

async function listAllCollections() {
  try {
    await mongoose.connect(mongoURI)
    console.log("✅ Connected to MongoDB\n")

    const db = mongoose.connection.db
    const collections = await db.listCollections().toArray()

    console.log("📦 All Collections in Database:")
    console.log("=====================================")
    for (const collection of collections) {
      const count = await db.collection(collection.name).countDocuments()
      console.log(`${collection.name}: ${count} documents`)
      
      if (count > 0 && count <= 5) {
        const docs = await db.collection(collection.name).find({}).limit(5).toArray()
        console.log("  Sample data:")
        docs.forEach(doc => {
          console.log(`    - ${JSON.stringify(doc).substring(0, 100)}...`)
        })
      }
      console.log("")
    }

    await mongoose.connection.close()
    console.log("✅ Database connection closed")
  } catch (error) {
    console.error("❌ Error:", error)
    process.exit(1)
  }
}

listAllCollections()
