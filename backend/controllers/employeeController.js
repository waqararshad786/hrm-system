const User = require('../models/User');
const Employee = require('../models/Employee');
const nodemailer = require('nodemailer');
const { generateEmployeePassword } = require('../utils/generatePassword');

console.log('✅✅✅ employeeController.js LOADED ✅✅✅');

// ===== EMAIL CONFIGURATION =====
let emailTransporter = null;
let emailTransporterInitialized = false;

const initializeEmailTransporter = () => {
  if (emailTransporterInitialized) return emailTransporter;
  
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.warn('⚠️ Email credentials not configured in .env file');
      return null;
    }

    emailTransporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: process.env.EMAIL_PORT || 587,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      },
      pool: true,
      maxConnections: 5,
      maxMessages: 100,
      tls: {
        rejectUnauthorized: false
      }
    });

    emailTransporterInitialized = true;
    console.log('✅ Email transporter initialized');
    return emailTransporter;
  } catch (error) {
    console.error('❌ Email transporter creation failed:', error.message);
    return null;
  }
};

// ===== HELPER FUNCTIONS =====
const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const sanitizeEmployeeData = (data) => {
  const allowedFields = [
    'name', 'fatherName', 'email', 'phone', 'idCardNumber',
    'idCardIssueDate', 'idCardExpiryDate', 'dateOfBirth', 'gender', 'bloodGroup',
    'maritalStatus', 'employeeType', 'customEmployeeType', 'department', 
    'customDepartment', 'position', 'customPosition', 'joiningDate', 'probationPeriod', 
    'customProbationPeriod', 'reportingManager', 'role', 'customSystemRole', 
    'presentAddress', 'permanentAddress', 'city', 'state', 'country', 'postalCode', 
    'emergencyContacts', 'salaryAmount', 'fuelAllowance', 'medicalAllowance', 
    'specialAllowance', 'otherAllowance', 'currency', 'salaryFrequency', 
    'bankName', 'bankAccountNumber', 'bankAccountTitle', 'bankBranchCode', 
    'ibanNumber', 'qualifications', 'experiences', 'skills', 'isActive', 
    'hasSystemAccess', 'password'
  ];

  const sanitized = {};
  allowedFields.forEach(field => {
    if (data[field] !== undefined) {
      sanitized[field] = data[field];
    }
  });
  return sanitized;
};

const handleCustomField = (field, customField) => {
  if (customField && customField.trim() !== '') {
    return {
      value: customField,
      customValue: customField
    };
  }
  return {
    value: field,
    customValue: undefined
  };
};

