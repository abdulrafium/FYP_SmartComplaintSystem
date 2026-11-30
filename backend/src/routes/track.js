const express = require("express");
const router = express.Router();
const Complaint = require("../models/Complaint");
const ComplaintStatus = require("../models/ComplaintStatus");
const AIAnalysis = require("../models/AIAnalysis");

// GET /api/track/:trackingId
// Track complaint (public endpoint)
router.get("/track/:trackingId", async (req, res) => {
  try {
    const { trackingId } = req.params;
    
    console.log("🔍 Tracking request received for ID:", trackingId);

    const complaint = await Complaint.findOne({ trackingId })
      .populate("classification.department", "name")
      .populate("classification.role", "name")
      .populate("assignedTo", "name email")
      .populate("resolution.resolvedBy", "name");

    console.log("📊 Query result:", complaint ? "Found" : "Not found");
    
    if (!complaint) {
      console.log("❌ No complaint found with tracking ID:", trackingId);
      // Let's check what tracking IDs exist
      const allComplaints = await Complaint.find({}).select('trackingId').limit(5);
      console.log("📋 Available tracking IDs:", allComplaints.map(c => c.trackingId));
      
      return res.status(404).json({ 
        success: false,
        message: "Complaint not found" 
      });
    }

    console.log("✅ Complaint found:", complaint.complaintNo || complaint._id);

    // Fetch complaint status and remarks from ComplaintStatus collection
    const complaintStatus = await ComplaintStatus.findOne({ complaintId: complaint._id });
    const currentStatus = complaintStatus?.status || complaint.status || "Assigned";
    const remarks = complaintStatus?.remarks || complaint.resolution?.description || "not yet";

    // Fetch AI analysis for assigned role
    const aiAnalysis = await AIAnalysis.findOne({ complaintId: complaint._id });
    const assignedRole = aiAnalysis?.assignedRole || complaint.assignedRoleName || complaint.classification.role?.name || complaint.assignedTo?.name || "Not assigned";

    console.log("📝 Complaint details:", { status: currentStatus, remarks, assignedRole });

    // Format response to match frontend structure
    const response = {
      complaintNo: complaint.complaintNo || `#${complaint._id.toString().slice(-5)}`,
      trackingId: complaint.trackingId,
      name: complaint.complainant?.fullName || "N/A",
      cmsId: complaint.complainant?.cmsId || "N/A",
      semester: complaint.complainant?.semester || "N/A",
      year: complaint.complainant?.year || "N/A",
      staffDepartment: complaint.complainant?.department || "N/A",
      designation: complaint.complainant?.designation || "N/A",
      description: complaint.description,
      department: aiAnalysis?.department || complaint.departmentName || complaint.classification.department?.name || "Not assigned",
      category: aiAnalysis?.complaintType || complaint.categoryName || "General Complaint",
      assignedRole: aiAnalysis?.assignedRole || complaint.assignedRoleName || assignedRole,
      urgency: aiAnalysis?.urgency || complaint.classification?.urgency || "medium",
      status: currentStatus,
      submittedDate: complaint.createdAt,
      submittedAt: complaint.createdAt,
      remarks: remarks,
      timeline: complaint.timeline || [],
      attachments: complaint.attachments || []
    };

    console.log("📤 Response:", JSON.stringify(response, null, 2));
    res.json(response);
  } catch (error) {
    console.error("❌ Track complaint error:", error);
    res.status(500).json({ 
      success: false,
      message: "Failed to track complaint" 
    });
  }
});



module.exports = router;
