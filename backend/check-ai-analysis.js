const mongoose = require("mongoose");

const MONGO_URI = "mongodb+srv://admin:admin%40123@hospital-cluster.vg3n0mz.mongodb.net/smartcomplaintsystem?retryWrites=true&w=majority";

async function checkAIAnalysis() {
  try {
    await mongoose.connect(MONGO_URI);
    
    const AIAnalysis = mongoose.model("AIAnalysis", new mongoose.Schema({}, { strict: false }), "aianalyses");
    
    const analysis = await AIAnalysis.findOne({ complaintId: "SSCS-20251231-231309" });
    
    if (analysis) {
      console.log("AI Analysis for SSCS-20251231-231309:");
      console.log("Department:", analysis.department);
      console.log("Urgency:", analysis.urgency);
      console.log("Complaint Type:", analysis.complaintType);
      console.log("Assigned Role:", analysis.assignedRole);
      console.log("");
    }

    await mongoose.connection.close();
  } catch (error) {
    console.error("Error:", error);
  }
}

checkAIAnalysis();
