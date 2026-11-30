const mongoose = require("mongoose");

// MongoDB connection string
const MONGO_URI = "mongodb+srv://admin:admin%40123@hospital-cluster.vg3n0mz.mongodb.net/smartcomplaintsystem?retryWrites=true&w=majority";

async function updateComplaintFields() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGO_URI);
    console.log("✅ Connected to MongoDB\n");

    const Complaint = mongoose.model(
      "Complaint",
      new mongoose.Schema({}, { strict: false })
    );

    // Get all complaints
    const complaints = await Complaint.find({}).sort({ createdAt: 1 });
    console.log(`📋 Found ${complaints.length} complaints to process\n`);

    let updateCount = 0;

    for (let i = 0; i < complaints.length; i++) {
      const complaint = complaints[i];
      let needsUpdate = false;
      const updates = {};

      // Add complaintNo if missing (CM-1, CM-2, etc.)
      if (!complaint.complaintNo) {
        updates.complaintNo = `CM-${i + 1}`;
        needsUpdate = true;
      }

      // Add deadline if missing (next day at 12:00 PM from creation date)
      if (!complaint.deadline && complaint.createdAt) {
        const deadline = new Date(complaint.createdAt);
        deadline.setDate(deadline.getDate() + 1);
        deadline.setHours(12, 0, 0, 0);
        updates.deadline = deadline;
        needsUpdate = true;
      }

      if (needsUpdate) {
        await Complaint.updateOne({ _id: complaint._id }, { $set: updates });
        console.log(`🔄 Updated: ${complaint.trackingId}`);
        console.log(`   - Complaint No: ${updates.complaintNo || "already set"}`);
        console.log(`   - Deadline: ${updates.deadline ? new Date(updates.deadline).toLocaleString() : "already set"}`);
        updateCount++;
      }
    }

    console.log(`\n✅ Update complete! Updated ${updateCount} out of ${complaints.length} complaints`);

    await mongoose.connection.close();
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

updateComplaintFields();
