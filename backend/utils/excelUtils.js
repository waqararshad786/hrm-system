// utils/excelUtils.js

const excel = require('exceljs');
const fs = require('fs');
const path = require('path');

console.log('✅✅✅ EXCEL UTILITIES LOADED ✅✅✅');

// ===== PAYROLL TEMPLATE GENERATOR =====
exports.generatePayrollTemplate = () => {
  const workbook = new excel.Workbook();
  const worksheet = workbook.addWorksheet('Payroll Template');
  
  // Define columns
  worksheet.columns = [
    { header: 'SR #', key: 'sr', width: 5 },
    { header: 'Employee ID*', key: 'employeeId', width: 15 },
    { header: 'Employee Name*', key: 'employeeName', width: 25 },
    { header: 'Department', key: 'department', width: 20 },
    { header: 'Month*', key: 'month', width: 12 },
    { header: 'Year*', key: 'year', width: 10 },
    { header: 'Basic Salary*', key: 'basicSalary', width: 15 },
    { header: 'Net Salary*', key: 'netSalary', width: 15 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Payment Date', key: 'paymentDate', width: 15 },
    { header: 'Payment Method', key: 'paymentMethod', width: 20 },
    { header: 'Bank Name', key: 'bankName', width: 20 },
    { header: 'Account Number', key: 'accountNumber', width: 20 },
    { header: 'IFSC Code', key: 'ifscCode', width: 15 },
    { header: 'Transaction ID', key: 'transactionId', width: 25 },
    { header: 'HRA', key: 'hra', width: 12 },
    { header: 'DA', key: 'da', width: 12 },
    { header: 'Conveyance', key: 'conveyance', width: 15 },
    { header: 'Medical Allowance', key: 'medicalAllowance', width: 20 },
    { header: 'Special Allowance', key: 'specialAllowance', width: 20 },
    { header: 'TDS', key: 'tds', width: 12 },
    { header: 'PF', key: 'pf', width: 12 },
    { header: 'Professional Tax', key: 'professionalTax', width: 18 },
    { header: 'Remarks', key: 'remarks', width: 30 }
  ];
  
  // Add sample data
  const sampleData = [
    {
      sr: 1,
      employeeId: 'EMP001',
      employeeName: 'John Doe',
      department: 'IT',
      month: 'January',
      year: 2024,
      basicSalary: 50000,
      netSalary: 55000,
      status: 'Pending',
      paymentDate: '',
      paymentMethod: 'Bank Transfer',
      bankName: 'HBL',
      accountNumber: '1234567890123',
      ifscCode: 'HBL1234567',
      transactionId: '',
      hra: 5000,
      da: 3000,
      conveyance: 2000,
      medicalAllowance: 1500,
      specialAllowance: 0,
      tds: 2500,
      pf: 4000,
      professionalTax: 200,
      remarks: 'Regular payroll'
    },
    {
      sr: 2,
      employeeId: 'EMP002',
      employeeName: 'Jane Smith',
      department: 'HR',
      month: 'January',
      year: 2024,
      basicSalary: 45000,
      netSalary: 49000,
      status: 'Paid',
      paymentDate: '2024-01-31',
      paymentMethod: 'Bank Transfer',
      bankName: 'UBL',
      accountNumber: '9876543210987',
      ifscCode: 'UBL7654321',
      transactionId: 'TRX20240131001',
      hra: 4500,
      da: 2700,
      conveyance: 1800,
      medicalAllowance: 1200,
      specialAllowance: 1000,
      tds: 2000,
      pf: 3500,
      professionalTax: 150,
      remarks: 'Monthly salary'
    }
  ];
  
  // Add sample rows
  sampleData.forEach(data => {
    worksheet.addRow(data);
  });
  
  // Style header row
  worksheet.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFF' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: '2E86C1' } // Blue
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  });
  
  // Style required fields with red asterisk
  const requiredColumns = ['B', 'C', 'E', 'F', 'G', 'H']; // Employee ID, Name, Month, Year, Basic Salary, Net Salary
  requiredColumns.forEach(col => {
    const cell = worksheet.getCell(`${col}1`);
    cell.note = 'Required field';
  });
  
  // Add validation notes
  worksheet.addRow([]);
  const instructionRow = worksheet.addRow(['', '']);
  worksheet.mergeCells(`A${instructionRow.number}:X${instructionRow.number}`);
  worksheet.getCell(`A${instructionRow.number}`).value = 'Instructions:';
  worksheet.getCell(`A${instructionRow.number}`).font = { bold: true, color: { argb: 'FF0000' } };
  
  worksheet.addRow(['', '']);
  const instructions = [
    '1. Required fields are marked with *',
    '2. Month should be full name (January, February, etc.)',
    '3. Year should be 4 digits (2024)',
    '4. Status can be: Pending, Paid, Failed',
    '5. Payment Method can be: Bank Transfer, Cash, Cheque, Online Payment',
    '6. Remove sample data before importing',
    '7. Save file as .xlsx format'
  ];
  
  instructions.forEach((instruction, index) => {
    const row = worksheet.addRow([`${index + 1}.`, instruction]);
    worksheet.mergeCells(`B${row.number}:X${row.number}`);
  });
  
  // Format currency columns
  const currencyColumns = ['G', 'H', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W'];
  currencyColumns.forEach(col => {
    for (let i = 2; i <= 3; i++) {
      const cell = worksheet.getCell(`${col}${i}`);
      cell.numFmt = '#,##0';
    }
  });
  
  return workbook;
};

