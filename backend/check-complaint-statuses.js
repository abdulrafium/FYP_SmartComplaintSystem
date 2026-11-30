const mongoose = require("mongoose")
const path = require("path")

// Load .env from parent directory (FYP folder)
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") })

const Complaint = require("./src/models/Complaint")

const mongoURI =
  process.env.MONGODB_URI ||
  "mongodb+srv://admin:admin%40123@hospital-cluster.vg3n0mz.mongodb.net/onlinecomplaintsystem?retryWrites=true&w=majority&appName=hospital-cluster"

async function checkComplaintStatuses() {
  try {
    await mongoose.connect(mongoURI)
    console.log("✅ Connected to MongoDB\n")

    // Get all complaints
    const allComplaints = await Complaint.find({}, { trackingId: 1, status: 1, _id: 0 })
    console.log("📊 All Complaints in Database:")
    console.log("=====================================")
    console.log(`Total complaints: ${allComplaints.length}\n`)

    if (allComplaints.length === 0) {
      console.log("⚠️  No complaints found in database!")
    } else {
      allComplaints.forEach((c, index) => {
        console.log(`${index + 1}. TrackingID: ${c.trackingId}`)
        console.log(`   Status: "${c.status}"`)
        console.log(`   Status type: ${typeof c.status}`)
        console.log("")
      })

      // Get unique status values
      const uniqueStatuses = [...new Set(allComplaints.map(c => c.status))]
      console.log("📋 Unique Status Values Found:")
      console.log("=====================================")
      uniqueStatuses.forEach(status => {
        const count = allComplaints.filter(c => c.status === status).length
        console.log(`"${status}" → ${count} complaint(s)`)
      })
      console.log("")

      // Check for ComplaintStatus collection
      const ComplaintStatus = mongoose.model('ComplaintStatus', new mongoose.Schema({}, { strict: false }), 'complaintstatuses')
      const statusDocs = await ComplaintStatus.find({})
      
      if (statusDocs.length > 0) {
        console.log("\n📊 ComplaintStatus Collection:")
        console.log("=====================================")
        statusDocs.forEach(doc => {
          console.log(`ComplaintID: ${doc.complaint}`)
          console.log(`Status: "${doc.status}"`)
          console.log("")
        })
      } else {
        console.log("\n⚠️  ComplaintStatus collection is empty")
      }
    }

    await mongoose.connection.close()
    console.log("\n✅ Database connection closed")
  } catch (error) {
    console.error("❌ Error:", error)
    process.exit(1)
  }
}

checkComplaintStatuses()
