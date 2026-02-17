// utils/pdfGenerator.js

const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

console.log('✅✅✅ PDF GENERATOR LOADED ✅✅✅');

// ===== GENERATE PAYSLIP PDF =====
exports.generatePayslipPDF = (payrollData) => {
  return new Promise((resolve, reject) => {
    try {
      // Create a new PDF document
      const doc = new PDFDocument({
        margin: 40,
        size: 'A4',
        bufferPages: true
      });
      
      const chunks = [];
      
      // Collect PDF data
      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
      
      // ===== COMPANY HEADER =====
      doc
        .fillColor('#2C3E50')
        .fontSize(24)
        .font('Helvetica-Bold')
        .text('PAYSLIP', { align: 'center' });
      
      doc.moveDown(0.5);
      
      // Company Info
      doc
        .fillColor('#7F8C8D')
        .fontSize(10)
        .font('Helvetica')
        .text('Company: HRM Payroll System', { align: 'center' })
        .text('Address: 123 Business Street, City, Country', { align: 'center' })
        .text(`Payslip Date: ${new Date().toLocaleDateString()}`, { align: 'center' });
      
      doc.moveDown(1);
      
      // ===== EMPLOYEE INFORMATION =====
      doc
        .fillColor('#34495E')
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('EMPLOYEE INFORMATION');
      
      doc.moveDown(0.3);
      
      // Draw line
      doc
        .strokeColor('#BDC3C7')
        .lineWidth(1)
        .moveTo(50, doc.y)
        .lineTo(550, doc.y)
        .stroke();
      
      doc.moveDown(0.5);
      
      // Employee details in 2 columns
      const startY = doc.y;
      
      // Left column
      doc
        .fillColor('#2C3E50')
        .fontSize(10)
        .font('Helvetica-Bold')
        .text('Employee Name:', 50, startY)
        .font('Helvetica')
        .fillColor('#7F8C8D')
        .text(payrollData.employeeName || 'N/A', 150, startY)
        .moveDown(0.5);
      
      doc
        .font('Helvetica-Bold')
        .fillColor('#2C3E50')
        .text('Employee ID:', 50, doc.y)
        .font('Helvetica')
        .fillColor('#7F8C8D')
        .text(payrollData.employeeId || 'N/A', 150, doc.y)
        .moveDown(0.5);
      
      doc
        .font('Helvetica-Bold')
        .fillColor('#2C3E50')
        .text('Department:', 50, doc.y)
        .font('Helvetica')
        .fillColor('#7F8C8D')
        .text(payrollData.employeeDepartment || 'N/A', 150, doc.y)
        .moveDown(0.5);
      
      doc
        .font('Helvetica-Bold')
        .fillColor('#2C3E50')
        .text('Position:', 50, doc.y)
        .font('Helvetica')
        .fillColor('#7F8C8D')
        .text(payrollData.employeePosition || 'N/A', 150, doc.y);
      
      // Right column
      doc
        .font('Helvetica-Bold')
        .fillColor('#2C3E50')
        .text('Pay Period:', 350, startY)
        .font('Helvetica')
        .fillColor('#7F8C8D')
        .text(`${payrollData.month || 'N/A'} ${payrollData.year || 'N/A'}`, 450, startY)
        .moveDown(0.5);
      
      doc
        .font('Helvetica-Bold')
        .fillColor('#2C3E50')
        .text('Payroll No:', 350, doc.y)
        .font('Helvetica')
        .fillColor('#7F8C8D')
        .text(payrollData.payrollNumber || 'N/A', 450, doc.y)
        .moveDown(0.5);
      
      doc
        .font('Helvetica-Bold')
        .fillColor('#2C3E50')
        .text('Currency:', 350, doc.y)
        .font('Helvetica')
        .fillColor('#7F8C8D')
        .text(payrollData.currency || 'PKR', 450, doc.y)
        .moveDown(0.5);
      
      doc
        .font('Helvetica-Bold')
        .fillColor('#2C3E50')
        .text('Frequency:', 350, doc.y)
        .font('Helvetica')
        .fillColor('#7F8C8D')
        .text(payrollData.salaryFrequency || 'Monthly', 450, doc.y);
      
      doc.moveDown(2);
      
      // ===== SALARY BREAKDOWN =====
      doc
        .fillColor('#34495E')
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('SALARY BREAKDOWN');
      
      doc.moveDown(0.3);
      
      // Draw line
      doc
        .strokeColor('#BDC3C7')
        .lineWidth(1)
        .moveTo(50, doc.y)
        .lineTo(550, doc.y)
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
      
      // EARNINGS TABLE
      doc
        .fillColor('#27AE60')
        .fontSize(12)
        .font('Helvetica-Bold')
        .text('EARNINGS', 50, doc.y);
      
      doc.moveDown(0.5);
      
      // Table header
      doc
        .fillColor('#2C3E50')
        .fontSize(10)
        .font('Helvetica-Bold')
        .text('Description', 50, doc.y)
        .text('Amount', 450, doc.y, { width: 100, align: 'right' });
      
      doc.moveDown(0.3);
      
      // Draw table header line
      doc
        .strokeColor('#27AE60')
        .lineWidth(1)
        .moveTo(50, doc.y)
        .lineTo(550, doc.y)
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
          doc
            .fillColor('#2C3E50')
            .fontSize(10)
            .font('Helvetica')
            .text(earning.desc, 50, doc.y)
            .text(formatCurrency(earning.amount, payrollData.currency || 'PKR'), 450, doc.y, { width: 100, align: 'right' });
          
          doc.moveDown(0.4);
        }
      });
      
      // Total earnings
      doc.moveDown(0.2);
      
      doc
        .strokeColor('#BDC3C7')
        .lineWidth(0.5)
        .moveTo(50, doc.y)
        .lineTo(550, doc.y)
        .stroke();
      
      doc.moveDown(0.3);
      
      doc
        .fillColor('#2C3E50')
        .fontSize(11)
        .font('Helvetica-Bold')
        .text('Total Earnings', 50, doc.y)
        .text(formatCurrency(grossSalary, payrollData.currency || 'PKR'), 450, doc.y, { width: 100, align: 'right' });
      
      doc.moveDown(1.5);
      
      // DEDUCTIONS TABLE
      doc
        .fillColor('#E74C3C')
        .fontSize(12)
        .font('Helvetica-Bold')
        .text('DEDUCTIONS', 50, doc.y);
      
      doc.moveDown(0.5);
      
      // Table header
      doc
        .fillColor('#2C3E50')
        .fontSize(10)
        .font('Helvetica-Bold')
        .text('Description', 50, doc.y)
        .text('Amount', 450, doc.y, { width: 100, align: 'right' });
      
      doc.moveDown(0.3);
      
      // Draw table header line
      doc
        .strokeColor('#E74C3C')
        .lineWidth(1)
        .moveTo(50, doc.y)
        .lineTo(550, doc.y)
        .stroke();
      
      doc.moveDown(0.3);
      
      // Deductions rows
      const deductions = [
        { desc: 'Tax Deducted at Source (TDS)', amount: payrollData.tds || 0 },
        { desc: 'Provident Fund (PF)', amount: payrollData.pf || 0 },
        { desc: 'Professional Tax', amount: payrollData.professionalTax || 0 },
        { desc: 'Other Deductions', amount: 0 }
      ];
      
      deductions.forEach(deduction => {
        if (deduction.amount > 0) {
          doc
            .fillColor('#2C3E50')
            .fontSize(10)
            .font('Helvetica')
            .text(deduction.desc, 50, doc.y)
            .text(formatCurrency(deduction.amount, payrollData.currency || 'PKR'), 450, doc.y, { width: 100, align: 'right' });
          
          doc.moveDown(0.4);
        }
      });
      
      // Total deductions
      doc.moveDown(0.2);
      
      doc
        .strokeColor('#BDC3C7')
        .lineWidth(0.5)
        .moveTo(50, doc.y)
        .lineTo(550, doc.y)
        .stroke();
      
      doc.moveDown(0.3);
      
      doc
        .fillColor('#2C3E50')
        .fontSize(11)
        .font('Helvetica-Bold')
        .text('Total Deductions', 50, doc.y)
        .text(formatCurrency(totalDeductions, payrollData.currency || 'PKR'), 450, doc.y, { width: 100, align: 'right' });
      
      doc.moveDown(2);
      
      // ===== NET SALARY SUMMARY =====
      doc
        .fillColor('#2C3E50')
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('NET SALARY SUMMARY', { align: 'center' });
      
      doc.moveDown(0.5);
      
      // Summary box
      const summaryStartY = doc.y;
      
      doc
        .rect(100, summaryStartY, 400, 60)
        .fillAndStroke('#F8F9FA', '#2C3E50');
      
      doc
        .fillColor('#2C3E50')
        .fontSize(12)
        .font('Helvetica-Bold')
        .text('Gross Salary', 120, summaryStartY + 15)
        .text('Deductions', 120, summaryStartY + 35)
        .text('Net Salary', 120, summaryStartY + 55);
      
      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#27AE60')
        .text(formatCurrency(grossSalary, payrollData.currency || 'PKR'), 350, summaryStartY + 15, { width: 130, align: 'right' })
        .fillColor('#E74C3C')
        .text(formatCurrency(totalDeductions, payrollData.currency || 'PKR'), 350, summaryStartY + 35, { width: 130, align: 'right' })
        .fillColor('#2C3E50')
        .text(formatCurrency(payrollData.netSalary || 0, payrollData.currency || 'PKR'), 350, summaryStartY + 55, { width: 130, align: 'right' });
      
      doc.y = summaryStartY + 80;
      
      doc.moveDown(1.5);
      
      // ===== PAYMENT INFORMATION =====
      if (payrollData.paymentStatus) {
        doc
          .fillColor('#34495E')
          .fontSize(14)
          .font('Helvetica-Bold')
          .text('PAYMENT INFORMATION');
        
        doc.moveDown(0.3);
        
        // Draw line
        doc
          .strokeColor('#BDC3C7')
          .lineWidth(1)
          .moveTo(50, doc.y)
          .lineTo(550, doc.y)
          .stroke();
        
        doc.moveDown(0.5);
        
        const paymentStartY = doc.y;
        
        // Payment status with color coding
        let statusColor = '#7F8C8D'; // Default gray
        if (payrollData.paymentStatus === 'Paid') statusColor = '#27AE60'; // Green
        else if (payrollData.paymentStatus === 'Pending') statusColor = '#F39C12'; // Orange
        else if (payrollData.paymentStatus === 'Failed') statusColor = '#E74C3C'; // Red
        
        doc
          .fillColor('#2C3E50')
          .fontSize(10)
          .font('Helvetica-Bold')
          .text('Payment Status:', 50, paymentStartY)
          .fillColor(statusColor)
          .fontSize(11)
          .text(payrollData.paymentStatus || 'Pending', 150, paymentStartY);
        
        if (payrollData.paymentMethod) {
          doc
            .fillColor('#2C3E50')
            .fontSize(10)
            .font('Helvetica-Bold')
            .text('Payment Method:', 50, doc.y)
            .fillColor('#7F8C8D')
            .fontSize(10)
            .font('Helvetica')
            .text(payrollData.paymentMethod, 150, doc.y);
          
          doc.moveDown(0.5);
        }
        
        if (payrollData.paymentDate) {
          doc
            .fillColor('#2C3E50')
            .fontSize(10)
            .font('Helvetica-Bold')
            .text('Payment Date:', 50, doc.y)
            .fillColor('#7F8C8D')
            .fontSize(10)
            .font('Helvetica')
            .text(new Date(payrollData.paymentDate).toLocaleDateString(), 150, doc.y);
          
          doc.moveDown(0.5);
        }
        
        if (payrollData.transactionId) {
          doc
            .fillColor('#2C3E50')
            .fontSize(10)
            .font('Helvetica-Bold')
            .text('Transaction ID:', 50, doc.y)
            .fillColor('#7F8C8D')
            .fontSize(10)
            .font('Helvetica')
            .text(payrollData.transactionId, 150, doc.y);
          
          doc.moveDown(0.5);
        }
        
        doc.moveDown(1);
      }
      
      // ===== BANK DETAILS =====
      if (payrollData.bankDetails && payrollData.bankDetails.accountNumber) {
        doc
          .fillColor('#34495E')
          .fontSize(14)
          .font('Helvetica-Bold')
          .text('BANK TRANSFER DETAILS');
        
        doc.moveDown(0.3);
        
        // Draw line
        doc
          .strokeColor('#BDC3C7')
          .lineWidth(1)
          .moveTo(50, doc.y)
          .lineTo(550, doc.y)
          .stroke();
        
        doc.moveDown(0.5);
        
        const bankStartY = doc.y;
        
        doc
          .fillColor('#2C3E50')
          .fontSize(10)
          .font('Helvetica-Bold')
          .text('Bank Name:', 50, bankStartY)
          .fillColor('#7F8C8D')
          .fontSize(10)
          .font('Helvetica')
          .text(payrollData.bankDetails.bankName || 'N/A', 150, bankStartY);
        
        doc
          .fillColor('#2C3E50')
          .fontSize(10)
          .font('Helvetica-Bold')
          .text('Account Number:', 50, doc.y)
          .fillColor('#7F8C8D')
          .fontSize(10)
          .font('Helvetica')
          .text(maskAccountNumber(payrollData.bankDetails.accountNumber), 150, doc.y);
        
        doc.moveDown(0.5);
        
        if (payrollData.bankDetails.accountTitle) {
          doc
            .fillColor('#2C3E50')
            .fontSize(10)
            .font('Helvetica-Bold')
            .text('Account Title:', 50, doc.y)
            .fillColor('#7F8C8D')
            .fontSize(10)
            .font('Helvetica')
            .text(payrollData.bankDetails.accountTitle, 150, doc.y);
          
          doc.moveDown(0.5);
        }
        
        if (payrollData.bankDetails.ifscCode) {
          doc
            .fillColor('#2C3E50')
            .fontSize(10)
            .font('Helvetica-Bold')
            .text('IFSC Code:', 50, doc.y)
            .fillColor('#7F8C8D')
            .fontSize(10)
            .font('Helvetica')
            .text(payrollData.bankDetails.ifscCode, 150, doc.y);
          
          doc.moveDown(0.5);
        }
        
        doc.moveDown(1);
      }
      
      // ===== ATTENDANCE SUMMARY =====
      if (payrollData.attendanceDays || payrollData.presentDays) {
        doc
          .fillColor('#34495E')
          .fontSize(14)
          .font('Helvetica-Bold')
          .text('ATTENDANCE SUMMARY');
        
        doc.moveDown(0.3);
        
        // Draw line
        doc
          .strokeColor('#BDC3C7')
          .lineWidth(1)
          .moveTo(50, doc.y)
          .lineTo(550, doc.y)
          .stroke();
        
        doc.moveDown(0.5);
        
        const attendanceStartY = doc.y;
        
        doc
          .fillColor('#2C3E50')
          .fontSize(10)
          .font('Helvetica-Bold')
          .text('Working Days:', 50, attendanceStartY)
          .fillColor('#7F8C8D')
          .fontSize(10)
          .font('Helvetica')
          .text(payrollData.workingDays || 22, 150, attendanceStartY)
          .moveDown(0.5);
        
        doc
          .fillColor('#2C3E50')
          .fontSize(10)
          .font('Helvetica-Bold')
          .text('Present Days:', 50, doc.y)
          .fillColor('#7F8C8D')
          .fontSize(10)
          .font('Helvetica')
          .text(payrollData.presentDays || payrollData.attendanceDays || 0, 150, doc.y)
          .moveDown(0.5);
        
        doc
          .fillColor('#2C3E50')
          .fontSize(10)
          .font('Helvetica-Bold')
          .text('Leave Days:', 50, doc.y)
          .fillColor('#7F8C8D')
          .fontSize(10)
          .font('Helvetica')
          .text(payrollData.leaveDays || 0, 150, doc.y)
          .moveDown(0.5);
        
        doc
          .fillColor('#2C3E50')
          .fontSize(10)
          .font('Helvetica-Bold')
          .text('Absent Days:', 50, doc.y)
          .fillColor('#7F8C8D')
          .fontSize(10)
          .font('Helvetica')
          .text(payrollData.absentDays || 0, 150, doc.y)
          .moveDown(0.5);
        
        const attendancePercentage = payrollData.workingDays ? 
          Math.round(((payrollData.presentDays || payrollData.attendanceDays || 0) / payrollData.workingDays) * 100) : 0;
        
        doc
          .fillColor('#2C3E50')
          .fontSize(10)
          .font('Helvetica-Bold')
          .text('Attendance %:', 50, doc.y)
          .fillColor('#7F8C8D')
          .fontSize(10)
          .font('Helvetica')
          .text(`${attendancePercentage}%`, 150, doc.y);
        
        doc.moveDown(1.5);
      }
      
      // ===== FOOTER =====
      doc
        .fillColor('#95A5A6')
        .fontSize(9)
        .font('Helvetica-Oblique')
        .text('This is a computer-generated document and does not require a signature.', { align: 'center' });
      
      doc.moveDown(0.5);
      
      doc
        .fillColor('#7F8C8D')
        .fontSize(8)
        .font('Helvetica')
        .text(`Generated on: ${new Date().toLocaleString()}`, { align: 'center' })
        .text('© HRM Payroll System. All rights reserved.', { align: 'center' });
      
      // Finalize PDF
      doc.end();
      
    } catch (error) {
      reject(new Error(`PDF generation error: ${error.message}`));
    }
  });
};

