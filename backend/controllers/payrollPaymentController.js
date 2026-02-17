// controllers/payrollPaymentController.js

const Payroll = require('../models/Payroll');
const Employee = require('../models/Employee');
const mongoose = require('mongoose');
const emailService = require('../utils/emailService');

console.log('✅✅✅ PAYROLL PAYMENT CONTROLLER LOADED ✅✅✅');

// ===== PROCESS INDIVIDUAL PAYROLL PAYMENT =====
exports.processIndividualPayment = async (req, res) => {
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
      sendEmail = true
    } = req.body;
    
    console.log('💰 Processing individual payment for payroll:', id);
    
    // Validate payment status
    if (!['Paid', 'Failed'].includes(paymentStatus)) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        error: 'Payment status must be either "Paid" or "Failed"'
      });
    }
    
    // Find payroll
    const payroll = await Payroll.findById(id).session(session);
    if (!payroll) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    // Check if already paid
    if (payroll.paymentStatus === 'Paid' && paymentStatus === 'Paid') {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        error: 'Payroll is already marked as Paid'
      });
    }
    
    // Update payroll
    payroll.paymentStatus = paymentStatus;
    payroll.paymentDate = paymentDate;
    payroll.paymentMethod = paymentMethod;
    payroll.transactionId = transactionId || generateTransactionId();
    payroll.paymentNotes = paymentNotes || `Processed via ${paymentMethod}`;
    payroll.updatedAt = new Date();
    
    // If payment method is Bank Transfer, ensure bank details
    if (paymentMethod === 'Bank Transfer' && !payroll.bankDetails) {
      // Try to get bank details from employee
      const employee = await Employee.findOne({ employeeId: payroll.employeeId }).session(session);
      if (employee && employee.bankAccountNumber) {
        payroll.bankDetails = {
          bankName: employee.bankName || '',
          accountNumber: employee.bankAccountNumber,
          accountTitle: employee.bankAccountTitle || employee.name,
          ifscCode: employee.ifscCode || '',
          iban: employee.ibanNumber || ''
        };
      }
    }
    
    await payroll.save({ session });
    
    // Send email notification if requested
    let emailResult = null;
    if (sendEmail && paymentStatus === 'Paid') {
      try {
        const employee = await Employee.findOne({ employeeId: payroll.employeeId }).session(session);
        if (employee && employee.email) {
          emailResult = await emailService.sendSalarySlipEmail({
            email: employee.email,
            name: payroll.employeeName,
            monthYear: `${payroll.month} ${payroll.year}`,
            netSalary: payroll.netSalary,
            currency: payroll.currency || 'PKR',
            paymentDate: payroll.paymentDate,
            transactionId: payroll.transactionId,
            companyName: process.env.COMPANY_NAME || 'HRM System'
          });
        }
      } catch (emailError) {
        console.warn('⚠️ Email sending failed:', emailError.message);
        // Don't fail the transaction if email fails
      }
    }
    
    await session.commitTransaction();
    
    console.log('✅ Individual payment processed:', {
      payrollId: payroll._id,
      status: paymentStatus,
      transactionId: payroll.transactionId
    });
    
    const response = {
      success: true,
      message: `Payment ${paymentStatus.toLowerCase()} successfully`,
      data: {
        payrollId: payroll._id,
        employeeName: payroll.employeeName,
        amount: payroll.netSalary,
        paymentStatus: payroll.paymentStatus,
        paymentDate: payroll.paymentDate,
        transactionId: payroll.transactionId,
        paymentMethod: payroll.paymentMethod,
        emailSent: emailResult ? emailResult.success : false
      }
    };
    
    res.status(200).json(response);
    
  } catch (error) {
    await session.abortTransaction();
    console.error('❌ Process individual payment error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        error: 'Invalid payroll ID'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error processing payment'
    });
  } finally {
    session.endSession();
  }
};

