const express = require("express")
const axios = require("axios")
const Complaint = require("../models/Complaint")
const AIAnalysis = require("../models/AIAnalysis")
const ComplaintStatus = require("../models/ComplaintStatus")
const Counter = require("../models/Counter")
const notification = require("../services/notification")
const { getComplaintLocationValidation } = require("../utils/complaintLocationPolicy")

const router = express.Router()
const MAX_DESCRIPTION_LENGTH = 80

// Generate tracking ID with format: SSCS-YYYYMMDD-HHMMSS
function generateTrackingId() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const day = String(now.getDate()).padStart(2, "0")
  const hours = String(now.getHours()).padStart(2, "0")
  const minutes = String(now.getMinutes()).padStart(2, "0")
  const seconds = String(now.getSeconds()).padStart(2, "0")

  return `SSCS-${year}${month}${day}-${hours}${minutes}${seconds}`
}

// Generate sequential complaint number (format: CM-01, CM-02, etc.)
async function generateComplaintNumber() {
  try {
    const counter = await Counter.findByIdAndUpdate(
      "complaintNumber",
      { $inc: { sequence: 1 } },
      { new: true, upsert: true }
    )
    const complaintNo = `CM-${String(counter.sequence).padStart(2, "0")}`
    return complaintNo
  } catch (error) {
    console.error("Error generating complaint number:", error)
    // Fallback to timestamp-based ID if counter fails
    return `CM-${Date.now()}`
  }
}

// Validate name
const validateName = (name) => {
  const fakeNames = [
    "abc", "xyz", "test", "asdf", "qwerty", "aaaa", "bbbb", "cccc",
    "admin", "user", "guest", "demo", "sample", "example",
  ]

  const nameLower = name.toLowerCase().trim()

  if (fakeNames.includes(nameLower)) {
    return false
  }

  const words = name.trim().split(/\s+/)
  if (words.length < 2) {
    return false
  }

  for (const word of words) {
    if (word.length < 2 || !/^[a-zA-Z]+$/.test(word)) {
      return false
    }
  }

  if (words.every((word) => /^(.)\1+$/.test(word))) {
    return false
  }

  return true
}

// Call Python AI prediction service (Flask server)
async function predictComplaint(description) {
  try {
    console.log("🤖 Calling AI prediction service...")
    console.log("Description:", description)
    
    const response = await axios.post('http://localhost:8000/predict', 
      { description },
      { timeout: 10000 }
    )
    
    console.log("✅ AI Prediction successful:", response.data)
    return response.data
  } catch (error) {
    console.error("❌ AI prediction failed:", error.message)
    
    // If Flask server is not running, return fallback
    if (error.code === 'ECONNREFUSED') {
      console.warn("⚠️  Flask server not running, using fallback prediction")
      return {
        ComplaintType: "General Inquiry",
        Department: "Administration",
        AssignedRole: "Administrative Officer",
        Urgency: "Medium",
        is_unknown: true
      }
    }
    
    throw new Error(`AI prediction failed: ${error.message}`)
  }
}