// ===== EMPLOYEE TEMPLATE GENERATOR =====
exports.generateEmployeeTemplate = () => {
  const workbook = new excel.Workbook();
  const worksheet = workbook.addWorksheet('Employee Template');
  
  // Define columns for employee import
  worksheet.columns = [
    { header: 'SR #', key: 'sr', width: 5 },
    { header: 'Employee ID', key: 'employeeId', width: 15 },
    { header: 'Full Name*', key: 'fullName', width: 25 },
    { header: 'Email*', key: 'email', width: 30 },
    { header: 'Phone', key: 'phone', width: 15 },
    { header: 'CNIC', key: 'cnic', width: 20 },
    { header: 'Department*', key: 'department', width: 20 },
    { header: 'Position*', key: 'position', width: 20 },
    { header: 'Employee Type', key: 'employeeType', width: 15 },
    { header: 'Joining Date', key: 'joiningDate', width: 15 },
    { header: 'Basic Salary*', key: 'basicSalary', width: 15 },
    { header: 'Bank Name', key: 'bankName', width: 20 },
    { header: 'Account Number', key: 'accountNumber', width: 20 },
    { header: 'Account Title', key: 'accountTitle', width: 20 },
    { header: 'IFSC Code', key: 'ifscCode', width: 15 },
    { header: 'IBAN', key: 'iban', width: 25 },
    { header: 'Status', key: 'status', width: 10 }
  ];
  
  // Add sample data
  const sampleData = [
    {
      sr: 1,
      employeeId: 'EMP001',
      fullName: 'John Doe',
      email: 'john.doe@company.com',
      phone: '03001234567',
      cnic: '12345-1234567-1',
      department: 'IT',
      position: 'Software Engineer',
      employeeType: 'Permanent',
      joiningDate: '2024-01-01',
      basicSalary: 50000,
      bankName: 'HBL',
      accountNumber: '1234567890123',
      accountTitle: 'John Doe',
      ifscCode: 'HBL1234567',
      iban: 'PK36HABB0012345678901234',
      status: 'Active'
    },
    {
      sr: 2,
      employeeId: 'EMP002',
      fullName: 'Jane Smith',
      email: 'jane.smith@company.com',
      phone: '03001234568',
      cnic: '12345-1234567-2',
      department: 'HR',
      position: 'HR Manager',
      employeeType: 'Permanent',
      joiningDate: '2024-01-15',
      basicSalary: 45000,
      bankName: 'UBL',
      accountNumber: '9876543210987',
      accountTitle: 'Jane Smith',
      ifscCode: 'UBL7654321',
      iban: 'PK36HABB0098765432109876',
      status: 'Active'
    }
  ];
  
  sampleData.forEach(data => {
    worksheet.addRow(data);
  });
  
  // Style header row
  worksheet.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFF' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: '27AE60' } // Green
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  });
  
  return workbook;
};