// ===== BULK PAYROLL PAYMENT PROCESSING =====
exports.processBulkPayments = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const {
      payrollIds,
      paymentStatus = 'Paid',
      paymentMethod = 'Bank Transfer',
      transactionId,
      paymentNotes,
      sendEmails = true,
      department
    } = req.body;
    
    console.log('💰 Processing bulk payments:', {
      count: payrollIds?.length || 0,
      paymentMethod,
      department
    });
    
    // Validate input
    if (!payrollIds || !Array.isArray(payrollIds) || payrollIds.length === 0) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        error: 'Payroll IDs array is required and must not be empty'
      });
    }
    
    if (!['Paid', 'Failed'].includes(paymentStatus)) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        error: 'Payment status must be either "Paid" or "Failed"'
      });
    }
    
    // Generate transaction ID if not provided
    const bulkTransactionId = transactionId || generateBulkTransactionId();
    
    // Build filter
    const filter = {
      _id: { $in: payrollIds },
      paymentStatus: 'Pending' // Only process pending payrolls
    };
    
    if (department && department !== 'all') {
      filter.employeeDepartment = department;
    }
    
    // Find payrolls
    const payrolls = await Payroll.find(filter).session(session);
    
    if (payrolls.length === 0) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        error: 'No pending payrolls found for the selected criteria'
      });
    }
    
    const results = {
      processed: 0,
      skipped: 0,
      failed: 0,
      totalAmount: 0,
      details: []
    };
    
    // Process each payroll
    for (const payroll of payrolls) {
      try {
        // Update payroll
        payroll.paymentStatus = paymentStatus;
        payroll.paymentDate = new Date();
        payroll.paymentMethod = paymentMethod;
        payroll.transactionId = `${bulkTransactionId}-${payroll.employeeId}`;
        payroll.paymentNotes = `Bulk payment via ${paymentMethod}. ${paymentNotes || ''}`;
        payroll.isBulkPayment = true;
        payroll.batchNumber = bulkTransactionId;
        payroll.updatedAt = new Date();
        
        await payroll.save({ session });
        
        // Send email notification
        let emailSent = false;
        if (sendEmails && paymentStatus === 'Paid') {
          try {
            const employee = await Employee.findOne({ employeeId: payroll.employeeId }).session(session);
            if (employee && employee.email) {
              await emailService.sendSalarySlipEmail({
                email: employee.email,
                name: payroll.employeeName,
                monthYear: `${payroll.month} ${payroll.year}`,
                netSalary: payroll.netSalary,
                currency: payroll.currency || 'PKR',
                paymentDate: payroll.paymentDate,
                transactionId: payroll.transactionId,
                companyName: process.env.COMPANY_NAME || 'HRM System'
              });
              emailSent = true;
            }
          } catch (emailError) {
            console.warn(`⚠️ Email sending failed for ${payroll.employeeName}:`, emailError.message);
          }
        }
        
        results.processed++;
        results.totalAmount += payroll.netSalary || 0;
        results.details.push({
          payrollId: payroll._id,
          employeeId: payroll.employeeId,
          employeeName: payroll.employeeName,
          amount: payroll.netSalary,
          status: 'success',
          emailSent
        });
        
      } catch (error) {
        console.error(`❌ Error processing payroll ${payroll._id}:`, error.message);
        results.failed++;
        results.details.push({
          payrollId: payroll._id,
          employeeName: payroll.employeeName,
          status: 'failed',
          error: error.message
        });
      }
    }
    
    await session.commitTransaction();
    
    console.log('✅ Bulk payments processed:', {
      processed: results.processed,
      failed: results.failed,
      totalAmount: results.totalAmount
    });
    
    res.status(200).json({
      success: true,
      message: `Bulk payment processing completed. Processed: ${results.processed}, Failed: ${results.failed}`,
      data: {
        bulkTransactionId,
        summary: {
          processed: results.processed,
          skipped: results.skipped,
          failed: results.failed,
          totalAmount: results.totalAmount,
          avgAmount: results.processed > 0 ? results.totalAmount / results.processed : 0
        },
        details: results.details,
        transactionSummary: {
          transactionId: bulkTransactionId,
          paymentMethod,
          paymentStatus,
          processedDate: new Date(),
          totalPayrolls: payrolls.length
        }
      }
    });
    
  } catch (error) {
    await session.abortTransaction();
    console.error('❌ Process bulk payments error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error processing bulk payments'
    });
  } finally {
    session.endSession();
  }
};

