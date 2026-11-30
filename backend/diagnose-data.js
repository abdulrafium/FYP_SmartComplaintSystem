const mongoose = require("mongoose")
const path = require("path")

// Load .env from parent directory (FYP folder)
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") })

const Complaint = require("./src/models/Complaint")
const ComplaintStatus = require("./src/models/ComplaintStatus")

const mongoURI =
  process.env.MONGODB_URI ||
  "mongodb+srv://admin:admin%40123@hospital-cluster.vg3n0mz.mongodb.net/onlinecomplaintsystem?retryWrites=true&w=majority&appName=hospital-cluster"

async function diagnoseData() {
  try {
    await mongoose.connect(mongoURI)
    console.log("✅ Connected to MongoDB\n")

    // Check Complaints collection
    const complaintCount = await Complaint.countDocuments()
    console.log("📊 Complaints Collection:")
    console.log("=====================================")
    console.log(`Total documents: ${complaintCount}\n`)

    if (complaintCount > 0) {
      const complaints = await Complaint.find({}, { 
        trackingId: 1, 
        status: 1, 
        createdAt: 1,
        _id: 1
      }).limit(10)
      
      console.log("Sample complaints:")
      complaints.forEach((c, i) => {
        console.log(`${i + 1}. ID: ${c._id}`)
        console.log(`   TrackingID: ${c.trackingId}`)
        console.log(`   Status in Complaint: "${c.status}"`)
        console.log(`   Created: ${c.createdAt}`)
        console.log("")
      })

      // Count by status in Complaint collection
      const statuses = await Complaint.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } }
      ])
      console.log("Status breakdown (from Complaint.status):")
      statuses.forEach(s => console.log(`  "${s._id}": ${s.count}`))
      console.log("")
    }

    // Check ComplaintStatus collection
    const statusCount = await ComplaintStatus.countDocuments()
    console.log("\n📊 ComplaintStatus Collection:")
    console.log("=====================================")
    console.log(`Total documents: ${statusCount}\n`)

    if (statusCount > 0) {
      const statuses = await ComplaintStatus.find({}, {
        complaintId: 1,
        status: 1,
        createdAt: 1,
        updatedAt: 1
      }).limit(10).populate('complaintId', 'trackingId')
      
      console.log("Sample status documents:")
      statuses.forEach((s, i) => {
        console.log(`${i + 1}. ComplaintID: ${s.complaintId?._id || s.complaintId}`)
        console.log(`   TrackingID: ${s.complaintId?.trackingId || 'N/A'}`)
        console.log(`   Status: "${s.status}"`)
        console.log(`   Updated: ${s.updatedAt}`)
        console.log("")
      })

      // Count by status in ComplaintStatus collection
      const statusBreakdown = await ComplaintStatus.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } }
      ])
      console.log("Status breakdown (from ComplaintStatus.status):")
      statusBreakdown.forEach(s => console.log(`  "${s._id}": ${s.count}`))
      console.log("")
    }

    // Summary
    console.log("\n📋 SUMMARY:")
    console.log("=====================================")
    console.log(`Using ComplaintStatus collection: ${statusCount > 0 ? 'YES' : 'NO'}`)
    
    if (statusCount > 0) {
      const resolved = await ComplaintStatus.countDocuments({
        status: { $in: ["Resolved", "Closed"] }
      })
      const active = await ComplaintStatus.countDocuments({
        status: { $in: ["Unassigned", "Assigned", "In Progress", "Escalated"] }
      })
      console.log(`Resolved complaints: ${resolved}`)
      console.log(`Active complaints: ${active}`)
    } else if (complaintCount > 0) {
      const resolved = await Complaint.countDocuments({
        status: { $in: ["Resolved", "Closed"] }
      })
      const active = await Complaint.countDocuments({
        status: { $in: ["Pending", "Assigned", "In Progress"] }
      })
      console.log(`Resolved complaints: ${resolved}`)
      console.log(`Active complaints: ${active}`)
    }

    await mongoose.connection.close()
    console.log("\n✅ Database connection closed")
  } catch (error) {
    console.error("❌ Error:", error)
    process.exit(1)
  }
}

diagnoseData()