// ===== GENERATE MULTIPLE PAYSLIPS (BULK) =====
exports.generateBulkPayslips = async (payrollsList) => {
  try {
    // Create a single PDF with multiple payslips
    const doc = new PDFDocument({
      margin: 40,
      size: 'A4',
      bufferPages: true
    });
    
    const chunks = [];
    
    // Collect PDF data
    doc.on('data', chunk => chunks.push(chunk));
    doc.on('end', () => Buffer.concat(chunks));
    doc.on('error', (error) => { throw error; });
    
    // Generate payslip for each payroll
    payrollsList.forEach((payroll, index) => {
      if (index > 0) {
        doc.addPage(); // Add new page for each payslip after first
      }
      
      // Simplified payslip for bulk generation
      generateBulkPayslipPage(doc, payroll);
    });
    
    doc.end();
    return Buffer.concat(chunks);
    
  } catch (error) {
    throw new Error(`Bulk PDF generation error: ${error.message}`);
  }
};

// ===== GENERATE PAYROLL REPORT PDF =====
exports.generatePayrollReportPDF = (payrolls, reportType = 'summary') => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        margin: 40,
        size: 'A4',
        bufferPages: true
      });
      
      const chunks = [];
      
      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
      
      // Report header
      doc
        .fillColor('#2C3E50')
        .fontSize(20)
        .font('Helvetica-Bold')
        .text('PAYROLL REPORT', { align: 'center' });
      
      doc.moveDown(0.5);
      
      doc
        .fillColor('#7F8C8D')
        .fontSize(10)
        .font('Helvetica')
        .text(`Report Type: ${reportType.charAt(0).toUpperCase() + reportType.slice(1)}`, { align: 'center' })
        .text(`Period: ${new Date().toLocaleDateString()}`, { align: 'center' })
        .text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
      
      doc.moveDown(1);
      
      // Report summary
      if (reportType === 'summary') {
        generateSummaryReport(doc, payrolls);
      } else if (reportType === 'detailed') {
        generateDetailedReport(doc, payrolls);
      }
      
      // Footer
      doc
        .fillColor('#95A5A6')
        .fontSize(8)
        .font('Helvetica')
        .text('Confidential - For Internal Use Only', { align: 'center' });
      
      doc.end();
      
    } catch (error) {
      reject(new Error(`Report PDF generation error: ${error.message}`));
    }
  });
};

