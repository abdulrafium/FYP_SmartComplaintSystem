const mongoose = require("mongoose");

const MONGO_URI = "mongodb+srv://admin:admin%40123@hospital-cluster.vg3n0mz.mongodb.net/smartcomplaintsystem?retryWrites=true&w=majority";

async function updateUrgency() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("✅ Connected to MongoDB\n");

    const db = mongoose.connection.db;
    const complaintsCollection = db.collection("complaints");
    const aiAnalysisCollection = db.collection("aianalyses");

    // Get CM-09 complaint
    const complaint = await complaintsCollection.findOne({ complaintNo: "CM-09" });
    
    if (!complaint) {
      console.log("❌ Complaint CM-09 not found");
      return;
    }

    console.log("Found complaint:", complaint.trackingId);
    console.log("Current urgency:", complaint.classification?.urgency);

    // Find AI analysis
    const aiAnalysis = await aiAnalysisCollection.findOne({ complaintId: complaint.trackingId });
    
    if (aiAnalysis) {
      console.log("\nAI Analysis:");
      console.log("  Department:", aiAnalysis.department);
      console.log("  Urgency:", aiAnalysis.urgency);
      console.log("  Type:", aiAnalysis.complaintType);

      // Update complaint with correct urgency from AI
      const result = await complaintsCollection.updateOne(
        { complaintNo: "CM-09" },
        {
          $set: {
            "classification.urgency": aiAnalysis.urgency?.toLowerCase() || "high"
          }
        }
      );

      console.log("\n✅ Updated complaint urgency to:", aiAnalysis.urgency?.toLowerCase());
      console.log("Modified count:", result.modifiedCount);
    } else {
      console.log("\n⚠️  No AI analysis found, setting to high manually");
      
      await complaintsCollection.updateOne(
        { complaintNo: "CM-09" },
        {
          $set: {
            "classification.urgency": "high"
          }
        }
      );
      
      console.log("✅ Set urgency to high");
    }

    await mongoose.connection.close();
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

updateUrgency();
