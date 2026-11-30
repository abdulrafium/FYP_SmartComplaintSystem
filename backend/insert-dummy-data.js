// Script to insert dummy complaint data directly into MongoDB
// Run this with: node insert-dummy-data.js

const mongoose = require('mongoose');
require('dotenv').config({ path: '../.env' });

const Complaint = require('./src/models/Complaint');

const MONGO_URI = process.env.MONGODB_URI || "mongodb+srv://admin:admin%40123@hospital-cluster.vg3n0mz.mongodb.net/onlinecomplaintsystem?retryWrites=true&w=majority&appName=hospital-cluster";

const dummyComplaint = {
  complaintNo: "#12345",
  trackingId: "SSCS-20250915-222240",
  complainant: {
    fullName: "Ahmad Ali",
    cmsId: "CMS-123456",
    semester: "Fall 2024",
    year: "3rd Year",
    email: "ahmad.ali@example.com"
  },
  description: "Internet is too slow in Library. Please resolve as soon as possible",
  attachments: [],
  classification: {
    department: null,
    role: null,
    urgency: "high",
    confidence: 0.95,
    suggestedActions: ["Check router", "Upgrade bandwidth"],
    isManuallyAssigned: false
  },
  departmentName: "Library",
  categoryName: "Wi-Fi Complaints",
  assignedRoleName: "IT Assistant – AB-IV (Mr. Jawad)",
  status: "in_progress",
  assignedTo: null,
  resolution: {
    description: "",
    resolvedBy: null,
    resolvedAt: null,
    satisfactionRating: null
  },
  timeline: [
    {
      action: "submitted",
      description: "Complaint submitted by Ahmad Ali",
      performedBy: null,
      timestamp: new Date("2024-09-15T22:22:40.000Z")
    },
    {
      action: "classified",
      description: "Complaint classified to Library department",
      performedBy: null,
      timestamp: new Date("2024-09-15T22:23:00.000Z")
    },
    {
      action: "in_progress",
      description: "Assigned to IT Assistant – AB-IV (Mr. Jawad)",
      performedBy: null,
      timestamp: new Date("2024-09-15T22:25:00.000Z")
    }
  ],
  isEmailSent: true,
  createdAt: new Date("2024-09-15T22:22:40.000Z"),
  updatedAt: new Date("2024-09-15T22:25:00.000Z")
};

async function insertDummyData() {
  try {
    console.log('📡 Connecting to MongoDB Atlas...');
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB successfully!\n');

    // Check if tracking ID already exists
    const existing = await Complaint.findOne({ trackingId: "SSCS-20250915-222240" });
    if (existing) {
      console.log('⚠️  Complaint with this tracking ID already exists!');
      console.log('Tracking ID:', existing.trackingId);
      console.log('Complaint No:', existing.complaintNo);
      console.log('\nDeleting existing complaint...');
      await Complaint.deleteOne({ trackingId: "SSCS-20250915-222240" });
      console.log('✅ Deleted existing complaint');
    }

    console.log('💾 Inserting dummy complaint data...');
    const complaint = new Complaint(dummyComplaint);
    await complaint.save();

    console.log('✅ Dummy complaint inserted successfully!\n');
    console.log('Complaint Details:');
    console.log('- Complaint No:', complaint.complaintNo);
    console.log('- Tracking ID:', complaint.trackingId);
    console.log('- Name:', complaint.complainant.fullName);
    console.log('- CMS ID:', complaint.complainant.cmsId);
    console.log('- Status:', complaint.status);
    console.log('- Department:', complaint.departmentName);
    console.log('- Created:', complaint.createdAt);
    console.log('\n📊 Total complaints in database:', await Complaint.countDocuments());

    console.log('\n✨ You can now test tracking with ID: SSCS-20250915-222240');

  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.code === 11000) {
      console.error('\nDuplicate key error - complaint with this tracking ID already exists');
    }
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

insertDummyData();
