const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const salarySchema = new mongoose.Schema({
  salary: { type: Number, default: 0 }, // ✅ Changed from basicSalary
  fuelAllowance: { type: Number, default: 0 },
  medicalAllowance: { type: Number, default: 0 },
  specialAllowance: { type: Number, default: 0 },
  otherAllowance: { type: Number, default: 0 },
  totalSalary: { type: Number, default: 0 },
  currency: { 
    type: String, 
    default: 'PKR',
    enum: ['PKR', 'USD', 'EUR', 'GBP', 'INR', 'AED', 'SAR']
  },
  salaryFrequency: {
    type: String,
    default: 'monthly',
    enum: ['hourly', 'daily', 'weekly', 'bi-weekly', 'monthly', 'annually']
  }
});

const emergencyContactSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true },
  relation: { 
    type: String, 
    enum: ['parent', 'spouse', 'sibling', 'child', 'friend', 'relative', 'colleague', 'other'],
    default: 'parent'
  }
});

const bankInfoSchema = new mongoose.Schema({
  bankName: { type: String, default: '' },
  bankAccountNumber: { type: String, default: '' },
  bankAccountTitle: { type: String, default: '' },
  bankBranchCode: { type: String, default: '' },
  ibanNumber: { type: String, default: '' }
});

const experienceSchema = new mongoose.Schema({
  company: { type: String, default: '' },
  position: { type: String, default: '' },
  duration: { type: String, default: '' },
  description: { type: String, default: '' }
});

const skillSchema = new mongoose.Schema({
  name: { type: String, required: true },
  level: { 
    type: String, 
    enum: ['beginner', 'intermediate', 'advanced', 'expert'],
    default: 'intermediate'
  }
});

const documentSchema = new mongoose.Schema({
  documentType: { 
    type: String, 
    enum: ['profilePicture', 'cv', 'cnicFront', 'cnicBack', 'degree', 'experienceLetter', 'other'],
    required: true
  },
  fileName: { type: String, required: true },
  filePath: { type: String, required: true },
  fileSize: Number,
  uploadedAt: { type: Date, default: Date.now }
});

