const express = require("express")
const Complaint = require("../models/Complaint")
const ComplaintStatus = require("../models/ComplaintStatus")
const AIAnalysis = require("../models/AIAnalysis")
const Department = require("../models/Department")
const Role = require("../models/Role")
const User = require("../models/User")
const generateTrackingId = require("../utils/generateTrackingId")
const ragClient = require("../services/ragClient")
const notification = require("../services/notification")
const auth = require("../middleware/auth")
const { upload } = require("../config/cloudinary")
const { getComplaintLocationValidation } = require("../utils/complaintLocationPolicy")

const router = express.Router()
const MAX_DESCRIPTION_LENGTH = 80

// Fake name validation
const validateName = (name) => {
  const fakeNames = [
    "abc",
    "xyz",
    "test",
    "asdf",
    "qwerty",
    "aaaa",
    "bbbb",
    "cccc",
    "admin",
    "user",
    "guest",
    "demo",
    "sample",
    "example",
  ]

  const nameLower = name.toLowerCase().trim()

  // Check against blacklist
  if (fakeNames.includes(nameLower)) {
    return false
  }

  // Must have at least 2 words
  const words = name.trim().split(/\s+/)
  if (words.length < 2) {
    return false
  }

  // Each word must be at least 2 characters and alphabetic
  for (const word of words) {
    if (word.length < 2 || !/^[a-zA-Z]+$/.test(word)) {
      return false
    }
  }

  // Check for patterns like "aaa bbb" or "111 222"
  if (words.every((word) => /^(.)\1+$/.test(word))) {
    return false
  }

  return true
}

// Check daily complaint limit endpoint
router.get("/check-limit", async (req, res) => {
  try {
    const { email, cmsId } = req.query

    // Validate required parameters
    if (!email || !cmsId) {
      return res.status(400).json({ 
        error: "Email and CMS ID are required",
        limitReached: false 
      })
    }

    // Get start and end of today
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    // Count complaints submitted today by this user
    const count = await Complaint.countDocuments({
      "complainant.email": email,
      "complainant.cmsId": cmsId,
      createdAt: {
        $gte: today,
        $lt: tomorrow
      }
    })

    // Daily limit is 2 complaints per person
    const DAILY_LIMIT = 2
    const limitReached = count >= DAILY_LIMIT

    return res.json({
      limitReached,
      count,
      limit: DAILY_LIMIT,
      todayDate: today.toISOString().split('T')[0]
    })
  } catch (error) {
    console.error("Error checking complaint limit:", error)
    return res.status(500).json({ 
      error: "Error checking complaint limit",
      limitReached: false // Fail open - allow submission if check fails
    })
  }
})

