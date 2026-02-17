// controllers/adminPayrollController.js
const Payroll = require('../models/Payroll');
const Employee = require('../models/Employee');
const User = require('../models/User');
const mongoose = require('mongoose');
const excel = require('exceljs');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

console.log('✅✅✅ ADMIN PAYROLL CONTROLLER LOADED ✅✅✅');

// ===== HELPER FUNCTIONS =====
const calculateDeductions = (basicSalary, attendanceDays, totalDaysInMonth) => {
  const dailyRate = basicSalary / totalDaysInMonth;
  const absentDays = totalDaysInMonth - attendanceDays;
  const absenceDeduction = absentDays * dailyRate;
  
  return {
    absenceDeduction,
    tax: basicSalary * 0.1, // 10% tax (adjust as needed)
    otherDeductions: 0
  };
};

const calculateAllowances = (employee, attendanceDays) => {
  return {
    hra: employee.salaryInfo?.hra || 0,
    da: employee.salaryInfo?.da || 0,
    conveyance: employee.salaryInfo?.conveyance || 0,
    medicalAllowance: employee.salaryInfo?.medicalAllowance || 0,
    specialAllowance: employee.salaryInfo?.specialAllowance || 0,
    attendanceBonus: attendanceDays >= 26 ? 1000 : 0
  };
};

const generatePayrollNumber = async () => {
  const lastPayroll = await Payroll.findOne().sort({ createdAt: -1 });
  let lastNumber = 1000;
  
  if (lastPayroll && lastPayroll.payrollNumber) {
    const match = lastPayroll.payrollNumber.match(/PR(\d+)/);
    if (match) {
      lastNumber = parseInt(match[1]) + 1;
    }
  }
  
  return `PR${lastNumber.toString().padStart(4, '0')}`;
};

// ===== GET ALL PAYROLLS WITH FILTERS =====
exports.getAllPayrolls = async (req, res) => {
  try {
    const {
      year,
      month = 'all',
      status = 'all',
      page = 1,
      limit = 10,
      search = ''
    } = req.query;
    
    console.log('🔍 Fetching payrolls with filters:', { year, month, status, page, limit, search });
    
    let filter = {};
    
    // Year filter
    if (year && year !== 'all') {
      filter.year = parseInt(year);
    }
    
    // Month filter
    if (month && month !== 'all') {
      filter.month = month;
    }
    
    // Status filter
    if (status && status !== 'all') {
      filter.paymentStatus = status;
    }
    
    // Search filter
    if (search && search.trim() !== '') {
      const searchRegex = { $regex: search.trim(), $options: 'i' };
      filter.$or = [
        { employeeName: searchRegex },
        { employeeId: searchRegex },
        { 'employeeDetails.name': searchRegex }
      ];
    }
    
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    console.log('🔍 MongoDB filter:', JSON.stringify(filter, null, 2));
    
    const [payrolls, total] = await Promise.all([
      Payroll.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Payroll.countDocuments(filter)
    ]);
    
    // Calculate statistics
    const stats = await Payroll.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: '$netSalary' },
          totalPayrolls: { $sum: 1 },
          pendingPayments: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'Pending'] }, 1, 0] }
          },
          paidPayments: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, 1, 0] }
          },
          failedPayments: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'Failed'] }, 1, 0] }
          },
          averageSalary: { $avg: '$netSalary' }
        }
      }
    ]);
    
    console.log('✅ Found payrolls:', payrolls.length);
    
    res.status(200).json({
      success: true,
      data: payrolls,
      total,
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
      stats: stats[0] || {
        totalAmount: 0,
        totalPayrolls: 0,
        pendingPayments: 0,
        paidPayments: 0,
        failedPayments: 0,
        averageSalary: 0
      }
    });
    
  } catch (error) {
    console.error('❌ Get all payrolls error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error fetching payrolls'
    });
  }
};

// ===== GET PAYROLL STATISTICS =====
exports.getPayrollStatistics = async (req, res) => {
  try {
    const { year, month } = req.query;
    
    let filter = {};
    if (year) filter.year = parseInt(year);
    if (month && month !== 'all') filter.month = month;
    
    const stats = await Payroll.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalPayrolls: { $sum: 1 },
          pendingPayments: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'Pending'] }, 1, 0] }
          },
          paidPayments: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, 1, 0] }
          },
          failedPayments: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'Failed'] }, 1, 0] }
          },
          totalAmount: { $sum: '$netSalary' },
          averageSalary: { $avg: '$netSalary' }
        }
      }
    ]);
    
    res.status(200).json({
      success: true,
      data: stats[0] || {
        totalPayrolls: 0,
        pendingPayments: 0,
        paidPayments: 0,
        failedPayments: 0,
        totalAmount: 0,
        averageSalary: 0
      }
    });
    
  } catch (error) {
    console.error('❌ Get payroll statistics error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error fetching payroll statistics'
    });
  }
};

