// routes/employeePayroll.js
const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');

console.log('✅✅✅ EMPLOYEE PAYROLL ROUTES LOADED ✅✅✅');

// Apply authentication to all routes
router.use(protect);

// ==================== EMPLOYEE PAYROLL ROUTES ====================

// ✅ Get current employee's payroll history
// GET /api/employee/payroll?month=January&year=2024&page=1&limit=10
router.get('/', async (req, res) => {
  try {
    const { month, year, page = 1, limit = 10 } = req.query;
    
    // Get current employee
    const User = require('../models/User');
    const user = await User.findById(req.user.id);
    
    if (!user || !user.employeeId) {
      return res.status(404).json({
        success: false,
        error: 'Employee profile not found'
      });
    }
    
    const Payroll = require('../models/Payroll');
    let filter = { employeeId: user.employeeId };
    
    // Date filter
    if (month && year) {
      filter['period.month'] = month;
      filter['period.year'] = parseInt(year);
    }
    
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    const [payrolls, total] = await Promise.all([
      Payroll.find(filter)
        .sort({ 'period.year': -1, 'period.month': -1 })
        .skip(skip)
        .limit(limitNum)
        .select('-__v')
        .lean(),
      Payroll.countDocuments(filter)
    ]);
    
    // Calculate totals for the current year
    const currentYear = new Date().getFullYear();
    const yearStats = await Payroll.aggregate([
      {
        $match: {
          employeeId: user.employeeId,
          'period.year': currentYear,
          status: { $in: ['approved', 'paid'] }
        }
      },
      {
        $group: {
          _id: null,
          totalNetSalary: { $sum: '$salaryBreakdown.totals.netSalary' },
          averageSalary: { $avg: '$salaryBreakdown.totals.netSalary' },
          count: { $sum: 1 }
        }
      }
    ]);
    
    res.status(200).json({
      success: true,
      data: payrolls,
      count: payrolls.length,
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
      stats: yearStats[0] || {
        totalNetSalary: 0,
        averageSalary: 0,
        count: 0
      }
    });
    
  } catch (error) {
    console.error('Get employee payroll error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error fetching payroll data'
    });
  }
});

// ✅ Get current employee's payroll by ID
// GET /api/employee/payroll/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get current employee
    const User = require('../models/User');
    const user = await User.findById(req.user.id);
    
    if (!user || !user.employeeId) {
      return res.status(404).json({
        success: false,
        error: 'Employee profile not found'
      });
    }
    
    const Payroll = require('../models/Payroll');
    const payroll = await Payroll.findOne({
      _id: id,
      employeeId: user.employeeId
    }).lean();
    
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found or not authorized'
      });
    }
    
    res.status(200).json({
      success: true,
      data: payroll
    });
    
  } catch (error) {
    console.error('Get payroll by ID error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        error: 'Invalid payroll ID'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error fetching payroll'
    });
  }
});

// ✅ Get current employee's payslip
// GET /api/employee/payroll/:id/payslip
router.get('/:id/payslip', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get current employee
    const User = require('../models/User');
    const user = await User.findById(req.user.id);
    
    if (!user || !user.employeeId) {
      return res.status(404).json({
        success: false,
        error: 'Employee profile not found'
      });
    }
    
    const Payroll = require('../models/Payroll');
    const payroll = await Payroll.findOne({
      _id: id,
      employeeId: user.employeeId
    }).lean();
    
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found or not authorized'
      });
    }
    
    // Get employee details
    const Employee = require('../models/Employee');
    const employee = await Employee.findById(user.employeeId).lean();
    
    // Generate payslip data
    const payslip = {
      company: {
        name: process.env.COMPANY_NAME || 'HRM System',
        address: process.env.COMPANY_ADDRESS || '123 Business Street, City, Country',
        phone: process.env.COMPANY_PHONE || '+1234567890',
        email: process.env.COMPANY_EMAIL || 'info@company.com'
      },
      employee: {
        name: employee?.name || payroll.employeeDetails?.name,
        employeeId: employee?.employeeId || payroll.employeeDetails?.employeeId,
        department: employee?.department || payroll.employeeDetails?.department,
        position: employee?.position || payroll.employeeDetails?.position,
        bankAccount: employee?.bankInfo?.bankAccountNumber || payroll.employeeDetails?.bankAccount,
        bankName: employee?.bankInfo?.bankName || payroll.employeeDetails?.bankName
      },
      payroll: {
        payrollNumber: payroll.payrollNumber,
        period: `${payroll.period.month} ${payroll.period.year}`,
        issueDate: new Date().toLocaleDateString(),
        status: payroll.status
      },
      earnings: {
        basicSalary: payroll.salaryBreakdown?.basicSalary || 0,
        allowances: payroll.salaryBreakdown?.allowances || {},
        overtime: payroll.salaryBreakdown?.overtime?.amount || 0,
        bonus: payroll.salaryBreakdown?.bonus || 0,
        totalEarnings: payroll.salaryBreakdown?.totals?.grossSalary || 0
      },
      deductions: {
        ...(payroll.salaryBreakdown?.deductions || {}),
        totalDeductions: payroll.salaryBreakdown?.totals?.totalDeductions || 0
      },
      summary: {
        netSalary: payroll.salaryBreakdown?.totals?.netSalary || 0,
        inWords: numberToWords(payroll.salaryBreakdown?.totals?.netSalary || 0),
        paymentMethod: 'Bank Transfer',
        paymentDate: payroll.status === 'paid' ? 
          (payroll.approvedAt?.toLocaleDateString() || 'Paid') : 
          (payroll.status === 'approved' ? 'Approved - Pending Payment' : 'Pending')
      },
      attendance: payroll.attendance || {},
      notes: payroll.notes || ''
    };
    
    res.status(200).json({
      success: true,
      data: payslip,
      message: 'Payslip generated successfully'
    });
    
  } catch (error) {
    console.error('Generate payslip error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error generating payslip'
    });
  }
});