// ===== HELPER FUNCTIONS =====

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

// Generate bulk payslip page
function generateBulkPayslipPage(doc, payroll) {
  doc
    .fillColor('#2C3E50')
    .fontSize(16)
    .font('Helvetica-Bold')
    .text('PAYSLIP', { align: 'center' });
  
  doc.moveDown(0.5);
  
  // Employee info
  doc
    .fillColor('#7F8C8D')
    .fontSize(10)
    .font('Helvetica')
    .text(`Employee: ${payroll.employeeName || 'N/A'}`, { align: 'left' })
    .text(`ID: ${payroll.employeeId || 'N/A'} | Dept: ${payroll.employeeDepartment || 'N/A'}`, { align: 'left' })
    .text(`Period: ${payroll.month || 'N/A'} ${payroll.year || 'N/A'}`, { align: 'left' });
  
  doc.moveDown(1);
  
  // Simple summary
  doc
    .fillColor('#2C3E50')
    .fontSize(12)
    .font('Helvetica-Bold')
    .text('Summary', { underline: true });
  
  doc.moveDown(0.5);
  
  doc
    .fillColor('#7F8C8D')
    .fontSize(10)
    .font('Helvetica')
    .text(`Basic Salary: ${formatCurrency(payroll.basicSalary || 0, payroll.currency || 'PKR')}`)
    .text(`Net Salary: ${formatCurrency(payroll.netSalary || 0, payroll.currency || 'PKR')}`)
    .text(`Status: ${payroll.paymentStatus || 'Pending'}`);
  
  if (payroll.transactionId) {
    doc.text(`Transaction ID: ${payroll.transactionId}`);
  }
  
  doc.moveDown(1);
  
  // Separator
  doc
    .strokeColor('#BDC3C7')
    .lineWidth(0.5)
    .moveTo(50, doc.y)
    .lineTo(550, doc.y)
    .stroke();
  
  doc.moveDown(0.5);
}