// ===== GET MONTHS AND YEARS =====
exports.getMonthsYears = async (req, res) => {
  try {
    const monthsYears = await Payroll.aggregate([
      {
        $group: {
          _id: null,
          months: { $addToSet: '$month' },
          years: { $addToSet: '$year' }
        }
      }
    ]);
    
    // If no data exists, return current year and months
    if (monthsYears.length === 0) {
      const currentYear = new Date().getFullYear();
      const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
      
      return res.status(200).json({
        success: true,
        data: { months, years: [currentYear] }
      });
    }
    
    // Sort months in order
    const monthOrder = {
      'January': 1, 'February': 2, 'March': 3, 'April': 4, 'May': 5, 'June': 6,
      'July': 7, 'August': 8, 'September': 9, 'October': 10, 'November': 11, 'December': 12
    };
    
    const months = monthsYears[0].months.sort((a, b) => monthOrder[a] - monthOrder[b]);
    const years = monthsYears[0].years.sort((a, b) => b - a);
    
    res.status(200).json({
      success: true,
      data: { months, years }
    });
    
  } catch (error) {
    console.error('❌ Get months years error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error fetching months and years'
    });
  }
};

// ===== GENERATE INDIVIDUAL PAYROLL =====
// Payroll controller - generateIndividualPayroll function
exports.generateIndividualPayroll = async (req, res) => {
  try {
    const { employeeId, employeeIdCode, employeeName, employeeDepartment, month, year, bankDetails } = req.body;

    // Validate required fields
    if (!employeeId || !employeeName || !month || !year) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: employeeId, employeeName, month, year are required'
      });
    }

    // ✅ CRITICAL FIX: Ensure employeeIdCode is provided
    // If not provided in request, generate it from employeeId
    let finalEmployeeIdCode = employeeIdCode;
    if (!finalEmployeeIdCode || finalEmployeeIdCode.trim() === '') {
      // Try to get from employee data if available
      try {
        const employee = await Employee.findById(employeeId);
        if (employee && employee.employeeId) {
          finalEmployeeIdCode = employee.employeeId;
        } else {
          // Generate a default code
          finalEmployeeIdCode = `EMP${employeeId.slice(-6)}`;
        }
      } catch (err) {
        // If can't fetch employee, generate from ID
        finalEmployeeIdCode = `EMP${employeeId.slice(-6)}`;
      }
    }

    // Check if payroll already exists for this employee for the given month/year
    const existingPayroll = await Payroll.findOne({
      employeeId: employeeId,
      month: month,
      year: year
    });

    if (existingPayroll) {
      return res.status(400).json({
        success: false,
        error: `Payroll already exists for ${employeeName} for ${month} ${year}`
      });
    }

    // Calculate salary components (you can adjust these based on your business logic)
    const basicSalary = req.body.basicSalary || 30000;
    const hra = req.body.hra || basicSalary * 0.4; // 40% of basic
    const da = req.body.da || basicSalary * 0.2;   // 20% of basic
    const conveyance = req.body.conveyance || 1600;
    const medicalAllowance = req.body.medicalAllowance || 1250;
    const specialAllowance = req.body.specialAllowance || 0;
    
    // Calculate deductions
    const tds = req.body.tds || basicSalary * 0.1; // 10% TDS
    const pf = req.body.pf || basicSalary * 0.12;  // 12% PF
    const professionalTax = req.body.professionalTax || 200;
    
    // Calculate net salary
    const grossSalary = basicSalary + hra + da + conveyance + medicalAllowance + specialAllowance;
    const totalDeductions = tds + pf + professionalTax;
    const netSalary = req.body.netSalary || (grossSalary - totalDeductions);

    // Create new payroll
   // Create new payroll