// Helper function for number to words
const numberToWords = (num) => {
  const units = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  
  if (num === 0) return 'Zero Rupees Only';
  
  let words = '';
  if (num >= 10000000) {
    words += numberToWords(Math.floor(num / 10000000)) + ' Crore ';
    num %= 10000000;
  }
  
  if (num >= 100000) {
    words += numberToWords(Math.floor(num / 100000)) + ' Lakh ';
    num %= 100000;
  }
  
  if (num >= 1000) {
    words += numberToWords(Math.floor(num / 1000)) + ' Thousand ';
    num %= 1000;
  }
  
  if (num >= 100) {
    words += units[Math.floor(num / 100)] + ' Hundred ';
    num %= 100;
  }
  
  if (num >= 20) {
    words += tens[Math.floor(num / 10)] + ' ';
    num %= 10;
  }
  
  if (num >= 10) {
    words += teens[num - 10] + ' ';
    num = 0;
  }
  
  if (num > 0) {
    words += units[num] + ' ';
  }
  
  return words.trim() + ' Rupees Only';
};

// ✅ Get current employee's salary summary
// GET /api/employee/payroll/summary/current
router.get('/summary/current', async (req, res) => {
  try {
    // Get current employee
    const User = require('../models/User');
    const user = await User.findById(req.user.id);
    
    if (!user || !user.employeeId) {
      return res.status(404).json({
        success: false,
        error: 'Employee profile not found'
      });
    }
    
    const Employee = require('../models/Employee');
    const employee = await Employee.findById(user.employeeId).lean();
    
    if (!employee) {
      return res.status(404).json({
        success: false,
        error: 'Employee not found'
      });
    }
    
    // Get current month payroll
    const currentDate = new Date();
    const currentMonth = currentDate.toLocaleString('default', { month: 'long' });
    const currentYear = currentDate.getFullYear();
    
    const Payroll = require('../models/Payroll');
    const currentPayroll = await Payroll.findOne({
      employeeId: user.employeeId,
      'period.month': currentMonth,
      'period.year': currentYear
    }).lean();
    
    // Get year-to-date stats
    const ytdStats = await Payroll.aggregate([
      {
        $match: {
          employeeId: user.employeeId,
          'period.year': currentYear,
          status: { $in: ['approved', 'paid'] }
        }
      },
      {
        $group: {
          _id: null,
          totalNetSalary: { $sum: '$salaryBreakdown.totals.netSalary' },
          averageSalary: { $avg: '$salaryBreakdown.totals.netSalary' },
          count: { $sum: 1 }
        }
      }
    ]);
    
    res.status(200).json({
      success: true,
      data: {
        employee: {
          name: employee.name,
          employeeId: employee.employeeId,
          department: employee.department,
          position: employee.position
        },
        salaryInfo: {
          basic: employee.salaryInfo?.basicSalary || 0,
          allowances: {
            fuel: employee.salaryInfo?.fuelAllowance || 0,
            medical: employee.salaryInfo?.medicalAllowance || 0,
            special: employee.salaryInfo?.specialAllowance || 0
          },
          totalMonthly: (employee.salaryInfo?.basicSalary || 0) + 
                       (employee.salaryInfo?.fuelAllowance || 0) + 
                       (employee.salaryInfo?.medicalAllowance || 0) + 
                       (employee.salaryInfo?.specialAllowance || 0)
        },
        currentPayroll: currentPayroll ? {
          payrollNumber: currentPayroll.payrollNumber,
          month: currentPayroll.period.month,
          year: currentPayroll.period.year,
          netSalary: currentPayroll.salaryBreakdown?.totals?.netSalary || 0,
          status: currentPayroll.status
        } : null,
        yearToDate: ytdStats[0] || {
          totalNetSalary: 0,
          averageSalary: 0,
          count: 0
        },
        bankInfo: employee.bankInfo ? {
          bankName: employee.bankInfo.bankName,
          accountNumber: employee.bankInfo.bankAccountNumber?.replace(/.(?=.{4})/g, '*') || '', // Mask for security
          accountTitle: employee.bankInfo.bankAccountTitle
        } : null
      }
    });
    
  } catch (error) {
    console.error('Get salary summary error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error fetching salary summary'
    });
  }
});

