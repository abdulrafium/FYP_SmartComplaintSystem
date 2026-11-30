const jwt = require("jsonwebtoken")
const User = require("../models/User")
const Admin = require("../models/Admin")
const Department = require("../models/Department")

const auth = async (req, res, next) => {
  try {
    const token = req.header("Authorization")?.replace("Bearer ", "")

    if (!token) {
      return res.status(401).json({ error: "Access denied. No token provided." })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "your-secret-key")

    // Check if it's an admin token
    if (decoded.type === "admin") {
      const admin = await Admin.findById(decoded.id)
      if (!admin || !admin.isActive) {
        return res.status(401).json({ error: "Invalid token. Admin not found or inactive." })
      }
      req.user = {
        userId: decoded.id,
        type: "admin",
        admin: admin,
      }
    } else if (decoded.type === "department") {
      // Department user token
      const departmentUser = await Department.findById(decoded.id)
      if (!departmentUser || !departmentUser.isActive) {
        return res.status(401).json({ error: "Invalid token. User not found or inactive." })
      }
      req.user = {
        userId: decoded.id,
        type: "department",
        department: departmentUser,
      }
    } else {
      // Regular user token
      const user = await User.findById(decoded.userId).populate("role").populate("department")
      if (!user || !user.isActive) {
        return res.status(401).json({ error: "Invalid token. User not found or inactive." })
      }
      req.user = {
        userId: decoded.userId,
        roleId: decoded.roleId,
        departmentId: decoded.departmentId,
        user: user,
      }
    }

    next()
  } catch (error) {
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({ error: "Invalid token." })
    }
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({ error: "Token expired." })
    }

    console.error("Auth middleware error:", error)
    res.status(500).json({ error: "Authentication failed." })
  }
}

module.exports = auth