// Submit complaint (public endpoint)
router.post("/", upload.single("attachment"), async (req, res) => {
  try {
    const { fullName, cmsId, semester, year, email, description } = req.body

    // Validate required fields
    if (!fullName || !cmsId || !semester || !year || !email || !description) {
      return res.status(400).json({ error: "All fields are required" })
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

    // Generate tracking ID
    const trackingId = generateTrackingId()

    // Process single attachment from Cloudinary
    const attachments = req.file
      ? [{
          filename: req.file.filename,
          originalName: req.file.originalname,
          mimetype: req.file.mimetype,
          size: req.file.size,
          url: req.file.path, // Cloudinary secure_url
          cloudinaryId: req.file.filename, // Cloudinary public_id for deletion
          resourceType: 'image',
        }]
      : []

    // Get AI classification
    let classification
    try {
      classification = await ragClient.classifyComplaint(description)
    } catch (error) {
      console.error("RAG classification error:", error)
      // Fallback classification
      classification = {
        departmentCode: "IT",
        roleName: "General Support",
        urgency: "medium",
        confidence: 0.3,
        suggestedActions: ["Manual review required"],
      }
    }

    // Find department and role
    const department = await Department.findOne({ code: classification.departmentCode })
    const role = department
      ? await Role.findOne({
          name: classification.roleName,
          department: department._id,
        })
      : null

    // Calculate deadline: end of next day (11:59:59 PM)
    const deadline = new Date()
    deadline.setDate(deadline.getDate() + 1)
    deadline.setHours(23, 59, 59, 999)

    // Create complaint (status removed - stored in ComplaintStatus only)
    const complaint = new Complaint({
      trackingId,
      complainant: {
        fullName,
        cmsId,
        semester,
        year,
        email,
      },
      description,
      attachments,
      departmentName: department?.name,
      categoryName: classification.category || "General",
      assignedRoleName: role?.name,
      deadline,
      classification: {
        department: department?._id,
        role: role?._id,
        urgency: classification.urgency,
        confidence: classification.confidence,
        suggestedActions: classification.suggestedActions,
        isManuallyAssigned: classification.confidence < 0.5,
      },
      timeline: [
        {
          action: "complaint_submitted",
          description: "Complaint submitted by user",
          timestamp: new Date(),
        },
      ],
    })

    await complaint.save()

    // Create complaint status entry with initial remarks (only status and remarks)
    const complaintStatus = new ComplaintStatus({
      complaintId: complaint._id,
      status: "Assigned",
      remarks: "not yet",
      statusHistory: [
        {
          status: "Assigned",
          remarks: "not yet",
          timestamp: new Date(),
        },
      ],
    })
    await complaintStatus.save()

    // Send confirmation email
    try {
      await notification.sendComplaintConfirmation(complaint, department, role)
      complaint.isEmailSent = true
      await complaint.save()
    } catch (emailError) {
      console.error("Email sending error:", emailError)
      // Don't fail the request if email fails
    }

    // Notify relevant users via socket
    if (role) {
      const roleUsers = await User.find({ role: role._id, isActive: true })
      roleUsers.forEach((user) => {
        req.io.to(`role-${role._id}`).emit("new_complaint", {
          trackingId,
          urgency: classification.urgency,
          department: department.name,
          role: role.name,
        })
      })
    }

    // Notify admin if low confidence
    if (classification.confidence < 0.5) {
      req.io.to("admin").emit("manual_review_required", {
        trackingId,
        confidence: classification.confidence,
        description: description.substring(0, 100) + "...",
      })
    }

    res.status(201).json({
      success: true,
      trackingId,
      classification: {
        department: department?.name || "To be determined",
        role: role?.name || "Manual review required",
        urgency: classification.urgency,
        confidence: classification.confidence,
      },
      message: "Complaint submitted successfully. You will receive a confirmation email shortly.",
    })
  } catch (error) {
    console.error("Submit complaint error:", error)
    res.status(500).json({ error: "Failed to submit complaint" })
  }
})

// Get tracking ID by CMS ID (for chatbot)
router.get("/tracking-by-cms/:cmsId", async (req, res) => {
  try {
    const { cmsId } = req.params

    // Find all complaints by CMS ID, sorted by most recent first
    const complaints = await Complaint.find({ "complainant.cmsId": cmsId })
      .sort({ createdAt: -1 })
      .select("trackingId description complainant.fullName createdAt")

    if (!complaints || complaints.length === 0) {
      return res.status(404).json({ error: "No complaint found for this CMS ID" })
    }

    // Return array of complaints with details
    res.json({
      count: complaints.length,
      complaints: complaints.map((complaint, index) => ({
        number: index + 1,
        trackingId: complaint.trackingId,
        description: complaint.description,
        submittedAt: complaint.createdAt,
        name: complaint.complainant.fullName,
      })),
    })
  } catch (error) {
    console.error("Error fetching tracking ID:", error)
    res.status(500).json({ error: "Server error" })
  }
})

// Track complaint (public endpoint)
router.get("/track/:trackingId", async (req, res) => {
  try {
    const { trackingId } = req.params

    const complaint = await Complaint.findOne({ trackingId })
      .populate("classification.department")
      .populate("classification.role")
      .populate("assignedTo", "name email")
      .populate("resolution.resolvedBy", "name")

    if (!complaint) {
      return res.status(404).json({ error: "Complaint not found" })
    }

    // Fetch complaint status with remarks
    const complaintStatus = await ComplaintStatus.findOne({ complaintId: complaint._id })

    // Return public information only
    res.json({
      trackingId: complaint.trackingId,
      status: complaintStatus?.status || "Assigned",
      submittedAt: complaint.createdAt,
      department: complaint.classification.department?.name,
      role: complaint.classification.role?.name,
      urgency: complaint.classification.urgency,
      remarks: complaintStatus?.remarks || "not yet",
      timeline: complaint.timeline.map((entry) => ({
        action: entry.action,
        description: entry.description,
        timestamp: entry.timestamp,
      })),
      resolution: complaint.resolution.description
        ? {
            description: complaint.resolution.description,
            resolvedAt: complaint.resolution.resolvedAt,
          }
        : null,
    })
  } catch (error) {
    console.error("Track complaint error:", error)
    res.status(500).json({ error: "Failed to track complaint" })
  }
})

// Get complaints for role user (protected)
router.get("/my-complaints", auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, urgency } = req.query

    const filter = {
      $or: [{ "classification.role": req.user.roleId }, { assignedTo: req.user.userId }],
    }

    if (status) filter.status = status
    if (urgency) filter["classification.urgency"] = urgency

    const complaints = await Complaint.find(filter)
      .populate("classification.department")
      .populate("classification.role")
      .populate("assignedTo", "name email")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)

    const total = await Complaint.countDocuments(filter)

    res.json({
      complaints,
      pagination: {
        page: Number.parseInt(page),
        limit: Number.parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error("Get my complaints error:", error)
    res.status(500).json({ error: "Failed to get complaints" })
  }
})

