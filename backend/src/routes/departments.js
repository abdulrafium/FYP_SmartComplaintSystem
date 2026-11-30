const express = require("express")
const crypto = require("crypto")
const Department = require("../models/Department")
const Role = require("../models/Role")
const User = require("../models/User")
const Admin = require("../models/Admin")
const Complaint = require("../models/Complaint")
const ComplaintStatus = require("../models/ComplaintStatus")
const notification = require("../services/notification")
const auth = require("../middleware/auth")

const router = express.Router()
const UNIVERSITY_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@iba-suk\.edu\.pk$/i

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function generateStrongPassword(length = 8) {
  const upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
  const lower = "abcdefghijklmnopqrstuvwxyz"
  const numbers = "0123456789"
  const all = `${upper}${lower}${numbers}`

  const randomInt = (max) => crypto.randomInt(0, max)
  const required = [
    upper[randomInt(upper.length)],
    lower[randomInt(lower.length)],
    numbers[randomInt(numbers.length)],
  ]

  while (required.length < length) {
    required.push(all[randomInt(all.length)])
  }

  for (let i = required.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1)
    const temp = required[i]
    required[i] = required[j]
    required[j] = temp
  }

  return required.join("")
}

// Get all departments (public for complaint form)
router.get("/", async (req, res) => {
  try {
    const departments = await Department.find({ isActive: true }).select("name code description")

    res.json({ departments })
  } catch (error) {
    console.error("Get departments error:", error)
    res.status(500).json({ error: "Failed to get departments" })
  }
})

// Get roles for a department (protected)
router.get("/:departmentId/roles", auth, async (req, res) => {
  try {
    const { departmentId } = req.params

    const roles = await Role.find({
      department: departmentId,
      isActive: true,
    }).populate("department", "name code")

    res.json({ roles })
  } catch (error) {
    console.error("Get department roles error:", error)
    res.status(500).json({ error: "Failed to get department roles" })
  }
})

// Create department user (role account) - protected, admin only
router.post("/users", auth, async (req, res) => {
  try {
    const { name, email, password, role, department } = req.body

    // Validate input
    if (!name || !email || !password || !role || !department) {
      return res.status(400).json({ 
        error: "All fields are required" 
      })
    }

    const normalizedEmail = String(email).trim().toLowerCase()
    if (!UNIVERSITY_EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        error: "Only @iba-suk.edu.pk email addresses are allowed",
      })
    }

    const normalizedDepartment = String(department).trim()
    if (!normalizedDepartment) {
      return res.status(400).json({
        error: "Department is required",
      })
    }

    // Check whether this email already exists in any account collection.
    const emailRegex = new RegExp(`^${escapeRegex(normalizedEmail)}$`, "i")
    const [existingDepartmentUser, existingRoleUser, existingAdmin] = await Promise.all([
      Department.findOne({ email: emailRegex }).select("_id"),
      User.findOne({ email: emailRegex }).select("_id"),
      Admin.findOne({ email: emailRegex }).select("_id"),
    ])

    if (existingDepartmentUser || existingRoleUser || existingAdmin) {
      return res.status(400).json({ 
        error: "Account already exists with this email" 
      })
    }

    // Create new department user
    const departmentUser = new Department({
      name,
      email: normalizedEmail,
      password,
      role,
      department: normalizedDepartment,
      isActive: true,
    })

    await departmentUser.save()

    res.status(201).json({
      success: true,
      message: "Role account created successfully",
      user: {
        id: departmentUser._id,
        name: departmentUser.name,
        email: departmentUser.email,
        role: departmentUser.role,
        department: departmentUser.department,
        createdAt: departmentUser.createdAt,
      },
    })
  } catch (error) {
    console.error("Create department user error:", error)

    if (error?.code === 11000) {
      return res.status(400).json({ error: "Account already exists with this email" })
    }

    res.status(500).json({ error: "Failed to create role account" })
  }
})

// Get all department user accounts (protected, admin only)
router.get("/users", auth, async (req, res) => {
  try {
    if (req.user?.type !== "admin") {
      return res.status(403).json({ error: "Only admin can access department accounts" })
    }

    const users = await Department.find({
      email: { $exists: true, $ne: null },
      role: { $exists: true, $ne: null },
      department: { $exists: true, $ne: null },
      isActive: true,
    })
      .select("name email role department isActive createdAt")
      .sort({ createdAt: -1 })

    res.json({ success: true, users })
  } catch (error) {
    console.error("Get department users error:", error)
    res.status(500).json({ error: "Failed to load department accounts" })
  }
})

