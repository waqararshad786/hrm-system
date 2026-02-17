const mongoose = require('mongoose');

const bankDetailsSchema = new mongoose.Schema({
  bankName: { type: String, default: '' },
  accountNumber: { type: String, default: '' },
  accountTitle: { type: String, default: '' },
  ifscCode: { type: String, default: '' },
  iban: { type: String, default: '' },
  branch: { type: String, default: '' }
});

const payrollSchema = new mongoose.Schema({
  // ============ EMPLOYEE REFERENCE ============
  employeeId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Employee', // ✅ Changed from 'User' to 'Employee' for consistency
    required: true 
  },
  employeeIdCode: {
  type: String,
  required: true,
  default: function() {
    // Generate from employeeId if available
    return this.employeeId || `EMP${Date.now().toString().slice(-6)}`;
  }
},
  
  // ============ EMPLOYEE INFORMATION (STORED FOR QUICK ACCESS) ============
  employeeName: { 
    type: String, 
    required: [true, 'Employee name is required'],
    trim: true
  },
  employeeDepartment: { 
    type: String, 
    default: 'General'
  },
  employeeEmail: {
    type: String,
    lowercase: true,
    trim: true
  },
  employeePhone: {
    type: String,
    trim: true
  },
  employeeIdCode: {
    type: String, // Employee ID from Employee model
    required: true
  },
  employeePosition: {
    type: String,
    default: 'Employee'
  },
  
  // ============ PAYROLL PERIOD ============
  month: { 
    type: String, 
    required: [true, 'Month is required'],
    enum: [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ]
  },
  year: { 
    type: Number, 
    required: [true, 'Year is required'],
    min: [2000, 'Year must be after 2000'],
    max: [2100, 'Year must be before 2100']
  },
  
  // ============ SALARY BREAKDOWN (FRONTEND COMPATIBLE) ============
  basicSalary: { 
    type: Number, 
    required: true, 
    default: 0,
    min: [0, 'Basic salary cannot be negative']
  },
  netSalary: { 
    type: Number, 
    required: true, 
    default: 0,
    min: [0, 'Net salary cannot be negative']
  },
  grossSalary: {
    type: Number,
    default: 0,
    min: [0, 'Gross salary cannot be negative']
  },
  
  // ============ ALLOWANCES (FRONTEND COMPATIBLE) ============
  hra: { 
    type: Number, 
    default: 0,
    min: [0, 'HRA cannot be negative']
  },
  da: { 
    type: Number, 
    default: 0,
    min: [0, 'DA cannot be negative']
  },
  conveyance: { 
    type: Number, 
    default: 0,
    min: [0, 'Conveyance cannot be negative']
  },
  medicalAllowance: { 
    type: Number, 
    default: 0,
    min: [0, 'Medical allowance cannot be negative']
  },
  specialAllowance: { 
    type: Number, 
    default: 0,
    min: [0, 'Special allowance cannot be negative']
  },
  fuelAllowance: { 
    type: Number, 
    default: 0,
    min: [0, 'Fuel allowance cannot be negative']
  },
  otherAllowance: { 
    type: Number, 
    default: 0,
    min: [0, 'Other allowance cannot be negative']
  },
  
  // ============ DEDUCTIONS (FRONTEND COMPATIBLE) ============
  tds: { 
    type: Number, 
    default: 0,
    min: [0, 'TDS cannot be negative']
  },
  pf: { 
    type: Number, 
    default: 0,
    min: [0, 'PF cannot be negative']
  },
  professionalTax: { 
    type: Number, 
    default: 0,
    min: [0, 'Professional tax cannot be negative']
  },
  totalDeductions: {
    type: Number,
    default: 0,
    min: [0, 'Total deductions cannot be negative']
  },
  
  // ============ PAYMENT INFORMATION (FRONTEND COMPATIBLE) ============
  paymentStatus: { 
    type: String, 
    enum: ['Pending', 'Paid', 'Failed', 'Processed'], // ✅ Added 'Processed'
    default: 'Pending' 
  },
  paymentDate: {
    type: Date,
    validate: {
      validator: function(value) {
        if (!value) return true;
        const today = new Date();
        return value <= today;
      },
      message: 'Payment date cannot be in the future'
    }
  },
  paymentMethod: {
    type: String,
    enum: ['Bank Transfer', 'Cash', 'Cheque', 'Online Payment', 'Pending', 'Other'],
    default: 'Bank Transfer'
  },
  transactionId: {
    type: String,
    trim: true
  },
  paymentNotes: {
    type: String,
    trim: true
  },
  
  // ============ BANK TRANSFER DETAILS (FRONTEND COMPATIBLE) ============
  bankDetails: bankDetailsSchema,
  
  // ============ CURRENCY AND FREQUENCY (FRONTEND COMPATIBLE) ============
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
  
  // ============ BULK PAYMENTS (FRONTEND COMPATIBLE) ============
  bulkPaymentId: {
    type: String,
    trim: true
  },
  batchNumber: {
    type: String,
    trim: true
  },
  isBulkGenerated: {
    type: Boolean,
    default: false
  },
  isBulkPayment: { 
    type: Boolean, 
    default: false 
  },
  
  // ============ ATTENDANCE INFORMATION ============
  attendanceDays: { 
    type: Number, 
    default: 0,
    min: [0, 'Attendance days cannot be negative']
  },
  workingDays: { 
    type: Number, 
    default: 22, // Default working days in a month
    min: [0, 'Working days cannot be negative']
  },
  presentDays: {
    type: Number,
    default: 0,
    min: [0, 'Present days cannot be negative']
  },
  halfDays: {
    type: Number,
    default: 0,
    min: [0, 'Half days cannot be negative']
  },
  leaveDays: {
    type: Number,
    default: 0,
    min: [0, 'Leave days cannot be negative']
  },
  absentDays: {
    type: Number,
    default: 0,
    min: [0, 'Absent days cannot be negative']
  },
  
  // ============ STATUS FOR WORKFLOW ============
  status: { 
    type: String, 
    enum: ['Draft', 'Generated', 'Approved', 'Processed', 'Cancelled', 'Rejected'], 
    default: 'Generated' 
  },
  
  // ============ ADDITIONAL INFORMATION ============
  notes: {
    type: String,
    trim: true
  },
  
  // ============ SYSTEM FIELDS ============
  generatedBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  },
  processedBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // ============ FOR REPORTING ============
  payrollNumber: {
    type: String,
    unique: true,
    default: function() {
      const now = new Date();
      const year = now.getFullYear().toString().slice(-2);
      const month = (now.getMonth() + 1).toString().padStart(2, '0');
      const random = Math.floor(1000 + Math.random() * 9000);
      return `PAY${year}${month}${random}`;
    }
  },
  
  // =========✅ ADDED: IMPORT/EXCEL FIELDS ==========
  isImported: {
    type: Boolean,
    default: false
  },
  importedAt: Date,
  importedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // =========✅ ADDED: MANUAL ADJUSTMENT FIELDS ==========
  isManuallyAdjusted: {
    type: Boolean,
    default: false
  },
  adjustedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  adjustedAt: Date,
  adjustmentReason: String,
  
  // =========✅ ADDED: EMAIL NOTIFICATION FIELDS ==========
  emailSent: {
    type: Boolean,
    default: false
  },
  emailSentAt: Date,
  emailSentTo: String,
  
  // =========✅ ADDED: MANUAL CREATION FIELDS ==========
  isManuallyCreated: {
    type: Boolean,
    default: false
  },
  
  // =========✅ ADDED: DRAFT SAVING FIELD ==========
  isDraft: {
    type: Boolean,
    default: false
  }
  
}, { 
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// ============ VIRTUAL FIELDS ============

// Total deductions (sum of all deductions)
payrollSchema.virtual('totalDeductionsVirtual').get(function() {
  return (this.tds || 0) + (this.pf || 0) + (this.professionalTax || 0);
});

// Total allowances (sum of all allowances)
payrollSchema.virtual('totalAllowances').get(function() {
  return (this.hra || 0) + (this.da || 0) + (this.conveyance || 0) + 
         (this.medicalAllowance || 0) + (this.specialAllowance || 0) +
         (this.fuelAllowance || 0) + (this.otherAllowance || 0);
});

// Total salary components (complete breakdown)
payrollSchema.virtual('totalSalaryComponents').get(function() {
  return {
    basic: this.basicSalary || 0,
    allowances: this.totalAllowances,
    deductions: this.totalDeductionsVirtual,
    net: this.netSalary || 0,
    gross: this.grossSalary || 0,
    currency: this.currency || 'PKR',
    frequency: this.salaryFrequency || 'monthly'
  };
});

// Formatted payment status for frontend display
payrollSchema.virtual('paymentStatusDisplay').get(function() {
  const statusMap = {
    'Pending': '⏳ Pending',
    'Paid': '✅ Paid',
    'Failed': '❌ Failed',
    'Processed': '⚡ Processed'
  };
  return statusMap[this.paymentStatus] || this.paymentStatus;
});

// Formatted payment method for frontend display
payrollSchema.virtual('paymentMethodDisplay').get(function() {
  const methodMap = {
    'Bank Transfer': '🏦 Bank Transfer',
    'Cash': '💵 Cash',
    'Cheque': '📄 Cheque',
    'Online Payment': '🌐 Online Payment',
    'Other': '📝 Other'
  };
  return methodMap[this.paymentMethod] || this.paymentMethod;
});

// Check if salary is paid
payrollSchema.virtual('isPaid').get(function() {
  return this.paymentStatus === 'Paid';
});

// Check if salary is pending
payrollSchema.virtual('isPending').get(function() {
  return this.paymentStatus === 'Pending';
});

// Check if salary is processed
payrollSchema.virtual('isProcessed').get(function() {
  return this.paymentStatus === 'Processed';
});

// Attendance percentage
payrollSchema.virtual('attendancePercentage').get(function() {
  if (!this.workingDays || this.workingDays === 0) return 0;
  return Math.round((this.attendanceDays / this.workingDays) * 100);
});

// Format period (Month Year)
payrollSchema.virtual('periodDisplay').get(function() {
  return `${this.month} ${this.year}`;
});

// Format salary with currency
payrollSchema.virtual('netSalaryDisplay').get(function() {
  const currencySymbols = {
    'PKR': '₨',
    'USD': '$',
    'EUR': '€',
    'GBP': '£',
    'AED': 'د.إ',
    'SAR': 'ر.س'
  };
  const symbol = currencySymbols[this.currency] || this.currency;
  return `${symbol} ${this.netSalary?.toLocaleString() || '0'}`;
});

// Format basic salary with currency
payrollSchema.virtual('basicSalaryDisplay').get(function() {
  const currencySymbols = {
    'PKR': '₨',
    'USD': '$',
    'EUR': '€',
    'GBP': '£',
    'AED': 'د.إ',
    'SAR': 'ر.س'
  };
  const symbol = currencySymbols[this.currency] || this.currency;
  return `${symbol} ${this.basicSalary?.toLocaleString() || '0'}`;
});

// ============ MIDDLEWARE ============

// Pre-save middleware to ensure data consistency
payrollSchema.pre('save', function(next) {
  // Calculate gross salary if not provided
  if (!this.grossSalary || this.grossSalary === 0) {
    this.grossSalary = (this.basicSalary || 0) + this.totalAllowances;
  }
  
  // Calculate net salary if not provided
  if (!this.netSalary || this.netSalary === 0) {
    const totalDeductions = this.totalDeductionsVirtual;
    this.netSalary = this.grossSalary - totalDeductions;
  }
  
  // Calculate total deductions if not provided
  if (!this.totalDeductions || this.totalDeductions === 0) {
    this.totalDeductions = this.totalDeductionsVirtual;
  }
  
  // Ensure net salary is not negative
  if (this.netSalary < 0) {
    this.netSalary = 0;
  }
  
  // Set payment date if status is changed to Paid
  if (this.isModified('paymentStatus') && this.paymentStatus === 'Paid' && !this.paymentDate) {
    this.paymentDate = new Date();
  }
  
  // Generate transaction ID for paid payrolls
  if (this.paymentStatus === 'Paid' && !this.transactionId) {
    const date = new Date();
    const timestamp = date.getTime();
    const random = Math.floor(1000 + Math.random() * 9000);
    this.transactionId = `TRX${timestamp}${random}`;
  }
  
  this.updatedAt = new Date();
  next();
});

// ============ METHODS ============

// Method to get payroll summary for frontend
payrollSchema.methods.getPayrollSummary = function() {
  return {
    payrollId: this._id,
    payrollNumber: this.payrollNumber,
    employee: {
      name: this.employeeName,
      id: this.employeeIdCode,
      department: this.employeeDepartment,
      position: this.employeePosition,
      email: this.employeeEmail,
      phone: this.employeePhone
    },
    period: {
      month: this.month,
      year: this.year,
      display: this.periodDisplay
    },
    salary: {
      basic: this.basicSalary,
      allowances: this.totalAllowances,
      deductions: this.totalDeductionsVirtual,
      gross: this.grossSalary,
      net: this.netSalary,
      currency: this.currency,
      frequency: this.salaryFrequency,
      netDisplay: this.netSalaryDisplay,
      basicDisplay: this.basicSalaryDisplay
    },
    payment: {
      status: this.paymentStatus,
      statusDisplay: this.paymentStatusDisplay,
      method: this.paymentMethod,
      methodDisplay: this.paymentMethodDisplay,
      date: this.paymentDate,
      transactionId: this.transactionId,
      notes: this.paymentNotes,
      isPaid: this.isPaid,
      isPending: this.isPending
    },
    bankDetails: this.bankDetails,
    attendance: {
      days: this.attendanceDays,
      workingDays: this.workingDays,
      percentage: this.attendancePercentage,
      present: this.presentDays,
      halfDays: this.halfDays,
      leaves: this.leaveDays,
      absent: this.absentDays
    },
    metadata: {
      status: this.status,
      generatedBy: this.generatedBy,
      processedBy: this.processedBy,
      isBulkGenerated: this.isBulkGenerated,
      isBulkPayment: this.isBulkPayment,
      isImported: this.isImported,
      isManuallyAdjusted: this.isManuallyAdjusted,
      isManuallyCreated: this.isManuallyCreated,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    }
  };
};

// Method to mark as paid
payrollSchema.methods.markAsPaid = function(paymentMethod, transactionId, notes) {
  this.paymentStatus = 'Paid';
  this.paymentDate = new Date();
  this.paymentMethod = paymentMethod || 'Bank Transfer';
  this.transactionId = transactionId || `TRX${Date.now()}${Math.floor(Math.random() * 1000)}`;
  this.paymentNotes = notes || '';
  return this.save();
};

// Method to mark as processed
payrollSchema.methods.markAsProcessed = function(processedBy) {
  this.paymentStatus = 'Processed';
  this.processedBy = processedBy;
  return this.save();
};

// ============ STATIC METHODS ============

// Find payroll by employee, month, year
payrollSchema.statics.findByEmployeeAndPeriod = function(employeeId, month, year) {
  return this.findOne({ employeeId, month, year });
};

// Find payrolls by payment status
payrollSchema.statics.findByPaymentStatus = function(status) {
  return this.find({ paymentStatus: status });
};

// Find payrolls by department
payrollSchema.statics.findByDepartment = function(department) {
  return this.find({ employeeDepartment: department });
};

// Find payrolls by period
payrollSchema.statics.findByPeriod = function(month, year) {
  return this.find({ month, year });
};

// Find pending payrolls for bulk payment
payrollSchema.statics.findPendingForBulkPayment = function(department) {
  const filter = { paymentStatus: 'Pending' };
  if (department && department !== 'all') {
    filter.employeeDepartment = department;
  }
  return this.find(filter).populate('employeeId', 'name email bankInfo');
};

// Generate payroll report for period
payrollSchema.statics.generateReport = async function(month, year, department) {
  const filter = { month, year };
  if (department && department !== 'all') {
    filter.employeeDepartment = department;
  }
  
  return this.aggregate([
    { $match: filter },
    {
      $group: {
        _id: null,
        totalPayrolls: { $sum: 1 },
        totalAmount: { $sum: '$netSalary' },
        avgSalary: { $avg: '$netSalary' },
        pendingCount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Pending'] }, 1, 0] } },
        paidCount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, 1, 0] } },
        failedCount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Failed'] }, 1, 0] } },
        byDepartment: { 
          $push: {
            department: '$employeeDepartment',
            amount: '$netSalary',
            status: '$paymentStatus'
          }
        }
      }
    }
  ]);
};

