const axios = require('axios');

async function testPublicMetrics() {
  try {
    console.log('Testing Public Metrics API...\n');
    
    const response = await axios.get('http://localhost:5000/api/public-metrics');
    
    console.log('✅ API Response Status:', response.status);
    console.log('\n📊 Metrics Data:');
    console.log('=====================================');
    console.log('Resolved Complaints:', response.data.resolvedComplaints);
    console.log('Average Resolution Time:', response.data.avgResolutionTime, 'hours');
    console.log('Satisfaction Rate:', response.data.satisfactionRate, '%');
    console.log('Average Rating:', response.data.avgRating, '/ 5.0');
    console.log('Total Complaints:', response.data.totalComplaints);
    console.log('Active Complaints:', response.data.activeComplaints);
    console.log('Average Response Time:', response.data.avgResponseTime, 'hours');
    console.log('Resolution Rate:', response.data.resolutionRate, '%');
    console.log('Ratings Count:', response.data.ratingsCount);
    console.log('Last Updated:', response.data.lastUpdated);
    console.log('=====================================\n');
    
    // Verify data makes sense
    if (response.data.totalComplaints > 0) {
      console.log('✅ Database has complaint data');
    } else {
      console.log('⚠️  No complaints in database - consider adding dummy data');
    }
    
    if (response.data.resolvedComplaints > 0) {
      console.log('✅ System has resolved complaints');
    } else {
      console.log('⚠️  No resolved complaints yet');
    }
    
    console.log('\n✅ Public Metrics API is working correctly!');
    
  } catch (error) {
    console.error('❌ Error testing API:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    } else if (error.request) {
      console.error('No response received - is the backend running on port 5000?');
    }
  }
}

testPublicMetrics();