// ===== BANK TRANSFER PROCESSING WITH VERIFICATION =====
exports.processBankTransfer = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const { id } = req.params;
    const {
      bankDetails,
      paymentNotes,
      verificationCode,
      processedBy,
      sendConfirmation = true
    } = req.body;
    
    console.log('🏦 Processing bank transfer for payroll:', id);
    
    // Validate bank details
    if (!bankDetails || !bankDetails.accountNumber || !bankDetails.bankName) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        error: 'Bank details (account number and bank name) are required'
      });
    }
    
    // Find payroll
    const payroll = await Payroll.findById(id).session(session);
    if (!payroll) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    // Check if already paid
    if (payroll.paymentStatus === 'Paid') {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        error: 'Payroll is already marked as Paid'
      });
    }
    
    // Generate transaction ID
    const transactionId = `BT${Date.now()}${Math.floor(Math.random() * 1000)}`;
    
    // Update payroll
    payroll.paymentStatus = 'Paid';
    payroll.paymentDate = new Date();
    payroll.paymentMethod = 'Bank Transfer';
    payroll.transactionId = transactionId;
    payroll.paymentNotes = `Bank transfer to ${bankDetails.bankName}. ${paymentNotes || ''}`;
    payroll.bankDetails = {
      ...payroll.bankDetails,
      ...bankDetails,
      transferVerified: true,
      verificationCode,
      processedBy,
      processedAt: new Date()
    };
    payroll.updatedAt = new Date();
    
    await payroll.save({ session });
    
    // Get employee for email
    const employee = await Employee.findOne({ employeeId: payroll.employeeId }).session(session);
    
    // Send confirmation email
    let emailResult = null;
    if (sendConfirmation && employee && employee.email) {
      try {
        emailResult = await emailService.sendEmail({
          to: employee.email,
          subject: `Bank Transfer Confirmation - ${payroll.month} ${payroll.year}`,
          template: 'bankTransferConfirmation',
          data: {
            name: payroll.employeeName,
            monthYear: `${payroll.month} ${payroll.year}`,
            amount: payroll.netSalary,
            currency: payroll.currency || 'PKR',
            transactionId,
            bankDetails: {
              bankName: bankDetails.bankName,
              accountNumber: maskAccountNumber(bankDetails.accountNumber),
              ifscCode: bankDetails.ifscCode || 'N/A'
            },
            transferDate: new Date().toLocaleDateString(),
            companyName: process.env.COMPANY_NAME || 'HRM System'
          }
        });
      } catch (emailError) {
        console.warn('⚠️ Confirmation email sending failed:', emailError.message);
      }
    }
    
    await session.commitTransaction();
    
    console.log('✅ Bank transfer processed:', {
      payrollId: payroll._id,
      transactionId,
      amount: payroll.netSalary
    });
    
    res.status(200).json({
      success: true,
      message: 'Bank transfer processed successfully',
      data: {
        payrollId: payroll._id,
        employeeName: payroll.employeeName,
        amount: payroll.netSalary,
        transactionId,
        bankDetails: {
          bankName: bankDetails.bankName,
          accountNumber: maskAccountNumber(bankDetails.accountNumber)
        },
        transferDate: new Date(),
        emailSent: emailResult ? emailResult.success : false
      }
    });
    
  } catch (error) {
    await session.abortTransaction();
    console.error('❌ Process bank transfer error:', error);
    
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

// ===== CASH PAYMENT PROCESSING =====
exports.processCashPayment = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const { id } = req.params;
    const {
      receivedBy,
      receiptNumber,
      paymentNotes,
      witnessName,
      witnessSignature
    } = req.body;
    
    console.log('💵 Processing cash payment for payroll:', id);
    
    if (!receivedBy) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        error: 'Received by field is required for cash payment'
      });
    }
    
    // Find payroll
    const payroll = await Payroll.findById(id).session(session);
    if (!payroll) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    // Check if already paid
    if (payroll.paymentStatus === 'Paid') {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        error: 'Payroll is already marked as Paid'
      });
    }
    
    // Generate receipt number if not provided
    const cashReceiptNumber = receiptNumber || `CASH${Date.now()}${Math.floor(Math.random() * 1000)}`;
    
    // Update payroll
    payroll.paymentStatus = 'Paid';
    payroll.paymentDate = new Date();
    payroll.paymentMethod = 'Cash';
    payroll.transactionId = cashReceiptNumber;
    payroll.paymentNotes = `Cash payment received by ${receivedBy}. ${paymentNotes || ''}`;
    payroll.cashPaymentDetails = {
      receivedBy,
      receiptNumber: cashReceiptNumber,
      receivedDate: new Date(),
      witnessName,
      witnessSignature,
      verified: true
    };
    payroll.updatedAt = new Date();
    
    await payroll.save({ session });
    
    // Get employee for record
    const employee = await Employee.findOne({ employeeId: payroll.employeeId }).session(session);
    
    // Create cash receipt record (you might want to store this in a separate collection)
    const cashReceipt = {
      receiptNumber: cashReceiptNumber,
      payrollId: payroll._id,
      employeeId: payroll.employeeId,
      employeeName: payroll.employeeName,
      amount: payroll.netSalary,
      currency: payroll.currency || 'PKR',
      receivedBy,
      receivedDate: new Date(),
      witnessName,
      status: 'completed',
      createdAt: new Date()
    };
    
    // Here you might want to save to a CashReceipt collection
    // await CashReceipt.create([cashReceipt], { session });
    
    await session.commitTransaction();
    
    console.log('✅ Cash payment processed:', {
      payrollId: payroll._id,
      receiptNumber: cashReceiptNumber,
      amount: payroll.netSalary
    });
    
    res.status(200).json({
      success: true,
      message: 'Cash payment processed successfully',
      data: {
        payrollId: payroll._id,
        employeeName: payroll.employeeName,
        amount: payroll.netSalary,
        receiptNumber: cashReceiptNumber,
        receivedBy,
        receivedDate: new Date(),
        cashReceipt: cashReceipt
      }
    });
    
  } catch (error) {
    await session.abortTransaction();
    console.error('❌ Process cash payment error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        error: 'Invalid payroll ID'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error processing cash payment'
    });
  } finally {
    session.endSession();
  }
};

