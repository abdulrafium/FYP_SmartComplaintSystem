/**
 * Check database collections
 */

const mongoose = require('mongoose');
require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });

const Complaint = require('./src/models/Complaint');
const AIAnalysis = require('./src/models/AIAnalysis');
const ComplaintStatus = require('./src/models/ComplaintStatus');

async function checkDatabase() {
  try {
    const mongoURI = process.env.MONGODB_URI || "mongodb+srv://admin:admin%40123@hospital-cluster.vg3n0mz.mongodb.net/onlinecomplaintsystem?retryWrites=true&w=majority&appName=hospital-cluster";
    
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(mongoURI);
    console.log('✅ Connected to MongoDB\n');
    
    console.log('📊 Database Statistics:\n');
    
    // Check Complaints
    const complaintCount = await Complaint.countDocuments();
    console.log(`📋 Complaints: ${complaintCount}`);
    if (complaintCount > 0) {
      const latestComplaint = await Complaint.findOne().sort({ createdAt: -1 });
      console.log('   Latest:', latestComplaint.trackingId, '-', latestComplaint.description.substring(0, 50));
    }
    
    // Check AI Analyses
    const aiCount = await AIAnalysis.countDocuments();
    console.log(`🤖 AI Analyses: ${aiCount}`);
    if (aiCount > 0) {
      const latestAI = await AIAnalysis.findOne().sort({ createdAt: -1 }).populate('complaintId');
      console.log('   Latest:', latestAI.department, '-', latestAI.assignedRole);
    }
    
    // Check Complaint Status
    const statusCount = await ComplaintStatus.countDocuments();
    console.log(`📊 Complaint Statuses: ${statusCount}`);
    if (statusCount > 0) {
      const latestStatus = await ComplaintStatus.findOne().sort({ createdAt: -1 });
      console.log('   Latest:', latestStatus.status, '-', latestStatus.remarks);
    }
    
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

checkDatabase();
