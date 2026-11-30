const mongoose = require("mongoose")
const path = require("path")

// Load .env
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") })

const Complaint = require("./src/models/Complaint")
const ComplaintStatus = require("./src/models/ComplaintStatus")

const mongoURI =
  process.env.MONGODB_URI ||
  "mongodb+srv://admin:admin%40123@hospital-cluster.vg3n0mz.mongodb.net/onlinecomplaintsystem?retryWrites=true&w=majority&appName=hospital-cluster"

async function addTestComplaints() {
  try {
    await mongoose.connect(mongoURI)
    console.log("✅ Connected to MongoDB\n")

    // Create 2 resolved complaints
    const resolved1 = await Complaint.create({
      trackingId: `TRK-${Date.now()}-1`,
      complainant: {
        fullName: "John Doe",
        role: "student",
        email: "john@example.com",
        cmsId: "CMS-12345",
        semester: "Fall 2026",
        year: "2026"
      },
      description: "Test resolved complaint 1",
      resolution: {
        description: "Issue resolved successfully",
        resolvedAt: new Date()
      },
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) // 2 days ago
    })

    const resolved2 = await Complaint.create({
      trackingId: `TRK-${Date.now()}-2`,
      complainant: {
        fullName: "Jane Smith",
        role: "staff",
        email: "jane@example.com",
        department: "IT",
        designation: "Assistant"
      },
      description: "Test resolved complaint 2",
      resolution: {
        description: "Fixed the issue",
        resolvedAt: new Date()
      },
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) // 1 day ago
    })

    // Create 1 active complaint
    const active1 = await Complaint.create({
      trackingId: `TRK-${Date.now()}-3`,
      complainant: {
        fullName: "Bob Johnson",
        role: "student",
        email: "bob@example.com",
        cmsId: "CMS-67890",
        semester: "Fall 2026",
        year: "2026"
      },
      description: "Test active complaint - currently being worked on",
      createdAt: new Date()
    })

    console.log("✅ Created 3 test complaints\n")

    // Now create ComplaintStatus entries
    await ComplaintStatus.create({
      complaintId: resolved1._id,
      status: "Resolved",
      statusHistory: [
        { status: "Assigned", timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) },
        { status: "In Progress", timestamp: new Date(Date.now() - 1.5 * 24 * 60 * 60 * 1000) },
        { status: "Resolved", timestamp: new Date() }
      ]
    })

    await ComplaintStatus.create({
      complaintId: resolved2._id,
      status: "Resolved",
      statusHistory: [
        { status: "Assigned", timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) },
        { status: "Resolved", timestamp: new Date() }
      ]
    })

    await ComplaintStatus.create({
      complaintId: active1._id,
      status: "Assigned",
      statusHistory: [
        { status: "Unassigned", timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000) },
        { status: "Assigned", timestamp: new Date() }
      ]
    })

    console.log("✅ Created ComplaintStatus entries\n")

    // Verify
    const totalComplaints = await Complaint.countDocuments()
    const resolvedCount = await ComplaintStatus.countDocuments({ status: "Resolved" })
    const activeCount = await ComplaintStatus.countDocuments({ 
      status: { $in: ["Assigned", "In Progress", "Unassigned"] } 
    })

    console.log("📊 Summary:")
    console.log("=====================================")
    console.log(`Total Complaints: ${totalComplaints}`)
    console.log(`Resolved Complaints: ${resolvedCount}`)
    console.log(`Active Complaints: ${activeCount}`)
    console.log("")
    console.log("✅ Test data added successfully!")
    console.log("\nYou can now test the landing page metrics.")

    await mongoose.connection.close()
  } catch (error) {
    console.error("❌ Error:", error)
    process.exit(1)
  }
}

addTestComplaints()