// ===== REVERSE PAYMENT (REFUND/CHARGEBACK) =====
exports.reversePayment = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const { id } = req.params;
    const {
      reason,
      reversalDate = new Date(),
      reversalAmount,
      referenceNumber,
      initiatedBy,
      notes
    } = req.body;
    
    console.log('🔄 Reversing payment for payroll:', id);
    
    if (!reason) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        error: 'Reversal reason is required'
      });
    }
    
    // Find payroll
    const payroll = await Payroll.findById(id).session(session);
    if (!payroll) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    // Check if payment is eligible for reversal
    if (payroll.paymentStatus !== 'Paid') {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        error: 'Only paid payrolls can be reversed'
      });
    }
    
    // Check if already reversed
    if (payroll.paymentStatus === 'Reversed') {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        error: 'Payment is already reversed'
      });
    }
    
    // Calculate reversal amount (default to full amount)
    const amountToReverse = reversalAmount || payroll.netSalary;
    
    // Update payroll
    const originalStatus = payroll.paymentStatus;
    const originalTransactionId = payroll.transactionId;
    
    payroll.paymentStatus = 'Reversed';
    payroll.paymentDate = null; // Clear payment date for reversal
    payroll.transactionId = `REV-${originalTransactionId}`;
    payroll.paymentNotes = `Payment reversed. Original: ${originalTransactionId}. Reason: ${reason}. ${notes || ''}`;
    payroll.reversalDetails = {
      originalStatus,
      originalTransactionId,
      reversalDate,
      reversalAmount: amountToReverse,
      reason,
      referenceNumber,
      initiatedBy,
      notes
    };
    payroll.updatedAt = new Date();
    
    await payroll.save({ session });
    
    // Get employee for notification
    const employee = await Employee.findOne({ employeeId: payroll.employeeId }).session(session);
    
    // Send reversal notification email
    let emailResult = null;
    if (employee && employee.email) {
      try {
        emailResult = await emailService.sendEmail({
          to: employee.email,
          subject: `Payment Reversal Notification - ${payroll.month} ${payroll.year}`,
          template: 'paymentReversal',
          data: {
            name: payroll.employeeName,
            monthYear: `${payroll.month} ${payroll.year}`,
            originalAmount: payroll.netSalary,
            reversalAmount: amountToReverse,
            currency: payroll.currency || 'PKR',
            originalTransactionId,
            reversalTransactionId: payroll.transactionId,
            reason,
            reversalDate: new Date(reversalDate).toLocaleDateString(),
            companyName: process.env.COMPANY_NAME || 'HRM System'
          }
        });
      } catch (emailError) {
        console.warn('⚠️ Reversal notification email sending failed:', emailError.message);
      }
    }
    
    await session.commitTransaction();
    
    console.log('✅ Payment reversed:', {
      payrollId: payroll._id,
      originalTransactionId,
      reversalAmount: amountToReverse,
      reason
    });
    
    res.status(200).json({
      success: true,
      message: 'Payment reversed successfully',
      data: {
        payrollId: payroll._id,
        employeeName: payroll.employeeName,
        originalAmount: payroll.netSalary,
        reversalAmount: amountToReverse,
        originalTransactionId,
        reversalTransactionId: payroll.transactionId,
        reversalDate,
        reason,
        emailSent: emailResult ? emailResult.success : false
      }
    });
    
  } catch (error) {
    await session.abortTransaction();
    console.error('❌ Reverse payment error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        error: 'Invalid payroll ID'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error reversing payment'
    });
  } finally {
    session.endSession();
  }
};

