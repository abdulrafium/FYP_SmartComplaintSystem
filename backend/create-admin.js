const mongoose = require("mongoose")
const Admin = require("./src/models/Admin")
require("dotenv").config()

const createAdmin = async () => {
  try {
    // Connect to MongoDB Atlas (same as backend)
    const MONGODB_URI = process.env.MONGODB_URI || 
      "mongodb+srv://admin:admin%40123@hospital-cluster.vg3n0mz.mongodb.net/smartcomplaintsystem?retryWrites=true&w=majority&appName=hospital-cluster"

    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    })

    console.log("✅ Connected to MongoDB Atlas")

    // Check if admin already exists
    const existingAdmin = await Admin.findOne({ email: "sscs.admin@iba-suk.edu.pk" })

    if (existingAdmin) {
      console.log("⚠️  Admin already exists:")
      console.log(`   Email: ${existingAdmin.email}`)
      console.log(`   Name: ${existingAdmin.name}`)
      console.log(`   Created: ${existingAdmin.createdAt}`)
      process.exit(0)
    }

    // Create new admin
    const admin = new Admin({
      name: "System Administrator",
      email: "sscs.admin@iba-suk.edu.pk",
      password: "admin123",
      role: "admin",
      isActive: true,
    })

    await admin.save()

    console.log("✅ Admin user created successfully!")
    console.log("   Email: sscs.admin@iba-suk.edu.pk")
    console.log("   Password: admin123")
    console.log("   Role: admin")
    console.log("\n⚠️  Please change the password after first login!")

    process.exit(0)
  } catch (error) {
    console.error("❌ Error creating admin:", error)
    process.exit(1)
  }
}

createAdmin()