// ✅ Get available payroll years
// GET /api/employee/payroll/years/available
router.get('/years/available', async (req, res) => {
  try {
    // Get current employee
    const User = require('../models/User');
    const user = await User.findById(req.user.id);
    
    if (!user || !user.employeeId) {
      return res.status(404).json({
        success: false,
        error: 'Employee profile not found'
      });
    }
    
    const Payroll = require('../models/Payroll');
    const years = await Payroll.aggregate([
      {
        $match: { employeeId: user.employeeId }
      },
      {
        $group: {
          _id: '$period.year'
        }
      },
      { $sort: { _id: -1 } }
    ]);
    
    res.status(200).json({
      success: true,
      data: years.map(y => y._id)
    });
    
  } catch (error) {
    console.error('Get available years error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error fetching available years'
    });
  }
});

// ✅ Get payroll months for a specific year
// GET /api/employee/payroll/months/:year
router.get('/months/:year', async (req, res) => {
  try {
    const { year } = req.params;
    
    // Get current employee
    const User = require('../models/User');
    const user = await User.findById(req.user.id);
    
    if (!user || !user.employeeId) {
      return res.status(404).json({
        success: false,
        error: 'Employee profile not found'
      });
    }
    
    const Payroll = require('../models/Payroll');
    const months = await Payroll.aggregate([
      {
        $match: { 
          employeeId: user.employeeId,
          'period.year': parseInt(year)
        }
      },
      {
        $group: {
          _id: '$period.month'
        }
      },
      { $sort: { _id: 1 } }
    ]);
    
    res.status(200).json({
      success: true,
      data: months.map(m => m._id)
    });
    
  } catch (error) {
    console.error('Get months for year error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error fetching months'
    });
  }
});

// ==================== DOWNLOAD PAYSLIP ====================

// ✅ Download payslip as PDF (placeholder)
// GET /api/employee/payroll/:id/download-payslip
router.get('/:id/download-payslip', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get current employee
    const User = require('../models/User');
    const user = await User.findById(req.user.id);
    
    if (!user || !user.employeeId) {
      return res.status(404).json({
        success: false,
        error: 'Employee profile not found'
      });
    }
    
    const Payroll = require('../models/Payroll');
    const payroll = await Payroll.findOne({
      _id: id,
      employeeId: user.employeeId
    }).lean();
    
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found or not authorized'
      });
    }
    
    res.status(501).json({
      success: false,
      message: 'PDF download feature coming soon',
      data: {
        payrollNumber: payroll.payrollNumber,
        period: `${payroll.period.month} ${payroll.period.year}`,
        netSalary: payroll.salaryBreakdown?.totals?.netSalary || 0
      },
      instruction: 'Use the /:id/payslip endpoint to view payslip data'
    });
    
  } catch (error) {
    console.error('Download payslip error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error processing download request'
    });
  }
});

// ==================== PAYROLL QUERIES & SUPPORT ====================

// ✅ Submit payroll query
// POST /api/employee/payroll/query
router.post('/query', async (req, res) => {
  try {
    const { payrollId, subject, message } = req.body;
    
    if (!subject || !message) {
      return res.status(400).json({
        success: false,
        error: 'Subject and message are required'
      });
    }
    
    // Get current employee
    const User = require('../models/User');
    const user = await User.findById(req.user.id);
    
    if (!user || !user.employeeId) {
      return res.status(404).json({
        success: false,
        error: 'Employee profile not found'
      });
    }
    
    // Verify payroll belongs to employee if payrollId is provided
    if (payrollId) {
      const Payroll = require('../models/Payroll');
      const payroll = await Payroll.findOne({
        _id: payrollId,
        employeeId: user.employeeId
      });
      
      if (!payroll) {
        return res.status(403).json({
          success: false,
          error: 'Payroll not found or not authorized'
        });
      }
    }
    
    // Here you would typically save the query to a database
    // For now, just return success
    
    res.status(200).json({
      success: true,
      message: 'Payroll query submitted successfully',
      data: {
        queryId: `QR${Date.now()}`,
        submittedAt: new Date(),
        subject,
        payrollId: payrollId || null
      }
    });
    
  } catch (error) {
    console.error('Submit payroll query error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error submitting query'
    });
  }
});

module.exports = router;