/**
 * Test script to verify department dashboard API
 * This checks if the AIAnalysis-based filtering is working correctly
 */

require("dotenv").config()
const mongoose = require("mongoose")
const Complaint = require("./src/models/Complaint")
const AIAnalysis = require("./src/models/AIAnalysis")

async function testDepartmentAPI() {
  try {
    // Connect to MongoDB
    console.log("🔌 Connecting to MongoDB...")
    await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/smartcomplaintsystem")
    console.log("✅ Connected to MongoDB\n")

    // Test: Check existing complaints
    console.log("📋 Checking existing complaints...")
    const totalComplaints = await Complaint.countDocuments()
    console.log(`Total complaints in DB: ${totalComplaints}`)

    // Test: Check AI analyses
    console.log("\n🤖 Checking AI analyses...")
    const totalAIAnalyses = await AIAnalysis.countDocuments()
    console.log(`Total AI analyses in DB: ${totalAIAnalyses}`)

    if (totalAIAnalyses > 0) {
      // Get unique departments from AI analyses
      const departments = await AIAnalysis.distinct("department")
      console.log("\n🏢 Departments found in AI analyses:")
      departments.forEach((dept) => console.log(`  - ${dept}`))

      // For each department, show how many complaints are assigned
      console.log("\n📊 Complaints by department:")
      for (const dept of departments) {
        const count = await AIAnalysis.countDocuments({ 
          department: { $regex: new RegExp(`^${dept}$`, 'i') }
        })
        console.log(`  - ${dept}: ${count} complaints`)
      }

      // Test Library department specifically
      console.log("\n🔍 Testing Library department filter...")
      const libraryAI = await AIAnalysis.find({
        department: { $regex: new RegExp(`^Library$`, 'i') }
      }).limit(3)

      if (libraryAI.length > 0) {
        console.log(`Found ${libraryAI.length} Library complaints:`)
        for (const ai of libraryAI) {
          const complaint = await Complaint.findById(ai.complaintId)
          console.log(`  - ${complaint?.trackingId || 'N/A'}: ${ai.complaintType} (${ai.urgency})`)
        }
      } else {
        console.log("No Library complaints found")
      }
    } else {
      console.log("\n⚠️  No AI analyses found in database!")
      console.log("This means complaints are not being analyzed by AI yet.")
      console.log("Submit a new complaint through the frontend to test the full flow.")
    }

    // Check if complaints have department info
    console.log("\n📝 Checking complaint department fields...")
    const complaintsWithDept = await Complaint.countDocuments({ departmentName: { $exists: true, $ne: null } })
    console.log(`Complaints with departmentName field: ${complaintsWithDept}`)

    if (complaintsWithDept > 0) {
      const sampleDepts = await Complaint.distinct("departmentName")
      console.log("Sample department names in complaints:", sampleDepts)
    }

    console.log("\n✅ Test completed!")
  } catch (error) {
    console.error("❌ Test error:", error)
  } finally {
    await mongoose.disconnect()
    console.log("\n🔌 Disconnected from MongoDB")
  }
}

// Run the test
testDepartmentAPI()
