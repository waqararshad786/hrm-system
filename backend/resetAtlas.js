// resetAtlas.js
const mongoose = require('mongoose');
require('dotenv').config();

async function resetAtlas() {
  try {
    console.log('🔗 Connecting to MongoDB Atlas...');
    
    // Your Atlas connection string from .env
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('✅ Connected to MongoDB Atlas');
    
    // Drop the users collection
    await mongoose.connection.db.dropCollection('users');
    console.log('🗑️ Dropped users collection');
    
    // Or drop entire database
    // await mongoose.connection.db.dropDatabase();
    // console.log('🗑️ Dropped entire database');
    
    await mongoose.disconnect();
    console.log('🔌 Disconnected from Atlas');
    
    console.log('\n🎉 Atlas reset complete!');
    console.log('👉 Now run: node server.js');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    
    // If collection doesn't exist, create fresh
    if (error.message.includes('ns not found')) {
      console.log('ℹ️ Collection not found, creating fresh...');
      await mongoose.disconnect();
    }
    process.exit(1);
  }
}

resetAtlas();