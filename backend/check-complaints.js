const mongoose = require("mongoose");

// MongoDB connection string
const MONGO_URI = "mongodb+srv://admin:admin%40123@hospital-cluster.vg3n0mz.mongodb.net/smartcomplaintsystem?retryWrites=true&w=majority";

async function checkComplaints() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("✅ Connected to MongoDB\n");

    const Complaint = mongoose.model(
      "Complaint",
      new mongoose.Schema({}, { strict: false })
    );

    const complaints = await Complaint.find({}).limit(3).sort({ createdAt: 1 });
    
    console.log("📋 Sample Complaints:\n");
    complaints.forEach((c, i) => {
      console.log(`${i + 1}. Tracking ID: ${c.trackingId}`);
      console.log(`   Complaint No: ${c.complaintNo || "NOT SET"}`);
      console.log(`   Department: ${c.departmentName || "NOT SET"}`);
      console.log(`   Category: ${c.categoryName || "NOT SET"}`);
      console.log(`   Urgency: ${c.classification?.urgency || "NOT SET"}`);
      console.log(`   Status: ${c.status || "NOT SET"}`);
      console.log(`   Deadline: ${c.deadline ? new Date(c.deadline).toLocaleString() : "NOT SET"}`);
      console.log(`   Created: ${c.createdAt ? new Date(c.createdAt).toLocaleString() : "NOT SET"}`);
      console.log("");
    });

    await mongoose.connection.close();
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

checkComplaints();
