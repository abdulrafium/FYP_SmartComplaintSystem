const mongoose = require("mongoose")
require("dotenv").config()

const fixIndex = async () => {
  try {
    const MONGODB_URI = process.env.MONGODB_URI || 
      "mongodb+srv://admin:admin%40123@hospital-cluster.vg3n0mz.mongodb.net/smartcomplaintsystem?retryWrites=true&w=majority&appName=hospital-cluster"

    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    })

    console.log("✅ Connected to MongoDB Atlas")

    // Drop the problematic index
    try {
      await mongoose.connection.db.collection("departments").dropIndex("code_1")
      console.log("✅ Dropped old code_1 index")
    } catch (error) {
      console.log("ℹ️  Index might not exist or already dropped:", error.message)
    }

    // Recreate the index with sparse option
    await mongoose.connection.db.collection("departments").createIndex(
      { code: 1 },
      { unique: true, sparse: true }
    )
    console.log("✅ Created new sparse index on code field")

    console.log("\n✅ Index fix completed successfully!")
    console.log("You can now create role accounts without errors.\n")

    process.exit(0)
  } catch (error) {
    console.error("❌ Error fixing index:", error)
    process.exit(1)
  }
}

fixIndex()