const newPayroll = new Payroll({
  employeeId: employeeId,
  employeeIdCode: finalEmployeeIdCode,
  employeeName: employeeName,
  employeeDepartment: employeeDepartment || 'General',
  month: month,
  year: year,
  basicSalary: basicSalary,
  netSalary: netSalary,
  hra: hra,
  da: da,
  conveyance: conveyance,
  medicalAllowance: medicalAllowance,
  specialAllowance: specialAllowance,
  tds: tds,
  pf: pf,
  professionalTax: professionalTax,
  paymentStatus: 'Pending',
  paymentMethod: req.body.paymentMethod || 'Bank Transfer', // ✅ FIXED
  paymentDate: null,
  transactionId: '',
  bankDetails: bankDetails || null,
  notes: req.body.notes || '',
  createdBy: req.user ? req.user._id : null
});

    // Save to database
    await newPayroll.save();

    // Send success response
    res.status(201).json({
      success: true,
      message: 'Payroll generated successfully',
      data: newPayroll
    });

  } catch (error) {
    console.error('Payroll generation error:', error);
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({
        success: false,
        error: `Payroll validation failed: ${messages.join(', ')}`
      });
    }
    
    // Handle duplicate key errors
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        error: 'Duplicate payroll entry'
      });
    }
    
    // General error
    res.status(500).json({
      success: false,
      error: 'Server error during payroll generation',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};
// ===== BULK GENERATE PAYROLL =====
// Bulk generate payroll function
exports.bulkGeneratePayroll = async (req, res) => {
  try {
    const { employees, month, year } = req.body;

    if (!employees || !Array.isArray(employees) || employees.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Employees array is required and must not be empty'
      });
    }

    if (!month || !year) {
      return res.status(400).json({
        success: false,
        error: 'Month and year are required'
      });
    }

    const results = {
      success: [],
      failed: []
    };

    // Process each employee
    for (const emp of employees) {
      try {
        // ✅ CRITICAL FIX: Ensure employeeIdCode for each employee
        let employeeIdCode = emp.employeeIdCode;
        if (!employeeIdCode || employeeIdCode.trim() === '') {
          // Try to get from employee data
          const employee = await Employee.findById(emp.employeeId);
          if (employee && employee.employeeId) {
            employeeIdCode = employee.employeeId;
          } else {
            employeeIdCode = `EMP${emp.employeeId.slice(-6)}`;
          }
        }

        // Check if payroll already exists
        const existingPayroll = await Payroll.findOne({
          employeeId: emp.employeeId,
          month: month,
          year: year
        });

        if (existingPayroll) {
          results.failed.push({
            employeeId: emp.employeeId,
            employeeName: emp.employeeName,
            error: `Payroll already exists for ${month} ${year}`
          });
          continue;
        }

        // Calculate salary (similar to individual function)
        const basicSalary = emp.basicSalary || 30000;
        const hra = emp.hra || basicSalary * 0.4;
        const da = emp.da || basicSalary * 0.2;
        const conveyance = emp.conveyance || 1600;
        const medicalAllowance = emp.medicalAllowance || 1250;
        const specialAllowance = emp.specialAllowance || 0;
        const tds = emp.tds || basicSalary * 0.1;
        const pf = emp.pf || basicSalary * 0.12;
        const professionalTax = emp.professionalTax || 200;
        
        const grossSalary = basicSalary + hra + da + conveyance + medicalAllowance + specialAllowance;
        const totalDeductions = tds + pf + professionalTax;
        const netSalary = emp.netSalary || (grossSalary - totalDeductions);

        // Create payroll
        const newPayroll = new Payroll({
          employeeId: emp.employeeId,
          employeeIdCode: employeeIdCode, // ✅ Use validated code
          employeeName: emp.employeeName,
          employeeDepartment: emp.department || 'General',
          month: month,
          year: year,
          basicSalary: basicSalary,
          netSalary: netSalary,
          hra: hra,
          da: da,
          conveyance: conveyance,
          medicalAllowance: medicalAllowance,
          specialAllowance: specialAllowance,
          tds: tds,
          pf: pf,
          professionalTax: professionalTax,
          paymentStatus: 'Pending',
          bankDetails: emp.bankDetails || null,
          notes: emp.notes || '',
          createdBy: req.user ? req.user._id : null
        });

        await newPayroll.save();
        
        results.success.push({
          employeeId: emp.employeeId,
          employeeName: emp.employeeName,
          payrollId: newPayroll._id
        });

      } catch (error) {
        console.error(`Error processing employee ${emp.employeeId}:`, error);
        results.failed.push({
          employeeId: emp.employeeId,
          employeeName: emp.employeeName,
          error: error.message
        });
      }
    }

    // Send response
    res.status(200).json({
      success: true,
      message: `Processed ${results.success.length} payrolls successfully, ${results.failed.length} failed`,
      data: results
    });

  } catch (error) {
    console.error('Bulk payroll generation error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error during bulk payroll generation',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// ===== UPDATE PAYROLL STATUS =====
exports.updatePayrollStatus = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const { id } = req.params;
    const { paymentStatus, paymentDate, paymentMethod, transactionId, paymentNotes } = req.body;
    
    console.log('🔄 Updating payroll status:', { id, paymentStatus });
    
    if (!paymentStatus || !['Pending', 'Paid', 'Failed'].includes(paymentStatus)) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        error: 'Valid payment status is required (Pending, Paid, Failed)'
      });
    }
    
    const payroll = await Payroll.findById(id).session(session);
    if (!payroll) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    // Update payroll
    payroll.paymentStatus = paymentStatus;
    
    if (paymentStatus === 'Paid') {
      payroll.paymentDate = paymentDate || new Date();
      payroll.paymentMethod = paymentMethod || payroll.paymentMethod || 'Bank Transfer';
      payroll.transactionId = transactionId || `TRX${Date.now()}`;
      payroll.paymentNotes = paymentNotes || payroll.paymentNotes;
    }
    
    payroll.updatedAt = new Date();
    await payroll.save({ session });
    
    await session.commitTransaction();
    
    console.log('✅ Payroll status updated:', payroll._id);
    
    res.status(200).json({
      success: true,
      message: `Payroll status updated to ${paymentStatus}`,
      data: payroll
    });
    
  } catch (error) {
    await session.abortTransaction();
    console.error('❌ Update payroll status error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        error: 'Invalid payroll ID'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error updating payroll status'
    });
  } finally {
    session.endSession();
  }
};

