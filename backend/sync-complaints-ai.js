const mongoose = require('mongoose');

const MONGODB_URI = "mongodb+srv://admin:admin%40123@hospital-cluster.vg3n0mz.mongodb.net/smartcomplaintsystem";

async function syncComplaintsWithAI() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');
    
    const db = mongoose.connection.db;
    const complaintsCollection = db.collection('complaints');
    const aiAnalysisCollection = db.collection('aianalyses');
    
    // Get all complaints
    const complaints = await complaintsCollection.find({}).toArray();
    console.log(`\n📋 Found ${complaints.length} complaints to process`);
    
    let updated = 0;
    
    for (const complaint of complaints) {
      // Find corresponding AI analysis
      const aiAnalysis = await aiAnalysisCollection.findOne({
        complaintId: complaint._id
      });
      
      if (aiAnalysis) {
        console.log(`\n🔄 Processing complaint: ${complaint.trackingId}`);
        console.log(`   AI Analysis found:`);
        console.log(`   - Department: ${aiAnalysis.department}`);
        console.log(`   - Type: ${aiAnalysis.complaintType}`);
        console.log(`   - Role: ${aiAnalysis.assignedRole}`);
        console.log(`   - Urgency: ${aiAnalysis.urgency}`);
        
        // Update complaint with AI analysis data including urgency
        await complaintsCollection.updateOne(
          { _id: complaint._id },
          {
            $set: {
              departmentName: aiAnalysis.department,
              categoryName: aiAnalysis.complaintType,
              assignedRoleName: aiAnalysis.assignedRole,
              status: complaint.status || 'Assigned',
              'classification.urgency': aiAnalysis.urgency?.toLowerCase() || 'medium'
            }
          }
        );
        
        console.log(`   ✅ Updated successfully`);
        updated++;
      } else {
        console.log(`\n⚠️  No AI analysisy found for: ${complaint.trackingId}`);
      }
    }
    
    console.log(`\n\n✅ Sync complete! Updated ${updated} out of ${complaints.length} complaints`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

syncComplaintsWithAI();