// ===== GET PENDING PAYMENTS FOR BULK PROCESSING =====
exports.getPendingPayments = async (req, res) => {
  try {
    const {
      department = 'all',
      month,
      year,
      page = 1,
      limit = 20,
      sortBy = 'employeeName',
      sortOrder = 'asc'
    } = req.query;
    
    console.log('📋 Getting pending payments:', { department, month, year });
    
    // Build filter
    const filter = { paymentStatus: 'Pending' };
    
    if (department && department !== 'all') {
      filter.employeeDepartment = department;
    }
    
    if (month && month !== 'all') {
      filter.month = month;
    }
    
    if (year && year !== 'all') {
      filter.year = parseInt(year);
    }
    
    // Calculate pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    // Sort option
    const sortOption = {};
    sortOption[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    // Execute queries
    const [pendingPayments, total, stats] = await Promise.all([
      Payroll.find(filter)
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Payroll.countDocuments(filter),
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$netSalary' },
            avgAmount: { $avg: '$netSalary' },
            byDepartment: {
              $push: {
                department: '$employeeDepartment',
                amount: '$netSalary'
              }
            }
          }
        }
      ])
    ]);
    
    // Get employee bank details
    const paymentsWithBankDetails = await Promise.all(
      pendingPayments.map(async (payment) => {
        const employee = await Employee.findOne({ employeeId: payment.employeeId })
          .select('bankAccountNumber bankName bankAccountTitle ifscCode email phone')
          .lean();
        
        return {
          ...payment,
          employeeBankDetails: employee ? {
            hasBankDetails: !!employee.bankAccountNumber,
            bankName: employee.bankName,
            bankAccountNumber: employee.bankAccountNumber,
            bankAccountTitle: employee.bankAccountTitle,
            ifscCode: employee.ifscCode,
            email: employee.email,
            phone: employee.phone
          } : {
            hasBankDetails: false,
            email: payment.employeeEmail,
            phone: payment.employeePhone
          }
        };
      })
    );
    
    // Prepare statistics
    const paymentStats = stats[0] || {
      totalAmount: 0,
      avgAmount: 0,
      byDepartment: []
    };
    
    // Department breakdown
    const departmentBreakdown = {};
    paymentStats.byDepartment.forEach(dept => {
      if (dept.department) {
        if (!departmentBreakdown[dept.department]) {
          departmentBreakdown[dept.department] = {
            totalAmount: 0,
            count: 0
          };
        }
        departmentBreakdown[dept.department].totalAmount += dept.amount || 0;
        departmentBreakdown[dept.department].count++;
      }
    });
    
    res.status(200).json({
      success: true,
      data: {
        payments: paymentsWithBankDetails,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(total / limitNum),
          hasNext: pageNum * limitNum < total,
          hasPrev: pageNum > 1
        },
        summary: {
          totalPayments: total,
          totalAmount: paymentStats.totalAmount,
          avgAmount: Math.round(paymentStats.avgAmount * 100) / 100,
          departmentBreakdown: Object.entries(departmentBreakdown).map(([dept, data]) => ({
            department: dept,
            count: data.count,
            totalAmount: data.totalAmount,
            percentage: paymentStats.totalAmount > 0 
              ? Math.round((data.totalAmount / paymentStats.totalAmount) * 10000) / 100 
              : 0
          }))
        },
        filters: {
          department,
          month,
          year,
          sortBy,
          sortOrder
        }
      }
    });
    
  } catch (error) {
    console.error('❌ Get pending payments error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error fetching pending payments'
    });
  }
};