// ===== SEND WELCOME EMAIL =====
const sendWelcomeEmail = async (employeeEmail, employeeName, generatedPassword, employeeId) => {
  try {
    const transporter = initializeEmailTransporter();
    
    if (!transporter) {
      console.error('❌ Email transporter not available');
      return false;
    }

    const verifyConnection = await transporter.verify();
    if (!verifyConnection) {
      console.error('❌ Email server connection failed');
      return false;
    }

    const mailOptions = {
      from: `"HR System" <${process.env.EMAIL_USER}>`,
      to: employeeEmail,
      subject: 'Your Employee Account Credentials',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; }
            .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
            .header { background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color: white; padding: 30px 20px; text-align: center; }
            .header h1 { margin: 0; font-size: 24px; }
            .content { padding: 30px; }
            .credentials-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 20px 0; }
            .info-row { display: flex; justify-content: space-between; margin-bottom: 10px; padding: 8px 0; border-bottom: 1px solid #e2e8f0; }
            .info-label { font-weight: 600; color: #4b5563; }
            .info-value { font-weight: 500; color: #1f2937; }
            .password-box { background: white; border: 2px solid #3b82f6; border-radius: 6px; padding: 12px; font-family: 'Courier New', monospace; font-size: 18px; letter-spacing: 2px; text-align: center; margin: 15px 0; color: #1e40af; font-weight: bold; }
            .warning-box { background: #fef3c7; border: 2px solid #f59e0b; border-radius: 8px; padding: 15px; margin: 20px 0; }
            .warning-title { color: #d97706; font-weight: bold; margin-bottom: 10px; }
            .warning-list { margin: 0; padding-left: 20px; }
            .warning-list li { margin-bottom: 5px; }
            .button { display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; margin-top: 15px; }
            .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 14px; border-top: 1px solid #e5e7eb; margin-top: 30px; }
            @media (max-width: 600px) {
              .content { padding: 20px; }
              .info-row { flex-direction: column; }
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Welcome to the Team! 🎉</h1>
            </div>
            <div class="content">
              <p>Hello <strong>${employeeName}</strong>,</p>
              <p>Your employee account has been successfully created. Here are your login credentials:</p>
              
              <div class="credentials-card">
                <div class="info-row">
                  <span class="info-label">Employee ID:</span>
                  <span class="info-value">${employeeId}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Email:</span>
                  <span class="info-value">${employeeEmail}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Temporary Password:</span>
                  <span class="info-value">Click to reveal</span>
                </div>
                <div class="password-box">${generatedPassword}</div>
              </div>
              
              <div class="warning-box">
                <div class="warning-title">⚠️ Security Important</div>
                <ul class="warning-list">
                  <li>This is a temporary password</li>
                  <li>Change your password immediately after first login</li>
                  <li>Never share your password with anyone</li>
                  <li>This email contains sensitive information</li>
                </ul>
              </div>
              
              <p><strong>Login URL:</strong> ${process.env.FRONTEND_URL || 'http://localhost:3000'}</p>
              
              <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" class="button">Login to Your Account</a>
              
              <p>If you have any issues logging in, please contact the HR department.</p>
              
              <p>Best regards,<br>
              <strong>HR Department</strong></p>
            </div>
            <div class="footer">
              <p>This is an automated email. Please do not reply.</p>
              <p>© ${new Date().getFullYear()} HR System. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Welcome email sent to ${employeeEmail}, Message ID: ${info.messageId}`);
    return true;
    
  } catch (error) {
    console.error('❌ Email sending error:', error.message);
    if (error.code === 'EAUTH') {
      console.error('📌 Authentication error. Check email credentials in .env');
    } else if (error.code === 'EENVELOPE') {
      console.error('📌 Invalid email address');
    }
    return false;
  }
};

// ===== CREATE EMPLOYEE =====
// ===== CREATE EMPLOYEE =====
exports.createEmployee = async (req, res) => {
  console.log('🚀 CREATE EMPLOYEE ENDPOINT CALLED');
  
  const session = await Employee.startSession();
  session.startTransaction();
  
  try {
    const sanitizedData = sanitizeEmployeeData(req.body);
    const { 
      name, 
      fatherName,
      email, 
      phone,
      idCardNumber,
      idCardIssueDate,
      idCardExpiryDate,
      dateOfBirth,
      employeeType = 'permanent',
      customEmployeeType = '',
      department = 'General',
      customDepartment = '',
      position = 'Employee',
      customPosition = '',
      role = 'employee',
      customSystemRole = '',
      isActive = true,
      hasSystemAccess = true, // ✅ Email send ke liye true rakho
      password,
      ...otherData
    } = sanitizedData;
    
    // ✅ Required fields
    const requiredFields = ['name', 'email', 'department', 'position', 'salaryAmount'];
    
    const missingFields = requiredFields.filter(field => {
      if (field === 'salaryAmount') return !sanitizedData[field] || sanitizedData[field].toString().trim() === '';
      return !sanitizedData[field] || sanitizedData[field].toString().trim() === '';
    });
    
    if (missingFields.length > 0) {
      await session.abortTransaction();
      return res.status(400).json({ 
        success: false, 
        error: `Required fields missing: ${missingFields.join(', ')}`
      });
    }

    // Validate email format
    if (!validateEmail(email)) {
      await session.abortTransaction();
      return res.status(400).json({ 
        success: false, 
        error: 'Please enter a valid email address' 
      });
    }

    // Check if employee already exists
    const existingConditions = [];
    if (email) existingConditions.push({ email: email.toLowerCase() });
    if (idCardNumber) existingConditions.push({ idCardNumber: idCardNumber });
    
    let existingEmployee = null;
    if (existingConditions.length > 0) {
      existingEmployee = await Employee.findOne({ 
        $or: existingConditions
      }).session(session);
    }
    
    if (existingEmployee) {
      await session.abortTransaction();
      return res.status(409).json({ 
        success: false, 
        error: 'Email or CNIC already exists' 
      });
    }

    // ✅ GENERATE PASSWORD
    const generatedPassword = password || generateEmployeePassword({
      name,
      employeeId: '',
      department
    });

    // ✅ HANDLE CUSTOM FIELDS LOGIC
    const employeeTypeData = handleCustomField(employeeType, customEmployeeType);
    const departmentData = handleCustomField(department, customDepartment);
    const positionData = handleCustomField(position, customPosition);
    const systemRoleData = handleCustomField(role, customSystemRole);

    // ✅ CREATE EMPLOYEE DOCUMENT
    const employeeData = {
      // Basic Information
      name: name || '',
      fatherName: fatherName || '',
      email: (email || '').toLowerCase(),
      phone: phone || '',
      idCardNumber: idCardNumber || '',
      idCardIssueDate: idCardIssueDate ? new Date(idCardIssueDate) : null,
      idCardExpiryDate: idCardExpiryDate ? new Date(idCardExpiryDate) : null,
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
      gender: otherData.gender || 'male',
      bloodGroup: otherData.bloodGroup || '',
      maritalStatus: otherData.maritalStatus || 'single',
      
      // Employment Information
      employeeType: employeeTypeData.value,
      customEmployeeType: employeeTypeData.customValue,
      department: departmentData.value,
      customDepartment: departmentData.customValue,
      position: positionData.value,
      customPosition: positionData.customValue,
      joiningDate: otherData.joiningDate ? new Date(otherData.joiningDate) : new Date(),
      probationPeriod: otherData.probationPeriod || '3',
      customProbationPeriod: otherData.customProbationPeriod || undefined,
      reportingManager: otherData.reportingManager || '',
      role: systemRoleData.value,
      customSystemRole: systemRoleData.customValue,
      isActive,
      hasSystemAccess,
      
      // Address Information
      presentAddress: otherData.presentAddress || '',
      permanentAddress: otherData.permanentAddress || otherData.presentAddress || '',
      city: otherData.city || '',
      state: otherData.state || '',
      country: otherData.country || 'Pakistan',
      postalCode: otherData.postalCode || '',
      
      // Emergency Contacts
      emergencyContacts: (otherData.emergencyContacts || []).filter(contact => 
        contact && contact.name && contact.phone
      ).map(contact => ({
        name: (contact.name || '').trim(),
        phone: (contact.phone || '').trim(),
        relation: contact.relation || 'parent'
      })),
      
      // Salary Information
      salary: parseFloat(otherData.salaryAmount) || 0,
      fuelAllowance: parseFloat(otherData.fuelAllowance) || 0,
      medicalAllowance: parseFloat(otherData.medicalAllowance) || 0,
      specialAllowance: parseFloat(otherData.specialAllowance) || 0,
      otherAllowance: parseFloat(otherData.otherAllowance) || 0,
      totalSalary: 0,
      currency: otherData.currency || 'PKR',
      salaryFrequency: otherData.salaryFrequency || 'monthly',
      
      // Bank Information
      bankName: otherData.bankName || '',
      bankAccountNumber: otherData.bankAccountNumber || '',
      bankAccountTitle: otherData.bankAccountTitle || '',
      bankBranchCode: otherData.bankBranchCode || '',
      ibanNumber: otherData.ibanNumber || '',
      
      // Additional Information
      qualifications: otherData.qualifications || '',
      experiences: (otherData.experiences || []).filter(exp => exp && (exp.company || exp.position)).map(exp => ({
        company: (exp.company || '').trim(),
        position: (exp.position || '').trim(),
        duration: (exp.duration || '').trim(),
        description: (exp.description || '').trim()
      })),
      skills: (otherData.skills || []).filter(skill => skill && skill.name).map(skill => ({
        name: (skill.name || '').trim(),
        level: skill.level || 'intermediate'
      })),
      
      // System Information
      createdBy: req.user ? req.user.id : null,
      password: generatedPassword,
      
      // ✅ Email tracking fields
      welcomeEmailSent: false,
      welcomeEmailSentAt: null
    };

    console.log('📝 Creating employee with data:', {
      name: employeeData.name,
      email: employeeData.email,
      department: employeeData.department,
      position: employeeData.position,
      salary: employeeData.salary
    });

    const employee = await Employee.create([employeeData], { session });
    const createdEmployee = employee[0];
    
    console.log('✅ Employee created:', {
      id: createdEmployee._id,
      name: createdEmployee.name,
      email: createdEmployee.email,
      employeeId: createdEmployee.employeeId,
      totalSalary: createdEmployee.totalSalary
    });

    // ✅ CREATE USER ACCOUNT FOR SYSTEM ACCESS (Optional)
    let userAccount = null;
    
    if (hasSystemAccess) {
      try {
        // Generate unique username
        const emailUsername = email.split('@')[0];
        const uniqueSuffix = Date.now().toString().slice(-6);
        const uniqueUsername = `${emailUsername}_${uniqueSuffix}`;
        
        userAccount = await User.create([{
          employeeId: createdEmployee.employeeId,
          name: createdEmployee.name,
          username: uniqueUsername,
          email: createdEmployee.email,
          password: generatedPassword,
          role: systemRoleData.value,
          customSystemRole: systemRoleData.customValue,
          isActive: createdEmployee.isActive,
          hasSystemAccess: createdEmployee.hasSystemAccess,
          employeeProfile: createdEmployee._id,
          temporaryPassword: true,
          department: createdEmployee.department,
          position: createdEmployee.position,
          tempPassword: generatedPassword
        }], { session });
        
        console.log('✅ User account created:', {
          userId: userAccount[0]._id,
          username: userAccount[0].username,
          email: userAccount[0].email
        });

      } catch (userError) {
        console.error('⚠️ User account creation failed:', userError.message);
        // Continue without user account
      }
    }

    await session.commitTransaction();
    console.log('✅ Transaction committed');

    // ✅ EMAIL SEND - IMPORTANT FIX
    console.log('📧 Attempting to send welcome email...');
    
    // Send email in background (don't wait for it)
    setTimeout(async () => {
      try {
        console.log('📤 Sending email to:', createdEmployee.email);
        
        const emailSent = await sendWelcomeEmail(
          createdEmployee.email,
          createdEmployee.name,
          generatedPassword,
          createdEmployee.employeeId
        );
        
        if (emailSent) {
          console.log('✅ Email sent successfully to:', createdEmployee.email);
          
          // Update employee record
          await Employee.findByIdAndUpdate(createdEmployee._id, {
            welcomeEmailSent: true,
            welcomeEmailSentAt: new Date()
          });
          
          // Update user record if exists
          if (userAccount && userAccount[0]) {
            await User.findByIdAndUpdate(userAccount[0]._id, {
              welcomeEmailSent: true,
              welcomeEmailSentAt: new Date()
            });
          }
        } else {
          console.log('⚠️ Email sending failed (check email configuration)');
        }
      } catch (emailErr) {
        console.error('❌ Email sending error:', emailErr.message);
        console.log('💡 Check .env file for EMAIL_USER and EMAIL_PASS');
      }
    }, 2000); // 2 second delay

    // ✅ PREPARE RESPONSE
    const response = {
      success: true,
      message: 'Employee added successfully',
      employee: {
        _id: createdEmployee._id,
        employeeId: createdEmployee.employeeId,
        name: createdEmployee.name,
        email: createdEmployee.email,
        phone: createdEmployee.phone,
        department: createdEmployee.department,
        position: createdEmployee.position,
        role: createdEmployee.role,
        employeeType: createdEmployee.employeeType,
        customEmployeeType: createdEmployee.customEmployeeType,
        joiningDate: createdEmployee.joiningDate,
        salary: createdEmployee.salary,
        totalSalary: createdEmployee.totalSalary,
        currency: createdEmployee.currency,
        isActive: createdEmployee.isActive,
        hasSystemAccess: createdEmployee.hasSystemAccess
      }
    };

    if (userAccount) {
      response.credentials = {
        email: userAccount[0].email,
        password: generatedPassword,
        systemAccess: true
      };
    } else if (hasSystemAccess) {
      response.credentials = {
        systemAccess: false,
        message: 'User account creation failed'
      };
    } else {
      response.credentials = {
        systemAccess: false,
        message: 'System access not granted'
      };
    }

    res.status(201).json(response);
    
  } catch (err) {
    await session.abortTransaction();
    console.error('❌ CREATE EMPLOYEE ERROR:', err);
    
    let errorMessage = 'Server error creating employee';
    let statusCode = 500;
    
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern)[0];
      errorMessage = `${field} already exists`;
      statusCode = 400;
    } else if (err.name === 'ValidationError') {
      const errors = Object.values(err.errors).map(e => e.message);
      errorMessage = errors.join(', ');
      statusCode = 400;
    }
    
    res.status(statusCode).json({ 
      success: false, 
      error: errorMessage
    });
  } finally {
    session.endSession();
  }
};

// ===== CHECK EMAIL UNIQUENESS =====
exports.checkEmail = async (req, res) => {
  try {
    const { email } = req.params;
    
    if (!email || !validateEmail(email)) {
      return res.status(400).json({
        success: false,
        error: 'Valid email is required'
      });
    }
    
    const existingEmployee = await Employee.findOne({ 
      email: email.toLowerCase() 
    });
    
    res.json({
      success: true,
      exists: !!existingEmployee
    });
  } catch (error) {
    console.error('❌ checkEmail error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error checking email'
    });
  }
};

// ===== CHECK CNIC UNIQUENESS =====
exports.checkCNIC = async (req, res) => {
  try {
    const { cnic } = req.params;
    
    if (!cnic) {
      return res.status(400).json({
        success: false,
        error: 'CNIC is required'
      });
    }
    
    const cnicRegex = /^\d{5}-\d{7}-\d{1}$/;
    if (!cnicRegex.test(cnic)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid CNIC format. Use: 12345-1234567-1'
      });
    }
    
    const existingEmployee = await Employee.findOne({ 
      idCardNumber: cnic 
    });
    
    res.json({
      success: true,
      exists: !!existingEmployee
    });
  } catch (error) {
    console.error('❌ checkCNIC error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error checking CNIC'
    });
  }
};

// ===== GET ALL EMPLOYEES =====
exports.getAllEmployees = async (req, res) => {
  console.log('📋 GET ALL EMPLOYEES ENDPOINT CALLED');
  
  try {
    const { 
      department, 
      search, 
      status, 
      role,
      employeeType,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;
    
    let filter = {};
    
    // Build filter object
    if (role && role !== 'all') filter.role = role;
    if (department && department !== 'all') filter.department = department;
    if (employeeType && employeeType !== 'all') filter.employeeType = employeeType;
    
    if (status === 'active') filter.isActive = true;
    else if (status === 'inactive') filter.isActive = false;
    
    // Search filter
    if (search && search.trim() !== '') {
      const searchRegex = { $regex: search.trim(), $options: 'i' };
      filter.$or = [
        { name: searchRegex },
        { email: searchRegex },
        { employeeId: searchRegex },
        { phone: searchRegex },
        { department: searchRegex },
        { position: searchRegex },
        { city: searchRegex },
        { state: searchRegex }
      ];
    }
    
    const pageInt = parseInt(page);
    const limitInt = parseInt(limit);
    const skip = (pageInt - 1) * limitInt;
    
    const sortOption = {};
    sortOption[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    const [employees, total, stats] = await Promise.all([
      Employee.find(filter)
        .sort(sortOption)
        .skip(skip)
        .limit(limitInt)
        .select('-__v -password')
        .lean(),
      Employee.countDocuments(filter),
      Employee.aggregate([
        { $match: filter },
        { 
          $group: {
            _id: null,
            avgSalary: { $avg: '$totalSalary' },
            maxSalary: { $max: '$totalSalary' },
            minSalary: { $min: '$totalSalary' },
            totalSalary: { $sum: '$totalSalary' }
          }
        }
      ])
    ]);
    
    console.log(`✅ Found ${employees.length} employees out of ${total}`);
    
    // Add virtual fields
    const employeesWithVirtuals = employees.map(emp => {
      const employee = new Employee(emp);
      return {
        ...emp,
        fullAddress: employee.fullAddress,
        salaryBreakdown: employee.salaryBreakdown,
        age: employee.age,
        employmentDuration: employee.employmentDuration
      };
    });
    
    const response = {
      success: true, 
      count: employees.length,
      total,
      currentPage: pageInt,
      totalPages: Math.ceil(total / limitInt),
      hasNextPage: pageInt * limitInt < total,
      hasPrevPage: pageInt > 1,
      data: employeesWithVirtuals
    };
    
    if (stats.length > 0) {
      response.stats = stats[0];
    }
    
    res.status(200).json(response);
  } catch (err) {
    console.error('❌ Get employees error:', err);
    res.status(500).json({ 
      success: false, 
      error: err.message || 'Server error fetching employees' 
    });
  }
};

// ===== GET SINGLE EMPLOYEE =====
exports.getEmployee = async (req, res) => {
  console.log('📋 GET EMPLOYEE BY ID ENDPOINT CALLED:', req.params.id);
  
  try {
    const employee = await Employee.findById(req.params.id)
      .select('-password')
      .lean();
    
    if (!employee) {
      return res.status(404).json({ 
        success: false, 
        error: 'Employee not found' 
      });
    }
    
    const employeeObj = new Employee(employee);
    const employeeWithVirtuals = {
      ...employee,
      fullAddress: employeeObj.fullAddress,
      salaryBreakdown: employeeObj.salaryBreakdown,
      age: employeeObj.age,
      employmentDuration: employeeObj.employmentDuration
    };
    
    console.log('✅ Employee found:', employee.employeeId);
    
    res.status(200).json({ 
      success: true, 
      employee: employeeWithVirtuals
    });
  } catch (err) {
    console.error('❌ Get employee error:', err);
    if (err.name === 'CastError') {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid employee ID format' 
      });
    }
    res.status(500).json({ 
      success: false, 
      error: err.message || 'Server error fetching employee' 
    });
  }
};

// ===== UPLOAD PROFILE PICTURE =====
exports.uploadProfilePicture = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }
    
    const employee = await Employee.findById(id);
    if (!employee) {
      return res.status(404).json({
        success: false,
        error: 'Employee not found'
      });
    }
    
    // ✅ FIX: Store only relative path
    const filePath = req.file.path;
    
    // Remove "uploads/" prefix if it exists twice
    let cleanPath = filePath;
    if (cleanPath.startsWith('uploads/uploads/')) {
      cleanPath = cleanPath.replace('uploads/', '');
    }
    
    employee.profilePicture = cleanPath;
    await employee.save();
    
    // ✅ FIX: Return correct URL for frontend
    const profilePictureUrl = `/${cleanPath}`;
    
    res.json({
      success: true,
      message: 'Profile picture uploaded successfully',
      profilePicture: profilePictureUrl,
      filePath: cleanPath
    });
  } catch (error) {
    console.error('❌ uploadProfilePicture error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error uploading profile picture'
    });
  }
};

// ===== UPLOAD DOCUMENT =====
exports.uploadDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const { documentType } = req.body;
    
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }
    
    const employee = await Employee.findById(id);
    if (!employee) {
      return res.status(404).json({
        success: false,
        error: 'Employee not found'
      });
    }
    
    const document = {
      documentType: documentType || 'other',
      fileName: req.file.filename,
      filePath: req.file.path,
      fileSize: req.file.size,
      uploadedAt: new Date()
    };
    
    if (!employee.documents) {
      employee.documents = [];
    }
    
    employee.documents.push(document);
    await employee.save();
    
    res.json({
      success: true,
      message: 'Document uploaded successfully',
      document
    });
  } catch (error) {
    console.error('❌ uploadDocument error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error uploading document'
    });
  }
};

// ===== GET EMPLOYEES WITH BANK DETAILS =====
exports.getEmployeesWithBankDetails = async (req, res) => {
  try {
    const { 
      department,
      isActive = true,
      search,
      page = 1,
      limit = 50
    } = req.query;
    
    const filter = {};
    
    if (isActive === 'true') filter.isActive = true;
    else if (isActive === 'false') filter.isActive = false;
    
    if (department && department !== 'all') filter.department = department;
    
    if (search && search.trim() !== '') {
      const searchRegex = { $regex: search.trim(), $options: 'i' };
      filter.$or = [
        { name: searchRegex },
        { email: searchRegex },
        { employeeId: searchRegex },
        { phone: searchRegex }
      ];
    }
    
    const pageNum = parseInt(page);
    const limitNum = Math.min(parseInt(limit), 100);
    const skip = (pageNum - 1) * limitNum;
    
    const [employees, total] = await Promise.all([
      Employee.find(filter)
        .select('employeeId name email phone department position employeeType isActive hasSystemAccess salary fuelAllowance medicalAllowance specialAllowance otherAllowance totalSalary currency bankName bankAccountNumber bankAccountTitle bankBranchCode ibanNumber')
        .sort({ name: 1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Employee.countDocuments(filter)
    ]);
    
    const formattedEmployees = employees.map(emp => ({
      _id: emp._id,
      employeeId: emp.employeeId,
      name: emp.name,
      email: emp.email,
      phone: emp.phone,
      department: emp.department,
      position: emp.position,
      employeeType: emp.employeeType,
      isActive: emp.isActive,
      hasSystemAccess: emp.hasSystemAccess,
      salary: emp.totalSalary || 0,
      currency: emp.currency || 'PKR',
      bankDetails: {
        bankName: emp.bankName,
        bankAccountNumber: emp.bankAccountNumber,
        bankAccountTitle: emp.bankAccountTitle,
        bankBranchCode: emp.bankBranchCode,
        ibanNumber: emp.ibanNumber
      }
    }));
    
    res.json({
      success: true,
      data: formattedEmployees,
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum)
    });
  } catch (error) {
    console.error('❌ getEmployeesWithBankDetails error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error fetching employees with bank details'
    });
  }
};

// ===== GET EMPLOYEE STATISTICS =====
exports.getEmployeeStats = async (req, res) => {
  try {
    const [
      total,
      active,
      departmentStats,
      roleStats,
      employeeTypeStats,
      recentHires,
      salaryStats
    ] = await Promise.all([
      Employee.countDocuments(),
      Employee.countDocuments({ isActive: true }),
      Employee.aggregate([
        { 
          $group: { 
            _id: '$department', 
            count: { $sum: 1 },
            avgSalary: { $avg: '$totalSalary' }
          } 
        },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]),
      Employee.aggregate([
        { 
          $group: { 
            _id: '$role', 
            count: { $sum: 1 },
            avgSalary: { $avg: '$totalSalary' }
          } 
        },
        { $sort: { count: -1 } }
      ]),
      Employee.aggregate([
        { 
          $group: { 
            _id: '$employeeType', 
            count: { $sum: 1 },
            avgSalary: { $avg: '$totalSalary' }
          } 
        },
        { $sort: { count: -1 } }
      ]),
      Employee.countDocuments({
        joiningDate: { 
          $gte: new Date(new Date().setDate(new Date().getDate() - 30)) 
        }
      }),
      Employee.aggregate([
        {
          $group: {
            _id: null,
            avgSalary: { $avg: '$totalSalary' },
            maxSalary: { $max: '$totalSalary' },
            minSalary: { $min: '$totalSalary' },
            totalSalary: { $sum: '$totalSalary' }
          }
        }
      ])
    ]);
    
    const inactive = total - active;
    
    res.status(200).json({
      success: true,
      data: {
        total,
        active,
        inactive,
        recentHires,
        departmentStats,
        roleStats,
        employeeTypeStats,
        salaryStats: salaryStats[0] || {}
      }
    });
  } catch (err) {
    console.error('❌ Get statistics error:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Server error fetching statistics'
    });
  }
};

// ===== SEARCH EMPLOYEES =====
exports.searchEmployees = async (req, res) => {
  try {
    const { query, limit = 20 } = req.query;
    
    if (!query || query.trim() === '') {
      return res.status(400).json({ 
        success: false, 
        error: 'Search query is required' 
      });
    }
    
    const searchTerm = query.trim();
    const isNumeric = /^\d+$/.test(searchTerm);
    const isEmail = validateEmail(searchTerm);
    
    let searchFilter = {};
    
    if (isEmail) {
      searchFilter.email = searchTerm.toLowerCase();
    } else if (isNumeric && searchTerm.length >= 5) {
      searchFilter.$or = [
        { employeeId: { $regex: searchTerm, $options: 'i' } },
        { phone: { $regex: searchTerm, $options: 'i' } },
        { idCardNumber: { $regex: searchTerm, $options: 'i' } }
      ];
    } else {
      searchFilter.$or = [
        { name: { $regex: searchTerm, $options: 'i' } },
        { email: { $regex: searchTerm, $options: 'i' } },
        { employeeId: { $regex: searchTerm, $options: 'i' } },
        { department: { $regex: searchTerm, $options: 'i' } },
        { position: { $regex: searchTerm, $options: 'i' } }
      ];
    }
    
    const employees = await Employee.find(searchFilter)
      .limit(parseInt(limit))
      .select('employeeId name email phone department position employeeType isActive')
      .lean();
    
    res.status(200).json({ 
      success: true, 
      count: employees.length,
      data: employees
    });
  } catch (err) {
    console.error('❌ Search employees error:', err);
    res.status(500).json({ 
      success: false, 
      error: err.message || 'Server error searching employees' 
    });
  }
};

// ===== GET DEPARTMENT STATISTICS =====
exports.getDepartmentStats = async (req, res) => {
  try {
    const stats = await Employee.aggregate([
      {
        $group: {
          _id: '$department',
          count: { $sum: 1 },
          active: { $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] } },
          avgSalary: { $avg: '$totalSalary' },
          totalSalary: { $sum: '$totalSalary' }
        }
      },
      { $sort: { count: -1 } }
    ]);
    
    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (err) {
    console.error('❌ Get department statistics error:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Server error fetching department statistics'
    });
  }
};

module.exports = exports;