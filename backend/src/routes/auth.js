const express = require("express")
const jwt = require("jsonwebtoken")
const User = require("../models/User")
const Admin = require("../models/Admin")
const Department = require("../models/Department")
const auth = require("../middleware/auth")

const router = express.Router()

// Department Login
router.post("/department/login", async (req, res) => {
  try {
    const { email, password, department } = req.body

    // Validate input
    if (!email || !password || !department) {
      return res.status(400).json({ error: "Email, password, and department are required" })
    }

    // Find department user by email
    const departmentUser = await Department.findOne({ 
      email: email.toLowerCase(),
      department: department
    })

    if (!departmentUser) {
      return res.status(401).json({ error: "Invalid credentials" })
    }

    // Check if account is active
    if (!departmentUser.isActive) {
      return res.status(403).json({ error: "Account is deactivated" })
    }

    // Compare password
    const isPasswordValid = await departmentUser.comparePassword(password)

    if (!isPasswordValid) {
      return res.status(401).json({ error: "Invalid credentials" })
    }

    // Update last login
    await departmentUser.updateLastLogin()

    // Generate JWT token
    const token = jwt.sign(
      {
        id: departmentUser._id,
        email: departmentUser.email,
        department: departmentUser.department,
        role: departmentUser.role,
        type: "department",
      },
      process.env.JWT_SECRET || "your-secret-key",
      { expiresIn: "7d" }
    )

    res.json({
      success: true,
      token,
      department: {
        id: departmentUser._id,
        name: departmentUser.name,
        email: departmentUser.email,
        role: departmentUser.role,
        department: departmentUser.department,
        lastLogin: departmentUser.lastLogin,
      },
    })
  } catch (error) {
    console.error("Department login error:", error)
    res.status(500).json({ error: "Server error during login" })
  }
})

// Change Department Password
router.put("/department/change-password", auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body

    // Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: "Current password and new password are required" })
    }

    if (currentPassword.length < 8 || newPassword.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters long" })
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({ error: "Current password and new password cannot be the same" })
    }

    // Find department user
    const departmentUser = await Department.findById(req.user.userId)

    if (!departmentUser) {
      return res.status(404).json({ error: "User not found" })
    }

    // Verify current password
    const isPasswordValid = await departmentUser.comparePassword(currentPassword)

    if (!isPasswordValid) {
      return res.status(401).json({ error: "Current password is incorrect" })
    }

    // Update password
    departmentUser.password = newPassword
    await departmentUser.save()

    res.json({
      success: true,
      message: "Password updated successfully",
    })
  } catch (error) {
    console.error("Change password error:", error)
    res.status(500).json({ error: "Server error during password change" })
  }
})

// Get Department User Info
router.get("/department/me", auth, async (req, res) => {
  try {
    const departmentUser = await Department.findById(req.user.userId).select("-password")

    if (!departmentUser) {
      return res.status(404).json({ error: "User not found" })
    }

    res.json({
      success: true,
      user: {
        id: departmentUser._id,
        name: departmentUser.name,
        email: departmentUser.email,
        role: departmentUser.role,
        department: departmentUser.department,
        lastLogin: departmentUser.lastLogin,
      },
    })
  } catch (error) {
    console.error("Get user info error:", error)
    res.status(500).json({ error: "Server error" })
  }
})

// Admin Login
router.post("/admin/login", async (req, res) => {
  try {
    const { email, password } = req.body

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" })
    }

    // Find admin by email
    const admin = await Admin.findOne({ email: email.toLowerCase() })

    if (!admin) {
      return res.status(401).json({ error: "Invalid email or password" })
    }

    // Check if admin is active
    if (!admin.isActive) {
      return res.status(403).json({ error: "Admin account is deactivated" })
    }

    // Compare password
    const isPasswordValid = await admin.comparePassword(password)

    if (!isPasswordValid) {
      return res.status(401).json({ error: "Invalid email or password" })
    }

    // Update last login
    await admin.updateLastLogin()

    // Generate JWT token
    const token = jwt.sign(
      {
        id: admin._id,
        email: admin.email,
        role: admin.role,
        type: "admin",
      },
      process.env.JWT_SECRET || "your-secret-key",
      { expiresIn: "7d" }
    )

    res.json({
      success: true,
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        lastLogin: admin.lastLogin,
      },
    })
  } catch (error) {
    console.error("Admin login error:", error)
    res.status(500).json({ error: "Server error during login" })
  }
})

// Login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" })
    }

    // Find user and populate role and department
    const user = await User.findOne({ email, isActive: true }).populate("role").populate("department")

    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" })
    }

    // Check password
    const isMatch = await user.comparePassword(password)
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid credentials" })
    }

    // Update last login
    user.lastLogin = new Date()
    await user.save()

    // Generate JWT
    const token = jwt.sign(
      {
        userId: user._id,
        roleId: user.role._id,
        departmentId: user.department._id,
      },
      process.env.JWT_SECRET || "fallback-secret",
      { expiresIn: "24h" },
    )

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        lastLogin: user.lastLogin,
      },
    })
  } catch (error) {
    console.error("Login error:", error)
    res.status(500).json({ error: "Login failed" })
  }
})

// Get current user
router.get("/me", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).populate("role").populate("department")

    if (!user) {
      return res.status(404).json({ error: "User not found" })
    }

    res.json({ user })
  } catch (error) {
    console.error("Get user error:", error)
    res.status(500).json({ error: "Failed to get user data" })
  }
})

// Refresh token
router.post("/refresh", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).populate("role").populate("department")

    if (!user || !user.isActive) {
      return res.status(401).json({ error: "User not found or inactive" })
    }

    const token = jwt.sign(
      {
        userId: user._id,
        roleId: user.role._id,
        departmentId: user.department._id,
      },
      process.env.JWT_SECRET || "fallback-secret",
      { expiresIn: "24h" },
    )

    res.json({ token })
  } catch (error) {
    console.error("Token refresh error:", error)
    res.status(500).json({ error: "Token refresh failed" })
  }
})

module.exports = router