// ===== GET PAYMENT HISTORY =====
exports.getPaymentHistory = async (req, res) => {
  try {
    const {
      employeeId,
      paymentMethod,
      startDate,
      endDate,
      status = 'all',
      page = 1,
      limit = 20
    } = req.query;
    
    console.log('📜 Getting payment history:', {
      employeeId,
      paymentMethod,
      startDate,
      endDate,
      status
    });
    
    // Build filter
    const filter = {};
    
    if (employeeId) {
      filter.employeeId = employeeId;
    }
    
    if (paymentMethod && paymentMethod !== 'all') {
      filter.paymentMethod = paymentMethod;
    }
    
    if (status && status !== 'all') {
      filter.paymentStatus = status;
    }
    
    // Date filter
    if (startDate || endDate) {
      filter.paymentDate = {};
      if (startDate) filter.paymentDate.$gte = new Date(startDate);
      if (endDate) filter.paymentDate.$lte = new Date(endDate);
    }
    
    // Only show processed payments (not pending)
    filter.paymentStatus = { $in: ['Paid', 'Failed', 'Reversed'] };
    
    // Calculate pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    // Execute queries
    const [payments, total, stats] = await Promise.all([
      Payroll.find(filter)
        .sort({ paymentDate: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Payroll.countDocuments(filter),
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$netSalary' },
            totalPayments: { $sum: 1 },
            successfulPayments: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, 1, 0] } },
            failedPayments: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Failed'] }, 1, 0] } },
            reversedPayments: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Reversed'] }, 1, 0] } },
            byMonth: {
              $push: {
                monthYear: { $concat: ['$month', ' ', { $toString: '$year' }] },
                amount: '$netSalary',
                status: '$paymentStatus'
              }
            }
          }
        }
      ])
    ]);
    
    // Calculate monthly breakdown
    const monthlyBreakdown = {};
    if (stats.length > 0 && stats[0].byMonth) {
      stats[0].byMonth.forEach(item => {
        if (!monthlyBreakdown[item.monthYear]) {
          monthlyBreakdown[item.monthYear] = {
            totalAmount: 0,
            successful: 0,
            failed: 0,
            reversed: 0
          };
        }
        monthlyBreakdown[item.monthYear].totalAmount += item.amount || 0;
        if (item.status === 'Paid') monthlyBreakdown[item.monthYear].successful++;
        if (item.status === 'Failed') monthlyBreakdown[item.monthYear].failed++;
        if (item.status === 'Reversed') monthlyBreakdown[item.monthYear].reversed++;
      });
    }
    
    const paymentStats = stats[0] || {
      totalAmount: 0,
      totalPayments: 0,
      successfulPayments: 0,
      failedPayments: 0,
      reversedPayments: 0
    };
    
    // Calculate success rate
    const successRate = paymentStats.totalPayments > 0 
      ? (paymentStats.successfulPayments / paymentStats.totalPayments) * 100 
      : 0;
    
    res.status(200).json({
      success: true,
      data: {
        payments,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(total / limitNum)
        },
        summary: {
          totalAmount: paymentStats.totalAmount,
          totalPayments: paymentStats.totalPayments,
          successfulPayments: paymentStats.successfulPayments,
          failedPayments: paymentStats.failedPayments,
          reversedPayments: paymentStats.reversedPayments,
          successRate: Math.round(successRate * 100) / 100,
          avgAmount: paymentStats.totalPayments > 0 
            ? Math.round(paymentStats.totalAmount / paymentStats.totalPayments * 100) / 100 
            : 0
        },
        monthlyBreakdown: Object.entries(monthlyBreakdown).map(([monthYear, data]) => ({
          monthYear,
          ...data,
          successRate: (data.successful + data.failed + data.reversed) > 0 
            ? Math.round((data.successful / (data.successful + data.failed + data.reversed)) * 10000) / 100 
            : 0
        })),
        filters: {
          employeeId,
          paymentMethod,
          startDate,
          endDate,
          status
        }
      }
    });
    
  } catch (error) {
    console.error('❌ Get payment history error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error fetching payment history'
    });
  }
};

