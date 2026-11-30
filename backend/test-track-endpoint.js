/**
 * Test the track complaint endpoint
 */

const axios = require('axios');

async function testTrackEndpoint() {
  try {
    // Get a sample tracking ID from database first
    const mongoose = require('mongoose');
    require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
    
    const Complaint = require('./src/models/Complaint');
    
    const mongoURI = process.env.MONGODB_URI || "mongodb+srv://admin:admin%40123@hospital-cluster.vg3n0mz.mongodb.net/onlinecomplaintsystem?retryWrites=true&w=majority&appName=hospital-cluster";
    
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(mongoURI);
    console.log('✅ Connected to MongoDB\n');
    
    // Get the latest complaint
    const complaint = await Complaint.findOne().sort({ createdAt: -1 });
    
    if (!complaint) {
      console.log('❌ No complaints found in database');
      await mongoose.disconnect();
      return;
    }
    
    const trackingId = complaint.trackingId;
    console.log('📋 Testing with tracking ID:', trackingId);
    console.log('🔗 Testing endpoint: http://localhost:5000/api/complaint/track/' + trackingId);
    
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB\n');
    
    // Test the API endpoint
    console.log('🧪 Making API request...\n');
    const response = await axios.get(`http://localhost:5000/api/complaint/track/${trackingId}`);
    
    console.log('✅ Response Status:', response.status);
    console.log('\n📦 Response Data:');
    console.log(JSON.stringify(response.data, null, 2));
    
    // Check specific fields
    console.log('\n🔍 Field Check:');
    console.log('  Department:', response.data.department);
    console.log('  Category:', response.data.category);
    console.log('  Assigned Role:', response.data.assignedRole);
    console.log('  Urgency:', response.data.urgency);
    console.log('  Status:', response.data.status);
    console.log('  Remarks:', response.data.remarks);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.response) {
      console.error('Response Status:', error.response.status);
      console.error('Response Data:', error.response.data);
    }
  }
}

testTrackEndpoint();
