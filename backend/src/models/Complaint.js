const mongoose = require("mongoose")

const complaintSchema = new mongoose.Schema(
  {
    complaintNo: {
      type: String,
      trim: true,
    },
    trackingId: {
      type: String,
      required: true,
      unique: true,
    },
    complainant: {
      fullName: {
        type: String,
        required: true,
        trim: true,
      },
      role: {
        type: String,
        required: true,
        enum: ["student", "staff"],
        trim: true,
      },
      email: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
      },
      // Student-specific fields
      cmsId: {
        type: String,
        trim: true,
      },
      semester: {
        type: String,
        trim: true,
      },
      year: {
        type: String,
        trim: true,
      },
      // Faculty/Staff-specific fields
      department: {
        type: String,
        trim: true,
      },
      designation: {
        type: String,
        trim: true,
      },
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    attachments: [
      {
        filename: String, // Cloudinary public_id
        originalName: String, // Original file name
        mimetype: String, // MIME type
        size: Number, // File size in bytes
        url: String, // Cloudinary secure URL
        cloudinaryId: String, // Cloudinary public_id for deletion
        resourceType: String, // 'image' or 'raw' (for PDFs/docs)
      },
    ],
    classification: {
      department: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Department",
      },
      role: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Role",
      },
      urgency: {
        type: String,
        enum: ["low", "medium", "high", "critical"],
        default: "medium",
      },
      confidence: {
        type: Number,
        min: 0,
        max: 1,
      },
      suggestedActions: [String],
      isManuallyAssigned: {
        type: Boolean,
        default: false,
      },
    },
    // Optional string fields for direct storage (for easier querying)
    departmentName: {
      type: String,
      trim: true,
    },
    categoryName: {
      type: String,
      trim: true,
    },
    assignedRoleName: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ["Pending", "Assigned", "In Progress", "Resolved", "Rejected", "Closed"],
      // Status is now stored in ComplaintStatus collection
    },
    deadline: {
      type: Date,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    resolution: {
      description: String,
      resolvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
      resolvedAt: Date,
      satisfactionRating: {
        type: Number,
        min: 1,
        max: 5,
      },
    },
    timeline: [
      {
        action: String,
        description: String,
        performedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        timestamp: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    isEmailSent: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
)

// Auto-increment complaintNo
complaintSchema.pre("save", async function (next) {
  if (this.isNew && !this.complaintNo) {
    try {
      const lastComplaint = await this.constructor.findOne({}, {}, { sort: { createdAt: -1 } })
      const lastNumber = lastComplaint?.complaintNo ? parseInt(lastComplaint.complaintNo.replace("CM-", "")) : 0
      this.complaintNo = `CM-${lastNumber + 1}`
    } catch (error) {
      console.error("Error generating complaintNo:", error)
    }
  }
  next()
})

// Index for faster tracking ID lookups
complaintSchema.index({ trackingId: 1 })
complaintSchema.index({ "complainant.email": 1 })
complaintSchema.index({ status: 1 })
complaintSchema.index({ "classification.department": 1 })

module.exports = mongoose.model("Complaint", complaintSchema)
