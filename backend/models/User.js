const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  employeeId: { 
    type: String, 
    unique: true,
    sparse: true,
    trim: true,
    index: true
  },
  name: { 
    type: String, 
    required: [true, 'Name is required'], 
    trim: true 
  },
username: { 
  type: String, 
  unique: false, // ✅ REMOVE ya comment kardo yeh line
  sparse: true,
  trim: true, 
  lowercase: true,
  default: function() {
    // Auto-generate unique username
    return this.email.split('@')[0] + '_' + Math.random().toString(36).substr(2, 6);
  }
},
  email: { 
    type: String, 
    required: [true, 'Email is required'], 
    unique: true, 
    trim: true, 
    lowercase: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: { 
    type: String, 
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false 
  },
  role: { 
    type: String, 
    enum: ['admin', 'hr', 'employee', 'team-lead', 'manager', 'super-admin', 'other'], // ✅ 'other' ADDED for frontend
    default: 'employee' 
  },
  customSystemRole: { type: String }, // ✅ ADDED for frontend custom system role
  
  isActive: { 
    type: Boolean, 
    default: true 
  },
  hasSystemAccess: { // ✅ ADDED for frontend compatibility
    type: Boolean,
    default: true
  },
  
  // Link to Employee profile
  employeeProfile: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee'
  },
  
  // Password Management
  passwordChanged: { 
    type: Boolean, 
    default: false 
  },
  lastPasswordChange: { 
    type: Date, 
    default: null 
  },
  passwordExpiryDate: {
    type: Date,
    default: function() {
      const expiry = new Date();
      expiry.setDate(expiry.getDate() + 90);
      return expiry;
    }
  },
  passwordHistory: [{
    password: { type: String, required: true },
    changedAt: { type: Date, default: Date.now }
  }],
  temporaryPassword: {
    type: Boolean,
    default: true
  },
  
  lastLogin: Date,
  loginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: {
    type: Date,
    default: null
  },
  
  // Email notification tracking
  welcomeEmailSent: {
    type: Boolean,
    default: false
  },
  welcomeEmailSentAt: {
    type: Date,
    default: null
  },
  emailNotificationPreferences: {
    type: Map,
    of: Boolean,
    default: {
      passwordReset: true,
      accountUpdates: true,
      securityAlerts: true,
      payrollNotifications: true, // ✅ ADDED for payroll notifications
      newEmployeeWelcome: true // ✅ ADDED for new employee emails
    }
  },
  
  // Profile information
  profilePicture: {
    type: String,
    default: ''
  },
  
  // ✅ ADDED: Department and position for quick access (from frontend)
  department: {
    type: String,
    default: ''
  },
  position: {
    type: String,
    default: ''
  },
  
  // ✅ ADDED: Temporary password tracking (frontend se aata hai)
  tempPassword: {
    type: String,
    default: null,
    select: false
  },
  
  // ✅ ADDED: Account creation source tracking
  createdVia: {
    type: String,
    enum: ['admin-portal', 'self-registration', 'api', 'bulk-import'],
    default: 'admin-portal'
  }
}, { 
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual field for full name
userSchema.virtual('fullName').get(function() {
  return this.name;
});

// Virtual field for account age
userSchema.virtual('accountAgeDays').get(function() {
  const now = new Date();
  const created = new Date(this.createdAt);
  const diffTime = Math.abs(now - created);
  return Math.floor(diffTime / (1000 * 60 * 60 * 24));
});

// Virtual field to check if password is expired
userSchema.virtual('isPasswordExpired').get(function() {
  if (!this.passwordExpiryDate) return false;
  return new Date() > this.passwordExpiryDate;
});

// Virtual field to check if account is locked
userSchema.virtual('isLocked').get(function() {
  return this.lockUntil && this.lockUntil > new Date();
});

// ✅ ADDED: Virtual field for role label (matching frontend)
userSchema.virtual('roleLabel').get(function() {
  const roles = {
    'employee': 'Employee',
    'team-lead': 'Team Lead',
    'manager': 'Manager',
    'hr': 'HR Personnel',
    'admin': 'Administrator',
    'super-admin': 'Super Admin',
    'other': 'Other'
  };
  return this.customSystemRole || roles[this.role] || this.role;
});

// ✅ ADDED: Virtual field for account status
userSchema.virtual('accountStatus').get(function() {
  if (!this.isActive) return 'Inactive';
  if (this.isLocked) return 'Locked';
  if (this.isPasswordExpired) return 'Password Expired';
  return 'Active';
});

// ✅ ADDED: Virtual field for payroll eligibility
userSchema.virtual('eligibleForPayroll').get(function() {
  return this.isActive && this.hasSystemAccess && !this.isLocked;
});

// Password hashing middleware
userSchema.pre('save', async function(next) {
  if (!this.username) {
    this.username = this.email.split('@')[0];
  }
  
  // ✅ ADDED: If tempPassword is set, store it before hashing
  if (this.tempPassword && !this.isModified('password')) {
    this.tempPassword = this.password; // Store original temp password
  }
  
  if (!this.isModified('password')) return next();
  
  try {
    if (this.isNew || this.isModified('password')) {
      if (this.passwordHistory.length >= 5) {
        this.passwordHistory.shift();
      }
      
      this.passwordHistory.push({
        password: this.password,
        changedAt: new Date()
      });
    }
    
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    
    this.passwordChanged = true;
    this.lastPasswordChange = new Date();
    this.temporaryPassword = false;
    
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + 90);
    this.passwordExpiryDate = expiry;
    
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.matchPassword = async function(enteredPassword) {
  if (this.isLocked) {
    return false;
  }
  
  const isMatch = await bcrypt.compare(enteredPassword, this.password);
  
  if (!isMatch) {
    this.loginAttempts += 1;
    
    if (this.loginAttempts >= 5) {
      this.lockUntil = new Date(Date.now() + 30 * 60 * 1000);
    }
    
    await this.save();
  } else {
    this.loginAttempts = 0;
    this.lockUntil = null;
    this.lastLogin = new Date();
    
    // ✅ ADDED: Reset temporary password flag on first successful login
    if (this.temporaryPassword) {
      this.temporaryPassword = false;
      this.passwordChanged = false; // Force password change on first login
    }
    
    await this.save();
  }
  
  return isMatch;
};

// Method to check if password was changed after token was issued
userSchema.methods.changedPasswordAfter = function(JWTTimestamp) {
  if (this.lastPasswordChange) {
    const changedTimestamp = parseInt(
      this.lastPasswordChange.getTime() / 1000,
      10
    );
    return JWTTimestamp < changedTimestamp;
  }
  return false;
};

// ✅ ADDED: Method to check if password is temporary
userSchema.methods.isTemporaryPassword = function() {
  return this.temporaryPassword;
};

// ✅ ADDED: Method to get user info for frontend
userSchema.methods.getUserInfo = function() {
  return {
    id: this._id,
    employeeId: this.employeeId,
    name: this.name,
    email: this.email,
    role: this.roleLabel,
    isActive: this.isActive,
    hasSystemAccess: this.hasSystemAccess,
    department: this.department,
    position: this.position,
    profilePicture: this.profilePicture,
    accountStatus: this.accountStatus,
    eligibleForPayroll: this.eligibleForPayroll,
    lastLogin: this.lastLogin,
    createdAt: this.createdAt
  };
};

// ✅ ADDED: Method to update from employee data (when employee is created)
userSchema.methods.updateFromEmployee = async function(employeeData) {
  if (employeeData.name) this.name = employeeData.name;
  if (employeeData.email) this.email = employeeData.email;
  if (employeeData.department) this.department = employeeData.department;
  if (employeeData.position) this.position = employeeData.position;
  if (employeeData.role) {
    // Handle custom system role
    if (employeeData.customSystemRole) {
      this.role = 'other';
      this.customSystemRole = employeeData.customSystemRole;
    } else {
      this.role = employeeData.role;
    }
  }
  if (employeeData.profilePicture) this.profilePicture = employeeData.profilePicture;
  if (employeeData.hasSystemAccess !== undefined) this.hasSystemAccess = employeeData.hasSystemAccess;
  if (employeeData.isActive !== undefined) this.isActive = employeeData.isActive;
  
  return await this.save();
};

// Method to generate random password
userSchema.statics.generateRandomPassword = function(length = 12) {
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
  let password = '';
  
  // Ensure password has at least one of each required character type
  password += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)];
  password += 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)];
  password += '0123456789'[Math.floor(Math.random() * 10)];
  password += '!@#$%^&*'[Math.floor(Math.random() * 8)];
  
  // Fill the rest with random characters
  for (let i = 4; i < length; i++) {
    password += charset[Math.floor(Math.random() * charset.length)];
  }
  
  // Shuffle the password
  return password.split('').sort(() => Math.random() - 0.5).join('');
};