// ===== PROCESS PAYROLL EXCEL FILE =====
exports.processPayrollExcel = async (fileBuffer) => {
  try {
    const workbook = new excel.Workbook();
    await workbook.xlsx.load(fileBuffer);
    
    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      throw new Error('No worksheet found in Excel file');
    }
    
    const payrollData = [];
    const errors = [];
    
    // Start from row 2 (skip header)
    for (let i = 2; i <= worksheet.rowCount; i++) {
      try {
        const row = worksheet.getRow(i);
        
        // Skip empty rows
        if (!row.getCell(2).value && !row.getCell(3).value) {
          continue;
        }
        
        const employeeId = row.getCell(2).value?.toString().trim();
        const employeeName = row.getCell(3).value?.toString().trim();
        const month = row.getCell(5).value?.toString().trim();
        const year = parseInt(row.getCell(6).value);
        const basicSalary = parseFloat(row.getCell(7).value) || 0;
        const netSalary = parseFloat(row.getCell(8).value) || 0;
        
        // Validate required fields
        if (!employeeId || !employeeName || !month || !year || !basicSalary || !netSalary) {
          errors.push(`Row ${i}: Missing required fields`);
          continue;
        }
        
        // Validate month
        const validMonths = [
          'January', 'February', 'March', 'April', 'May', 'June',
          'July', 'August', 'September', 'October', 'November', 'December'
        ];
        
        if (!validMonths.includes(month)) {
          errors.push(`Row ${i}: Invalid month. Must be full month name`);
          continue;
        }
        
        // Validate year
        if (year < 2000 || year > 2100) {
          errors.push(`Row ${i}: Invalid year. Must be between 2000-2100`);
          continue;
        }
        
        // Validate salary
        if (basicSalary < 0 || netSalary < 0) {
          errors.push(`Row ${i}: Salary cannot be negative`);
          continue;
        }
        
        const payrollRecord = {
          employeeId,
          employeeName,
          employeeDepartment: row.getCell(4).value?.toString().trim() || 'General',
          month,
          year,
          basicSalary,
          netSalary,
          paymentStatus: row.getCell(9).value?.toString().trim() || 'Pending',
          paymentDate: row.getCell(10).value ? new Date(row.getCell(10).value) : null,
          paymentMethod: row.getCell(11).value?.toString().trim() || 'Bank Transfer',
          bankDetails: {
            bankName: row.getCell(12).value?.toString().trim() || '',
            accountNumber: row.getCell(13).value?.toString().trim() || '',
            ifscCode: row.getCell(14).value?.toString().trim() || ''
          },
          transactionId: row.getCell(15).value?.toString().trim() || '',
          hra: parseFloat(row.getCell(16).value) || 0,
          da: parseFloat(row.getCell(17).value) || 0,
          conveyance: parseFloat(row.getCell(18).value) || 0,
          medicalAllowance: parseFloat(row.getCell(19).value) || 0,
          specialAllowance: parseFloat(row.getCell(20).value) || 0,
          tds: parseFloat(row.getCell(21).value) || 0,
          pf: parseFloat(row.getCell(22).value) || 0,
          professionalTax: parseFloat(row.getCell(23).value) || 0,
          notes: row.getCell(24).value?.toString().trim() || ''
        };
        
        payrollData.push(payrollRecord);
        
      } catch (error) {
        errors.push(`Row ${i}: ${error.message}`);
      }
    }
    
    return {
      success: true,
      data: payrollData,
      errors,
      totalRows: payrollData.length,
      errorCount: errors.length
    };
    
  } catch (error) {
    throw new Error(`Excel processing error: ${error.message}`);
  }
};

