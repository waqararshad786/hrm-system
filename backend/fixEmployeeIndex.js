const mongoose = require('mongoose');
require('dotenv').config();

async function fixEmployeeIndex() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');
    
    // Get the employees collection
    const db = mongoose.connection.db;
    const collection = db.collection('employees');
    
    // List all indexes
    const indexes = await collection.indexes();
    console.log('📋 Current indexes:', indexes.map(idx => idx.name));
    
    // Drop username index if exists
    const indexExists = indexes.some(idx => idx.name === 'username_1');
    if (indexExists) {
      await collection.dropIndex('username_1');
      console.log('✅ Dropped username_1 index');
    } else {
      console.log('⚠️ username_1 index not found');
    }
    
    // Also drop from User collection if exists
    const userCollection = db.collection('users');
    const userIndexes = await userCollection.indexes();
    const userIndexExists = userIndexes.some(idx => idx.name === 'username_1');
    if (userIndexExists) {
      await userCollection.dropIndex('username_1');
      console.log('✅ Dropped username_1 index from users collection');
    }
    
    // List indexes again
    const newIndexes = await collection.indexes();
    console.log('📋 New indexes:', newIndexes.map(idx => idx.name));
    
    console.log('🎉 Index fix completed!');
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

fixEmployeeIndex();