const employeeSchema = new mongoose.Schema({
  // ============ BASIC INFORMATION ============
  name: { 
    type: String, 
    required: [true, 'Full name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  fatherName: { 
    type: String, 
    required: [true, 'Father name is required'],
    trim: true,
    maxlength: [100, 'Father name cannot exceed 100 characters']
  },
  email: { 
    type: String, 
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: [100, 'Email cannot exceed 100 characters'],
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters long']
  },
  phone: { 
    type: String, 
    required: [true, 'Phone number is required'],
    trim: true,
    maxlength: [20, 'Phone number cannot exceed 20 characters']
  },
  // ✅ Removed alternatePhone
  idCardNumber: { 
    type: String, 
    required: [true, 'CNIC number is required'],
    unique: true,
    trim: true,
    maxlength: [20, 'CNIC number cannot exceed 20 characters'],
    match: [/^\d{5}-\d{7}-\d{1}$/, 'CNIC must be in format: 12345-1234567-1']
  },
  idCardIssueDate: { 
    type: Date, 
    required: [true, 'CNIC issue date is required']
  },
  idCardExpiryDate: { 
    type: Date, 
    required: [true, 'CNIC expiry date is required']
  },
  dateOfBirth: { 
    type: Date,
    required: [true, 'Date of birth is required']
  },
  gender: { 
    type: String, 
    required: [true, 'Gender is required'],
    enum: ['male', 'female', 'other', 'prefer-not-to-say'],
    default: 'male'
  },
  bloodGroup: { 
    type: String,
    enum: ['', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'],
    default: ''
  },
  maritalStatus: { 
    type: String, 
    required: [true, 'Marital status is required'],
    enum: ['single', 'married', 'divorced', 'widowed', 'separated'],
    default: 'single'
  },

  // ============ EMPLOYMENT INFORMATION ============
  employeeId: { 
    type: String, 
    unique: true,
    index: true,
    default: function() {
      // Auto-generate employee ID: EMP + Year + Random number
      const year = new Date().getFullYear().toString().slice(-2);
      const random = Math.floor(1000 + Math.random() * 9000);
      return `EMP${year}${random}`;
    }
  },
  employeeType: { 
    type: String, 
    required: [true, 'Employee type is required'],
    default: 'permanent'
  },
  customEmployeeType: { type: String }, // ✅ ADDED for custom employee type
  
  department: { 
    type: String, 
    required: [true, 'Department is required'],
    default: 'General'
  },
  customDepartment: { type: String }, // ✅ ADDED for custom department
  
  position: { 
    type: String, 
    required: [true, 'Position is required'],
    default: 'Employee'
  },
  customPosition: { type: String }, // ✅ ADDED for custom position
  
  joiningDate: { 
    type: Date, 
    required: [true, 'Joining date is required']
  },
  probationPeriod: { 
    type: String, 
    default: '3'
  },
  customProbationPeriod: { type: String }, // ✅ ADDED for custom probation
  
  reportingManager: { type: String },
  
  role: { 
    type: String, 
    required: [true, 'Role is required'],
    default: 'employee'
  },
  customSystemRole: { type: String }, // ✅ ADDED for custom system role
  
  isActive: { 
    type: Boolean, 
    default: true 
  },
  hasSystemAccess: { 
    type: Boolean, 
    default: true 
  },

  // ============ ADDRESS INFORMATION ============
  presentAddress: { 
    type: String, 
    required: [true, 'Present address is required'],
    trim: true,
    maxlength: [500, 'Address cannot exceed 500 characters']
  },
  permanentAddress: { type: String, default: '' },
  city: { type: String, default: '' },
  state: { type: String, default: '' },
  country: { 
    type: String, 
    default: 'Pakistan',
    required: [true, 'Country is required']
  },
  postalCode: { type: String, default: '' },

  // ============ EMERGENCY CONTACTS ============
  emergencyContacts: [emergencyContactSchema],

  // ============ SALARY INFORMATION ============
  salary: { type: Number, default: 0 },
  fuelAllowance: { type: Number, default: 0 },
  medicalAllowance: { type: Number, default: 0 },
  specialAllowance: { type: Number, default: 0 },
  otherAllowance: { type: Number, default: 0 },
  totalSalary: { type: Number, default: 0 },
  currency: { 
    type: String, 
    default: 'PKR',
    enum: ['PKR', 'USD', 'EUR', 'GBP', 'AED', 'SAR']
  },
  salaryFrequency: {
    type: String,
    default: 'monthly',
    enum: ['hourly', 'daily', 'weekly', 'bi-weekly', 'monthly', 'annually']
  },

  // ============ BANK INFORMATION ============
  bankName: { type: String, default: '' },
  bankAccountNumber: { type: String, default: '' },
  bankAccountTitle: { type: String, default: '' },
  bankBranchCode: { type: String, default: '' },
  ibanNumber: { type: String, default: '' },

  // ============ ADDITIONAL INFORMATION ============
  qualifications: { type: String },
  experiences: [experienceSchema],
  skills: [skillSchema],

  // ============ DOCUMENTS ============
  documents: [documentSchema],
  profilePicture: { type: String, default: '' },

  // ============ SYSTEM FIELDS ============
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
  updatedAt: { 
    type: Date, 
    default: Date.now 
  },
  createdBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  },
  updatedBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// ============ VIRTUAL FIELDS ============

// Age calculation
employeeSchema.virtual('age').get(function() {
  if (!this.dateOfBirth) return null;
  const today = new Date();
  const birthDate = new Date(this.dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
});

// Employment duration
employeeSchema.virtual('employmentDuration').get(function() {
  if (!this.joiningDate) return null;
  const today = new Date();
  const joinDate = new Date(this.joiningDate);
  const diffTime = Math.abs(today - joinDate);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays < 30) {
    return `${diffDays} days`;
  } else if (diffDays < 365) {
    const months = Math.floor(diffDays / 30);
    return `${months} month${months > 1 ? 's' : ''}`;
  } else {
    const years = Math.floor(diffDays / 365);
    const remainingMonths = Math.floor((diffDays % 365) / 30);
    return `${years} year${years > 1 ? 's' : ''} ${remainingMonths > 0 ? `${remainingMonths} month${remainingMonths > 1 ? 's' : ''}` : ''}`;
  }
});

// Get effective department (custom or default)
employeeSchema.virtual('effectiveDepartment').get(function() {
  return this.customDepartment || this.department;
});

// Get effective position (custom or default)
employeeSchema.virtual('effectivePosition').get(function() {
  return this.customPosition || this.position;
});

// Get effective employee type
employeeSchema.virtual('effectiveEmployeeType').get(function() {
  return this.customEmployeeType || this.employeeType;
});

// Get effective role
employeeSchema.virtual('effectiveRole').get(function() {
  return this.customSystemRole || this.role;
});

// Get full address
employeeSchema.virtual('fullAddress').get(function() {
  const parts = [];
  if (this.presentAddress) parts.push(this.presentAddress);
  if (this.city) parts.push(this.city);
  if (this.state) parts.push(this.state);
  if (this.country) parts.push(this.country);
  if (this.postalCode) parts.push(this.postalCode);
  return parts.join(', ');
});

// Get salary breakdown
employeeSchema.virtual('salaryBreakdown').get(function() {
  return {
    salary: this.salary || 0,
    fuelAllowance: this.fuelAllowance || 0,
    medicalAllowance: this.medicalAllowance || 0,
    specialAllowance: this.specialAllowance || 0,
    otherAllowance: this.otherAllowance || 0,
    total: this.totalSalary || 0,
    currency: this.currency || 'PKR',
    frequency: this.salaryFrequency || 'monthly'
  };
});

// ============ MIDDLEWARE ============

// Hash password before saving
employeeSchema.pre('save', async function(next) {
  // Only hash password if it's modified
  if (!this.isModified('password')) return next();
  
  try {
    // Generate salt
    const salt = await bcrypt.genSalt(10);
    // Hash password
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Calculate total salary before saving
employeeSchema.pre('save', function(next) {
  // Calculate total salary
  const salary = this.salary || 0;
  const fuel = this.fuelAllowance || 0;
  const medical = this.medicalAllowance || 0;
  const special = this.specialAllowance || 0;
  const other = this.otherAllowance || 0;
  
  this.totalSalary = salary + fuel + medical + special + other;
  
  // Validate salary components
  const salaryFields = ['salary', 'fuelAllowance', 'medicalAllowance', 'specialAllowance', 'otherAllowance'];
  for (const field of salaryFields) {
    if (this[field] < 0) {
      return next(new Error(`${field} cannot be negative`));
    }
  }
  
  // Validate CNIC dates
  if (this.idCardIssueDate && this.idCardExpiryDate) {
    const issueDate = new Date(this.idCardIssueDate);
    const expiryDate = new Date(this.idCardExpiryDate);
    
    if (issueDate > expiryDate) {
      return next(new Error('CNIC issue date cannot be after expiry date'));
    }
    
    // Check if CNIC is expired
    const today = new Date();
    if (expiryDate < today) {
      return next(new Error('CNIC has expired'));
    }
  }
  
  // Validate joining date is not in future
  if (this.joiningDate) {
    const joiningDate = new Date(this.joiningDate);
    const today = new Date();
    if (joiningDate > today) {
      return next(new Error('Joining date cannot be in the future'));
    }
  }
  
  // Validate age (18+)
  if (this.dateOfBirth) {
    const dob = new Date(this.dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    const dayDiff = today.getDate() - dob.getDate();
    
    if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
      age--;
    }
    
    if (age < 18) {
      return next(new Error('Employee must be at least 18 years old'));
    }
  }
  
  this.updatedAt = Date.now();
  next();
});

// ============ METHODS ============

// Compare password method
employeeSchema.methods.comparePassword = async function(candidatePassword) {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw error;
  }
};

// Get employee info for response
employeeSchema.methods.getEmployeeInfo = function() {
  return {
    _id: this._id,
    employeeId: this.employeeId,
    name: this.name,
    email: this.email,
    phone: this.phone,
    department: this.effectiveDepartment,
    position: this.effectivePosition,
    role: this.effectiveRole,
    profilePicture: this.profilePicture,
    isActive: this.isActive,
    hasSystemAccess: this.hasSystemAccess
  };
};

// Get full employee details
employeeSchema.methods.getFullDetails = function() {
  return {
    basicInfo: {
      name: this.name,
      fatherName: this.fatherName,
      email: this.email,
      phone: this.phone,
      employeeId: this.employeeId,
      idCardNumber: this.idCardNumber,
      idCardIssueDate: this.idCardIssueDate,
      idCardExpiryDate: this.idCardExpiryDate,
      dateOfBirth: this.dateOfBirth,
      age: this.age,
      gender: this.gender,
      bloodGroup: this.bloodGroup,
      maritalStatus: this.maritalStatus
    },
    employmentInfo: {
      department: this.effectiveDepartment,
      position: this.effectivePosition,
      employeeType: this.effectiveEmployeeType,
      joiningDate: this.joiningDate,
      employmentDuration: this.employmentDuration,
      role: this.effectiveRole,
      reportingManager: this.reportingManager,
      probationPeriod: this.customProbationPeriod || this.probationPeriod,
      isActive: this.isActive,
      hasSystemAccess: this.hasSystemAccess
    },
    addressInfo: {
      presentAddress: this.presentAddress,
      permanentAddress: this.permanentAddress,
      city: this.city,
      state: this.state,
      country: this.country,
      postalCode: this.postalCode,
      fullAddress: this.fullAddress
    },
    emergencyContacts: this.emergencyContacts,
    salaryInfo: this.salaryBreakdown,
    bankInfo: {
      bankName: this.bankName,
      bankAccountNumber: this.bankAccountNumber,
      bankAccountTitle: this.bankAccountTitle,
      bankBranchCode: this.bankBranchCode,
      ibanNumber: this.ibanNumber
    },
    additionalInfo: {
      qualifications: this.qualifications,
      experiences: this.experiences,
      skills: this.skills
    }
  };
};

// ============ STATIC METHODS ============

// Check if email exists
employeeSchema.statics.emailExists = async function(email) {
  const employee = await this.findOne({ email: email.toLowerCase() });
  return { exists: !!employee, employee: employee };
};

// Check if CNIC exists
employeeSchema.statics.cnicExists = async function(cnic) {
  const employee = await this.findOne({ idCardNumber: cnic });
  return { exists: !!employee, employee: employee };
};

// Get employees for payroll
employeeSchema.statics.getPayrollEmployees = function() {
  return this.find({ 
    isActive: true,
    hasSystemAccess: true,
    totalSalary: { $gt: 0 }
  }).select('name employeeId department position totalSalary currency salaryFrequency bankName bankAccountNumber bankAccountTitle');
};

// Search employees
employeeSchema.statics.search = function(query) {
  return this.find({
    $or: [
      { name: { $regex: query, $options: 'i' } },
      { email: { $regex: query, $options: 'i' } },
      { employeeId: { $regex: query, $options: 'i' } },
      { phone: { $regex: query, $options: 'i' } },
      { department: { $regex: query, $options: 'i' } },
      { position: { $regex: query, $options: 'i' } }
    ],
    isActive: true
  }).select('name email phone employeeId department position profilePicture isActive');
};

// Get department statistics
employeeSchema.statics.getDepartmentStats = async function() {
  const stats = await this.aggregate([
    {
      $group: {
        _id: '$department',
        count: { $sum: 1 },
        active: { $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] } },
        avgSalary: { $avg: '$totalSalary' }
      }
    },
    { $sort: { count: -1 } }
  ]);
  
  return stats;
};

// Get role statistics
employeeSchema.statics.getRoleStats = async function() {
  const stats = await this.aggregate([
    {
      $group: {
        _id: '$role',
        count: { $sum: 1 },
        active: { $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] } }
      }
    },
    { $sort: { count: -1 } }
  ]);
  
  return stats;
};

// ============ INDEXES ============

employeeSchema.index({ email: 1 }, { unique: true });
employeeSchema.index({ employeeId: 1 }, { unique: true });
employeeSchema.index({ idCardNumber: 1 }, { unique: true });
employeeSchema.index({ phone: 1 });
employeeSchema.index({ department: 1 });
employeeSchema.index({ role: 1 });
employeeSchema.index({ employeeType: 1 });
employeeSchema.index({ isActive: 1 });
employeeSchema.index({ hasSystemAccess: 1 });
employeeSchema.index({ joiningDate: 1 });
employeeSchema.index({ totalSalary: 1 });
employeeSchema.index({ 'emergencyContacts.phone': 1 });
employeeSchema.index({ name: 'text', email: 'text', employeeId: 'text' });

module.exports = mongoose.model('Employee', employeeSchema);