// ===== BANK TRANSFER PAYMENT =====
exports.processBankTransfer = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const { id } = req.params;
    const {
      paymentStatus = 'Paid',
      paymentDate = new Date(),
      paymentMethod = 'Bank Transfer',
      transactionId,
      paymentNotes,
      bankDetails
    } = req.body;
    
    console.log('🏦 Processing bank transfer for payroll:', id);
    
    const payroll = await Payroll.findById(id).session(session);
    if (!payroll) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    // Update payroll with bank transfer details
    payroll.paymentStatus = paymentStatus;
    payroll.paymentDate = paymentDate;
    payroll.paymentMethod = paymentMethod;
    payroll.transactionId = transactionId || `TRX${Date.now()}${Math.floor(Math.random() * 1000)}`;
    payroll.paymentNotes = paymentNotes || `Bank transfer to ${bankDetails?.bankName || 'bank'}`;
    
    if (bankDetails) {
      payroll.bankDetails = {
        ...payroll.bankDetails,
        ...bankDetails
      };
    }
    
    payroll.updatedAt = new Date();
    await payroll.save({ session });
    
    await session.commitTransaction();
    
    console.log('✅ Bank transfer processed:', payroll._id);
    
    res.status(200).json({
      success: true,
      message: 'Bank transfer processed successfully',
      data: {
        payrollId: payroll._id,
        transactionId: payroll.transactionId,
        amount: payroll.netSalary,
        paymentStatus: payroll.paymentStatus,
        paymentDate: payroll.paymentDate
      }
    });
    
  } catch (error) {
    await session.abortTransaction();
    console.error('❌ Bank transfer error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        error: 'Invalid payroll ID'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error processing bank transfer'
    });
  } finally {
    session.endSession();
  }
};

// ===== BULK PAYMENT PROCESSING =====
exports.processBulkPayment = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const { id } = req.params;
    const {
      paymentStatus = 'Paid',
      paymentDate = new Date(),
      paymentMethod = 'Bank Transfer',
      transactionId,
      paymentNotes,
      bankDetails
    } = req.body;
    
    console.log('💰 Processing bulk payment for payroll:', id);
    
    const payroll = await Payroll.findById(id).session(session);
    if (!payroll) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    // Update payroll with bulk payment details
    payroll.paymentStatus = paymentStatus;
    payroll.paymentDate = paymentDate;
    payroll.paymentMethod = paymentMethod;
    payroll.transactionId = transactionId;
    payroll.paymentNotes = `Bulk payment via ${paymentMethod}. ${paymentNotes || ''}`;
    
    if (bankDetails) {
      payroll.bankDetails = {
        ...payroll.bankDetails,
        ...bankDetails
      };
    }
    
    payroll.updatedAt = new Date();
    await payroll.save({ session });
    
    await session.commitTransaction();
    
    console.log('✅ Bulk payment processed:', payroll._id);
    
    res.status(200).json({
      success: true,
      message: 'Bulk payment processed successfully',
      data: payroll
    });
    
  } catch (error) {
    await session.abortTransaction();
    console.error('❌ Bulk payment error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        error: 'Invalid payroll ID'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error processing bulk payment'
    });
  } finally {
    session.endSession();
  }
};

