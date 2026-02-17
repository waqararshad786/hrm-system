const Payroll = require('../models/Payroll');
const Employee = require('../models/Employee');
const mongoose = require('mongoose');

// ======================= GET EMPLOYEE DASHBOARD =======================
const getMyDashboard = async (req, res) => {
  try {
    console.log('🔥 getMyDashboard called for user:', req.user._id);
    
    const employeeId = req.user._id;
    
    // Get current month/year
    const currentDate = new Date();
    const currentMonth = currentDate.toLocaleString('default', { month: 'long' });
    const currentYear = currentDate.getFullYear();
    
    console.log('📅 Current period:', currentMonth, currentYear);
    
    // Get current month payroll
    const currentPayroll = await Payroll.findOne({
      employeeId,
      month: currentMonth,
      year: currentYear
    }).populate('employeeId', 'name email department position');
    
    console.log('📊 Current payroll found:', currentPayroll ? 'Yes' : 'No');
    
    // Get YTD summary - ✅ UPDATED with new fields
    const ytdSummary = await Payroll.aggregate([
      {
        $match: {
          employeeId: new mongoose.Types.ObjectId(employeeId),
          year: currentYear,
          paymentStatus: 'Paid'
        }
      },
      {
        $group: {
          _id: null,
          totalNetSalary: { $sum: '$netSalary' },
          totalAllowances: { 
            $sum: { 
              $add: [
                { $ifNull: ['$hra', 0] },
                { $ifNull: ['$da', 0] },
                { $ifNull: ['$conveyance', 0] },
                { $ifNull: ['$medicalAllowance', 0] },
                { $ifNull: ['$specialAllowance', 0] },
                { $ifNull: ['$fuelAllowance', 0] }, // ✅ ADDED for frontend
                { $ifNull: ['$otherAllowance', 0] }  // ✅ ADDED for frontend
              ]
            }
          },
          totalDeductions: { $sum: '$totalDeductions' },
          count: { $sum: 1 }
        }
      }
    ]);
    
    console.log('📈 YTD Summary:', ytdSummary);
    
    // Get recent payrolls (last 5)
    const recentPayrolls = await Payroll.find({ 
      employeeId,
      paymentStatus: 'Paid'
    })
    .sort({ year: -1, month: -1 })
    .limit(5)
    .select('month year netSalary paymentDate status paymentStatus createdAt currency salaryFrequency') // ✅ ADDED fields
    .lean();
    
    console.log('📋 Recent payrolls:', recentPayrolls.length);
    
    // Transform current payroll for frontend - ✅ UPDATED with new fields
    const transformedCurrentPayroll = currentPayroll ? {
      month: currentPayroll.month,
      year: currentPayroll.year,
      netSalary: currentPayroll.netSalary || 0,
      basicSalary: currentPayroll.basicSalary || 0,
      allowances: (currentPayroll.hra || 0) + (currentPayroll.da || 0) + 
                  (currentPayroll.conveyance || 0) + (currentPayroll.medicalAllowance || 0) + 
                  (currentPayroll.specialAllowance || 0) + (currentPayroll.fuelAllowance || 0) + // ✅ ADDED
                  (currentPayroll.otherAllowance || 0), // ✅ ADDED
      bonus: currentPayroll.specialAllowance || 0,
      deductions: currentPayroll.totalDeductions || 0,
      status: currentPayroll.paymentStatus === 'Paid' ? 'Processed' : 
              currentPayroll.paymentStatus === 'Pending' ? 'Pending' : 'Generated',
      paymentDate: currentPayroll.paidAt || currentPayroll.createdAt,
      currency: currentPayroll.currency || 'PKR', // ✅ ADDED for frontend
      salaryFrequency: currentPayroll.salaryFrequency || 'monthly' // ✅ ADDED for frontend
    } : {
      month: currentMonth,
      year: currentYear,
      netSalary: 0,
      basicSalary: 0,
      allowances: 0,
      bonus: 0,
      deductions: 0,
      status: 'Pending',
      currency: 'PKR', // ✅ ADDED default
      salaryFrequency: 'monthly' // ✅ ADDED default
    };
    
    res.json({
      success: true,
      data: {
        currentPayroll: transformedCurrentPayroll,
        ytdSummary: ytdSummary[0] || {
          totalNetSalary: 0,
          totalAllowances: 0,
          totalDeductions: 0,
          count: 0
        },
        recentPayrolls: recentPayrolls.map(p => ({
          _id: p._id,
          month: p.month,
          year: p.year,
          netSalary: p.netSalary || 0,
          paymentDate: p.paidAt || p.createdAt,
          status: p.paymentStatus === 'Paid' ? 'Processed' : 'Pending',
          currency: p.currency || 'PKR', // ✅ ADDED for frontend
          salaryFrequency: p.salaryFrequency || 'monthly' // ✅ ADDED for frontend
        }))
      }
    });
    
  } catch (error) {
    console.error('❌ getMyDashboard error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      message: 'Failed to load dashboard'
    });
  }
};