// ===== PROCESS EMPLOYEE EXCEL FILE =====
exports.processEmployeeExcel = async (fileBuffer) => {
  try {
    const workbook = new excel.Workbook();
    await workbook.xlsx.load(fileBuffer);
    
    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      throw new Error('No worksheet found in Excel file');
    }
    
    const employeeData = [];
    const errors = [];
    
    // Start from row 2 (skip header)
    for (let i = 2; i <= worksheet.rowCount; i++) {
      try {
        const row = worksheet.getRow(i);
        
        // Skip empty rows
        if (!row.getCell(2).value && !row.getCell(3).value) {
          continue;
        }
        
        const fullName = row.getCell(3).value?.toString().trim();
        const email = row.getCell(4).value?.toString().trim();
        const department = row.getCell(7).value?.toString().trim();
        const position = row.getCell(8).value?.toString().trim();
        const basicSalary = parseFloat(row.getCell(11).value) || 0;
        
        // Validate required fields
        if (!fullName || !email || !department || !position || !basicSalary) {
          errors.push(`Row ${i}: Missing required fields`);
          continue;
        }
        
        // Validate email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
          errors.push(`Row ${i}: Invalid email format`);
          continue;
        }
        
        // Validate salary
        if (basicSalary < 0) {
          errors.push(`Row ${i}: Salary cannot be negative`);
          continue;
        }
        
        const employeeRecord = {
          employeeId: row.getCell(2).value?.toString().trim() || '',
          name: fullName,
          email: email.toLowerCase(),
          phone: row.getCell(5).value?.toString().trim() || '',
          idCardNumber: row.getCell(6).value?.toString().trim() || '',
          department,
          position,
          employeeType: row.getCell(9).value?.toString().trim() || 'Permanent',
          joiningDate: row.getCell(10).value ? new Date(row.getCell(10).value) : new Date(),
          salary: basicSalary,
          totalSalary: basicSalary,
          currency: 'PKR',
          bankDetails: {
            bankName: row.getCell(12).value?.toString().trim() || '',
            bankAccountNumber: row.getCell(13).value?.toString().trim() || '',
            bankAccountTitle: row.getCell(14).value?.toString().trim() || '',
            ifscCode: row.getCell(15).value?.toString().trim() || '',
            ibanNumber: row.getCell(16).value?.toString().trim() || ''
          },
          isActive: row.getCell(17).value?.toString().trim() === 'Active',
          hasSystemAccess: true
        };
        
        employeeData.push(employeeRecord);
        
      } catch (error) {
        errors.push(`Row ${i}: ${error.message}`);
      }
    }
    
    return {
      success: true,
      data: employeeData,
      errors,
      totalRows: employeeData.length,
      errorCount: errors.length
    };
    
  } catch (error) {
    throw new Error(`Employee Excel processing error: ${error.message}`);
  }
};

// ===== VALIDATE EXCEL FILE =====
exports.validateExcelFile = (file) => {
  const allowedExtensions = ['.xlsx', '.xls', '.csv'];
  const maxSize = 10 * 1024 * 1024; // 10MB
  
  // Check file extension
  const fileExtension = path.extname(file.originalname).toLowerCase();
  if (!allowedExtensions.includes(fileExtension)) {
    throw new Error('Only Excel files (.xlsx, .xls) and CSV files are allowed');
  }
  
  // Check file size
  if (file.size > maxSize) {
    throw new Error('File size exceeds 10MB limit');
  }
  
  return true;
};