// ===== UPDATE PAYROLL DETAILS =====
exports.updatePayroll = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const { id } = req.params;
    const updates = req.body;
    
    console.log('✏️ Updating payroll details:', id);
    
    const payroll = await Payroll.findById(id).session(session);
    if (!payroll) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    // Allowed fields to update
    const allowedUpdates = [
      'basicSalary',
      'netSalary',
      'hra',
      'da',
      'conveyance',
      'medicalAllowance',
      'specialAllowance',
      'tds',
      'pf',
      'professionalTax',
      'notes',
      'bankDetails'
    ];
    
    // Update fields
    allowedUpdates.forEach(field => {
      if (updates[field] !== undefined) {
        payroll[field] = updates[field];
      }
    });
    
    // Recalculate net salary if basic salary or allowances/deductions changed
    if (updates.basicSalary || updates.hra || updates.da || updates.conveyance || 
        updates.medicalAllowance || updates.specialAllowance || 
        updates.tds || updates.pf || updates.professionalTax) {
      
      const totalAllowances = (payroll.hra || 0) + (payroll.da || 0) + 
                             (payroll.conveyance || 0) + (payroll.medicalAllowance || 0) + 
                             (payroll.specialAllowance || 0);
      
      const totalDeductions = (payroll.tds || 0) + (payroll.pf || 0) + 
                             (payroll.professionalTax || 0);
      
      payroll.netSalary = (payroll.basicSalary || 0) + totalAllowances - totalDeductions;
    }
    
    payroll.updatedAt = new Date();
    await payroll.save({ session });
    
    await session.commitTransaction();
    
    console.log('✅ Payroll updated:', payroll._id);
    
    res.status(200).json({
      success: true,
      message: 'Payroll updated successfully',
      data: payroll
    });
    
  } catch (error) {
    await session.abortTransaction();
    console.error('❌ Update payroll error:', error);
    
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        error: error.message
      });
    }
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        error: 'Invalid payroll ID'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error updating payroll'
    });
  } finally {
    session.endSession();
  }
};

// ===== DELETE PAYROLL =====
exports.deletePayroll = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const { id } = req.params;
    
    console.log('🗑️ Deleting payroll:', id);
    
    const payroll = await Payroll.findById(id).session(session);
    if (!payroll) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    // Check if payroll is already paid
    if (payroll.paymentStatus === 'Paid') {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        error: 'Cannot delete a paid payroll'
      });
    }
    
    await Payroll.findByIdAndDelete(id).session(session);
    await session.commitTransaction();
    
    console.log('✅ Payroll deleted:', id);
    
    res.status(200).json({
      success: true,
      message: 'Payroll deleted successfully',
      data: {
        payrollId: id,
        employeeName: payroll.employeeName,
        month: payroll.month,
        year: payroll.year
      }
    });
    
  } catch (error) {
    await session.abortTransaction();
    console.error('❌ Delete payroll error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        error: 'Invalid payroll ID'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error deleting payroll'
    });
  } finally {
    session.endSession();
  }
};