// Update department user password and send email (protected, admin only)
router.put("/users/password", auth, async (req, res) => {
  try {
    if (req.user?.type !== "admin") {
      return res.status(403).json({ error: "Only admin can update account passwords" })
    }

    const { email, password } = req.body

    if (!email) {
      return res.status(400).json({ error: "Email is required" })
    }

    const normalizedEmail = String(email).trim().toLowerCase()
    if (!UNIVERSITY_EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ error: "Only @iba-suk.edu.pk email addresses are allowed" })
    }

    const nextPassword = password || generateStrongPassword(8)
    if (String(nextPassword).length !== 8) {
      return res.status(400).json({ error: "Password must be exactly 8 characters" })
    }

    const account = await Department.findOne({ email: normalizedEmail, isActive: true })
    if (!account) {
      return res.status(404).json({ error: "Account not found" })
    }

    account.password = nextPassword
    await account.save()

    const emailSent = await notification.sendDepartmentPasswordUpdate({
      name: account.name,
      email: account.email,
      role: account.role,
      department: account.department,
      password: nextPassword,
    })

    if (!emailSent) {
      return res.status(500).json({ error: "Password updated, but failed to send email" })
    }

    res.json({
      success: true,
      message: "Password updated and email sent successfully",
    })
  } catch (error) {
    console.error("Update department user password error:", error)
    res.status(500).json({ error: "Failed to update password" })
  }
})

// Delete department user account and related references (protected, admin only)
router.delete("/users/:id", auth, async (req, res) => {
  try {
    if (req.user?.type !== "admin") {
      return res.status(403).json({ error: "Only admin can delete accounts" })
    }

    const { id } = req.params
    if (!id) {
      return res.status(400).json({ error: "Account id is required" })
    }

    const account = await Department.findOne({
      _id: id,
      email: { $exists: true, $ne: null },
      role: { $exists: true, $ne: null },
      department: { $exists: true, $ne: null },
    })

    if (!account) {
      return res.status(404).json({ error: "Department account not found" })
    }

    const [
      unassignedComplaints,
      clearedResolutionRefs,
      removedTimelineRefs,
      removedStatusHistoryRefs,
      clearedLastUpdatedByRefs,
    ] = await Promise.all([
      Complaint.updateMany(
        { assignedTo: account._id },
        { $unset: { assignedTo: "" } },
      ),
      Complaint.updateMany(
        { "resolution.resolvedBy": account._id },
        { $unset: { "resolution.resolvedBy": "" } },
      ),
      Complaint.updateMany(
        { "timeline.performedBy": account._id },
        { $pull: { timeline: { performedBy: account._id } } },
      ),
      ComplaintStatus.updateMany(
        { "statusHistory.updatedBy": account._id },
        { $pull: { statusHistory: { updatedBy: account._id } } },
      ),
      ComplaintStatus.updateMany(
        { lastUpdatedBy: account._id },
        { $unset: { lastUpdatedBy: "" } },
      ),
    ])

    await Department.deleteOne({ _id: account._id })

    res.json({
      success: true,
      message: "Department account and related data deleted successfully",
      deletedAccount: {
        id: account._id,
        name: account.name,
        email: account.email,
      },
      cleanup: {
        complaintsUnassigned: unassignedComplaints.modifiedCount || 0,
        complaintResolutionRefsCleared: clearedResolutionRefs.modifiedCount || 0,
        complaintTimelineRefsRemoved: removedTimelineRefs.modifiedCount || 0,
        complaintStatusHistoryRefsRemoved: removedStatusHistoryRefs.modifiedCount || 0,
        complaintStatusLastUpdatedRefsCleared: clearedLastUpdatedByRefs.modifiedCount || 0,
      },
    })
  } catch (error) {
    console.error("Delete department user error:", error)

    if (error?.name === "CastError") {
      return res.status(400).json({ error: "Invalid account id" })
    }

    res.status(500).json({ error: "Failed to delete department account" })
  }
})

module.exports = router