// ======================= GET EMPLOYEE PAYROLLS BY YEAR =======================
const getMyPayroll = async (req, res) => {
  try {
    console.log('🔥 getMyPayroll called');
    console.log('📋 Query params:', req.query);
    
    const { year } = req.query;
    const employeeId = req.user._id;
    
    if (!year) {
      return res.status(400).json({ 
        success: false, 
        error: 'Year parameter is required' 
      });
    }
    
    const payrolls = await Payroll.find({
      employeeId,
      year: parseInt(year)
    })
    .populate('employeeId', 'name employeeId department position')
    .sort({ year: -1, month: -1 })
    .lean();
    
    console.log('📊 Found payrolls:', payrolls.length);
    
    // Transform data for frontend - ✅ UPDATED with new fields
    const transformedPayrolls = payrolls.map(payroll => {
      const allowances = (payroll.hra || 0) + (payroll.da || 0) + 
                        (payroll.conveyance || 0) + (payroll.medicalAllowance || 0) + 
                        (payroll.specialAllowance || 0) + (payroll.fuelAllowance || 0) + // ✅ ADDED
                        (payroll.otherAllowance || 0); // ✅ ADDED
      
      return {
        _id: payroll._id,
        month: payroll.month,
        year: payroll.year,
        basicSalary: payroll.basicSalary || 0,
        allowances: allowances,
        bonus: payroll.specialAllowance || 0,
        deductions: payroll.totalDeductions || 0,
        netSalary: payroll.netSalary || 0,
        status: payroll.paymentStatus === 'Paid' ? 'Processed' : 
                payroll.paymentStatus === 'Pending' ? 'Pending' : 'Generated',
        paymentDate: payroll.paidAt || payroll.createdAt,
        createdAt: payroll.createdAt,
        updatedAt: payroll.updatedAt,
        currency: payroll.currency || 'PKR', // ✅ ADDED for frontend
        salaryFrequency: payroll.salaryFrequency || 'monthly', // ✅ ADDED for frontend
        // ✅ ADDED: Individual allowance breakdown for frontend
        allowanceBreakdown: {
          hra: payroll.hra || 0,
          da: payroll.da || 0,
          conveyance: payroll.conveyance || 0,
          medicalAllowance: payroll.medicalAllowance || 0,
          specialAllowance: payroll.specialAllowance || 0,
          fuelAllowance: payroll.fuelAllowance || 0, // ✅ ADDED
          otherAllowance: payroll.otherAllowance || 0  // ✅ ADDED
        },
        // ✅ ADDED: Deduction breakdown for frontend
        deductionBreakdown: {
          tds: payroll.tds || 0,
          pf: payroll.pf || 0,
          professionalTax: payroll.professionalTax || 0
        }
      };
    });
    
    res.json({
      success: true,
      data: transformedPayrolls
    });
    
  } catch (error) {
    console.error('❌ getMyPayroll error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
};

// ======================= GET PAYROLL YEARS =======================
const getPayrollYears = async (req, res) => {
  try {
    console.log('🔥 getPayrollYears called');
    
    const employeeId = req.user._id;
    
    const years = await Payroll.aggregate([
      {
        $match: {
          employeeId: new mongoose.Types.ObjectId(employeeId)
        }
      },
      {
        $group: {
          _id: '$year'
        }
      },
      {
        $sort: { _id: -1 }
      }
    ]);
    
    const yearList = years.map(item => item._id);
    
    // If no years found, add current year
    if (yearList.length === 0) {
      yearList.push(new Date().getFullYear());
    }
    
    console.log('📅 Available years:', yearList);
    
    res.json({
      success: true,
      data: yearList
    });
    
  } catch (error) {
    console.error('❌ getPayrollYears error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
};

// ======================= GET PAYSLIP =======================
const getMyPayslip = async (req, res) => {
  try {
    console.log('🔥 getMyPayslip called for ID:', req.params.id);
    
    const { id } = req.params;
    const employeeId = req.user._id;
    
    const payroll = await Payroll.findOne({
      _id: id,
      employeeId
    }).populate('employeeId', 'name email employeeId department position joinDate');
    
    if (!payroll) {
      return res.status(404).json({ 
        success: false, 
        error: 'Payslip not found or access denied' 
      });
    }
    
    // Generate HTML payslip - ✅ UPDATED with new fields
    const payslipHTML = generatePayslipHTML(payroll);
    
    res.setHeader('Content-Type', 'text/html');
    res.send(payslipHTML);
    
  } catch (error) {
    console.error('❌ getMyPayslip error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
};

// ======================= DOWNLOAD PAYSLIP =======================
const downloadPayslip = async (req, res) => {
  try {
    console.log('🔥 downloadPayslip called for ID:', req.params.id);
    
    const { id } = req.params;
    const employeeId = req.user._id;
    
    const payroll = await Payroll.findOne({
      _id: id,
      employeeId
    }).populate('employeeId', 'name email employeeId department position');
    
    if (!payroll) {
      return res.status(404).json({ 
        success: false, 
        error: 'Payslip not found or access denied' 
      });
    }
    
    // ✅ ADDED: Generate payslip with new fields
    const payslipHTML = generatePayslipHTML(payroll);
    
    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Content-Disposition', `attachment; filename="payslip-${payroll.month}-${payroll.year}.html"`);
    res.send(payslipHTML);
    
  } catch (error) {
    console.error('❌ downloadPayslip error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
};

// ======================= REQUEST CORRECTION =======================
const requestCorrection = async (req, res) => {
  try {
    console.log('🔥 requestCorrection called for ID:', req.params.id);
    
    const { id } = req.params;
    const { issue, details } = req.body;
    const employeeId = req.user._id;
    
    const payroll = await Payroll.findOne({
      _id: id,
      employeeId
    });
    
    if (!payroll) {
      return res.status(404).json({ 
        success: false, 
        error: 'Payroll not found' 
      });
    }
    
    // Add correction request
    if (!payroll.correctionRequests) {
      payroll.correctionRequests = [];
    }
    
    payroll.correctionRequests.push({
      issue,
      details,
      requestedBy: employeeId,
      requestedAt: new Date(),
      status: 'Pending'
    });
    
    payroll.status = 'Under Review';
    await payroll.save();
    
    res.json({
      success: true,
      message: 'Correction request submitted successfully',
      data: payroll
    });
    
  } catch (error) {
    console.error('❌ requestCorrection error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
};

// ======================= GET PAYROLL DETAILS (FOR FRONTEND) =======================
const getPayrollDetails = async (req, res) => { // ✅ NEW FUNCTION ADDED
  try {
    console.log('🔥 getPayrollDetails called for ID:', req.params.id);
    
    const { id } = req.params;
    const employeeId = req.user._id;
    
    const payroll = await Payroll.findOne({
      _id: id,
      employeeId
    }).populate('employeeId', 'name email employeeId department position');
    
    if (!payroll) {
      return res.status(404).json({ 
        success: false, 
        error: 'Payroll not found or access denied' 
      });
    }
    
    // ✅ FORMAT FOR FRONTEND DISPLAY
    const allowances = (payroll.hra || 0) + (payroll.da || 0) + 
                      (payroll.conveyance || 0) + (payroll.medicalAllowance || 0) + 
                      (payroll.specialAllowance || 0) + (payroll.fuelAllowance || 0) + 
                      (payroll.otherAllowance || 0);
    
    const response = {
      success: true,
      data: {
        _id: payroll._id,
        month: payroll.month,
        year: payroll.year,
        employeeInfo: {
          name: payroll.employeeId.name,
          employeeId: payroll.employeeId.employeeId,
          department: payroll.employeeId.department,
          position: payroll.employeeId.position,
          email: payroll.employeeId.email
        },
        salaryDetails: {
          basicSalary: payroll.basicSalary || 0,
          netSalary: payroll.netSalary || 0,
          currency: payroll.currency || 'PKR',
          salaryFrequency: payroll.salaryFrequency || 'monthly'
        },
        allowances: {
          hra: payroll.hra || 0,
          da: payroll.da || 0,
          conveyance: payroll.conveyance || 0,
          medicalAllowance: payroll.medicalAllowance || 0,
          specialAllowance: payroll.specialAllowance || 0,
          fuelAllowance: payroll.fuelAllowance || 0, // ✅ ADDED
          otherAllowance: payroll.otherAllowance || 0, // ✅ ADDED
          total: allowances
        },
        deductions: {
          tds: payroll.tds || 0,
          pf: payroll.pf || 0,
          professionalTax: payroll.professionalTax || 0,
          total: payroll.totalDeductions || 0
        },
        paymentInfo: {
          status: payroll.paymentStatus,
          paymentDate: payroll.paymentDate,
          paymentMethod: payroll.paymentMethod,
          transactionId: payroll.transactionId,
          paymentNotes: payroll.paymentNotes
        },
        bankDetails: payroll.bankDetails || null,
        createdAt: payroll.createdAt,
        updatedAt: payroll.updatedAt
      }
    };
    
    res.json(response);
    
  } catch (error) {
    console.error('❌ getPayrollDetails error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
};

// ======================= HELPER: GENERATE PAYSLIP HTML (UPDATED) =======================
const generatePayslipHTML = (payroll) => {
  // ✅ UPDATED: Include new fields in calculation
  const allowancesTotal = (payroll.hra || 0) + (payroll.da || 0) + 
                         (payroll.conveyance || 0) + (payroll.medicalAllowance || 0) + 
                         (payroll.specialAllowance || 0) + (payroll.fuelAllowance || 0) + 
                         (payroll.otherAllowance || 0);
  
  const currencySymbol = payroll.currency === 'PKR' ? '₨' : 
                        payroll.currency === 'USD' ? '$' : 
                        payroll.currency === 'EUR' ? '€' : '₨';
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Payslip - ${payroll.employeeId.name}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 40px; line-height: 1.6; }
        .header { text-align: center; margin-bottom: 30px; border-bottom: 3px solid #2c3e50; padding-bottom: 20px; }
        .company-name { font-size: 28px; font-weight: bold; color: #2c3e50; margin-bottom: 10px; }
        .details { margin: 20px 0; }
        .details table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        .details th, .details td { padding: 12px 15px; border: 1px solid #ddd; text-align: left; }
        .details th { background-color: #3498db; color: white; font-weight: bold; }
        .total { font-weight: bold; background-color: #ecf0f1; }
        .amount { text-align: right; }
        .section-title { background-color: #f8f9fa; padding: 10px 15px; border-left: 4px solid #3498db; margin: 25px 0 15px 0; font-size: 18px; font-weight: bold; }
        .footer { margin-top: 40px; text-align: center; color: #7f8c8d; font-size: 14px; border-top: 1px solid #ddd; padding-top: 20px; }
        .payment-info { background-color: #e8f4fc; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .currency { font-weight: bold; }
        .print-btn { padding: 10px 20px; background: #3498db; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 16px; margin-bottom: 20px; }
        @media print {
          .print-btn { display: none; }
          body { margin: 10px; }
        }
      </style>
    </head>
    <body>
      <button class="print-btn" onclick="window.print()">🖨️ Print Payslip</button>
      
      <div class="header">
        <div class="company-name">HRM SYSTEM</div>
        <div style="font-size: 20px; color: #2c3e50; margin: 10px 0;">MONTHLY PAYSLIP</div>
        <div style="font-size: 18px; color: #3498db;">${payroll.month} ${payroll.year}</div>
        <div style="color: #7f8c8d; margin-top: 10px;">Pay Frequency: ${payroll.salaryFrequency || 'Monthly'}</div>
      </div>
      
      <div class="details">
        <div class="section-title">Employee Details</div>
        <table>
          <tr><th width="30%">Employee ID:</th><td>${payroll.employeeId.employeeId || 'N/A'}</td></tr>
          <tr><th>Name:</th><td>${payroll.employeeId.name}</td></tr>
          <tr><th>Department:</th><td>${payroll.employeeId.department || 'N/A'}</td></tr>
          <tr><th>Position:</th><td>${payroll.employeeId.position || 'N/A'}</td></tr>
        </table>
      </div>
      
      <div class="payment-info">
        <table>
          <tr><th>Payment Status:</th><td><strong>${payroll.paymentStatus}</strong></td></tr>
          ${payroll.paymentDate ? `<tr><th>Payment Date:</th><td>${new Date(payroll.paymentDate).toLocaleDateString()}</td></tr>` : ''}
          ${payroll.paymentMethod ? `<tr><th>Payment Method:</th><td>${payroll.paymentMethod}</td></tr>` : ''}
          ${payroll.transactionId ? `<tr><th>Transaction ID:</th><td>${payroll.transactionId}</td></tr>` : ''}
          <tr><th>Currency:</th><td class="currency">${payroll.currency || 'PKR'} (${currencySymbol})</td></tr>
        </table>
      </div>
      
      <div class="details">
        <div class="section-title">Earnings</div>
        <table>
          <tr><th>Description</th><th class="amount">Amount (${payroll.currency || 'PKR'})</th></tr>
          <tr><td>Basic Salary</td><td class="amount">${currencySymbol} ${(payroll.basicSalary || 0).toLocaleString()}</td></tr>
          <tr><td>House Rent Allowance (HRA)</td><td class="amount">${currencySymbol} ${(payroll.hra || 0).toLocaleString()}</td></tr>
          <tr><td>Dearness Allowance (DA)</td><td class="amount">${currencySymbol} ${(payroll.da || 0).toLocaleString()}</td></tr>
          <tr><td>Conveyance Allowance</td><td class="amount">${currencySymbol} ${(payroll.conveyance || 0).toLocaleString()}</td></tr>
          <tr><td>Medical Allowance</td><td class="amount">${currencySymbol} ${(payroll.medicalAllowance || 0).toLocaleString()}</td></tr>
          <tr><td>Special Allowance</td><td class="amount">${currencySymbol} ${(payroll.specialAllowance || 0).toLocaleString()}</td></tr>
          ${payroll.fuelAllowance ? `<tr><td>Fuel Allowance</td><td class="amount">${currencySymbol} ${(payroll.fuelAllowance || 0).toLocaleString()}</td></tr>` : ''}
          ${payroll.otherAllowance ? `<tr><td>Other Allowance</td><td class="amount">${currencySymbol} ${(payroll.otherAllowance || 0).toLocaleString()}</td></tr>` : ''}
          <tr class="total"><td>Total Earnings</td><td class="amount">${currencySymbol} ${((payroll.basicSalary || 0) + allowancesTotal).toLocaleString()}</td></tr>
        </table>
      </div>
      
      <div class="details">
        <div class="section-title">Deductions</div>
        <table>
          <tr><th>Description</th><th class="amount">Amount (${payroll.currency || 'PKR'})</th></tr>
          <tr><td>Tax Deducted at Source (TDS)</td><td class="amount">${currencySymbol} ${(payroll.tds || 0).toLocaleString()}</td></tr>
          <tr><td>Provident Fund (PF)</td><td class="amount">${currencySymbol} ${(payroll.pf || 0).toLocaleString()}</td></tr>
          <tr><td>Professional Tax</td><td class="amount">${currencySymbol} ${(payroll.professionalTax || 0).toLocaleString()}</td></tr>
          <tr class="total"><td>Total Deductions</td><td class="amount">${currencySymbol} ${(payroll.totalDeductions || 0).toLocaleString()}</td></tr>
        </table>
      </div>
      
      <div class="details">
        <div class="section-title">Net Salary Summary</div>
        <table>
          <tr class="total">
            <td><strong>NET SALARY PAYABLE</strong></td>
            <td class="amount"><strong style="font-size: 20px;">${currencySymbol} ${(payroll.netSalary || 0).toLocaleString()} ${payroll.currency || 'PKR'}</strong></td>
          </tr>
        </table>
      </div>
      
      ${payroll.bankDetails ? `
      <div class="details">
        <div class="section-title">Bank Transfer Details</div>
        <table>
          <tr><th>Bank Name:</th><td>${payroll.bankDetails.bankName || 'N/A'}</td></tr>
          <tr><th>Account Number:</th><td>${payroll.bankDetails.accountNumber ? '****' + payroll.bankDetails.accountNumber.slice(-4) : 'N/A'}</td></tr>
          ${payroll.bankDetails.ifscCode ? `<tr><th>IFSC Code:</th><td>${payroll.bankDetails.ifscCode}</td></tr>` : ''}
        </table>
      </div>
      ` : ''}
      
      <div class="footer">
        <p>Generated on: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}</p>
        <p>This is an electronically generated payslip. No signature required.</p>
        <p>For any queries, please contact HR Department.</p>
      </div>
    </body>
    </html>
  `;
};

module.exports = {
  getMyDashboard,
  getMyPayroll,
  getPayrollYears,
  getMyPayslip,
  downloadPayslip,
  requestCorrection,
  getPayrollDetails // ✅ NEW FUNCTION EXPORTED
};