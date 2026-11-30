// Test script to verify MongoDB connection and track route
// Run this with: node test-track-api.js

const mongoose = require('mongoose');
require('dotenv').config({ path: '../.env' });

const MONGO_URI = process.env.MONGODB_URI || "mongodb+srv://admin:admin%40123@hospital-cluster.vg3n0mz.mongodb.net/onlinecomplaintsystem?retryWrites=true&w=majority&appName=hospital-cluster";

console.log('🔍 Testing MongoDB Connection and Complaint Tracking...\n');

// Import the Complaint model
const Complaint = require('./src/models/Complaint');

async function testConnection() {
  try {
    console.log('📡 Connecting to MongoDB Atlas...');
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB successfully!\n');

    console.log('🔎 Searching for complaint with tracking ID: SSCS-20250915-222240');
    const complaint = await Complaint.findOne({ trackingId: 'SSCS-20250915-222240' });

    if (complaint) {
      console.log('✅ Complaint found!\n');
      console.log('Complaint Details:');
      console.log('- Complaint No:', complaint.complaintNo || 'N/A');
      console.log('- Tracking ID:', complaint.trackingId);
      console.log('- Name:', complaint.complainant.fullName);
      console.log('- CMS ID:', complaint.complainant.cmsId);
      console.log('- Status:', complaint.status);
      console.log('- Department:', complaint.departmentName || 'N/A');
      console.log('- Urgency:', complaint.classification?.urgency || 'N/A');
      console.log('- Created:', complaint.createdAt);
    } else {
      console.log('❌ Complaint not found!');
      console.log('\n📝 Please insert the dummy data from MONGODB_DUMMY_DATA.json into MongoDB Atlas');
      console.log('   Database: onlinecomplaintsystem');
      console.log('   Collection: complaints');
    }

    console.log('\n📊 Total complaints in database:', await Complaint.countDocuments());

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('\nTroubleshooting:');
    console.error('1. Check your .env file has the correct MONGODB_URI');
    console.error('2. Verify MongoDB Atlas IP whitelist includes your IP');
    console.error('3. Confirm credentials are correct');
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

testConnection();