// ===== EXPORT PAYROLL TO EXCEL =====
exports.exportPayrollToExcel = async (req, res) => {
  try {
    const { year, month, status } = req.query;
    
    console.log('📊 Exporting payroll to Excel:', { year, month, status });
    
    let filter = {};
    if (year && year !== 'all') filter.year = parseInt(year);
    if (month && month !== 'all') filter.month = month;
    if (status && status !== 'all') filter.paymentStatus = status;
    
    const payrolls = await Payroll.find(filter).lean();
    
    if (payrolls.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No payroll data found for export'
      });
    }
    
    // Create workbook
    const workbook = new excel.Workbook();
    const worksheet = workbook.addWorksheet('Payroll Records');
    
    // Define columns
    worksheet.columns = [
      { header: 'SR #', key: 'sr', width: 5 },
      { header: 'Employee ID', key: 'employeeId', width: 12 },
      { header: 'Employee Name', key: 'employeeName', width: 20 },
      { header: 'Department', key: 'employeeDepartment', width: 15 },
      { header: 'Month', key: 'month', width: 10 },
      { header: 'Year', key: 'year', width: 8 },
      { header: 'Basic Salary', key: 'basicSalary', width: 12 },
      { header: 'Net Salary', key: 'netSalary', width: 12 },
      { header: 'Status', key: 'paymentStatus', width: 10 },
      { header: 'Payment Date', key: 'paymentDate', width: 12 },
      { header: 'Payment Method', key: 'paymentMethod', width: 15 },
      { header: 'Bank Name', key: 'bankName', width: 15 },
      { header: 'Account Number', key: 'accountNumber', width: 15 },
      { header: 'Transaction ID', key: 'transactionId', width: 20 },
      { header: 'HRA', key: 'hra', width: 10 },
      { header: 'DA', key: 'da', width: 10 },
      { header: 'Conveyance', key: 'conveyance', width: 12 },
      { header: 'Medical Allowance', key: 'medicalAllowance', width: 18 },
      { header: 'Special Allowance', key: 'specialAllowance', width: 18 },
      { header: 'TDS', key: 'tds', width: 10 },
      { header: 'PF', key: 'pf', width: 10 },
      { header: 'Professional Tax', key: 'professionalTax', width: 16 },
      { header: 'Remarks', key: 'notes', width: 25 },
      { header: 'Generated At', key: 'createdAt', width: 20 },
      { header: 'Updated At', key: 'updatedAt', width: 20 }
    ];
    
    // Add rows
    payrolls.forEach((payroll, index) => {
      worksheet.addRow({
        sr: index + 1,
        employeeId: payroll.employeeId || '',
        employeeName: payroll.employeeName || '',
        employeeDepartment: payroll.employeeDepartment || '',
        month: payroll.month || '',
        year: payroll.year || '',
        basicSalary: payroll.basicSalary || 0,
        netSalary: payroll.netSalary || 0,
        paymentStatus: payroll.paymentStatus || 'Pending',
        paymentDate: payroll.paymentDate ? new Date(payroll.paymentDate).toLocaleDateString() : '',
        paymentMethod: payroll.paymentMethod || '',
        bankName: payroll.bankDetails?.bankName || '',
        accountNumber: payroll.bankDetails?.accountNumber || '',
        transactionId: payroll.transactionId || '',
        hra: payroll.hra || 0,
        da: payroll.da || 0,
        conveyance: payroll.conveyance || 0,
        medicalAllowance: payroll.medicalAllowance || 0,
        specialAllowance: payroll.specialAllowance || 0,
        tds: payroll.tds || 0,
        pf: payroll.pf || 0,
        professionalTax: payroll.professionalTax || 0,
        notes: payroll.notes || '',
        createdAt: new Date(payroll.createdAt).toLocaleString(),
        updatedAt: new Date(payroll.updatedAt).toLocaleString()
      });
    });
    
    // Style header row
    worksheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: '2E86C1' }
      };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    });
    
    // Format currency columns
    [7, 8, 15, 16, 17, 18, 19, 20, 21, 22].forEach(colIndex => {
      worksheet.getColumn(colIndex).numFmt = '#,##0';
    });
    
    // Generate filename
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `payroll-export-${timestamp}.xlsx`;
    
    // Write to buffer
    const buffer = await workbook.xlsx.writeBuffer();
    
    // Set response headers
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    
    res.status(200).send(buffer);
    
  } catch (error) {
    console.error('❌ Export payroll to Excel error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error exporting payroll data'
    });
  }
};

