const express = require("express")
const Complaint = require("../models/Complaint")
const ComplaintStatus = require("../models/ComplaintStatus")
const AIAnalysis = require("../models/AIAnalysis")
const User = require("../models/User")
const Department = require("../models/Department")
const Role = require("../models/Role")
const auth = require("../middleware/auth")
const rbac = require("../middleware/rbac")

const router = express.Router()

// Get admin dashboard stats
router.get("/stats", auth, rbac(["manage_users", "view_analytics"]), async (req, res) => {
  try {
    const totalComplaints = await Complaint.countDocuments()
    const pendingComplaints = await Complaint.countDocuments({ status: "pending" })
    const resolvedComplaints = await Complaint.countDocuments({ status: "resolved" })
    const lowConfidenceComplaints = await Complaint.countDocuments({
      "classification.confidence": { $lt: 0.5 },
    })

    // Complaints by department
    const complaintsByDept = await Complaint.aggregate([
      {
        $lookup: {
          from: "departments",
          localField: "classification.department",
          foreignField: "_id",
          as: "dept",
        },
      },
      {
        $group: {
          _id: "$dept.name",
          count: { $sum: 1 },
        },
      },
    ])

    // Complaints by urgency
    const complaintsByUrgency = await Complaint.aggregate([
      {
        $group: {
          _id: "$classification.urgency",
          count: { $sum: 1 },
        },
      },
    ])

    res.json({
      totalComplaints,
      pendingComplaints,
      resolvedComplaints,
      lowConfidenceComplaints,
      complaintsByDept,
      complaintsByUrgency,
    })
  } catch (error) {
    console.error("Get admin stats error:", error)
    res.status(500).json({ error: "Failed to get admin statistics" })
  }
})