// Generate summary report
function generateSummaryReport(doc, payrolls) {
  // Calculate statistics
  const totalAmount = payrolls.reduce((sum, p) => sum + (p.netSalary || 0), 0);
  const paidCount = payrolls.filter(p => p.paymentStatus === 'Paid').length;
  const pendingCount = payrolls.filter(p => p.paymentStatus === 'Pending').length;
  const failedCount = payrolls.filter(p => p.paymentStatus === 'Failed').length;
  const avgSalary = payrolls.length > 0 ? totalAmount / payrolls.length : 0;
  
  doc
    .fillColor('#34495E')
    .fontSize(14)
    .font('Helvetica-Bold')
    .text('SUMMARY STATISTICS');
  
  doc.moveDown(0.5);
  
  // Stats table
  const stats = [
    ['Total Payrolls', payrolls.length],
    ['Total Amount', formatCurrency(totalAmount, payrolls[0]?.currency || 'PKR')],
    ['Average Salary', formatCurrency(avgSalary, payrolls[0]?.currency || 'PKR')],
    ['Paid', paidCount],
    ['Pending', pendingCount],
    ['Failed', failedCount]
  ];
  
  stats.forEach(([label, value], index) => {
    const y = doc.y;
    
    doc
      .fillColor('#2C3E50')
      .fontSize(10)
      .font('Helvetica-Bold')
      .text(label, 100, y)
      .fillColor('#7F8C8D')
      .font('Helvetica')
      .text(value.toString(), 400, y, { width: 100, align: 'right' });
    
    doc.moveDown(0.5);
  });
}