// Submit complaint endpoint
router.post("/submit", async (req, res) => {
  console.log("📥 Received complaint submission request")
  console.log("Request body:", req.body)
  
  try {
    const { fullName, role, email, cmsId, semester, year, department, designation, description } = req.body

    console.log("Validating required fields...")
    // Validate required fields
    if (!fullName || !role || !email || !description) {
      console.error("❌ Missing required fields")
      return res.status(400).json({ error: "Required fields: fullName, role, email, description" })
    }

    if (String(description).length > MAX_DESCRIPTION_LENGTH) {
      return res.status(400).json({
        error: `Description too long (max ${MAX_DESCRIPTION_LENGTH} characters)`,
      })
    }

    const locationValidation = getComplaintLocationValidation(description)
    if (locationValidation.message) {
      return res.status(400).json({
        error: locationValidation.message,
        complaintType: locationValidation.complaintType || "Unassigned",
        locationPolicy: locationValidation.locationPolicy,
      })
    }

    // Validate name
    if (!validateName(fullName)) {
      return res.status(400).json({
        error: "Invalid name. Please provide your real full name (at least 2 words, alphabetic characters only)",
      })
    }

    // Validate email domain
    if (!email.endsWith("@iba-suk.edu.pk")) {
      return res.status(400).json({
        error: "Please use your university email address (@iba-suk.edu.pk)",
      })
    }

    // Validate role-specific fields
    if (role === "student") {
      if (!cmsId || !semester || !year) {
        return res.status(400).json({ error: "Student role requires cmsId, semester, and year" })
      }
    } else if (role === "staff") {
      if (!department || !designation) {
        return res.status(400).json({ error: "Staff role requires department and designation" })
      }
    }

    // Generate tracking ID and timestamp
    const trackingId = generateTrackingId()
    const complaintNo = await generateComplaintNumber()
    const submittedAt = new Date()

    // Set deadline to end of next day (11:59:59 PM)
    const deadline = new Date(submittedAt)
    deadline.setDate(deadline.getDate() + 1) // Next day
    deadline.setHours(23, 59, 59, 999) // Set to 11:59:59 PM

    // Create complaint document
    const complaintData = {
      complaintNo,
      trackingId,
      complainant: {
        fullName,
        role,
        email,
      },
      description,
      deadline,
      createdAt: submittedAt,
    }

    // Add role-specific fields
    if (role === "student") {
      complaintData.complainant.cmsId = cmsId
      complaintData.complainant.semester = semester
      complaintData.complainant.year = year
    } else if (role === "staff") {
      complaintData.complainant.department = department
      complaintData.complainant.designation = designation
    }

    // Save complaint to database
    console.log("💾 Saving complaint to database...")
    const complaint = new Complaint(complaintData)
    await complaint.save()
    console.log("✅ Complaint saved with ID:", complaint._id)

    // Call AI prediction service
    let aiPrediction
    console.log("🤖 Calling AI prediction service...")
    try {
      aiPrediction = await predictComplaint(description)
      console.log("✅ AI Prediction received:", aiPrediction)

      // Save AI analysis
      console.log("💾 Saving AI analysis...")
      console.log("AI Analysis data:", {
        complaintId: complaint._id,
        department: aiPrediction.Department,
        complaintType: aiPrediction.ComplaintType,
        assignedRole: aiPrediction.AssignedRole,
        urgency: aiPrediction.Urgency,
      })
      
      const aiAnalysis = new AIAnalysis({
        complaintId: complaint._id,
        department: aiPrediction.Department,
        complaintType: aiPrediction.ComplaintType,
        assignedRole: aiPrediction.AssignedRole,
        urgency: aiPrediction.Urgency,
        confidence: aiPrediction.confidence || 0.8,
        processingTime: Date.now() - submittedAt.getTime(),
      })
      
      try {
        await aiAnalysis.save()
        console.log("✅ AI Analysis saved with ID:", aiAnalysis._id)
        
        // Calculate deadline based on urgency (end of next day at 11:59:59 PM)
        const deadline = new Date()
        deadline.setDate(deadline.getDate() + 1)
        deadline.setHours(23, 59, 59, 999)
        
        // Update complaint with AI predictions for easier querying
        complaint.departmentName = aiPrediction.Department
        complaint.categoryName = aiPrediction.ComplaintType
        complaint.assignedRoleName = aiPrediction.AssignedRole
        complaint.deadline = deadline
        complaint.classification = {
          urgency: aiPrediction.Urgency.toLowerCase(),
          confidence: aiPrediction.confidence || 0.8,
          isManuallyAssigned: false
        }
        await complaint.save()
        console.log("✅ Complaint updated with AI predictions and deadline")
      } catch (saveError) {
        console.error("❌ Error saving AI Analysis:", saveError)
        throw saveError
      }

      // Create complaint status
      console.log("💾 Creating complaint status...")
      const complaintStatus = new ComplaintStatus({
        complaintId: complaint._id,
        status: "Assigned",
        assignedTo: aiPrediction.AssignedRole,
        statusHistory: [
          {
            status: "Assigned",
            remarks: `Automatically assigned by AI to ${aiPrediction.AssignedRole}`,
            timestamp: new Date(),
          },
        ],
      })
      await complaintStatus.save()
      console.log("✅ Complaint status saved")

      // Send confirmation email
      try {
        console.log("📧 Attempting to send confirmation email...")
        const emailSent = await notification.sendComplaintConfirmation(
          complaint,
          { name: aiPrediction.Department },
          { name: aiPrediction.AssignedRole }
        )
        if (emailSent) {
          complaint.isEmailSent = true
          await complaint.save()
          console.log("✅ Email sent and complaint updated")
        }
      } catch (emailError) {
        console.error("❌ Email sending error:", emailError)
        // Don't fail the request if email fails
      }
    } catch (aiError) {
      console.error("❌ AI Prediction Error:", aiError)

      // Create fallback status
      console.log("⚠️ Creating fallback status...")
      const complaintStatus = new ComplaintStatus({
        complaintId: complaint._id,
        status: "Assigned",
        remarks: "Pending manual assignment",
        statusHistory: [
          {
            status: "Assigned",
            remarks: "AI prediction failed - awaiting manual assignment",
            timestamp: new Date(),
          },
        ],
      })
      await complaintStatus.save()
      console.log("✅ Fallback status saved")
    }

    // Return response
    console.log("📤 Sending response to client...")
    console.log("AI Prediction object:", aiPrediction)
    console.log("Department:", aiPrediction?.Department)
    console.log("Urgency:", aiPrediction?.Urgency)
    
    const responseData = {
      success: true,
      message: "Complaint submitted successfully",
      complaintNo,
      trackingId,
      complaintId: complaint._id,
      submittedAt,
      classification: {
        department: aiPrediction?.Department || "Pending Assignment",
        role: aiPrediction?.AssignedRole || "Pending Assignment",
        urgency: aiPrediction?.Urgency?.toLowerCase() || "medium",
        confidence: aiPrediction?.confidence || 0.8,
        category: aiPrediction?.ComplaintType || "General",
      },
      aiPrediction: aiPrediction || null,
    }
    
    console.log("Response data:", JSON.stringify(responseData, null, 2))
    res.status(201).json(responseData)
    console.log("✅ Response sent successfully")
  } catch (error) {
    console.error("❌ Complaint submission error:", error)
    res.status(500).json({
      error: "Failed to submit complaint",
      message: error.message,
    })
  }
})