// Get all complaints for admin
router.get("/complaints", auth, rbac(["view_complaints"]), async (req, res) => {
  try {
    const { page = 1, limit = 20, status, department, urgency, search } = req.query

    const filter = {}
    if (status) filter.status = status
    if (department) filter["classification.department"] = department
    if (urgency) filter["classification.urgency"] = urgency
    if (search) {
      filter.$or = [
        { trackingId: { $regex: search, $options: "i" } },
        { "complainant.fullName": { $regex: search, $options: "i" } },
        { "complainant.email": { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ]
    }

    const complaints = await Complaint.find(filter)
      .populate("classification.department")
      .populate("classification.role")
      .populate("assignedTo", "name email")
      .populate("resolution.resolvedBy", "name")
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
    console.error("Get admin complaints error:", error)
    res.status(500).json({ error: "Failed to get complaints" })
  }
})

// Manually assign/reassign complaint by admin
router.post("/complaints/:id/reassign", async (req, res) => {
  try {
    const { id } = req.params
    const { complaintType, department, urgency, role } = req.body

    console.log("Reassigning complaint:", id, req.body)

    // Find complaint
    const complaint = await Complaint.findById(id)
    if (!complaint) {
      return res.status(404).json({ error: "Complaint not found" })
    }

    // Update complaint fields
    complaint.departmentName = department
    complaint.categoryName = complaintType
    complaint.assignedRoleName = role
    complaint.classification = complaint.classification || {}
    complaint.classification.urgency = urgency.toLowerCase()

    // Set deadline to end of next day (11:59:59 PM)
    const deadline = new Date()
    deadline.setDate(deadline.getDate() + 1)
    deadline.setHours(23, 59, 59, 999)
    complaint.deadline = deadline

    // Update AI analysis
    let aiAnalysis = await AIAnalysis.findOne({ complaintId: complaint._id })
    if (aiAnalysis) {
      aiAnalysis.department = department
      aiAnalysis.complaintType = complaintType
      aiAnalysis.assignedRole = role
      aiAnalysis.urgency = urgency
      await aiAnalysis.save()
    } else {
      // Create AI analysis if not exists
      aiAnalysis = await AIAnalysis.create({
        complaintId: complaint._id,
        department: department,
        complaintType: complaintType,
        assignedRole: role,
        urgency: urgency,
        confidence: 0.9,
        processedAt: new Date()
      })
    }

    // Update complaint status
    let complaintStatus = await ComplaintStatus.findOne({ complaintId: complaint._id })
    if (complaintStatus) {
      complaintStatus.status = "Assigned"
      complaintStatus.remarks = "Manually reassigned by admin"
      complaintStatus.updatedAt = new Date()
      await complaintStatus.save()
    } else {
      complaintStatus = await ComplaintStatus.create({
        complaintId: complaint._id,
        status: "Assigned",
        remarks: "Manually reassigned by admin",
        createdAt: new Date(),
        updatedAt: new Date()
      })
    }

    await complaint.save()

    console.log("Complaint reassigned successfully:", complaint._id)

    res.json({
      success: true,
      message: "Complaint reassigned successfully",
      complaint: {
        _id: complaint._id,
        departmentName: complaint.departmentName,
        categoryName: complaint.categoryName,
        assignedRoleName: complaint.assignedRoleName,
        urgency: complaint.classification.urgency,
        deadline: complaint.deadline,
        status: "Assigned"
      }
    })
  } catch (error) {
    console.error("Reassignment error:", error)
    res.status(500).json({ error: "Failed to reassign complaint" })
  }
})

// Manually assign complaint
router.patch("/complaints/:id/assign", auth, rbac(["update_complaints"]), async (req, res) => {
  try {
    const { id } = req.params
    const { departmentId, roleId, userId } = req.body

    const complaint = await Complaint.findById(id)
    if (!complaint) {
      return res.status(404).json({ error: "Complaint not found" })
    }

    complaint.classification.department = departmentId
    complaint.classification.role = roleId
    complaint.classification.isManuallyAssigned = true
    complaint.assignedTo = userId

    complaint.timeline.push({
      action: "manually_assigned",
      description: "Complaint manually assigned by admin",
      performedBy: req.user.userId,
      timestamp: new Date(),
    })

    await complaint.save()

    res.json({ success: true, complaint })
  } catch (error) {
    console.error("Manual assignment error:", error)
    res.status(500).json({ error: "Failed to assign complaint" })
  }
})

// Get users for assignment
router.get("/users", auth, rbac(["manage_users"]), async (req, res) => {
  try {
    const { departmentId, roleId } = req.query

    const filter = { isActive: true }
    if (departmentId) filter.department = departmentId
    if (roleId) filter.role = roleId

    const users = await User.find(filter)
      .populate("role", "name")
      .populate("department", "name code")
      .select("name email role department")

    res.json({ users })
  } catch (error) {
    console.error("Get users error:", error)
    res.status(500).json({ error: "Failed to get users" })
  }
})

// Get all complaints with AI analysis for admin dashboard
router.get("/complaints-with-analysis", async (req, res) => {
  try {
    const { page = 1, limit = 50, status, department, urgency } = req.query

    // Build filter for ComplaintStatus
    const statusFilter = {}
    if (status && status !== "All Status") {
      statusFilter.status = status
    }

    // Get complaint statuses with filter
    const complaintStatuses = await ComplaintStatus.find(statusFilter)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)

    const complaintIds = complaintStatuses.map(cs => cs.complaintId)

    // Get AI analysis for these complaints
    const aiAnalyses = await AIAnalysis.find({ complaintId: { $in: complaintIds } })

    // Build filter for AI analysis based on department and urgency
    let filteredAnalyses = aiAnalyses
    if (department && department !== "All Departments") {
      filteredAnalyses = filteredAnalyses.filter(a => a.department === department)
    }
    if (urgency && urgency !== "All Priorities") {
      filteredAnalyses = filteredAnalyses.filter(a => a.urgency === urgency)
    }

    const filteredComplaintIds = filteredAnalyses.map(a => a.complaintId.toString())

    // Get complaints with populated data
    const complaints = await Complaint.find({ 
      _id: { $in: filteredComplaintIds } 
    })
      .populate("classification.department")
      .populate("classification.role")
      .sort({ createdAt: -1 })

    // Combine data
    const complaintsWithAnalysis = complaints.map(complaint => {
      const aiAnalysis = aiAnalyses.find(a => a.complaintId.toString() === complaint._id.toString())
      const complaintStatus = complaintStatuses.find(cs => cs.complaintId.toString() === complaint._id.toString())
      
      return {
        _id: complaint._id,
        complaintNo: complaint.complaintNo,
        trackingId: complaint.trackingId,
        description: complaint.description,
        complainant: complaint.complainant,
        createdAt: complaint.createdAt,
        deadline: complaint.deadline,
        attachments: complaint.attachments,
        departmentName: aiAnalysis?.department || complaint.departmentName,
        categoryName: aiAnalysis?.complaintType || complaint.categoryName,
        assignedRoleName: aiAnalysis?.assignedRole || complaint.assignedRoleName,
        urgency: aiAnalysis?.urgency || complaint.classification?.urgency,
        confidence: aiAnalysis?.confidence,
        status: complaintStatus?.status || "Assigned",
        remarks: complaintStatus?.remarks || "not yet",
        aiAnalysis: aiAnalysis
      }
    })

    const total = await ComplaintStatus.countDocuments(statusFilter)

    res.json({
      complaints: complaintsWithAnalysis,
      pagination: {
        page: Number.parseInt(page),
        limit: Number.parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error("Get complaints with analysis error:", error)
    res.status(500).json({ error: "Failed to get complaints with analysis" })
  }
})

// Get unassigned complaints
router.get("/unassigned-complaints", async (req, res) => {
  try {
    const { page = 1, limit = 50, urgency, department } = req.query

    // Find AI analyses where department or assignedRole is "Unassigned"
    const filter = {
      $or: [
        { department: "Unassigned" },
        { assignedRole: "Unassigned" }
      ]
    }

    if (urgency && urgency !== "All Priorities" && urgency !== "Unassigned") {
      filter.urgency = urgency
    }
    if (department && department !== "All Departments") {
      filter.department = department
    }

    const aiAnalyses = await AIAnalysis.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)

    const complaintIds = aiAnalyses.map(a => a.complaintId)

    // Get complaints
    const complaints = await Complaint.find({ _id: { $in: complaintIds } })
      .sort({ createdAt: -1 })

    // Get complaint statuses
    const complaintStatuses = await ComplaintStatus.find({ complaintId: { $in: complaintIds } })

    // Combine data
    const unassignedComplaints = complaints.map(complaint => {
      const aiAnalysis = aiAnalyses.find(a => a.complaintId.toString() === complaint._id.toString())
      const complaintStatus = complaintStatuses.find(cs => cs.complaintId.toString() === complaint._id.toString())
      
      return {
        _id: complaint._id,
        complaintNo: complaint.complaintNo,
        trackingId: complaint.trackingId,
        description: complaint.description,
        complainant: complaint.complainant,
        createdAt: complaint.createdAt,
        deadline: complaint.deadline,
        attachments: complaint.attachments,
        departmentName: aiAnalysis?.department || "Unassigned",
        categoryName: aiAnalysis?.complaintType || "Unassigned",
        assignedRoleName: aiAnalysis?.assignedRole || "Unassigned",
        urgency: aiAnalysis?.urgency || "Unassigned",
        confidence: aiAnalysis?.confidence,
        status: complaintStatus?.status || "Assigned",
        remarks: complaintStatus?.remarks || "not yet",
        aiAnalysis: aiAnalysis
      }
    })

    const total = await AIAnalysis.countDocuments(filter)

    res.json({
      complaints: unassignedComplaints,
      pagination: {
        page: Number.parseInt(page),
        limit: Number.parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error("Get unassigned complaints error:", error)
    res.status(500).json({ error: "Failed to get unassigned complaints" })
  }
})

// Get admin dashboard statistics
router.get("/dashboard-stats", async (req, res) => {
  try {
    // Get all complaint statuses
    const allStatuses = await ComplaintStatus.find({})
    
    // Count by status
    const assigned = allStatuses.filter(s => s.status === "Assigned").length
    const inProgress = allStatuses.filter(s => s.status === "In Progress").length
    const resolved = allStatuses.filter(s => s.status === "Resolved").length
    
    // Calculate overdue complaints (deadline passed and not resolved)
    const allComplaints = await Complaint.find({})
    const now = new Date()
    let overdue = 0
    
    for (const complaint of allComplaints) {
      const status = allStatuses.find(s => s.complaintId.toString() === complaint._id.toString())
      if (complaint.deadline && complaint.deadline < now && status && status.status !== "Resolved") {
        overdue++
      }
    }

    // Get complaints by department from AIAnalysis
    const aiAnalyses = await AIAnalysis.find({})
    const departmentCounts = {}
    
    aiAnalyses.forEach(analysis => {
      const dept = analysis.department
      if (!departmentCounts[dept]) {
        departmentCounts[dept] = 0
      }
      departmentCounts[dept]++
    })

    // Calculate average resolution time
    const resolvedComplaints = await Complaint.find({})
    const resolvedStatuses = allStatuses.filter(s => s.status === "Resolved")
    
    let totalResolutionTime = 0
    let resolvedCount = 0
    
    for (const complaint of resolvedComplaints) {
      const status = resolvedStatuses.find(s => s.complaintId.toString() === complaint._id.toString())
      if (status) {
        const resolutionTime = new Date(status.updatedAt) - new Date(complaint.createdAt)
        totalResolutionTime += resolutionTime
        resolvedCount++
      }
    }
    
    const avgResolutionTime = resolvedCount > 0 ? totalResolutionTime / resolvedCount / (1000 * 60 * 60) : 0 // in hours

    // Calculate resolution rate (cap at 98% for display purposes - 100% looks unrealistic)
    const totalComplaints = allComplaints.length
    let resolutionRate = 0
    if (totalComplaints > 0) {
      const actualRate = Math.round((resolved / totalComplaints) * 100)
      resolutionRate = actualRate === 100 ? 98 : actualRate
    }

    res.json({
      assigned,
      inProgress,
      resolved,
      overdue,
      totalComplaints,
      departmentCounts,
      avgResolutionTime: Math.round(avgResolutionTime * 10) / 10, // Round to 1 decimal
      resolutionRate: Math.round(resolutionRate * 10) / 10 // Round to 1 decimal
    })
  } catch (error) {
    console.error("Get dashboard stats error:", error)
    res.status(500).json({ error: "Failed to get dashboard statistics" })
  }
})

module.exports = router
