// controllers/payslipController.js

const Payroll = require('../models/Payroll');
const Employee = require('../models/Employee');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const emailService = require('../utils/emailService');

console.log('✅✅✅ PAYSLIP CONTROLLER LOADED ✅✅✅');

// ===== GENERATE PAYSLIP PDF =====
exports.generatePayslipPDF = async (req, res) => {
  try {
    const { id } = req.params;
    const { format = 'pdf', download = 'true' } = req.query;
    
    console.log('📄 Generating payslip PDF for payroll:', id);
    
    // Find payroll
    const payroll = await Payroll.findById(id).lean();
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    // Get employee details
    const employee = await Employee.findOne({ employeeId: payroll.employeeId }).lean();
    
    // Combine payroll and employee data
    const payslipData = {
      ...payroll,
      employeeDetails: {
        ...employee,
        email: employee?.email || payroll.employeeEmail,
        phone: employee?.phone || payroll.employeePhone,
        bankInfo: employee?.bankInfo || payroll.bankDetails
      }
    };
    
    // Generate PDF
    const pdfBuffer = await generatePayslipPDFDocument(payslipData);
    
    // Set response headers
    const filename = `payslip-${payroll.employeeId}-${payroll.month}-${payroll.year}.pdf`;
    
    if (download === 'true') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(pdfBuffer);
    } else {
      // Return as base64 for inline display
      const base64Pdf = pdfBuffer.toString('base64');
      res.status(200).json({
        success: true,
        data: {
          payslipId: payroll._id,
          fileName: filename,
          pdfBase64: base64Pdf,
          downloadUrl: `/api/payroll/${id}/payslip-pdf?download=true`
        }
      });
    }
    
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

// ===== GENERATE PAYSLIP TRANSCRIPT (HTML) =====
exports.generatePayslipTranscript = async (req, res) => {
  try {
    const { id } = req.params;
    const { format = 'html' } = req.query;
    
    console.log('📝 Generating payslip transcript for payroll:', id);
    
    // Find payroll
    const payroll = await Payroll.findById(id).lean();
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    // Get employee details
    const employee = await Employee.findOne({ employeeId: payroll.employeeId }).lean();
    
    // Generate transcript HTML
    const transcriptHTML = generatePayslipHTML(payroll, employee);
    
    if (format === 'html') {
      res.setHeader('Content-Type', 'text/html');
      res.send(transcriptHTML);
    } else {
      res.status(200).json({
        success: true,
        data: {
          payrollId: payroll._id,
          transcript: transcriptHTML,
          employeeName: payroll.employeeName,
          monthYear: `${payroll.month} ${payroll.year}`,
          netSalary: payroll.netSalary
        }
      });
    }
    
  } catch (error) {
    console.error('❌ Generate payslip transcript error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        error: 'Invalid payroll ID'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error generating payslip transcript'
    });
  }
};