// ===== GENERATE PAYMENT REPORT =====
exports.generatePaymentReport = async (req, res) => {
  try {
    const {
      startDate,
      endDate,
      department = 'all',
      paymentMethod = 'all',
      reportType = 'summary'
    } = req.query;
    
    console.log('📄 Generating payment report:', {
      startDate,
      endDate,
      department,
      paymentMethod,
      reportType
    });
    
    // Build filter
    const filter = {
      paymentStatus: { $in: ['Paid', 'Failed', 'Reversed'] },
      paymentDate: {}
    };
    
    if (startDate) filter.paymentDate.$gte = new Date(startDate);
    if (endDate) filter.paymentDate.$lte = new Date(endDate);
    
    if (department && department !== 'all') {
      filter.employeeDepartment = department;
    }
    
    if (paymentMethod && paymentMethod !== 'all') {
      filter.paymentMethod = paymentMethod;
    }
    
    // Remove empty date filter if no dates provided
    if (Object.keys(filter.paymentDate).length === 0) {
      delete filter.paymentDate;
    }
    
    const [payments, summaryStats, methodStats, departmentStats] = await Promise.all([
      // All payments matching filter
      Payroll.find(filter)
        .sort({ paymentDate: -1 })
        .lean(),
      
      // Summary statistics
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$netSalary' },
            totalPayments: { $sum: 1 },
            paidAmount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, '$netSalary', 0] } },
            failedAmount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Failed'] }, '$netSalary', 0] } },
            reversedAmount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Reversed'] }, '$netSalary', 0] } },
            avgProcessingTime: {
              $avg: {
                $cond: [
                  { $and: [{ $ne: ['$paymentDate', null] }, { $ne: ['$createdAt', null] }] },
                  { $subtract: ['$paymentDate', '$createdAt'] },
                  null
                ]
              }
            }
          }
        }
      ]),
      
      // Method statistics
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$paymentMethod',
            totalAmount: { $sum: '$netSalary' },
            count: { $sum: 1 },
            avgAmount: { $avg: '$netSalary' },
            successRate: {
              $avg: {
                $cond: [
                  { $eq: ['$paymentStatus', 'Paid'] },
                  100,
                  { $cond: [{ $eq: ['$paymentStatus', 'Failed'] }, 0, 50] }
                ]
              }
            }
          }
        },
        { $sort: { totalAmount: -1 } }
      ]),
      
      // Department statistics
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$employeeDepartment',
            totalAmount: { $sum: '$netSalary' },
            count: { $sum: 1 },
            avgAmount: { $avg: '$netSalary' },
            paidCount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, 1, 0] } }
          }
        },
        { $sort: { totalAmount: -1 } }
      ])
    ]);
    
    const summary = summaryStats[0] || {
      totalAmount: 0,
      totalPayments: 0,
      paidAmount: 0,
      failedAmount: 0,
      reversedAmount: 0,
      avgProcessingTime: 0
    };
    
    // Prepare report data
    const report = {
      reportInfo: {
        title: 'Payment Processing Report',
        generatedAt: new Date().toISOString(),
        period: startDate && endDate 
          ? `${new Date(startDate).toLocaleDateString()} to ${new Date(endDate).toLocaleDateString()}`
          : 'All Time',
        filters: {
          department,
          paymentMethod,
          reportType
        }
      },
      
      executiveSummary: {
        totalProcessed: summary.totalPayments,
        totalAmount: summary.totalAmount,
        paidAmount: summary.paidAmount,
        failedAmount: summary.failedAmount,
        reversedAmount: summary.reversedAmount,
        successRate: summary.totalPayments > 0 
          ? Math.round((summary.totalPayments - (summary.failedAmount > 0 ? 1 : 0)) / summary.totalPayments * 10000) / 100 
          : 0,
        avgProcessingTime: Math.round(summary.avgProcessingTime / (1000 * 60 * 60 * 24 * 100)) / 100 // Convert to days
      },
      
      paymentMethodAnalysis: methodStats.map(method => ({
        method: method._id || 'Unknown',
        count: method.count,
        totalAmount: method.totalAmount,
        avgAmount: Math.round(method.avgAmount * 100) / 100,
        successRate: Math.round(method.successRate * 100) / 100,
        percentage: summary.totalPayments > 0 
          ? Math.round((method.count / summary.totalPayments) * 10000) / 100 
          : 0
      })),
      
      departmentAnalysis: departmentStats.map(dept => ({
        department: dept._id || 'Unknown',
        count: dept.count,
        totalAmount: dept.totalAmount,
        avgAmount: Math.round(dept.avgAmount * 100) / 100,
        paidCount: dept.paidCount,
        paymentRate: dept.count > 0 
          ? Math.round((dept.paidCount / dept.count) * 10000) / 100 
          : 0,
        costShare: summary.totalAmount > 0 
          ? Math.round((dept.totalAmount / summary.totalAmount) * 10000) / 100 
          : 0
      })),
      
      recentTransactions: payments.slice(0, 20).map(payment => ({
        date: payment.paymentDate,
        employeeName: payment.employeeName,
        department: payment.employeeDepartment,
        amount: payment.netSalary,
        method: payment.paymentMethod,
        status: payment.paymentStatus,
        transactionId: payment.transactionId
      })),
      
      recommendations: generatePaymentReportRecommendations(summary, methodStats, departmentStats)
    };
    
    res.status(200).json({
      success: true,
      data: report,
      metadata: {
        reportType,
        totalRecords: payments.length,
        generatedAt: new Date().toISOString()
      }
    });
    
  } catch (error) {
    console.error('❌ Generate payment report error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error generating payment report'
    });
  }
};

