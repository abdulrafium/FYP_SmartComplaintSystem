const mongoose = require("mongoose");

const MONGO_URI = "mongodb+srv://admin:admin%40123@hospital-cluster.vg3n0mz.mongodb.net/smartcomplaintsystem?retryWrites=true&w=majority";

async function checkUrgency() {
  try {
    await mongoose.connect(MONGO_URI);
    
    const Complaint = mongoose.model("Complaint", new mongoose.Schema({}, { strict: false }));
    
    const complaint = await Complaint.findOne({ complaintNo: "CM-09" });
    
    if (complaint) {
      console.log("CM-09 Details:");
      console.log("Complaint No:", complaint.complaintNo);
      console.log("Tracking ID:", complaint.trackingId);
      console.log("Classification.urgency:", complaint.classification?.urgency);
      console.log("Full classification object:", JSON.stringify(complaint.classification, null, 2));
    }

    await mongoose.connection.close();
  } catch (error) {
    console.error("Error:", error);
  }
}

checkUrgency();
