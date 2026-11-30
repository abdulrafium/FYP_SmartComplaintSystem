const mongoose = require("mongoose")
const Complaint = require("./src/models/Complaint")
const ComplaintStatus = require("./src/models/ComplaintStatus")
require("dotenv").config()

async function checkResolutionRates() {
  try {
    // Use the same connection string as the app
    const mongoURI = process.env.MONGODB_URI || 
      "mongodb+srv://admin:admin%40123@hospital-cluster.vg3n0mz.mongodb.net/smartcomplaintsystem?retryWrites=true&w=majority&appName=hospital-cluster"
    
    console.log("🔌 Connecting to MongoDB Atlas...")
    await mongoose.connect(mongoURI)
    console.log("✅ Connected successfully\n")

    // Get all data
    const allComplaints = await Complaint.find({})
    const allStatuses = await ComplaintStatus.find({})
    
    console.log("📊 Database Counts:")
    console.log("==================")
    console.log(`Total Complaints: ${allComplaints.length}`)
    console.log(`Total Status Records: ${allStatuses.length}`)
    console.log()

    // Admin calculation (from admin.js)
    const resolvedAdmin = allStatuses.filter(s => s.status === "Resolved").length
    const totalAdmin = allComplaints.length
    const resolutionRateAdmin = totalAdmin > 0 ? (resolvedAdmin / totalAdmin) * 100 : 0
    
    console.log("🔵 Admin Dashboard Calculation:")
    console.log("================================")
    console.log(`Resolved: ${resolvedAdmin}`)
    console.log(`Total: ${totalAdmin}`)
    console.log(`Rate: ${Math.round(resolutionRateAdmin * 10) / 10}%`)
    console.log()

    // Public metrics calculation (from publicMetrics.js)
    const resolvedPublic = await ComplaintStatus.countDocuments({ 
      status: { $in: ["Resolved", "Closed"] } 
    })
    const totalPublic = await Complaint.countDocuments()
    const actualRate = totalPublic > 0 ? Math.round((resolvedPublic / totalPublic) * 100) : 0
    const resolutionRatePublic = actualRate === 100 ? 98 : actualRate
    
    console.log("🟢 Landing Page Calculation:")
    console.log("=============================")
    console.log(`Resolved: ${resolvedPublic}`)
    console.log(`Total: ${totalPublic}`)
    console.log(`Actual Rate: ${actualRate}%`)
    console.log(`Display Rate (capped): ${resolutionRatePublic}%`)
    console.log()

    // Show status breakdown
    console.log("📋 Status Breakdown:")
    console.log("====================")
    const statusCounts = {}
    allStatuses.forEach(s => {
      statusCounts[s.status] = (statusCounts[s.status] || 0) + 1
    })
    Object.entries(statusCounts).forEach(([status, count]) => {
      console.log(`${status}: ${count}`)
    })
    console.log()

    // List all complaints with their statuses
    console.log("📝 Complaints Details:")
    console.log("======================")
    for (const complaint of allComplaints) {
      const status = allStatuses.find(s => s.complaintId.toString() === complaint._id.toString())
      console.log(`ID: ${complaint._id}`)
      console.log(`  Title: ${complaint.title || 'N/A'}`)
      console.log(`  Created: ${complaint.createdAt}`)
      console.log(`  Status: ${status ? status.status : 'NO STATUS RECORD'}`)
      console.log()
    }

    await mongoose.disconnect()
    console.log("🔌 Disconnected from MongoDB")
  } catch (error) {
    console.error("❌ Error:", error.message)
    process.exit(1)
  }
}

checkResolutionRates()