// ===== HELPER FUNCTIONS =====

// Generate transaction ID
function generateTransactionId() {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 10000);
  return `TXN${timestamp}${random}`;
}

// Generate bulk transaction ID
function generateBulkTransactionId() {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const random = Math.floor(Math.random() * 1000);
  return `BULK${dateStr}${random}`;
}

// Mask account number for display
function maskAccountNumber(accountNumber) {
  if (!accountNumber || accountNumber.length < 4) return '****';
  return `****${accountNumber.slice(-4)}`;
}

// Generate payment report recommendations
function generatePaymentReportRecommendations(summary, methodStats, departmentStats) {
  const recommendations = [];
  
  // Check for high failure rate
  const failureRate = summary.totalPayments > 0 
    ? (summary.failedAmount > 0 ? 1 : 0) / summary.totalPayments * 100 
    : 0;
  
  if (failureRate > 5) {
    recommendations.push({
      priority: 'high',
      title: 'High Failure Rate',
      description: `Payment failure rate is ${failureRate.toFixed(1)}%. Investigate and address payment processing issues.`,
      action: 'Review failed payments and improve verification process'
    });
  }
  
  // Check for payment method efficiency
  methodStats.forEach(method => {
    if (method.successRate < 80 && method.count > 10) {
      recommendations.push({
        priority: 'medium',
        title: `Improve ${method._id} Success Rate`,
        description: `${method._id} payment method has a success rate of ${method.successRate.toFixed(1)}%.`,
        action: `Optimize ${method._id} payment processing workflow`
      });
    }
  });
  
  // Check department payment rates
  departmentStats.forEach(dept => {
    if (dept.paymentRate < 90 && dept.count > 5) {
      recommendations.push({
        priority: 'low',
        title: `Improve Payment Rate in ${dept._id}`,
        description: `${dept._id} department has a payment rate of ${dept.paymentRate.toFixed(1)}%.`,
        action: `Coordinate with ${dept._id} department to resolve payment issues`
      });
    }
  });
  
  // Check processing time
  if (summary.avgProcessingTime > 3) { // More than 3 days
    recommendations.push({
      priority: 'medium',
      title: 'Reduce Processing Time',
      description: `Average payment processing time is ${summary.avgProcessingTime.toFixed(1)} days.`,
      action: 'Streamline payment approval and processing workflow'
    });
  }
  
  return recommendations.slice(0, 5); // Return top 5 recommendations
}

// ===== MODULE EXPORTS =====
module.exports = {
  processIndividualPayment: exports.processIndividualPayment,
  processBulkPayments: exports.processBulkPayments,
  processBankTransfer: exports.processBankTransfer,
  processCashPayment: exports.processCashPayment,
  reversePayment: exports.reversePayment,
  getPendingPayments: exports.getPendingPayments,
  getPaymentHistory: exports.getPaymentHistory,
  generatePaymentReport: exports.generatePaymentReport
};