// Generate detailed report
function generateDetailedReport(doc, payrolls) {
  doc
    .fillColor('#34495E')
    .fontSize(14)
    .font('Helvetica-Bold')
    .text('DETAILED REPORT');
  
  doc.moveDown(0.5);
  
  // Table header
  const headers = ['Employee', 'Department', 'Month', 'Net Salary', 'Status'];
  const columnWidths = [120, 80, 60, 80, 60];
  
  let x = 50;
  headers.forEach((header, i) => {
    doc
      .fillColor('#2C3E50')
      .fontSize(10)
      .font('Helvetica-Bold')
      .text(header, x, doc.y, { width: columnWidths[i] });
    
    x += columnWidths[i];
  });
  
  doc.moveDown(0.3);
  
  // Draw header line
  doc
    .strokeColor('#BDC3C7')
    .lineWidth(1)
    .moveTo(50, doc.y)
    .lineTo(50 + columnWidths.reduce((a, b) => a + b, 0), doc.y)
    .stroke();
  
  doc.moveDown(0.3);
  
  // Table rows
  payrolls.slice(0, 30).forEach((payroll, index) => {
    // Check if we need a new page
    if (doc.y > 700 && index < payrolls.length - 1) {
      doc.addPage();
      doc.moveDown(1);
    }
    
    const rowData = [
      payroll.employeeName || 'N/A',
      payroll.employeeDepartment || 'N/A',
      payroll.month || 'N/A',
      formatCurrency(payroll.netSalary || 0, payroll.currency || 'PKR'),
      payroll.paymentStatus || 'Pending'
    ];
    
    x = 50;
    rowData.forEach((cell, i) => {
      doc
        .fillColor('#7F8C8D')
        .fontSize(9)
        .font('Helvetica')
        .text(cell, x, doc.y, { width: columnWidths[i] });
      
      x += columnWidths[i];
    });
    
    doc.moveDown(0.4);
  });
  
  // If there are more rows than shown
  if (payrolls.length > 30) {
    doc.moveDown(1);
    doc
      .fillColor('#E74C3C')
      .fontSize(10)
      .font('Helvetica-Bold')
      .text(`+ ${payrolls.length - 30} more records...`, { align: 'center' });
  }
}

// ===== MODULE EXPORTS =====
module.exports = {
  generatePayslipPDF: exports.generatePayslipPDF,
  generateBulkPayslips: exports.generateBulkPayslips,
  generatePayrollReportPDF: exports.generatePayrollReportPDF
};