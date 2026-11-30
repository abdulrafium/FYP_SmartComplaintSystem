const mongoose = require('mongoose');

const MONGODB_URI = "mongodb+srv://admin:admin%40123@hospital-cluster.vg3n0mz.mongodb.net/smartcomplaintsystem";

async function dropIndex() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');
    
    const db = mongoose.connection.db;
    const collection = db.collection('departments');
    
    try {
      await collection.dropIndex('code_1');
      console.log('✅ Successfully dropped code_1 index');
    } catch (error) {
      if (error.code === 27) {
        console.log('ℹ️ Index code_1 does not exist');
      } else {
        throw error;
      }
    }
    
    console.log('✅ Done');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

dropIndex();
