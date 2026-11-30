const mongoose = require("mongoose")

const complaintStatusSchema = new mongoose.Schema(
  {
    complaintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Complaint",
      required: true,
      unique: true,
    },
    status: {
      type: String,
      required: true,
      enum: ["Unassigned", "Assigned", "In Progress", "Resolved", "Rejected", "Closed", "Escalated"],
      default: "Assigned",
    },
    statusHistory: [
      {
        status: {
          type: String,
          required: true,
        },
        updatedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        remarks: String,
        timestamp: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    lastUpdatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    remarks: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
)

// Index for faster lookups
complaintStatusSchema.index({ complaintId: 1 })
complaintStatusSchema.index({ status: 1 })

module.exports = mongoose.model("ComplaintStatus", complaintStatusSchema)