// ===== IMPORT PAYROLL FROM EXCEL =====
exports.importPayrollFromExcel = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    console.log('📥 Importing payroll from Excel');
    
    // Check if file exists
    if (!req.file) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        error: 'Excel file is required'
      });
    }
    
    const workbook = new excel.Workbook();
    await workbook.xlsx.load(req.file.buffer);
    
    const worksheet = workbook.getWorksheet(1);
    if (!worksheet) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        error: 'No worksheet found in Excel file'
      });
    }
    
    const results = {
      created: 0,
      updated: 0,
      failed: 0,
      errors: []
    };
    
    // Start from row 2 (skip header)
    for (let i = 2; i <= worksheet.rowCount; i++) {
      const row = worksheet.getRow(i);
      
      try {
        const employeeId = row.getCell(2).value?.toString().trim();
        const employeeName = row.getCell(3).value?.toString().trim();
        const month = row.getCell(5).value?.toString().trim();
        const year = parseInt(row.getCell(6).value) || new Date().getFullYear();
        
        // Validate required fields
        if (!employeeId || !employeeName || !month) {
          results.failed++;
          results.errors.push(`Row ${i}: Missing required fields`);
          continue;
        }
        
        // Check if payroll exists
        const existingPayroll = await Payroll.findOne({
          employeeId,
          month,
          year
        }).session(session);
        
        const payrollData = {
          employeeId,
          employeeName,
          employeeDepartment: row.getCell(4).value?.toString().trim() || 'General',
          month,
          year,
          basicSalary: parseFloat(row.getCell(7).value) || 0,
          netSalary: parseFloat(row.getCell(8).value) || 0,
          paymentStatus: row.getCell(9).value?.toString().trim() || 'Pending',
          paymentDate: row.getCell(10).value ? new Date(row.getCell(10).value) : undefined,
          paymentMethod: row.getCell(11).value?.toString().trim() || 'Bank Transfer',
          bankDetails: {
            bankName: row.getCell(12).value?.toString().trim() || '',
            accountNumber: row.getCell(13).value?.toString().trim() || '',
            ifscCode: row.getCell(14).value?.toString().trim() || ''
          },
          transactionId: row.getCell(14).value?.toString().trim() || '',
          hra: parseFloat(row.getCell(15).value) || 0,
          da: parseFloat(row.getCell(16).value) || 0,
          conveyance: parseFloat(row.getCell(17).value) || 0,
          medicalAllowance: parseFloat(row.getCell(18).value) || 0,
          specialAllowance: parseFloat(row.getCell(19).value) || 0,
          tds: parseFloat(row.getCell(20).value) || 0,
          pf: parseFloat(row.getCell(21).value) || 0,
          professionalTax: parseFloat(row.getCell(22).value) || 0,
          notes: row.getCell(23).value?.toString().trim() || '',
          createdBy: req.user?._id || 'admin'
        };
        
        if (existingPayroll) {
          // Update existing payroll
          Object.assign(existingPayroll, payrollData);
          await existingPayroll.save({ session });
          results.updated++;
        } else {
          // Create new payroll
          await Payroll.create([payrollData], { session });
          results.created++;
        }
        
      } catch (error) {
        console.error(`❌ Error processing row ${i}:`, error);
        results.failed++;
        results.errors.push(`Row ${i}: ${error.message}`);
      }
    }
    
    await session.commitTransaction();
    
    console.log('✅ Payroll import completed:', results);
    
    res.status(200).json({
      success: true,
      message: `Payroll import completed. Created: ${results.created}, Updated: ${results.updated}, Failed: ${results.failed}`,
      data: results
    });
    
  } catch (error) {
    await session.abortTransaction();
    console.error('❌ Import payroll from Excel error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error importing payroll data'
    });
  } finally {
    session.endSession();
  }
};

// ===== GET PAYSLIP TRANSCRIPT =====
exports.getPayslipTranscript = async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log('📄 Getting payslip transcript for payroll:', id);
    
    const payroll = await Payroll.findById(id).lean();
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    // Get employee details
    const employee = await Employee.findOne({ employeeId: payroll.employeeId }).lean();
    
    const transcriptData = {
      ...payroll,
      employeeDetails: {
        ...payroll,
        email: employee?.email || '',
        phone: employee?.phone || '',
        bankInfo: employee?.bankInfo || {}
      }
    };
    
    res.status(200).json({
      success: true,
      data: transcriptData
    });
    
  } catch (error) {
    console.error('❌ Get payslip transcript error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        error: 'Invalid payroll ID'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error fetching payslip transcript'
    });
  }
};