// ✅ ADDED: Static method to create user from employee data (for frontend)
userSchema.statics.createFromEmployee = async function(employeeData) {
  try {
    // Generate random password
    const tempPassword = 'Temp@123'; // Frontend se aata hai
    
    const userData = {
      name: employeeData.name,
      email: employeeData.email,
      password: tempPassword,
      employeeId: employeeData.employeeId,
      department: employeeData.department || employeeData.customDepartment,
      position: employeeData.position || employeeData.customPosition,
      hasSystemAccess: employeeData.hasSystemAccess !== false,
      isActive: employeeData.isActive !== false,
      temporaryPassword: true,
      tempPassword: tempPassword, // Store original temp password
      createdVia: 'admin-portal'
    };
    
    // Handle role
    if (employeeData.customSystemRole) {
      userData.role = 'other';
      userData.customSystemRole = employeeData.customSystemRole;
    } else if (employeeData.role) {
      userData.role = employeeData.role;
    } else if (employeeData.systemRole) {
      userData.role = employeeData.systemRole;
    }
    
    const user = new this(userData);
    await user.save();
    
    return {
      user: user,
      tempPassword: tempPassword
    };
    
  } catch (error) {
    throw error;
  }
};

// Method to mark welcome email as sent
userSchema.methods.markWelcomeEmailSent = async function() {
  this.welcomeEmailSent = true;
  this.welcomeEmailSentAt = new Date();
  return await this.save();
};

// ✅ ADDED: Method to get temp password (for display in frontend)
userSchema.methods.getTempPassword = function() {
  return this.tempPassword;
};

// Indexes
userSchema.index({ email: 1 });
userSchema.index({ employeeId: 1 });
userSchema.index({ role: 1 });
userSchema.index({ isActive: 1 });
userSchema.index({ hasSystemAccess: 1 }); // ✅ ADDED
userSchema.index({ 'emailNotificationPreferences.passwordReset': 1 });
userSchema.index({ department: 1 }); // ✅ ADDED
userSchema.index({ position: 1 }); // ✅ ADDED
userSchema.index({ createdVia: 1 }); // ✅ ADDED

const User = mongoose.model('User', userSchema);
module.exports = User;