// Update complaint status by trackingId (for department dashboard)
router.put("/tracking/:trackingId/status", auth, async (req, res) => {
  try {
    const { trackingId } = req.params
    const { status, remarks } = req.body // Accept remarks from request body

    console.log("Update status request:", { trackingId, status, remarks, userType: req.user.type })

    const complaint = await Complaint.findOne({ trackingId })
    if (!complaint) {
      return res.status(404).json({ error: "Complaint not found" })
    }

    // Add timeline entry to complaint
    complaint.timeline.push({
      action: `status_changed_to_${status.toLowerCase().replace(/\s+/g, '_')}`,
      description: `Status changed to ${status}`,
      timestamp: new Date(),
    })

    await complaint.save()

    // Update ComplaintStatus collection (status stored here only)
    const complaintStatus = await ComplaintStatus.findOne({ complaintId: complaint._id })
    const updatedRemarks = remarks || complaintStatus?.remarks || "not yet"
    
    if (complaintStatus) {
      complaintStatus.status = status
      complaintStatus.remarks = updatedRemarks // Update remarks
      complaintStatus.statusHistory.push({
        status,
        remarks: updatedRemarks,
        timestamp: new Date(),
      })
      await complaintStatus.save()
    } else {
      // Create if doesn't exist
      await ComplaintStatus.create({
        complaintId: complaint._id,
        status,
        remarks: updatedRemarks,
        statusHistory: [{ status, remarks: updatedRemarks, timestamp: new Date() }],
      })
    }

    console.log("Complaint status updated successfully:", { trackingId, newStatus: status })

    // Send email notification for Resolved or Rejected status
    if (status === "Resolved" || status === "Rejected") {
      try {
        const notification = require("../services/notification")
        await notification.sendStatusUpdateWithRemarks(complaint, status, remarks)
        console.log(`Email notification sent for ${status} status`)
      } catch (emailError) {
        console.error("Email notification error:", emailError)
        // Don't fail the request if email fails
      }
    }

    res.json({ 
      success: true, 
      complaint: {
        id: complaint.complaintNo || complaint.trackingId,
        trackingId: complaint.trackingId,
        status: status
      }
    })
  } catch (error) {
    console.error("Update complaint status error:", error)
    res.status(500).json({ error: "Failed to update complaint status" })
  }
})

// Update complaint status (protected)
router.patch("/:id/status", auth, async (req, res) => {
  try {
    const { id } = req.params
    const { status, resolution } = req.body

    const complaint = await Complaint.findById(id)
    if (!complaint) {
      return res.status(404).json({ error: "Complaint not found" })
    }

    // Check if user has permission to update this complaint
    if (
      complaint.classification.role.toString() !== req.user.roleId &&
      complaint.assignedTo?.toString() !== req.user.userId
    ) {
      return res.status(403).json({ error: "Not authorized to update this complaint" })
    }

    complaint.status = status

    if (status === "resolved" && resolution) {
      complaint.resolution = {
        description: resolution,
        resolvedBy: req.user.userId,
        resolvedAt: new Date(),
      }
    }

    complaint.timeline.push({
      action: `status_changed_to_${status}`,
      description: `Status changed to ${status}`,
      performedBy: req.user.userId,
      timestamp: new Date(),
    })

    await complaint.save()

    // Send notification email to complainant
    try {
      await notification.sendStatusUpdate(complaint, status)
    } catch (emailError) {
      console.error("Status update email error:", emailError)
    }

    res.json({ success: true, complaint })
  } catch (error) {
    console.error("Update complaint status error:", error)
    res.status(500).json({ error: "Failed to update complaint status" })
  }
})