// ===== GENERATE PAYSLIP PDF =====
exports.generatePayslipPDF = async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log('📄 Generating payslip PDF for payroll:', id);
    
    const payroll = await Payroll.findById(id).lean();
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    // Create PDF
    const doc = new PDFDocument({ margin: 50 });
    
    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=payslip-${payroll.employeeId}-${payroll.month}-${payroll.year}.pdf`);
    
    // Pipe PDF to response
    doc.pipe(res);
    
    // Add content to PDF
    doc.fontSize(20).text('PAYSLIP', { align: 'center' });
    doc.moveDown();
    
    // Company details
    doc.fontSize(12).text('Company: HRM System', { align: 'left' });
    doc.text('Address: 123 Business Street, City, Country');
    doc.text(`Date: ${new Date().toLocaleDateString()}`);
    doc.moveDown();
    
    // Employee details
    doc.fontSize(14).text('Employee Information', { underline: true });
    doc.fontSize(12);
    doc.text(`Name: ${payroll.employeeName}`);
    doc.text(`Employee ID: ${payroll.employeeId}`);
    doc.text(`Department: ${payroll.employeeDepartment}`);
    doc.text(`Period: ${payroll.month} ${payroll.year}`);
    doc.moveDown();
    
    // Salary breakdown
    doc.fontSize(14).text('Salary Breakdown', { underline: true });
    doc.fontSize(12);
    doc.text(`Basic Salary: ${payroll.basicSalary.toLocaleString()}`);
    doc.text(`HRA: ${payroll.hra.toLocaleString()}`);
    doc.text(`DA: ${payroll.da.toLocaleString()}`);
    doc.text(`Conveyance: ${payroll.conveyance.toLocaleString()}`);
    doc.text(`Medical Allowance: ${payroll.medicalAllowance.toLocaleString()}`);
    doc.text(`Special Allowance: ${payroll.specialAllowance.toLocaleString()}`);
    doc.moveDown();
    
    // Deductions
    doc.fontSize(14).text('Deductions', { underline: true });
    doc.fontSize(12);
    doc.text(`TDS: ${payroll.tds.toLocaleString()}`);
    doc.text(`PF: ${payroll.pf.toLocaleString()}`);
    doc.text(`Professional Tax: ${payroll.professionalTax.toLocaleString()}`);
    doc.moveDown();
    
    // Summary
    doc.fontSize(14).text('Summary', { underline: true });
    doc.fontSize(12);
    doc.text(`Gross Salary: ${(payroll.basicSalary + payroll.hra + payroll.da + payroll.conveyance + payroll.medicalAllowance + payroll.specialAllowance).toLocaleString()}`);
    doc.text(`Total Deductions: ${(payroll.tds + payroll.pf + payroll.professionalTax).toLocaleString()}`);
    doc.fontSize(16).text(`Net Salary: ${payroll.netSalary.toLocaleString()}`, { bold: true });
    doc.moveDown();
    
    // Payment info
    doc.fontSize(14).text('Payment Information', { underline: true });
    doc.fontSize(12);
    doc.text(`Status: ${payroll.paymentStatus}`);
    if (payroll.paymentDate) {
      doc.text(`Payment Date: ${new Date(payroll.paymentDate).toLocaleDateString()}`);
    }
    doc.text(`Payment Method: ${payroll.paymentMethod}`);
    if (payroll.transactionId) {
      doc.text(`Transaction ID: ${payroll.transactionId}`);
    }
    doc.moveDown();
    
    // Bank details
    if (payroll.bankDetails) {
      doc.fontSize(14).text('Bank Details', { underline: true });
      doc.fontSize(12);
      doc.text(`Bank Name: ${payroll.bankDetails.bankName || 'N/A'}`);
      doc.text(`Account Number: ${payroll.bankDetails.accountNumber || 'N/A'}`);
      if (payroll.bankDetails.ifscCode) {
        doc.text(`IFSC Code: ${payroll.bankDetails.ifscCode}`);
      }
    }
    
    // Footer
    doc.moveDown(2);
    doc.fontSize(10).text('This is a computer-generated payslip. No signature required.', { align: 'center' });
    
    // Finalize PDF
    doc.end();
    
  } catch (error) {
    console.error('❌ Generate payslip PDF error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        error: 'Invalid payroll ID'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error generating payslip PDF'
    });
  }
};

// ===== SEND PAYSLIP EMAIL =====
exports.sendPayslipEmail = async (req, res) => {
  try {
    const { payrollId, employeeEmail } = req.body;
    
    console.log('📧 Sending payslip email:', { payrollId, employeeEmail });
    
    const payroll = await Payroll.findById(payrollId).lean();
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    // Here you would integrate with your email service
    // For now, we'll just simulate success
    
    res.status(200).json({
      success: true,
      message: `Payslip sent successfully to ${employeeEmail}`,
      data: {
        payrollId,
        employeeEmail,
        employeeName: payroll.employeeName,
        sentAt: new Date()
      }
    });
    
  } catch (error) {
    console.error('❌ Send payslip email error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error sending payslip email'
    });
  }
};

// ===== MODULE EXPORTS =====
module.exports = {
  getAllPayrolls: exports.getAllPayrolls,
  getPayrollStatistics: exports.getPayrollStatistics,
  getMonthsYears: exports.getMonthsYears,
  generateIndividualPayroll: exports.generateIndividualPayroll,
  bulkGeneratePayroll: exports.bulkGeneratePayroll,
  updatePayrollStatus: exports.updatePayrollStatus,
  processBankTransfer: exports.processBankTransfer,
  processBulkPayment: exports.processBulkPayment,
  updatePayroll: exports.updatePayroll,
  deletePayroll: exports.deletePayroll,
  exportPayrollToExcel: exports.exportPayrollToExcel,
  importPayrollFromExcel: exports.importPayrollFromExcel,
  getPayslipTranscript: exports.getPayslipTranscript,
  generatePayslipPDF: exports.generatePayslipPDF,
  sendPayslipEmail: exports.sendPayslipEmail
};