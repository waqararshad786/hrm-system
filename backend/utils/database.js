const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User'); // User model import کریں

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/hrm_system', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    
    // ============================================
    // ✅ CREATE DEFAULT ADMIN IF NOT EXISTS
    // ============================================
    try {
      const adminExists = await User.findOne({ 
        'personalInfo.email': 'admin@hrm.com' 
      });
      
      if (!adminExists) {
        console.log('👑 Creating default admin account...');
        
        const hashedPassword = await bcrypt.hash('admin123', 10);
        
        const defaultAdmin = new User({
          employeeId: 'EMPADMIN001',
          personalInfo: {
            name: 'System Administrator',
            fatherName: 'Admin Father',
            email: 'admin@hrm.com',
            phone: '03001234567',
            idCard: {
              number: '42101-1234567-1',
              issueDate: new Date('2020-01-01'),
              expiryDate: new Date('2030-01-01')
            },
            gender: 'male',
            bloodGroup: 'O+',
            maritalStatus: 'single'
          },
          employmentInfo: {
            employeeType: 'permanent',
            employmentStatus: 'active',
            department: 'Administration',
            position: 'System Administrator',
            joiningDate: new Date(),
            probationPeriod: '0',
            systemRole: 'admin'
          },
          addressInfo: {
            presentAddress: 'Head Office, Karachi',
            permanentAddress: 'Head Office, Karachi',
            city: 'Karachi',
            state: 'Sindh',
            country: 'Pakistan',
            postalCode: '75000'
          },
          emergencyContacts: [
            {
              name: 'Emergency Contact',
              phone: '03009876543',
              relation: 'colleague'
            }
          ],
          salaryInfo: {
            basicSalary: 100000,
            fuelAllowance: 10000,
            medicalAllowance: 5000,
            specialAllowance: 5000,
            totalSalary: 120000,
            currency: 'PKR',
            salaryFrequency: 'monthly'
          },
          systemAccess: {
            hasSystemAccess: true,
            username: 'admin',
            password: hashedPassword,
            temporaryPassword: 'admin123',
            passwordChanged: true
          },
          status: {
            isActive: true,
            isDeleted: false
          },
          role: 'admin'
        });
        
        // Save without validation for required fields
        await defaultAdmin.save({ validateBeforeSave: false });
        
        console.log('✅ Default admin created successfully!');
        console.log('📧 Email: admin@hrm.com');
        console.log('🔑 Password: admin123');
      } else {
        console.log('✅ Default admin already exists');
      }
    } catch (adminError) {
      console.log('⚠️ Could not create default admin:', adminError.message);
      // Continue even if admin creation fails
    }
    
    // ============================================
    // HANDLE CONNECTION EVENTS
    // ============================================
    mongoose.connection.on('error', (err) => {
      console.error(`MongoDB connection error: ${err}`);
    });
    
    mongoose.connection.on('disconnected', () => {
      console.log('MongoDB disconnected');
    });
    
    // Graceful shutdown
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      console.log('MongoDB connection closed due to app termination');
      process.exit(0);
    });
    
  } catch (error) {
    console.error(`Error connecting to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;