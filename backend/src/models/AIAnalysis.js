const mongoose = require("mongoose")

const aiAnalysisSchema = new mongoose.Schema(
  {
    complaintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Complaint",
      required: true,
      unique: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
    },
    complaintType: {
      type: String,
      required: true,
      trim: true,
    },
    assignedRole: {
      type: String,
      required: true,
      trim: true,
    },
    urgency: {
      type: String,
      required: true,
      trim: true,
      // No enum restriction - accept any urgency value from AI
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
    },
    processingTime: {
      type: Number, // in milliseconds
    },
  },
  {
    timestamps: true,
  }
)

// Index for faster lookups
aiAnalysisSchema.index({ complaintId: 1 })

module.exports = mongoose.model("AIAnalysis", aiAnalysisSchema)