// ===== SEND PAYSLIP VIA EMAIL =====
exports.sendPayslipEmail = async (req, res) => {
  try {
    const { payrollId, employeeEmail, sendCopyToHR = false } = req.body;
    
    console.log('📧 Sending payslip email:', { payrollId, employeeEmail, sendCopyToHR });
    
    // Validate input
    if (!payrollId || !employeeEmail) {
      return res.status(400).json({
        success: false,
        error: 'Payroll ID and employee email are required'
      });
    }
    
    // Find payroll
    const payroll = await Payroll.findById(payrollId).lean();
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    // Get employee details
    const employee = await Employee.findOne({ employeeId: payroll.employeeId }).lean();
    
    // Generate PDF buffer
    const payslipData = {
      ...payroll,
      employeeDetails: {
        ...employee,
        email: employeeEmail
      }
    };
    
    const pdfBuffer = await generatePayslipPDFDocument(payslipData);
    
    // Prepare email recipients
    const recipients = [employeeEmail];
    if (sendCopyToHR && process.env.HR_EMAIL) {
      recipients.push(process.env.HR_EMAIL);
    }
    
    // Send email with attachment
    const emailResult = await emailService.sendEmail({
      to: recipients,
      subject: `Payslip - ${payroll.month} ${payroll.year} - ${payroll.employeeName}`,
      template: 'payslipEmail',
      data: {
        name: payroll.employeeName,
        monthYear: `${payroll.month} ${payroll.year}`,
        netSalary: payroll.netSalary,
        currency: payroll.currency || 'PKR',
        paymentStatus: payroll.paymentStatus,
        companyName: process.env.COMPANY_NAME || 'HRM System'
      },
      attachments: [
        {
          filename: `payslip-${payroll.employeeId}-${payroll.month}-${payroll.year}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf'
        }
      ]
    });
    
    // Update payroll record
    await Payroll.findByIdAndUpdate(payrollId, {
      emailSent: true,
      emailSentAt: new Date(),
      emailSentTo: employeeEmail
    });
    
    res.status(200).json({
      success: true,
      message: `Payslip sent successfully to ${employeeEmail}`,
      data: {
        payrollId,
        employeeEmail,
        employeeName: payroll.employeeName,
        monthYear: `${payroll.month} ${payroll.year}`,
        emailResult: {
          success: emailResult.success,
          messageId: emailResult.messageId,
          mode: emailResult.mode
        },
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

// ===== BULK SEND PAYSLIPS =====
exports.bulkSendPayslips = async (req, res) => {
  try {
    const { payrollIds, sendCopyToHR = false } = req.body;
    
    console.log('📧 Bulk sending payslips:', { count: payrollIds?.length || 0 });
    
    // Validate input
    if (!payrollIds || !Array.isArray(payrollIds) || payrollIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Payroll IDs array is required and must not be empty'
      });
    }
    
    // Find all payrolls
    const payrolls = await Payroll.find({ _id: { $in: payrollIds } }).lean();
    
    if (payrolls.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No payrolls found'
      });
    }
    
    const results = {
      sent: 0,
      failed: 0,
      skipped: 0,
      details: []
    };
    
    // Process each payroll
    for (const payroll of payrolls) {
      try {
        // Get employee email
        const employee = await Employee.findOne({ employeeId: payroll.employeeId }).lean();
        
        if (!employee || !employee.email) {
          results.skipped++;
          results.details.push({
            payrollId: payroll._id,
            employeeName: payroll.employeeName,
            status: 'skipped',
            reason: 'Employee email not found'
          });
          continue;
        }
        
        // Generate PDF
        const payslipData = {
          ...payroll,
          employeeDetails: {
            ...employee,
            email: employee.email
          }
        };
        
        const pdfBuffer = await generatePayslipPDFDocument(payslipData);
        
        // Prepare recipients
        const recipients = [employee.email];
        if (sendCopyToHR && process.env.HR_EMAIL) {
          recipients.push(process.env.HR_EMAIL);
        }
        
        // Send email
        const emailResult = await emailService.sendEmail({
          to: recipients,
          subject: `Payslip - ${payroll.month} ${payroll.year} - ${payroll.employeeName}`,
          template: 'payslipEmail',
          data: {
            name: payroll.employeeName,
            monthYear: `${payroll.month} ${payroll.year}`,
            netSalary: payroll.netSalary,
            currency: payroll.currency || 'PKR',
            paymentStatus: payroll.paymentStatus,
            companyName: process.env.COMPANY_NAME || 'HRM System'
          },
          attachments: [
            {
              filename: `payslip-${payroll.employeeId}-${payroll.month}-${payroll.year}.pdf`,
              content: pdfBuffer,
              contentType: 'application/pdf'
            }
          ]
        });
        
        // Update payroll record
        await Payroll.findByIdAndUpdate(payroll._id, {
          emailSent: true,
          emailSentAt: new Date(),
          emailSentTo: employee.email
        });
        
        results.sent++;
        results.details.push({
          payrollId: payroll._id,
          employeeName: payroll.employeeName,
          email: employee.email,
          status: 'sent',
          messageId: emailResult.messageId
        });
        
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 500));
        
      } catch (error) {
        console.error(`❌ Error sending payslip for ${payroll.employeeName}:`, error.message);
        results.failed++;
        results.details.push({
          payrollId: payroll._id,
          employeeName: payroll.employeeName,
          status: 'failed',
          error: error.message
        });
      }
    }
    
    console.log('✅ Bulk payslip sending completed:', {
      sent: results.sent,
      failed: results.failed,
      skipped: results.skipped
    });
    
    res.status(200).json({
      success: true,
      message: `Bulk payslip sending completed. Sent: ${results.sent}, Failed: ${results.failed}, Skipped: ${results.skipped}`,
      data: results
    });
    
  } catch (error) {
    console.error('❌ Bulk send payslips error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error sending bulk payslips'
    });
  }
};

// ===== DOWNLOAD PAYSLIP TEMPLATE =====
exports.downloadPayslipTemplate = async (req, res) => {
  try {
    const { format = 'pdf' } = req.query;
    
    console.log('📋 Downloading payslip template:', format);
    
    // Create sample payroll data for template
    const samplePayroll = {
      payrollNumber: 'PAY001',
      employeeId: 'EMP001',
      employeeName: 'John Doe',
      employeeDepartment: 'Information Technology',
      employeePosition: 'Senior Software Engineer',
      month: 'January',
      year: 2024,
      basicSalary: 75000,
      netSalary: 85000,
      grossSalary: 90000,
      hra: 7500,
      da: 5000,
      conveyance: 2000,
      medicalAllowance: 1500,
      specialAllowance: 0,
      fuelAllowance: 3000,
      otherAllowance: 0,
      tds: 4500,
      pf: 4000,
      professionalTax: 200,
      totalDeductions: 8700,
      paymentStatus: 'Paid',
      paymentDate: new Date(),
      paymentMethod: 'Bank Transfer',
      transactionId: 'TXN20240115001',
      currency: 'PKR',
      salaryFrequency: 'Monthly',
      bankDetails: {
        bankName: 'HBL',
        accountNumber: '1234567890123',
        accountTitle: 'John Doe',
        ifscCode: 'HBL1234567'
      },
      workingDays: 22,
      presentDays: 20,
      leaveDays: 2,
      absentDays: 0,
      notes: 'Regular monthly salary'
    };
    
    if (format === 'pdf') {
      // Generate PDF template
      const pdfBuffer = await generatePayslipPDFDocument(samplePayroll);
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="payslip-template.pdf"');
      res.send(pdfBuffer);
      
    } else if (format === 'html') {
      // Generate HTML template
      const htmlTemplate = generatePayslipHTML(samplePayroll);
      
      res.setHeader('Content-Type', 'text/html');
      res.setHeader('Content-Disposition', 'attachment; filename="payslip-template.html"');
      res.send(htmlTemplate);
      
    } else {
      res.status(400).json({
        success: false,
        error: 'Invalid format. Use "pdf" or "html"'
      });
    }
    
  } catch (error) {
    console.error('❌ Download payslip template error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error downloading payslip template'
    });
  }
};

// ===== GENERATE PAYSLIP FOR EMPLOYEE PORTAL =====
exports.getEmployeePayslip = async (req, res) => {
  try {
    const { employeeId, month, year } = req.query;
    
    console.log('👤 Getting employee payslip:', { employeeId, month, year });
    
    if (!employeeId || !month || !year) {
      return res.status(400).json({
        success: false,
        error: 'Employee ID, month, and year are required'
      });
    }
    
    // Find payroll for employee
    const payroll = await Payroll.findOne({
      employeeId,
      month,
      year: parseInt(year)
    }).lean();
    
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payslip not found for the specified period'
      });
    }
    
    // Get employee details
    const employee = await Employee.findOne({ employeeId }).lean();
    
    // Prepare response
    const payslipData = {
      ...payroll,
      employeeDetails: {
        name: employee?.name || payroll.employeeName,
        email: employee?.email || '',
        phone: employee?.phone || '',
        department: employee?.department || payroll.employeeDepartment,
        position: employee?.position || payroll.employeePosition
      }
    };
    
    res.status(200).json({
      success: true,
      data: payslipData
    });
    
  } catch (error) {
    console.error('❌ Get employee payslip error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error fetching employee payslip'
    });
  }
};

// ===== GET EMPLOYEE PAYSLIP HISTORY =====
exports.getEmployeePayslipHistory = async (req, res) => {
  try {
    const { employeeId, limit = 12, page = 1 } = req.query;
    
    console.log('📜 Getting employee payslip history:', { employeeId, limit, page });
    
    if (!employeeId) {
      return res.status(400).json({
        success: false,
        error: 'Employee ID is required'
      });
    }
    
    // Calculate pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    // Find payrolls for employee
    const [payrolls, total] = await Promise.all([
      Payroll.find({ employeeId })
        .sort({ year: -1, month: -1 })
        .skip(skip)
        .limit(limitNum)
        .select('-__v -updatedAt')
        .lean(),
      Payroll.countDocuments({ employeeId })
    ]);
    
    // Get employee details
    const employee = await Employee.findOne({ employeeId })
      .select('name email phone department position')
      .lean();
    
    // Calculate statistics
    const stats = await Payroll.aggregate([
      { $match: { employeeId } },
      {
        $group: {
          _id: null,
          totalPayrolls: { $sum: 1 },
          totalAmount: { $sum: '$netSalary' },
          avgSalary: { $avg: '$netSalary' },
          maxSalary: { $max: '$netSalary' },
          minSalary: { $min: '$netSalary' },
          paidCount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, 1, 0] } },
          pendingCount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Pending'] }, 1, 0] } }
        }
      }
    ]);
    
    const statistics = stats[0] || {
      totalPayrolls: 0,
      totalAmount: 0,
      avgSalary: 0,
      maxSalary: 0,
      minSalary: 0,
      paidCount: 0,
      pendingCount: 0
    };
    
    res.status(200).json({
      success: true,
      data: {
        employee: {
          id: employeeId,
          name: employee?.name || 'Unknown',
          email: employee?.email || '',
          phone: employee?.phone || '',
          department: employee?.department || 'Unknown',
          position: employee?.position || 'Unknown'
        },
        payslips: payrolls.map(payroll => ({
          id: payroll._id,
          month: payroll.month,
          year: payroll.year,
          basicSalary: payroll.basicSalary,
          netSalary: payroll.netSalary,
          paymentStatus: payroll.paymentStatus,
          paymentDate: payroll.paymentDate,
          paymentMethod: payroll.paymentMethod,
          transactionId: payroll.transactionId,
          downloadUrl: `/api/payslip/${payroll._id}/pdf`
        })),
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(total / limitNum),
          hasNext: pageNum * limitNum < total,
          hasPrev: pageNum > 1
        },
        statistics: {
          ...statistics,
          avgSalary: Math.round(statistics.avgSalary * 100) / 100,
          paymentRate: statistics.totalPayrolls > 0 
            ? Math.round((statistics.paidCount / statistics.totalPayrolls) * 10000) / 100 
            : 0
        }
      }
    });
    
  } catch (error) {
    console.error('❌ Get employee payslip history error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error fetching employee payslip history'
    });
  }
};

// ===== HELPER FUNCTIONS =====

// Generate PDF document
async function generatePayslipPDFDocument(payrollData) {
  return new Promise((resolve, reject) => {
    try {
      // Create PDF document
      const doc = new PDFDocument({
        margin: 30,
        size: 'A4',
        bufferPages: true,
        info: {
          Title: `Payslip - ${payrollData.employeeName} - ${payrollData.month} ${payrollData.year}`,
          Author: 'HRM Payroll System',
          Subject: 'Employee Payslip',
          Keywords: 'payslip,salary,employee,payment',
          Creator: 'HRM Payroll System',
          CreationDate: new Date()
        }
      });
      
      const chunks = [];
      
      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
      
      // ===== HEADER =====
      doc
        .fillColor('#1e3a8a')
        .fontSize(24)
        .font('Helvetica-Bold')
        .text('PAYSLIP', { align: 'center', underline: true });
      
      doc.moveDown(0.5);
      
      // Company Info
      doc
        .fillColor('#4b5563')
        .fontSize(10)
        .font('Helvetica')
        .text(process.env.COMPANY_NAME || 'HRM Payroll System', { align: 'center' })
        .text('Official Salary Document', { align: 'center' })
        .text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' });
      
      doc.moveDown(1);
      
      // ===== EMPLOYEE INFORMATION =====
      doc
        .fillColor('#1f2937')
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('Employee Information', { underline: true });
      
      doc.moveDown(0.3);
      
      // Draw separator line
      doc
        .strokeColor('#d1d5db')
        .lineWidth(1)
        .moveTo(30, doc.y)
        .lineTo(565, doc.y)
        .stroke();
      
      doc.moveDown(0.5);
      
      // Employee details in two columns
      const col1X = 30;
      const col2X = 300;
      let currentY = doc.y;
      
      // Column 1
      doc
        .fillColor('#374151')
        .fontSize(10)
        .font('Helvetica-Bold')
        .text('Employee Name:', col1X, currentY)
        .font('Helvetica')
        .fillColor('#6b7280')
        .text(payrollData.employeeName || 'N/A', col1X + 100, currentY);
      
      doc
        .font('Helvetica-Bold')
        .fillColor('#374151')
        .text('Employee ID:', col1X, doc.y + 15)
        .font('Helvetica')
        .fillColor('#6b7280')
        .text(payrollData.employeeId || 'N/A', col1X + 100, doc.y - 15);
      
      doc
        .font('Helvetica-Bold')
        .fillColor('#374151')
        .text('Department:', col1X, doc.y + 15)
        .font('Helvetica')
        .fillColor('#6b7280')
        .text(payrollData.employeeDepartment || 'N/A', col1X + 100, doc.y - 15);
      
      doc
        .font('Helvetica-Bold')
        .fillColor('#374151')
        .text('Position:', col1X, doc.y + 15)
        .font('Helvetica')
        .fillColor('#6b7280')
        .text(payrollData.employeePosition || 'N/A', col1X + 100, doc.y - 15);
      
      // Column 2
      doc
        .font('Helvetica-Bold')
        .fillColor('#374151')
        .text('Pay Period:', col2X, currentY)
        .font('Helvetica')
        .fillColor('#6b7280')
        .text(`${payrollData.month} ${payrollData.year}`, col2X + 80, currentY);
      
      doc
        .font('Helvetica-Bold')
        .fillColor('#374151')
        .text('Payroll Number:', col2X, doc.y + 15)
        .font('Helvetica')
        .fillColor('#6b7280')
        .text(payrollData.payrollNumber || 'N/A', col2X + 80, doc.y - 15);
      
      doc
        .font('Helvetica-Bold')
        .fillColor('#374151')
        .text('Currency:', col2X, doc.y + 15)
        .font('Helvetica')
        .fillColor('#6b7280')
        .text(payrollData.currency || 'PKR', col2X + 80, doc.y - 15);
      
      doc
        .font('Helvetica-Bold')
        .fillColor('#374151')
        .text('Frequency:', col2X, doc.y + 15)
        .font('Helvetica')
        .fillColor('#6b7280')
        .text(payrollData.salaryFrequency || 'Monthly', col2X + 80, doc.y - 15);
      
      doc.moveDown(2);
      
      // ===== SALARY BREAKDOWN =====
      doc
        .fillColor('#1f2937')
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('Salary Breakdown', { underline: true });
      
      doc.moveDown(0.3);
      
      // Draw separator line
      doc
        .strokeColor('#d1d5db')
        .lineWidth(1)
        .moveTo(30, doc.y)
        .lineTo(565, doc.y)
        .stroke();
      
      doc.moveDown(0.5);
      
      // Calculate totals
      const totalAllowances = (payrollData.hra || 0) + (payrollData.da || 0) + 
                             (payrollData.conveyance || 0) + (payrollData.medicalAllowance || 0) + 
                             (payrollData.specialAllowance || 0) + (payrollData.fuelAllowance || 0) + 
                             (payrollData.otherAllowance || 0);
      
      const totalDeductions = (payrollData.tds || 0) + (payrollData.pf || 0) + 
                             (payrollData.professionalTax || 0);
      
      const grossSalary = (payrollData.basicSalary || 0) + totalAllowances;
      
      // EARNINGS Table
      doc
        .fillColor('#059669')
        .fontSize(12)
        .font('Helvetica-Bold')
        .text('EARNINGS', 30, doc.y);
      
      doc.moveDown(0.5);
      
      // Table headers
      doc
        .fillColor('#374151')
        .fontSize(10)
        .font('Helvetica-Bold')
        .text('Description', 30, doc.y)
        .text('Amount', 450, doc.y, { width: 100, align: 'right' });
      
      doc.moveDown(0.3);
      
      // Draw table header line
      doc
        .strokeColor('#059669')
        .lineWidth(1)
        .moveTo(30, doc.y)
        .lineTo(565, doc.y)
        .stroke();
      
      doc.moveDown(0.3);
      
      // Earnings rows
      const earnings = [
        { desc: 'Basic Salary', amount: payrollData.basicSalary || 0 },
        { desc: 'House Rent Allowance (HRA)', amount: payrollData.hra || 0 },
        { desc: 'Dearness Allowance (DA)', amount: payrollData.da || 0 },
        { desc: 'Conveyance Allowance', amount: payrollData.conveyance || 0 },
        { desc: 'Medical Allowance', amount: payrollData.medicalAllowance || 0 },
        { desc: 'Special Allowance', amount: payrollData.specialAllowance || 0 },
        { desc: 'Fuel Allowance', amount: payrollData.fuelAllowance || 0 },
        { desc: 'Other Allowance', amount: payrollData.otherAllowance || 0 }
      ];
      
      earnings.forEach(earning => {
        if (earning.amount > 0) {
          const y = doc.y;
          doc
            .fillColor('#374151')
            .fontSize(10)
            .font('Helvetica')
            .text(earning.desc, 30, y)
            .text(formatCurrency(earning.amount, payrollData.currency || 'PKR'), 450, y, { width: 100, align: 'right' });
          
          doc.moveDown(0.4);
        }
      });
      
      // Total earnings
      doc.moveDown(0.2);
      
      doc
        .strokeColor('#d1d5db')
        .lineWidth(0.5)
        .moveTo(30, doc.y)
        .lineTo(565, doc.y)
        .stroke();
      
      doc.moveDown(0.3);
      
      doc
        .fillColor('#1f2937')
        .fontSize(11)
        .font('Helvetica-Bold')
        .text('Total Earnings', 30, doc.y)
        .text(formatCurrency(grossSalary, payrollData.currency || 'PKR'), 450, doc.y, { width: 100, align: 'right' });
      
      doc.moveDown(1.5);
      
      // DEDUCTIONS Table
      doc
        .fillColor('#dc2626')
        .fontSize(12)
        .font('Helvetica-Bold')
        .text('DEDUCTIONS', 30, doc.y);
      
      doc.moveDown(0.5);
      
      // Table headers
      doc
        .fillColor('#374151')
        .fontSize(10)
        .font('Helvetica-Bold')
        .text('Description', 30, doc.y)
        .text('Amount', 450, doc.y, { width: 100, align: 'right' });
      
      doc.moveDown(0.3);
      
      // Draw table header line
      doc
        .strokeColor('#dc2626')
        .lineWidth(1)
        .moveTo(30, doc.y)
        .lineTo(565, doc.y)
        .stroke();
      
      doc.moveDown(0.3);
      
      // Deductions rows
      const deductions = [
        { desc: 'Tax Deducted at Source (TDS)', amount: payrollData.tds || 0 },
        { desc: 'Provident Fund (PF)', amount: payrollData.pf || 0 },
        { desc: 'Professional Tax', amount: payrollData.professionalTax || 0 }
      ];
      
      deductions.forEach(deduction => {
        if (deduction.amount > 0) {
          const y = doc.y;
          doc
            .fillColor('#374151')
            .fontSize(10)
            .font('Helvetica')
            .text(deduction.desc, 30, y)
            .text(formatCurrency(deduction.amount, payrollData.currency || 'PKR'), 450, y, { width: 100, align: 'right' });
          
          doc.moveDown(0.4);
        }
      });
      
      // Total deductions
      doc.moveDown(0.2);
      
      doc
        .strokeColor('#d1d5db')
        .lineWidth(0.5)
        .moveTo(30, doc.y)
        .lineTo(565, doc.y)
        .stroke();
      
      doc.moveDown(0.3);
      
      doc
        .fillColor('#1f2937')
        .fontSize(11)
        .font('Helvetica-Bold')
        .text('Total Deductions', 30, doc.y)
        .text(formatCurrency(totalDeductions, payrollData.currency || 'PKR'), 450, doc.y, { width: 100, align: 'right' });
      
      doc.moveDown(2);
      
      // ===== NET SALARY SUMMARY =====
      doc
        .fillColor('#1f2937')
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('Net Salary Summary', { align: 'center' });
      
      doc.moveDown(0.5);
      
      // Summary box
      const summaryY = doc.y;
      const boxWidth = 400;
      const boxHeight = 60;
      const boxX = (595 - boxWidth) / 2; // Center the box
      
      // Draw box
      doc
        .rect(boxX, summaryY, boxWidth, boxHeight)
        .fillAndStroke('#f9fafb', '#1f2937');
      
      // Summary content
      const summaryContentY = summaryY + 15;
      
      doc
        .fillColor('#1f2937')
        .fontSize(12)
        .font('Helvetica-Bold')
        .text('Gross Salary:', boxX + 20, summaryContentY)
        .text('Total Deductions:', boxX + 20, summaryContentY + 20)
        .text('Net Salary:', boxX + 20, summaryContentY + 40);
      
      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#059669')
        .text(formatCurrency(grossSalary, payrollData.currency || 'PKR'), boxX + 280, summaryContentY, { width: 100, align: 'right' })
        .fillColor('#dc2626')
        .text(formatCurrency(totalDeductions, payrollData.currency || 'PKR'), boxX + 280, summaryContentY + 20, { width: 100, align: 'right' })
        .fillColor('#1f2937')
        .fontSize(14)
        .text(formatCurrency(payrollData.netSalary || 0, payrollData.currency || 'PKR'), boxX + 280, summaryContentY + 40, { width: 100, align: 'right' });
      
      doc.y = summaryY + boxHeight + 20;
      
      // ===== PAYMENT INFORMATION =====
      if (payrollData.paymentStatus) {
        doc
          .fillColor('#1f2937')
          .fontSize(14)
          .font('Helvetica-Bold')
          .text('Payment Information', { underline: true });
        
        doc.moveDown(0.3);
        
        // Draw separator line
        doc
          .strokeColor('#d1d5db')
          .lineWidth(1)
          .moveTo(30, doc.y)
          .lineTo(565, doc.y)
          .stroke();
        
        doc.moveDown(0.5);
        
        // Payment details
        let statusColor = '#6b7280'; // Default gray
        if (payrollData.paymentStatus === 'Paid') statusColor = '#059669'; // Green
        else if (payrollData.paymentStatus === 'Pending') statusColor = '#d97706'; // Orange
        else if (payrollData.paymentStatus === 'Failed') statusColor = '#dc2626'; // Red
        
        doc
          .fillColor('#374151')
          .fontSize(10)
          .font('Helvetica-Bold')
          .text('Payment Status:', 30, doc.y)
          .fillColor(statusColor)
          .fontSize(11)
          .text(payrollData.paymentStatus || 'Pending', 130, doc.y);
        
        doc.moveDown(0.8);
        
        if (payrollData.paymentMethod) {
          doc
            .fillColor('#374151')
            .fontSize(10)
            .font('Helvetica-Bold')
            .text('Payment Method:', 30, doc.y)
            .fillColor('#6b7280')
            .fontSize(10)
            .font('Helvetica')
            .text(payrollData.paymentMethod, 130, doc.y);
          
          doc.moveDown(0.8);
        }
        
        if (payrollData.paymentDate) {
          doc
            .fillColor('#374151')
            .fontSize(10)
            .font('Helvetica-Bold')
            .text('Payment Date:', 30, doc.y)
            .fillColor('#6b7280')
            .fontSize(10)
            .font('Helvetica')
            .text(new Date(payrollData.paymentDate).toLocaleDateString(), 130, doc.y);
          
          doc.moveDown(0.8);
        }
        
        if (payrollData.transactionId) {
          doc
            .fillColor('#374151')
            .fontSize(10)
            .font('Helvetica-Bold')
            .text('Transaction ID:', 30, doc.y)
            .fillColor('#6b7280')
            .fontSize(10)
            .font('Helvetica')
            .text(payrollData.transactionId, 130, doc.y);
          
          doc.moveDown(0.8);
        }
        
        doc.moveDown(1);
      }
      
      // ===== BANK DETAILS =====
      if (payrollData.bankDetails && payrollData.bankDetails.accountNumber) {
        doc
          .fillColor('#1f2937')
          .fontSize(14)
          .font('Helvetica-Bold')
          .text('Bank Transfer Details', { underline: true });
        
        doc.moveDown(0.3);
        
        // Draw separator line
        doc
          .strokeColor('#d1d5db')
          .lineWidth(1)
          .moveTo(30, doc.y)
          .lineTo(565, doc.y)
          .stroke();
        
        doc.moveDown(0.5);
        
        doc
          .fillColor('#374151')
          .fontSize(10)
          .font('Helvetica-Bold')
          .text('Bank Name:', 30, doc.y)
          .fillColor('#6b7280')
          .fontSize(10)
          .font('Helvetica')
          .text(payrollData.bankDetails.bankName || 'N/A', 130, doc.y);
        
        doc.moveDown(0.8);
        
        doc
          .fillColor('#374151')
          .fontSize(10)
          .font('Helvetica-Bold')
          .text('Account Number:', 30, doc.y)
          .fillColor('#6b7280')
          .fontSize(10)
          .font('Helvetica')
          .text(maskAccountNumber(payrollData.bankDetails.accountNumber), 130, doc.y);
        
        doc.moveDown(0.8);
        
        if (payrollData.bankDetails.accountTitle) {
          doc
            .fillColor('#374151')
            .fontSize(10)
            .font('Helvetica-Bold')
            .text('Account Title:', 30, doc.y)
            .fillColor('#6b7280')
            .fontSize(10)
            .font('Helvetica')
            .text(payrollData.bankDetails.accountTitle, 130, doc.y);
          
          doc.moveDown(0.8);
        }
        
        if (payrollData.bankDetails.ifscCode) {
          doc
            .fillColor('#374151')
            .fontSize(10)
            .font('Helvetica-Bold')
            .text('IFSC Code:', 30, doc.y)
            .fillColor('#6b7280')
            .fontSize(10)
            .font('Helvetica')
            .text(payrollData.bankDetails.ifscCode, 130, doc.y);
          
          doc.moveDown(0.8);
        }
        
        doc.moveDown(1);
      }
      
      // ===== ATTENDANCE SUMMARY =====
      if (payrollData.attendanceDays || payrollData.presentDays) {
        doc
          .fillColor('#1f2937')
          .fontSize(14)
          .font('Helvetica-Bold')
          .text('Attendance Summary', { underline: true });
        
        doc.moveDown(0.3);
        
        // Draw separator line
        doc
          .strokeColor('#d1d5db')
          .lineWidth(1)
          .moveTo(30, doc.y)
          .lineTo(565, doc.y)
          .stroke();
        
        doc.moveDown(0.5);
        
        doc
          .fillColor('#374151')
          .fontSize(10)
          .font('Helvetica-Bold')
          .text('Working Days:', 30, doc.y)
          .fillColor('#6b7280')
          .fontSize(10)
          .font('Helvetica')
          .text(payrollData.workingDays || 22, 130, doc.y)
          .moveDown(0.8);
        
        doc
          .fillColor('#374151')
          .fontSize(10)
          .font('Helvetica-Bold')
          .text('Present Days:', 30, doc.y)
          .fillColor('#6b7280')
          .fontSize(10)
          .font('Helvetica')
          .text(payrollData.presentDays || payrollData.attendanceDays || 0, 130, doc.y)
          .moveDown(0.8);
        
        doc
          .fillColor('#374151')
          .fontSize(10)
          .font('Helvetica-Bold')
          .text('Leave Days:', 30, doc.y)
          .fillColor('#6b7280')
          .fontSize(10)
          .font('Helvetica')
          .text(payrollData.leaveDays || 0, 130, doc.y)
          .moveDown(0.8);
        
        doc
          .fillColor('#374151')
          .fontSize(10)
          .font('Helvetica-Bold')
          .text('Absent Days:', 30, doc.y)
          .fillColor('#6b7280')
          .fontSize(10)
          .font('Helvetica')
          .text(payrollData.absentDays || 0, 130, doc.y)
          .moveDown(0.8);
        
        const attendancePercentage = payrollData.workingDays ? 
          Math.round(((payrollData.presentDays || payrollData.attendanceDays || 0) / payrollData.workingDays) * 100) : 0;
        
        doc
          .fillColor('#374151')
          .fontSize(10)
          .font('Helvetica-Bold')
          .text('Attendance %:', 30, doc.y)
          .fillColor('#6b7280')
          .fontSize(10)
          .font('Helvetica')
          .text(`${attendancePercentage}%`, 130, doc.y);
        
        doc.moveDown(1.5);
      }
      
      // ===== FOOTER =====
      doc
        .fillColor('#9ca3af')
        .fontSize(9)
        .font('Helvetica-Oblique')
        .text('This is a computer-generated document and does not require a signature.', { align: 'center' });
      
      doc.moveDown(0.5);
      
      doc
        .fillColor('#6b7280')
        .fontSize(8)
        .font('Helvetica')
        .text(`Generated on: ${new Date().toLocaleString()}`, { align: 'center' })
        .text('© HRM Payroll System. All rights reserved.', { align: 'center' });
      
      // Add page number if multiple pages
      const range = doc.bufferedPageRange();
      for (let i = range.start; i < range.start + range.count; i++) {
        doc.switchToPage(i);
        doc
          .fillColor('#6b7280')
          .fontSize(8)
          .text(`Page ${i + 1} of ${range.count}`, 30, 800, { align: 'right' });
      }
      
      // Finalize PDF
      doc.end();
      
    } catch (error) {
      reject(new Error(`PDF generation error: ${error.message}`));
    }
  });
}

// Generate HTML payslip
function generatePayslipHTML(payroll, employee) {
  // Calculate totals
  const totalAllowances = (payroll.hra || 0) + (payroll.da || 0) + 
                         (payroll.conveyance || 0) + (payroll.medicalAllowance || 0) + 
                         (payroll.specialAllowance || 0) + (payroll.fuelAllowance || 0) + 
                         (payroll.otherAllowance || 0);
  
  const totalDeductions = (payroll.tds || 0) + (payroll.pf || 0) + 
                         (payroll.professionalTax || 0);
  
  const grossSalary = (payroll.basicSalary || 0) + totalAllowances;
  
  // Generate HTML
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Payslip - ${payroll.employeeName} - ${payroll.month} ${payroll.year}</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          line-height: 1.6;
          color: #333;
          background: #f5f5f5;
          padding: 20px;
        }
        
        .payslip-container {
          max-width: 800px;
          margin: 0 auto;
          background: white;
          border-radius: 10px;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          overflow: hidden;
        }
        
        .header {
          background: linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%);
          color: white;
          padding: 30px;
          text-align: center;
        }
        
        .header h1 {
          font-size: 28px;
          margin-bottom: 10px;
        }
        
        .header .subtitle {
          font-size: 16px;
          opacity: 0.9;
        }
        
        .company-info {
          background: #f8fafc;
          padding: 15px 30px;
          border-bottom: 1px solid #e2e8f0;
          font-size: 14px;
          color: #4b5563;
        }
        
        .content {
          padding: 30px;
        }
        
        .section {
          margin-bottom: 30px;
        }
        
        .section-title {
          font-size: 18px;
          font-weight: 600;
          color: #1f2937;
          margin-bottom: 15px;
          padding-bottom: 8px;
          border-bottom: 2px solid #3b82f6;
        }
        
        .info-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 15px;
          margin-bottom: 20px;
        }
        
        .info-item {
          margin-bottom: 10px;
        }
        
        .info-label {
          font-weight: 600;
          color: #4b5563;
          font-size: 14px;
        }
        
        .info-value {
          color: #1f2937;
          font-size: 15px;
        }
        
        .salary-table {
          width: 100%;
          border-collapse: collapse;
          margin: 15px 0;
        }
        
        .salary-table th {
          background: #f1f5f9;
          padding: 12px;
          text-align: left;
          font-weight: 600;
          color: #374151;
          border: 1px solid #e5e7eb;
        }
        
        .salary-table td {
          padding: 10px 12px;
          border: 1px solid #e5e7eb;
        }
        
        .earnings-table th {
          background: #d1fae5;
          color: #065f46;
        }
        
        .deductions-table th {
          background: #fee2e2;
          color: #7f1d1d;
        }
        
        .text-right {
          text-align: right;
        }
        
        .text-bold {
          font-weight: 600;
        }
        
        .total-row {
          background: #f8fafc;
          font-weight: 600;
        }
        
        .summary-box {
          background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
          border: 2px solid #bae6fd;
          border-radius: 8px;
          padding: 20px;
          margin: 20px 0;
        }
        
        .summary-title {
          font-size: 16px;
          font-weight: 600;
          color: #0369a1;
          margin-bottom: 15px;
        }
        
        .summary-item {
          display: flex;
          justify-content: space-between;
          margin-bottom: 10px;
          padding-bottom: 10px;
          border-bottom: 1px solid #bae6fd;
        }
        
        .summary-item:last-child {
          border-bottom: none;
          margin-bottom: 0;
          padding-bottom: 0;
        }
        
        .net-salary {
          font-size: 24px;
          font-weight: 700;
          color: #1e3a8a;
        }
        
        .status-badge {
          display: inline-block;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
        }
        
        .status-paid {
          background: #d1fae5;
          color: #065f46;
        }
        
        .status-pending {
          background: #fef3c7;
          color: #92400e;
        }
        
        .status-failed {
          background: #fee2e2;
          color: #7f1d1d;
        }
        
        .footer {
          background: #f8fafc;
          padding: 20px 30px;
          border-top: 1px solid #e2e8f0;
          text-align: center;
          color: #6b7280;
          font-size: 14px;
        }
        
        .footer-note {
          font-size: 12px;
          color: #9ca3af;
          margin-top: 10px;
        }
        
        @media print {
          body {
            background: white;
            padding: 0;
          }
          
          .payslip-container {
            box-shadow: none;
            border-radius: 0;
          }
          
          .no-print {
            display: none;
          }
        }
        
        @media (max-width: 768px) {
          .content {
            padding: 20px;
          }
          
          .header {
            padding: 20px;
          }
          
          .info-grid {
            grid-template-columns: 1fr;
          }
        }
      </style>
    </head>
    <body>
      <div class="payslip-container">
        <div class="header">
          <h1>PAYSLIP</h1>
          <div class="subtitle">${process.env.COMPANY_NAME || 'HRM Payroll System'}</div>
        </div>
        
        <div class="company-info">
          <div>Official Salary Document</div>
          <div>Generated: ${new Date().toLocaleDateString()}</div>
        </div>
        
        <div class="content">
          <!-- Employee Information -->
          <div class="section">
            <div class="section-title">Employee Information</div>
            <div class="info-grid">
              <div class="info-item">
                <div class="info-label">Employee Name</div>
                <div class="info-value">${payroll.employeeName || 'N/A'}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Employee ID</div>
                <div class="info-value">${payroll.employeeId || 'N/A'}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Department</div>
                <div class="info-value">${payroll.employeeDepartment || 'N/A'}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Position</div>
                <div class="info-value">${payroll.employeePosition || 'N/A'}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Pay Period</div>
                <div class="info-value">${payroll.month} ${payroll.year}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Payroll Number</div>
                <div class="info-value">${payroll.payrollNumber || 'N/A'}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Currency</div>
                <div class="info-value">${payroll.currency || 'PKR'}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Frequency</div>
                <div class="info-value">${payroll.salaryFrequency || 'Monthly'}</div>
              </div>
            </div>
          </div>
          
          <!-- Salary Breakdown -->
          <div class="section">
            <div class="section-title">Salary Breakdown</div>
            
            <!-- Earnings -->
            <div style="margin-bottom: 25px;">
              <h3 style="color: #065f46; margin-bottom: 10px;">Earnings</h3>
              <table class="salary-table earnings-table">
                <thead>
                  <tr>
                    <th>Description</th>
                    <th class="text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Basic Salary</td>
                    <td class="text-right">${formatCurrency(payroll.basicSalary || 0, payroll.currency || 'PKR')}</td>
                  </tr>
                  ${payroll.hra ? `<tr><td>House Rent Allowance (HRA)</td><td class="text-right">${formatCurrency(payroll.hra, payroll.currency || 'PKR')}</td></tr>` : ''}
                  ${payroll.da ? `<tr><td>Dearness Allowance (DA)</td><td class="text-right">${formatCurrency(payroll.da, payroll.currency || 'PKR')}</td></tr>` : ''}
                  ${payroll.conveyance ? `<tr><td>Conveyance Allowance</td><td class="text-right">${formatCurrency(payroll.conveyance, payroll.currency || 'PKR')}</td></tr>` : ''}
                  ${payroll.medicalAllowance ? `<tr><td>Medical Allowance</td><td class="text-right">${formatCurrency(payroll.medicalAllowance, payroll.currency || 'PKR')}</td></tr>` : ''}
                  ${payroll.specialAllowance ? `<tr><td>Special Allowance</td><td class="text-right">${formatCurrency(payroll.specialAllowance, payroll.currency || 'PKR')}</td></tr>` : ''}
                  ${payroll.fuelAllowance ? `<tr><td>Fuel Allowance</td><td class="text-right">${formatCurrency(payroll.fuelAllowance, payroll.currency || 'PKR')}</td></tr>` : ''}
                  ${payroll.otherAllowance ? `<tr><td>Other Allowance</td><td class="text-right">${formatCurrency(payroll.otherAllowance, payroll.currency || 'PKR')}</td></tr>` : ''}
                  <tr class="total-row">
                    <td><strong>Total Earnings</strong></td>
                    <td class="text-right"><strong>${formatCurrency(grossSalary, payroll.currency || 'PKR')}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
            
            <!-- Deductions -->
            <div>
              <h3 style="color: #7f1d1d; margin-bottom: 10px;">Deductions</h3>
              <table class="salary-table deductions-table">
                <thead>
                  <tr>
                    <th>Description</th>
                    <th class="text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  ${payroll.tds ? `<tr><td>Tax Deducted at Source (TDS)</td><td class="text-right">${formatCurrency(payroll.tds, payroll.currency || 'PKR')}</td></tr>` : ''}
                  ${payroll.pf ? `<tr><td>Provident Fund (PF)</td><td class="text-right">${formatCurrency(payroll.pf, payroll.currency || 'PKR')}</td></tr>` : ''}
                  ${payroll.professionalTax ? `<tr><td>Professional Tax</td><td class="text-right">${formatCurrency(payroll.professionalTax, payroll.currency || 'PKR')}</td></tr>` : ''}
                  <tr class="total-row">
                    <td><strong>Total Deductions</strong></td>
                    <td class="text-right"><strong>${formatCurrency(totalDeductions, payroll.currency || 'PKR')}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          
          <!-- Net Salary Summary -->
          <div class="summary-box">
            <div class="summary-title">Net Salary Summary</div>
            <div class="summary-item">
              <span>Gross Salary:</span>
              <span>${formatCurrency(grossSalary, payroll.currency || 'PKR')}</span>
            </div>
            <div class="summary-item">
              <span>Total Deductions:</span>
              <span>${formatCurrency(totalDeductions, payroll.currency || 'PKR')}</span>
            </div>
            <div class="summary-item">
              <span class="text-bold">Net Salary:</span>
              <span class="net-salary">${formatCurrency(payroll.netSalary || 0, payroll.currency || 'PKR')}</span>
            </div>
          </div>
          
          <!-- Payment Information -->
          <div class="section">
            <div class="section-title">Payment Information</div>
            <div class="info-grid">
              <div class="info-item">
                <div class="info-label">Payment Status</div>
                <div class="info-value">
                  <span class="status-badge status-${payroll.paymentStatus?.toLowerCase() || 'pending'}">
                    ${payroll.paymentStatus || 'Pending'}
                  </span>
                </div>
              </div>
              <div class="info-item">
                <div class="info-label">Payment Method</div>
                <div class="info-value">${payroll.paymentMethod || 'N/A'}</div>
              </div>
              ${payroll.paymentDate ? `
              <div class="info-item">
                <div class="info-label">Payment Date</div>
                <div class="info-value">${new Date(payroll.paymentDate).toLocaleDateString()}</div>
              </div>
              ` : ''}
              ${payroll.transactionId ? `
              <div class="info-item">
                <div class="info-label">Transaction ID</div>
                <div class="info-value">${payroll.transactionId}</div>
              </div>
              ` : ''}
            </div>
          </div>
          
          <!-- Bank Details -->
          ${payroll.bankDetails && payroll.bankDetails.accountNumber ? `
          <div class="section">
            <div class="section-title">Bank Transfer Details</div>
            <div class="info-grid">
              <div class="info-item">
                <div class="info-label">Bank Name</div>
                <div class="info-value">${payroll.bankDetails.bankName || 'N/A'}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Account Number</div>
                <div class="info-value">${maskAccountNumber(payroll.bankDetails.accountNumber)}</div>
              </div>
              ${payroll.bankDetails.accountTitle ? `
              <div class="info-item">
                <div class="info-label">Account Title</div>
                <div class="info-value">${payroll.bankDetails.accountTitle}</div>
              </div>
              ` : ''}
              ${payroll.bankDetails.ifscCode ? `
              <div class="info-item">
                <div class="info-label">IFSC Code</div>
                <div class="info-value">${payroll.bankDetails.ifscCode}</div>
              </div>
              ` : ''}
            </div>
          </div>
          ` : ''}
          
          <!-- Attendance Summary -->
          ${payroll.attendanceDays || payroll.presentDays ? `
          <div class="section">
            <div class="section-title">Attendance Summary</div>
            <div class="info-grid">
              <div class="info-item">
                <div class="info-label">Working Days</div>
                <div class="info-value">${payroll.workingDays || 22}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Present Days</div>
                <div class="info-value">${payroll.presentDays || payroll.attendanceDays || 0}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Leave Days</div>
                <div class="info-value">${payroll.leaveDays || 0}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Absent Days</div>
                <div class="info-value">${payroll.absentDays || 0}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Attendance %</div>
                <div class="info-value">
                  ${payroll.workingDays ? 
                    Math.round(((payroll.presentDays || payroll.attendanceDays || 0) / payroll.workingDays) * 100) 
                    : 0}%
                </div>
              </div>
            </div>
          </div>
          ` : ''}
          
          <!-- Notes -->
          ${payroll.notes ? `
          <div class="section">
            <div class="section-title">Remarks</div>
            <div style="background: #f8fafc; padding: 15px; border-radius: 6px; border-left: 4px solid #3b82f6;">
              ${payroll.notes}
            </div>
          </div>
          ` : ''}
        </div>
        
        <div class="footer">
          <div>This is a computer-generated document and does not require a signature.</div>
          <div class="footer-note">
            Generated on: ${new Date().toLocaleString()}<br>
            © ${new Date().getFullYear()} HRM Payroll System. All rights reserved.
          </div>
          <div class="no-print" style="margin-top: 15px;">
            <button onclick="window.print()" style="padding: 10px 20px; background: #3b82f6; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 14px;">
              🖨️ Print Payslip
            </button>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
}

// Format currency
function formatCurrency(amount, currency = 'PKR') {
  const currencySymbols = {
    'PKR': '₨',
    'USD': '$',
    'EUR': '€',
    'GBP': '£',
    'AED': 'د.إ',
    'SAR': 'ر.س'
  };
  
  const symbol = currencySymbols[currency] || currency;
  return `${symbol} ${amount.toLocaleString('en-PK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

// Mask account number
function maskAccountNumber(accountNumber) {
  if (!accountNumber || accountNumber.length < 4) return '****';
  return `****${accountNumber.slice(-4)}`;
}

// ===== MODULE EXPORTS =====
module.exports = {
  generatePayslipPDF: exports.generatePayslipPDF,
  generatePayslipTranscript: exports.generatePayslipTranscript,
  sendPayslipEmail: exports.sendPayslipEmail,
  bulkSendPayslips: exports.bulkSendPayslips,
  downloadPayslipTemplate: exports.downloadPayslipTemplate,
  getEmployeePayslip: exports.getEmployeePayslip,
  getEmployeePayslipHistory: exports.getEmployeePayslipHistory
};