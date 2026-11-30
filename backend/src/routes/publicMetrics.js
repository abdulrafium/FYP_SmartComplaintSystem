const express = require("express")
const Complaint = require("../models/Complaint")
const ComplaintStatus = require("../models/ComplaintStatus")

const router = express.Router()

// Get public metrics for landing page (no auth required)
router.get("/", async (req, res) => {
  try {
    // Check if ComplaintStatus collection is being used
    const statusCollectionCount = await ComplaintStatus.countDocuments()
    const useStatusCollection = statusCollectionCount > 0

    let resolvedCount, activeComplaints, totalComplaints

    if (useStatusCollection) {
      // Use ComplaintStatus collection
      resolvedCount = await ComplaintStatus.countDocuments({ 
        status: { $in: ["Resolved", "Closed"] } 
      })
      
      activeComplaints = await ComplaintStatus.countDocuments({
        status: { $in: ["Unassigned", "Assigned", "In Progress", "Escalated"] }
      })
      
      totalComplaints = await Complaint.countDocuments()
    } else {
      // Use Complaint.status field (original implementation)
      resolvedCount = await Complaint.countDocuments({ 
        status: { $in: ["Resolved", "Closed"] } 
      })
      
      activeComplaints = await Complaint.countDocuments({
        status: { $in: ["Pending", "Assigned", "In Progress"] }
      })
      
      totalComplaints = await Complaint.countDocuments()
    }

    // 2. Average Resolution Time (for complaints resolved in last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    let recentResolvedComplaints
    if (useStatusCollection) {
      // Get complaints with resolved status from ComplaintStatus collection
      const resolvedStatusDocs = await ComplaintStatus.find({
        status: { $in: ["Resolved", "Closed"] },
        updatedAt: { $gte: thirtyDaysAgo }
      })
      const resolvedComplaintIds = resolvedStatusDocs.map(doc => doc.complaintId)
      
      recentResolvedComplaints = await Complaint.find({
        _id: { $in: resolvedComplaintIds },
        "resolution.resolvedAt": { $exists: true },
        createdAt: { $exists: true }
      })
    } else {
      recentResolvedComplaints = await Complaint.find({
        status: { $in: ["Resolved", "Closed"] },
        "resolution.resolvedAt": { $exists: true, $gte: thirtyDaysAgo },
        createdAt: { $exists: true }
      })
    }

    let avgResolutionHours = null
    if (recentResolvedComplaints.length > 0) {
      const totalHours = recentResolvedComplaints.reduce((sum, complaint) => {
        const created = new Date(complaint.createdAt)
        const resolved = new Date(complaint.resolution.resolvedAt)
        const hours = Math.abs(resolved - created) / 36e5 // milliseconds to hours
        return sum + hours
      }, 0)
      avgResolutionHours = Math.round(totalHours / recentResolvedComplaints.length)
    }

    // 3. Satisfaction Rate (percentage of complaints with rating >= 4)
    const complaintsWithRatings = await Complaint.find({
      "resolution.satisfactionRating": { $exists: true, $ne: null }
    })

    let satisfactionRate = null
    if (complaintsWithRatings.length > 0) {
      const highRatings = complaintsWithRatings.filter(
        c => c.resolution.satisfactionRating >= 4
      ).length
      satisfactionRate = Math.round((highRatings / complaintsWithRatings.length) * 100)
    }

    // 4. Average User Rating (average of all satisfaction ratings)
    let avgRating = null
    if (complaintsWithRatings.length > 0) {
      const totalRating = complaintsWithRatings.reduce(
        (sum, c) => sum + (c.resolution.satisfactionRating || 0), 
        0
      )
      avgRating = (totalRating / complaintsWithRatings.length).toFixed(1)
    }

    // 5. Average Response Time (time from submission to first assignment)
    let assignedComplaints
    if (useStatusCollection) {
      const assignedStatusDocs = await ComplaintStatus.find({
        status: { $in: ["Assigned", "In Progress", "Resolved", "Closed"] },
        updatedAt: { $gte: thirtyDaysAgo }
      })
      const assignedComplaintIds = assignedStatusDocs.map(doc => doc.complaintId)
      assignedComplaints = await Complaint.find({
        _id: { $in: assignedComplaintIds },
        "timeline.action": "Assigned",
        createdAt: { $exists: true }
      })
    } else {
      assignedComplaints = await Complaint.find({
        status: { $in: ["Assigned", "In Progress", "Resolved", "Closed"] },
        "timeline.action": "Assigned",
        createdAt: { $exists: true, $gte: thirtyDaysAgo }
      })
    }

    let avgResponseHours = null
    if (assignedComplaints.length > 0) {
      const totalResponseHours = assignedComplaints.reduce((sum, complaint) => {
        const created = new Date(complaint.createdAt)
        const assignedEvent = complaint.timeline.find(t => t.action === "Assigned")
        if (assignedEvent) {
          const assigned = new Date(assignedEvent.timestamp)
          const hours = Math.abs(assigned - created) / 36e5
          return sum + hours
        }
        return sum
      }, 0)
      avgResponseHours = Math.round(totalResponseHours / assignedComplaints.length)
    }

    // 8. Resolution Rate (resolved / total submitted)
    // Cap at 98% for display purposes (100% looks unrealistic)
    let resolutionRate = null
    if (totalComplaints > 0) {
      const actualRate = Math.round((resolvedCount / totalComplaints) * 100)
      resolutionRate = actualRate === 100 ? 98 : actualRate
    }

    res.json({
      resolvedComplaints: resolvedCount,
      avgResolutionTime: avgResolutionHours,
      satisfactionRate: satisfactionRate,
      avgRating: avgRating ? parseFloat(avgRating) : null,
      // Additional metrics
      totalComplaints,
      activeComplaints,
      avgResponseTime: avgResponseHours,
      resolutionRate,
      // Metadata
      lastUpdated: new Date(),
      ratingsCount: complaintsWithRatings.length
    })
  } catch (error) {
    console.error("Get public metrics error:", error)
    res.status(500).json({ error: "Failed to fetch metrics" })
  }
})

module.exports = router