// Check if payroll exists for employee and period
payrollSchema.statics.exists = async function(employeeId, month, year) {
  const payroll = await this.findOne({ employeeId, month, year });
  return !!payroll;
};

// Get payroll statistics
payrollSchema.statics.getStatistics = async function(month, year) {
  const filter = {};
  if (month && month !== 'all') filter.month = month;
  if (year) filter.year = parseInt(year);
  
  return this.aggregate([
    { $match: filter },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        totalAmount: { $sum: '$netSalary' },
        avgSalary: { $avg: '$netSalary' },
        maxSalary: { $max: '$netSalary' },
        minSalary: { $min: '$netSalary' },
        pending: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Pending'] }, 1, 0] } },
        paid: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, 1, 0] } },
        failed: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Failed'] }, 1, 0] } },
        byDepartment: {
          $push: {
            department: '$employeeDepartment',
            salary: '$netSalary',
            status: '$paymentStatus'
          }
        }
      }
    }
  ]);
};

// ============ INDEXES ============

payrollSchema.index({ employeeId: 1, month: 1, year: 1 }, { unique: true });
payrollSchema.index({ month: 1, year: 1 });
payrollSchema.index({ paymentStatus: 1 });
payrollSchema.index({ employeeDepartment: 1 });
payrollSchema.index({ payrollNumber: 1 }, { unique: true });
payrollSchema.index({ transactionId: 1 });
payrollSchema.index({ paymentDate: 1 });
payrollSchema.index({ createdAt: 1 });
payrollSchema.index({ updatedAt: 1 });
payrollSchema.index({ generatedBy: 1 });
payrollSchema.index({ processedBy: 1 });
payrollSchema.index({ isBulkPayment: 1 });
payrollSchema.index({ isImported: 1 });

// Compound indexes for common queries
payrollSchema.index({ month: 1, year: 1, paymentStatus: 1 });
payrollSchema.index({ employeeDepartment: 1, month: 1, year: 1 });
payrollSchema.index({ employeeId: 1, createdAt: -1 });
payrollSchema.index({ netSalary: 1 });

module.exports = mongoose.model('Payroll', payrollSchema);