// Track complaint endpoint
router.get("/track/:trackingId", async (req, res) => {
  try {
    const { trackingId } = req.params

    console.log("🔍 Tracking complaint:", trackingId)

    // Find complaint
    const complaint = await Complaint.findOne({ trackingId })
    if (!complaint) {
      console.log("❌ Complaint not found")
      return res.status(404).json({ error: "Complaint not found" })
    }

    console.log("✅ Complaint found:", complaint._id)

    // Find AI analysis
    const aiAnalysis = await AIAnalysis.findOne({ complaintId: complaint._id })
    console.log("🤖 AI Analysis:", aiAnalysis ? "Found" : "Not found")

    // Find complaint status
    const complaintStatus = await ComplaintStatus.findOne({ complaintId: complaint._id })
    console.log("📊 Complaint Status:", complaintStatus ? "Found" : "Not found")

    // Build response matching frontend expectations
    const response = {
      complaintNo: complaint.complaintNo || `SSCS-${complaint._id.toString().slice(-6)}`,
      trackingId: complaint.trackingId,
      name: complaint.complainant?.fullName || "N/A",
      cmsId: complaint.complainant?.cmsId || "N/A",
      semester: complaint.complainant?.semester || "N/A",
      year: complaint.complainant?.year || "N/A",
      description: complaint.description || "No description provided",
      department: aiAnalysis?.department || complaint.departmentName || "Not assigned",
      category: aiAnalysis?.complaintType || complaint.categoryName || "General Complaint",
      assignedRole: aiAnalysis?.assignedRole || complaint.assignedRoleName || "Not assigned",
      urgency: aiAnalysis?.urgency || complaint.classification?.urgency || "medium",
      status: complaintStatus?.status || "Assigned",
      submittedAt: complaint.createdAt,
      submittedDate: complaint.createdAt,
      remarks: complaintStatus?.remarks || "not yet",
      timeline: complaint.timeline || [],
      attachments: complaint.attachments || []
    }

    console.log("📤 Response:", JSON.stringify(response, null, 2))
    res.json(response)
  } catch (error) {
    console.error("❌ Track complaint error:", error)
    res.status(500).json({
      error: "Failed to track complaint",
      message: error.message,
    })
  }
})

module.exports = router