// Get complaints by department (for department dashboard)
router.get("/by-department/:department", auth, async (req, res) => {
  try {
    const { department } = req.params

    console.log("Searching for department:", department)

    // Escape special regex characters in department name
    const escapedDept = department.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

    // Find all AI analyses for this department (case-insensitive)
    const aiAnalyses = await AIAnalysis.find({ 
      department: { $regex: new RegExp(`^${escapedDept}$`, 'i') }
    }).sort({ createdAt: -1 })

    console.log("Found AI analyses for department:", aiAnalyses.length)

    if (aiAnalyses.length === 0) {
      // Check if there are any AI analyses at all for debugging
      const sampleAI = await AIAnalysis.find({}).limit(5)
      console.log("Sample AI analyses in DB:", sampleAI.map(ai => ({
        department: ai.department,
        complaintId: ai.complaintId,
        complaintType: ai.complaintType
      })))
      
      return res.json({
        success: true,
        count: 0,
        complaints: [],
      })
    }

    // Get complaint IDs from AI analyses
    const complaintIds = aiAnalyses.map(ai => ai.complaintId)

    // Fetch all complaints matching these IDs
    const complaints = await Complaint.find({
      _id: { $in: complaintIds }
    }).sort({ createdAt: -1 })

    console.log("Found complaints:", complaints.length)

    // Fetch status for each complaint and combine with AI analysis data
    const complaintsWithStatus = await Promise.all(
      complaints.map(async (complaint) => {
        const complaintStatus = await ComplaintStatus.findOne({ complaintId: complaint._id })
        const aiAnalysis = aiAnalyses.find(ai => ai.complaintId.toString() === complaint._id.toString())
        
        // Map urgency to priority
        let priority = "Medium"
        if (aiAnalysis?.urgency) {
          const urgencyLower = aiAnalysis.urgency.toLowerCase()
          if (urgencyLower === "critical" || urgencyLower === "high") {
            priority = "High"
          } else if (urgencyLower === "low") {
            priority = "Low"
          }
        }

        return {
          id: complaint.complaintNo || complaint.trackingId,
          trackingId: complaint.trackingId,
          category: aiAnalysis?.complaintType || "General",
          type: aiAnalysis?.complaintType || "General",
          description: complaint.description,
          priority: priority,
          urgency: aiAnalysis?.urgency || "medium",
          status: complaintStatus?.status || "Assigned",
          remarks: complaintStatus?.remarks || "not yet",
          department: aiAnalysis?.department || department,
          assignedTo: aiAnalysis?.assignedRole || "Department Staff",
          assignedRole: aiAnalysis?.assignedRole || "Department Staff",
          submitted: complaint.createdAt,
          submittedAt: complaint.createdAt,
          deadline: complaint.deadline,
          studentName: complaint.complainant?.fullName,
          cmsId: complaint.complainant?.cmsId,
          email: complaint.complainant?.email,
          semester: complaint.complainant?.semester,
          year: complaint.complainant?.year,
        }
      })
    )

    res.json({
      success: true,
      count: complaintsWithStatus.length,
      complaints: complaintsWithStatus,
    })
  } catch (error) {
    console.error("Get department complaints error:", error)
    res.status(500).json({ error: "Failed to get complaints" })
  }
})

// PUT /api/complaints/unassign/:trackingId
// Mark complaint as unassigned (wrong department)
router.put("/unassign/:trackingId", auth, async (req, res) => {
  try {
    const { trackingId } = req.params

    console.log("Unassigning complaint:", trackingId)

    // Find the complaint
    const complaint = await Complaint.findOne({ trackingId })
    if (!complaint) {
      return res.status(404).json({ success: false, message: "Complaint not found" })
    }

    // Update AIAnalysis to mark as unassigned
    const aiAnalysis = await AIAnalysis.findOne({ complaintId: complaint._id })
    if (aiAnalysis) {
      aiAnalysis.department = "Unassigned"
      aiAnalysis.assignedRole = "Unassigned"
      aiAnalysis.complaintType = "Unassigned"
      aiAnalysis.urgency = "Unassigned"
      await aiAnalysis.save()
      console.log("AIAnalysis updated to unassigned")
    }

    // Update complaint status to show it needs reassignment
    const complaintStatus = await ComplaintStatus.findOne({ complaintId: complaint._id })
    if (complaintStatus) {
      complaintStatus.status = "Unassigned"
      complaintStatus.remarks = "This complaint was marked as wrongly assigned and needs to be reassigned to the correct department."
      complaintStatus.statusHistory.push({
        status: "Unassigned",
        remarks: "Marked as wrongly assigned by department - pending reassignment",
        timestamp: new Date()
      })
      await complaintStatus.save()
    }

    res.json({
      success: true,
      message: "Complaint marked as unassigned successfully",
    })
  } catch (error) {
    console.error("Unassign complaint error:", error)
    res.status(500).json({ success: false, error: "Failed to unassign complaint" })
  }
})

module.exports = router