// ===== GENERATE PAYROLL REPORT =====
exports.generatePayrollReport = async (payrolls) => {
  try {
    const workbook = new excel.Workbook();
    
    // Summary Sheet
    const summarySheet = workbook.addWorksheet('Summary');
    
    // Add summary data
    summarySheet.columns = [
      { header: 'Report Date', key: 'date', width: 15 },
      { header: 'Total Payrolls', key: 'total', width: 15 },
      { header: 'Total Amount', key: 'amount', width: 15 },
      { header: 'Paid', key: 'paid', width: 15 },
      { header: 'Pending', key: 'pending', width: 15 },
      { header: 'Failed', key: 'failed', width: 15 }
    ];
    
    const totalAmount = payrolls.reduce((sum, p) => sum + (p.netSalary || 0), 0);
    const paidCount = payrolls.filter(p => p.paymentStatus === 'Paid').length;
    const pendingCount = payrolls.filter(p => p.paymentStatus === 'Pending').length;
    const failedCount = payrolls.filter(p => p.paymentStatus === 'Failed').length;
    
    summarySheet.addRow({
      date: new Date().toLocaleDateString(),
      total: payrolls.length,
      amount: totalAmount,
      paid: paidCount,
      pending: pendingCount,
      failed: failedCount
    });
    
    // Style summary
    summarySheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'F1C40F' } // Yellow
      };
    });
    
    // Details Sheet
    const detailsSheet = workbook.addWorksheet('Payroll Details');
    
    detailsSheet.columns = [
      { header: 'Employee ID', key: 'employeeId', width: 15 },
      { header: 'Employee Name', key: 'employeeName', width: 25 },
      { header: 'Department', key: 'department', width: 20 },
      { header: 'Month', key: 'month', width: 12 },
      { header: 'Year', key: 'year', width: 10 },
      { header: 'Basic Salary', key: 'basicSalary', width: 15 },
      { header: 'Net Salary', key: 'netSalary', width: 15 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Payment Date', key: 'paymentDate', width: 15 },
      { header: 'Payment Method', key: 'paymentMethod', width: 20 },
      { header: 'Transaction ID', key: 'transactionId', width: 25 }
    ];
    
    payrolls.forEach(payroll => {
      detailsSheet.addRow({
        employeeId: payroll.employeeId || '',
        employeeName: payroll.employeeName || '',
        department: payroll.employeeDepartment || '',
        month: payroll.month || '',
        year: payroll.year || '',
        basicSalary: payroll.basicSalary || 0,
        netSalary: payroll.netSalary || 0,
        status: payroll.paymentStatus || 'Pending',
        paymentDate: payroll.paymentDate ? new Date(payroll.paymentDate).toLocaleDateString() : '',
        paymentMethod: payroll.paymentMethod || '',
        transactionId: payroll.transactionId || ''
      });
    });
    
    // Style details header
    detailsSheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: '2E86C1' }
      };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    });
    
    // Format currency columns
    detailsSheet.getColumn('F').numFmt = '#,##0';
    detailsSheet.getColumn('G').numFmt = '#,##0';
    
    // Add conditional formatting for status
    payrolls.forEach((_, index) => {
      const statusCell = detailsSheet.getCell(`H${index + 2}`);
      const status = statusCell.value;
      
      if (status === 'Paid') {
        statusCell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: '27AE60' } // Green
        };
        statusCell.font = { color: { argb: 'FFFFFF' }, bold: true };
      } else if (status === 'Pending') {
        statusCell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'F39C12' } // Orange
        };
        statusCell.font = { color: { argb: 'FFFFFF' }, bold: true };
      } else if (status === 'Failed') {
        statusCell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'E74C3C' } // Red
        };
        statusCell.font = { color: { argb: 'FFFFFF' }, bold: true };
      }
    });
    
    return workbook;
    
  } catch (error) {
    throw new Error(`Report generation error: ${error.message}`);
  }
};

// ===== EXPORT TO BUFFER =====
exports.exportToBuffer = async (workbook) => {
  try {
    return await workbook.xlsx.writeBuffer();
  } catch (error) {
    throw new Error(`Buffer export error: ${error.message}`);
  }
};

// ===== SAVE TO FILE =====
exports.saveToFile = async (workbook, filePath) => {
  try {
    await workbook.xlsx.writeFile(filePath);
    return filePath;
  } catch (error) {
    throw new Error(`File save error: ${error.message}`);
  }
};

module.exports = exports;