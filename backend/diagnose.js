/**
 * Quick diagnostic script to check complaint and AI analysis data
 * Run this anytime to see the current state of the database
 */

require("dotenv").config()
const mongoose = require("mongoose")

// Import models
const Complaint = require("./src/models/Complaint")
const AIAnalysis = require("./src/models/AIAnalysis")
const ComplaintStatus = require("./src/models/ComplaintStatus")

async function diagnostics() {
  try {
    // Connect to MongoDB
    const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/smartcomplaintsystem"
    console.log("🔌 Connecting to MongoDB...")
    console.log(`   URI: ${MONGODB_URI}\n`)
    
    await mongoose.connect(MONGODB_URI)
    console.log("✅ Connected successfully!\n")

    // 1. Check Complaints
    console.log("=" .repeat(60))
    console.log("📋 COMPLAINTS COLLECTION")
    console.log("=" .repeat(60))
    
    const totalComplaints = await Complaint.countDocuments()
    console.log(`Total complaints: ${totalComplaints}`)
    
    if (totalComplaints > 0) {
      const withDept = await Complaint.countDocuments({ departmentName: { $exists: true, $ne: null } })
      console.log(`Complaints with departmentName: ${withDept}`)
      
      const depts = await Complaint.aggregate([
        { $match: { departmentName: { $exists: true, $ne: null } } },
        { $group: { _id: "$departmentName", count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ])
      
      if (depts.length > 0) {
        console.log("\nComplaints by department (from Complaint collection):")
        depts.forEach(d => console.log(`  ${d._id}: ${d.count}`))
      }
      
      // Show sample complaints
      console.log("\nSample complaints:")
      const samples = await Complaint.find().limit(3).sort({ createdAt: -1 })
      samples.forEach(c => {
        console.log(`  - ${c.trackingId}`)
        console.log(`    Department: ${c.departmentName || 'NOT SET'}`)
        console.log(`    Category: ${c.categoryName || 'NOT SET'}`)
        console.log(`    Description: ${c.description.substring(0, 50)}...`)
        console.log(`    Created: ${c.createdAt}`)
      })
    } else {
      console.log("\n⚠️  No complaints in database!")
      console.log("Submit a complaint through the frontend to test the system.")
    }

    // 2. Check AI Analyses
    console.log("\n" + "=".repeat(60))
    console.log("🤖 AI ANALYSIS COLLECTION")
    console.log("=" .repeat(60))
    
    const totalAI = await AIAnalysis.countDocuments()
    console.log(`Total AI analyses: ${totalAI}`)
    
    if (totalAI > 0) {
      const aiDepts = await AIAnalysis.aggregate([
        { $group: { _id: "$department", count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ])
      
      console.log("\nComplaints by department (from AI Analysis):")
      aiDepts.forEach(d => console.log(`  ${d._id}: ${d.count}`))
      
      // Show sample AI analyses
      console.log("\nSample AI analyses:")
      const aiSamples = await AIAnalysis.find().limit(3).sort({ createdAt: -1 })
      for (const ai of aiSamples) {
        const complaint = await Complaint.findById(ai.complaintId)
        console.log(`  - Complaint: ${complaint?.trackingId || 'Unknown'}`)
        console.log(`    Department: ${ai.department}`)
        console.log(`    Type: ${ai.complaintType}`)
        console.log(`    Urgency: ${ai.urgency}`)
        console.log(`    Assigned to: ${ai.assignedRole}`)
        console.log(`    Confidence: ${(ai.confidence * 100).toFixed(1)}%`)
      }
    } else {
      console.log("\n⚠️  No AI analyses in database!")
      console.log("This means:")
      console.log("  1. Either no complaints have been submitted yet, OR")
      console.log("  2. AI service is not running/responding")
      console.log("\nTo fix:")
      console.log("  - Start AI service: cd ai-service && python app_improved.py")
      console.log("  - Submit a new complaint through the frontend")
    }

    // 3. Check Complaint Status
    console.log("\n" + "=".repeat(60))
    console.log("📊 COMPLAINT STATUS COLLECTION")
    console.log("=" .repeat(60))
    
    const totalStatuses = await ComplaintStatus.countDocuments()
    console.log(`Total status entries: ${totalStatuses}`)
    
    if (totalStatuses > 0) {
      const statusBreakdown = await ComplaintStatus.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ])
      
      console.log("\nComplaints by status:")
      statusBreakdown.forEach(s => console.log(`  ${s._id}: ${s.count}`))
    }

    // 4. Check Data Consistency
    console.log("\n" + "=".repeat(60))
    console.log("🔍 DATA CONSISTENCY CHECK")
    console.log("=" .repeat(60))
    
    if (totalComplaints > 0 && totalAI > 0) {
      const complaintsWithAI = await AIAnalysis.countDocuments()
      const percentage = ((complaintsWithAI / totalComplaints) * 100).toFixed(1)
      
      console.log(`Complaints with AI analysis: ${complaintsWithAI} / ${totalComplaints} (${percentage}%)`)
      
      if (complaintsWithAI < totalComplaints) {
        console.log("\n⚠️  Some complaints don't have AI analysis!")
        console.log("This might be expected for old complaints submitted before AI integration.")
      } else {
        console.log("\n✅ All complaints have AI analysis!")
      }
      
      // Check if complaint departmentName matches AI analysis
      const sampleCheck = await AIAnalysis.findOne().populate('complaintId')
      if (sampleCheck && sampleCheck.complaintId) {
        const match = sampleCheck.complaintId.departmentName === sampleCheck.department
        console.log(`\nDepartment sync check: ${match ? '✅ SYNCED' : '⚠️  NOT SYNCED'}`)
        console.log(`  Complaint.departmentName: ${sampleCheck.complaintId.departmentName}`)
        console.log(`  AIAnalysis.department: ${sampleCheck.department}`)
      }
    }

    // 5. Department Dashboard Test
    console.log("\n" + "=".repeat(60))
    console.log("🏢 DEPARTMENT DASHBOARD TEST")
    console.log("=" .repeat(60))
    
    const departments = await AIAnalysis.distinct("department")
    
    if (departments.length > 0) {
      console.log("\nAvailable departments with complaints:")
      for (const dept of departments) {
        const count = await AIAnalysis.countDocuments({
          department: { $regex: new RegExp(`^${dept}$`, 'i') }
        })
        console.log(`\n  📁 ${dept}: ${count} complaint(s)`)
        
        // Show what API would return
        const aiAnalyses = await AIAnalysis.find({
          department: { $regex: new RegExp(`^${dept}$`, 'i') }
        }).limit(2)
        
        for (const ai of aiAnalyses) {
          const complaint = await Complaint.findById(ai.complaintId)
          const status = await ComplaintStatus.findOne({ complaintId: ai.complaintId })
          
          console.log(`     - ${complaint.trackingId}`)
          console.log(`       Type: ${ai.complaintType}`)
          console.log(`       Urgency: ${ai.urgency}`)
          console.log(`       Status: ${status?.status || 'Unknown'}`)
        }
      }
      
      console.log("\n\n💡 Login credentials to test:")
      departments.forEach(dept => {
        const credentials = {
          'Library': 'librarian@iba-suk.edu.pk / library123',
          'IT': 'it.manager@iba-suk.edu.pk / itmanager123',
          'Information Technology': 'it.manager@iba-suk.edu.pk / itmanager123',
          'Finance': 'finance.officer@iba-suk.edu.pk / finance123',
          'Transport': 'transport@iba-suk.edu.pk / transport123'
        }
        if (credentials[dept]) {
          console.log(`   ${dept}: ${credentials[dept]}`)
        }
      })
    } else {
      console.log("\n⚠️  No departments found with complaints!")
    }

    console.log("\n" + "=".repeat(60))
    console.log("✅ DIAGNOSTICS COMPLETE")
    console.log("=" .repeat(60))
    
  } catch (error) {
    console.error("\n❌ Error:", error.message)
    if (error.name === 'MongooseServerSelectionError') {
      console.log("\n💡 MongoDB is not accessible!")
      console.log("Make sure:")
      console.log("  1. MongoDB is running")
      console.log("  2. Connection string in .env is correct")
      console.log("  3. Network/firewall allows connection")
    }
  } finally {
    await mongoose.disconnect()
    console.log("\n🔌 Disconnected from MongoDB")
  }
}

// Run diagnostics
diagnostics()
