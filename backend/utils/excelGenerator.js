const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');
const Payroll = require('../models/Payroll');
const User = require('../models/User');

// Create directory if not exists
const ensureDirExists = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

// ==================== EXPORT FUNCTIONS ====================

/**
 * Export all payrolls to Excel
 * @param {Array} payrolls - Payroll data array
 * @param {Object} options - Export options
 * @returns {Promise<Buffer>} Excel file buffer
 */
const exportPayrollsToExcel = async (payrolls, options = {}) => {
  try {
    // Create a new workbook
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Payroll System';
    workbook.created = new Date();
    workbook.modified = new Date();

    // Create main worksheet
    const worksheet = workbook.addWorksheet('Payroll Records', {
      pageSetup: { fitToPage: true, fitToHeight: 1, fitToWidth: 1 }
    });

    // Define columns
    worksheet.columns = [
      { header: 'SR #', key: 'srNo', width: 6 },
      { header: 'Employee ID', key: 'employeeId', width: 15 },
      { header: 'Employee Name', key: 'employeeName', width: 25 },
      { header: 'Department', key: 'department', width: 15 },
      { header: 'Month', key: 'month', width: 12 },
      { header: 'Year', key: 'year', width: 8 },
      { header: 'Basic Salary', key: 'basicSalary', width: 15, style: { numFmt: '"PKR "#,##0.00' } },
      { header: 'Net Salary', key: 'netSalary', width: 15, style: { numFmt: '"PKR "#,##0.00' } },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Payment Date', key: 'paymentDate', width: 15 },
      { header: 'Payment Method', key: 'paymentMethod', width: 18 },
      { header: 'HRA', key: 'hra', width: 12, style: { numFmt: '"PKR "#,##0.00' } },
      { header: 'DA', key: 'da', width: 12, style: { numFmt: '"PKR "#,##0.00' } },
      { header: 'Conveyance', key: 'conveyance', width: 15, style: { numFmt: '"PKR "#,##0.00' } },
      { header: 'Medical Allowance', key: 'medicalAllowance', width: 20, style: { numFmt: '"PKR "#,##0.00' } },
      { header: 'Special Allowance', key: 'specialAllowance', width: 20, style: { numFmt: '"PKR "#,##0.00' } },
      { header: 'TDS', key: 'tds', width: 12, style: { numFmt: '"PKR "#,##0.00' } },
      { header: 'PF', key: 'pf', width: 12, style: { numFmt: '"PKR "#,##0.00' } },
      { header: 'Professional Tax', key: 'professionalTax', width: 18, style: { numFmt: '"PKR "#,##0.00' } },
      { header: 'Remarks', key: 'remarks', width: 30 },
      { header: 'Created Date', key: 'createdAt', width: 20 },
      { header: 'Email', key: 'email', width: 25 },
      { header: 'Phone', key: 'phone', width: 15 },
      { header: 'Bank Account', key: 'bankAccount', width: 20 },
      { header: 'Bank Name', key: 'bankName', width: 20 }
    ];

    // Style header row
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4F81BD' }
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    // Add data rows
    payrolls.forEach((payroll, index) => {
      const row = worksheet.addRow({
        srNo: index + 1,
        employeeId: payroll.employeeId?.employeeId || payroll.employeeIdCode || 'N/A',
        employeeName: payroll.employeeName || payroll.employeeId?.name || 'Unknown',
        department: payroll.employeeDepartment || payroll.employeeId?.department || 'N/A',
        month: payroll.month || 'N/A',
        year: payroll.year || 'N/A',
        basicSalary: payroll.basicSalary || 0,
        netSalary: payroll.netSalary || 0,
        status: payroll.paymentStatus || 'Pending',
        paymentDate: payroll.paymentDate ? new Date(payroll.paymentDate).toLocaleDateString() : 'N/A',
        paymentMethod: payroll.paymentMethod || 'N/A',
        hra: payroll.hra || 0,
        da: payroll.da || 0,
        conveyance: payroll.conveyance || 0,
        medicalAllowance: payroll.medicalAllowance || 0,
        specialAllowance: payroll.specialAllowance || 0,
        tds: payroll.tds || 0,
        pf: payroll.pf || 0,
        professionalTax: payroll.professionalTax || 0,
        remarks: payroll.notes || '',
        createdAt: payroll.createdAt ? new Date(payroll.createdAt).toLocaleString() : 'N/A',
        email: payroll.employeeEmail || payroll.employeeId?.email || 'N/A',
        phone: payroll.employeePhone || payroll.employeeId?.phone || 'N/A',
        bankAccount: payroll.bankAccount || payroll.employeeId?.bankDetails?.accountNumber || 'N/A',
        bankName: payroll.bankName || payroll.employeeId?.bankDetails?.bankName || 'N/A'
      });

      // Style rows based on status
      if (payroll.paymentStatus === 'Paid') {
        row.getCell('status').fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFC6EFCE' }
        };
        row.getCell('status').font = { color: { argb: 'FF006100' } };
      } else if (payroll.paymentStatus === 'Pending') {
        row.getCell('status').fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFFFEB9C' }
        };
        row.getCell('status').font = { color: { argb: 'FF9C5700' } };
      }
    });

    // Add summary sheet
    const summarySheet = workbook.addWorksheet('Summary', {
      pageSetup: { fitToPage: true, fitToHeight: 1, fitToWidth: 1 }
    });

    // Add summary data
    summarySheet.columns = [
      { header: 'Metric', key: 'metric', width: 30 },
      { header: 'Value', key: 'value', width: 30 }
    ];

    const totalAmount = payrolls.reduce((sum, p) => sum + (p.netSalary || 0), 0);
    const paidCount = payrolls.filter(p => p.paymentStatus === 'Paid').length;
    const pendingCount = payrolls.filter(p => p.paymentStatus === 'Pending').length;

    summarySheet.addRow({ metric: 'Total Records', value: payrolls.length });
    summarySheet.addRow({ metric: 'Total Amount', value: `PKR ${totalAmount.toLocaleString()}` });
    summarySheet.addRow({ metric: 'Paid Records', value: paidCount });
    summarySheet.addRow({ metric: 'Pending Records', value: pendingCount });
    summarySheet.addRow({ metric: 'Average Salary', value: `PKR ${(totalAmount / payrolls.length || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` });
    summarySheet.addRow({ metric: 'Export Date', value: new Date().toLocaleString() });
    summarySheet.addRow({ metric: 'Generated By', value: options.generatedBy || 'System' });

    // Style summary sheet
    const summaryHeader = summarySheet.getRow(1);
    summaryHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    summaryHeader.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF8064A2' }
    };

    // Add company info sheet
    const infoSheet = workbook.addWorksheet('Company Info');
    infoSheet.columns = [
      { header: 'Field', key: 'field', width: 25 },
      { header: 'Details', key: 'details', width: 40 }
    ];

    infoSheet.addRow({ field: 'Company Name', details: options.companyName || 'Payroll Management System' });
    infoSheet.addRow({ field: 'Report Type', details: 'Payroll Records' });
    infoSheet.addRow({ field: 'Period', details: options.period || 'All Time' });
    infoSheet.addRow({ field: 'Export Date', details: new Date().toLocaleString() });
    infoSheet.addRow({ field: 'Contact', details: options.contact || 'hr@company.com' });

    // Style info sheet
    const infoHeader = infoSheet.getRow(1);
    infoHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    infoHeader.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4F81BD' }
    };

    // Write to buffer
    const buffer = await workbook.xlsx.writeBuffer();
    return buffer;

  } catch (error) {
    console.error('Excel export error:', error);
    throw new Error(`Failed to export to Excel: ${error.message}`);
  }
};

/**
 * Export single payroll to Excel
 * @param {Object} payroll - Single payroll data
 * @returns {Promise<Buffer>} Excel file buffer
 */
const exportSinglePayrollToExcel = async (payroll) => {
  try {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Payroll System';
    workbook.created = new Date();

    // Main details sheet
    const detailsSheet = workbook.addWorksheet('Payroll Details');

    detailsSheet.columns = [
      { header: 'Field', key: 'field', width: 25 },
      { header: 'Value', key: 'value', width: 35 }
    ];

    // Add payroll details
    const details = [
      { field: 'Employee ID', value: payroll.employeeId?.employeeId || 'N/A' },
      { field: 'Employee Name', value: payroll.employeeName || payroll.employeeId?.name || 'Unknown' },
      { field: 'Department', value: payroll.employeeDepartment || payroll.employeeId?.department || 'N/A' },
      { field: 'Position', value: payroll.employeeId?.position || 'N/A' },
      { field: 'Month', value: payroll.month || 'N/A' },
      { field: 'Year', value: payroll.year || 'N/A' },
      { field: 'Payment Status', value: payroll.paymentStatus || 'Pending' },
      { field: 'Payment Date', value: payroll.paymentDate ? new Date(payroll.paymentDate).toLocaleDateString() : 'N/A' },
      { field: 'Payment Method', value: payroll.paymentMethod || 'N/A' },
      { field: 'Transaction ID', value: payroll.transactionId || 'N/A' },
      { field: 'Email', value: payroll.employeeEmail || payroll.employeeId?.email || 'N/A' },
      { field: 'Phone', value: payroll.employeePhone || payroll.employeeId?.phone || 'N/A' },
      { field: '', value: '' },
      { field: '📊 EARNINGS', value: '' },
      { field: 'Basic Salary', value: `PKR ${(payroll.basicSalary || 0).toLocaleString()}` },
      { field: 'HRA', value: `PKR ${(payroll.hra || 0).toLocaleString()}` },
      { field: 'DA', value: `PKR ${(payroll.da || 0).toLocaleString()}` },
      { field: 'Conveyance', value: `PKR ${(payroll.conveyance || 0).toLocaleString()}` },
      { field: 'Medical Allowance', value: `PKR ${(payroll.medicalAllowance || 0).toLocaleString()}` },
      { field: 'Special Allowance', value: `PKR ${(payroll.specialAllowance || 0).toLocaleString()}` },
      { field: '', value: '' },
      { field: '📉 DEDUCTIONS', value: '' },
      { field: 'TDS', value: `PKR ${(payroll.tds || 0).toLocaleString()}` },
      { field: 'PF', value: `PKR ${(payroll.pf || 0).toLocaleString()}` },
      { field: 'Professional Tax', value: `PKR ${(payroll.professionalTax || 0).toLocaleString()}` },
      { field: '', value: '' },
      { field: '💰 SUMMARY', value: '' },
      { field: 'Gross Salary', value: `PKR ${(payroll.grossSalary || payroll.basicSalary || 0).toLocaleString()}` },
      { field: 'Total Deductions', value: `PKR ${(payroll.totalDeductions || 0).toLocaleString()}` },
      { field: 'Net Salary', value: `PKR ${(payroll.netSalary || 0).toLocaleString()}` },
      { field: '', value: '' },
      { field: 'Bank Details', value: '' },
      { field: 'Bank Account', value: payroll.bankAccount || payroll.employeeId?.bankDetails?.accountNumber || 'N/A' },
      { field: 'Bank Name', value: payroll.bankName || payroll.employeeId?.bankDetails?.bankName || 'N/A' },
      { field: 'IFSC Code', value: payroll.ifscCode || payroll.employeeId?.bankDetails?.ifscCode || 'N/A' },
      { field: '', value: '' },
      { field: 'Notes', value: payroll.notes || 'No notes' },
      { field: 'Generated On', value: new Date().toLocaleString() }
    ];

    details.forEach(detail => {
      const row = detailsSheet.addRow(detail);
      
      // Style headers
      if (detail.field.includes('EARNINGS') || detail.field.includes('DEDUCTIONS') || detail.field.includes('SUMMARY') || detail.field.includes('Bank Details')) {
        row.font = { bold: true, size: 12 };
        row.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF2F2F2' }
        };
      }
    });

    // Style header row
    const headerRow = detailsSheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4F81BD' }
    };

    // Add calculations sheet
    const calcSheet = workbook.addWorksheet('Calculations');
    calcSheet.columns = [
      { header: 'Description', key: 'desc', width: 40 },
      { header: 'Formula', key: 'formula', width: 40 },
      { header: 'Result', key: 'result', width: 20 }
    ];

    const calculations = [
      { desc: 'Basic Salary', formula: 'Base amount', result: `PKR ${(payroll.basicSalary || 0).toLocaleString()}` },
      { desc: 'HRA (40% of Basic)', formula: 'Basic * 0.40', result: `PKR ${(payroll.hra || 0).toLocaleString()}` },
      { desc: 'DA (20% of Basic)', formula: 'Basic * 0.20', result: `PKR ${(payroll.da || 0).toLocaleString()}` },
      { desc: 'Gross Salary', formula: 'Basic + HRA + DA + Allowances', result: `PKR ${(payroll.grossSalary || payroll.basicSalary || 0).toLocaleString()}` },
      { desc: 'TDS (10% of Gross)', formula: 'Gross * 0.10', result: `PKR ${(payroll.tds || 0).toLocaleString()}` },
      { desc: 'PF (12% of Basic)', formula: 'Basic * 0.12', result: `PKR ${(payroll.pf || 0).toLocaleString()}` },
      { desc: 'Total Deductions', formula: 'TDS + PF + Professional Tax', result: `PKR ${(payroll.totalDeductions || 0).toLocaleString()}` },
      { desc: 'Net Salary', formula: 'Gross - Total Deductions', result: `PKR ${(payroll.netSalary || 0).toLocaleString()}` }
    ];

    calculations.forEach(calc => {
      calcSheet.addRow(calc);
    });

    // Style calc sheet
    const calcHeader = calcSheet.getRow(1);
    calcHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    calcHeader.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF8064A2' }
    };

    const buffer = await workbook.xlsx.writeBuffer();
    return buffer;

  } catch (error) {
    console.error('Single payroll export error:', error);
    throw new Error(`Failed to export single payroll: ${error.message}`);
  }
};

/**
 * Save Excel file to disk
 * @param {Buffer} buffer - Excel buffer
 * @param {String} filename - Filename
 * @returns {String} File path
 */
const saveExcelToFile = (buffer, filename) => {
  try {
    const exportDir = path.join(__dirname, '../exports');
    ensureDirExists(exportDir);
    
    const filePath = path.join(exportDir, filename);
    fs.writeFileSync(filePath, buffer);
    
    return filePath;
  } catch (error) {
    console.error('Save to file error:', error);
    throw new Error(`Failed to save file: ${error.message}`);
  }
};

/**
 * Generate payroll template for import
 * @returns {Promise<Buffer>} Template Excel buffer
 */
const generatePayrollTemplate = async () => {
  try {
    const workbook = new ExcelJS.Workbook();
    
    // Template sheet
    const templateSheet = workbook.addWorksheet('Template');
    
    templateSheet.columns = [
      { header: 'Employee ID*', key: 'employeeId', width: 15 },
      { header: 'Employee Name*', key: 'employeeName', width: 25 },
      { header: 'Department', key: 'department', width: 20 },
      { header: 'Month*', key: 'month', width: 12 },
      { header: 'Year*', key: 'year', width: 8 },
      { header: 'Basic Salary*', key: 'basicSalary', width: 15 },
      { header: 'Net Salary*', key: 'netSalary', width: 15 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Payment Date', key: 'paymentDate', width: 15 },
      { header: 'Payment Method', key: 'paymentMethod', width: 18 },
      { header: 'HRA', key: 'hra', width: 12 },
      { header: 'DA', key: 'da', width: 12 },
      { header: 'Conveyance', key: 'conveyance', width: 15 },
      { header: 'Medical Allowance', key: 'medicalAllowance', width: 20 },
      { header: 'Special Allowance', key: 'specialAllowance', width: 20 },
      { header: 'TDS', key: 'tds', width: 12 },
      { header: 'PF', key: 'pf', width: 12 },
      { header: 'Professional Tax', key: 'professionalTax', width: 18 },
      { header: 'Remarks', key: 'remarks', width: 30 },
      { header: 'Email', key: 'email', width: 25 },
      { header: 'Phone', key: 'phone', width: 15 },
      { header: 'Bank Account', key: 'bankAccount', width: 20 },
      { header: 'Bank Name', key: 'bankName', width: 20 },
      { header: 'IFSC Code', key: 'ifscCode', width: 15 }
    ];

    // Add sample data
    const sampleData = {
      employeeId: 'EMP001',
      employeeName: 'John Doe',
      department: 'IT',
      month: 'January',
      year: '2024',
      basicSalary: '50000',
      netSalary: '55000',
      status: 'Pending',
      paymentDate: '2024-01-31',
      paymentMethod: 'Bank Transfer',
      hra: '5000',
      da: '3000',
      conveyance: '2000',
      medicalAllowance: '1500',
      specialAllowance: '0',
      tds: '2500',
      pf: '4000',
      professionalTax: '200',
      remarks: 'Regular payroll',
      email: 'john@example.com',
      phone: '03001234567',
      bankAccount: '1234567890123',
      bankName: 'HBL',
      ifscCode: 'HBL1234567'
    };

    templateSheet.addRow(sampleData);

    // Instructions sheet
    const instructionsSheet = workbook.addWorksheet('Instructions');
    
    const instructions = [
      ['PAYROLL IMPORT TEMPLATE - INSTRUCTIONS'],
      [''],
      ['1. REQUIRED FIELDS (marked with *):'],
      ['   - Employee ID, Employee Name, Month, Year, Basic Salary, Net Salary'],
      [''],
      ['2. FIELD FORMATS:'],
      ['   - Month: Full name (January, February, etc.)'],
      ['   - Year: 4 digits (2024, 2025)'],
      ['   - Salary fields: Numbers only, no currency symbols'],
      ['   - Status: Pending, Paid, or Failed'],
      ['   - Payment Date: YYYY-MM-DD format'],
      [''],
      ['3. IMPORT PROCESS:'],
      ['   - Fill data in Template sheet'],
      ['   - Delete sample row before importing'],
      ['   - Save file as .xlsx'],
      ['   - Upload via Import Excel feature'],
      [''],
      ['4. NOTES:'],
      ['   - Existing records with same Employee ID, Month, Year will be UPDATED'],
      ['   - New records will be CREATED'],
      ['   - Do not modify column headers'],
      [''],
      ['5. SUPPORT:'],
      ['   - For issues, contact IT department'],
      ['   - Email: support@company.com']
    ];

    instructions.forEach(row => {
      instructionsSheet.addRow(row);
    });

    // Style template sheet
    const templateHeader = templateSheet.getRow(1);
    templateHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    templateHeader.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4F81BD' }
    };

    // Style instructions sheet
    instructionsSheet.getRow(1).font = { bold: true, size: 14 };
    instructionsSheet.getRow(3).font = { bold: true };
    instructionsSheet.getRow(9).font = { bold: true };
    instructionsSheet.getRow(15).font = { bold: true };
    instructionsSheet.getRow(21).font = { bold: true };

    const buffer = await workbook.xlsx.writeBuffer();
    return buffer;

  } catch (error) {
    console.error('Template generation error:', error);
    throw new Error(`Failed to generate template: ${error.message}`);
  }
};

/**
 * Parse Excel file for import
 * @param {Buffer} fileBuffer - Excel file buffer
 * @returns {Promise<Array>} Parsed data array
 */
const parseExcelForImport = async (fileBuffer) => {
  try {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(fileBuffer);
    
    const worksheet = workbook.worksheets[0];
    const data = [];
    
    // Skip header row (row 1)
    worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      if (rowNumber > 1) {
        const rowData = {};
        
        row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          const header = worksheet.getRow(1).getCell(colNumber).value;
          if (header) {
            rowData[header] = cell.value;
          }
        });
        
        if (Object.keys(rowData).length > 0) {
          data.push(rowData);
        }
      }
    });
    
    return data;
  } catch (error) {
    console.error('Excel parsing error:', error);
    throw new Error(`Failed to parse Excel file: ${error.message}`);
  }
};

// ==================== IMPORT FUNCTIONS ====================

/**
 * Validate imported payroll data
 * @param {Array} data - Imported data
 * @returns {Object} Validation results
 */
const validateImportData = (data) => {
  const errors = [];
  const validData = [];
  
  data.forEach((row, index) => {
    const rowErrors = [];
    const rowNumber = index + 2; // +2 for header row and 1-based index
    
    // Required fields validation
    if (!row['Employee ID']) {
      rowErrors.push('Employee ID is required');
    }
    
    if (!row['Employee Name']) {
      rowErrors.push('Employee Name is required');
    }
    
    if (!row['Month']) {
      rowErrors.push('Month is required');
    }
    
    if (!row['Year']) {
      rowErrors.push('Year is required');
    }
    
    if (!row['Basic Salary'] && row['Basic Salary'] !== 0) {
      rowErrors.push('Basic Salary is required');
    }
    
    if (!row['Net Salary'] && row['Net Salary'] !== 0) {
      rowErrors.push('Net Salary is required');
    }
    
    // Data type validation
    if (row['Year'] && isNaN(parseInt(row['Year']))) {
      rowErrors.push('Year must be a number');
    }
    
    if (row['Basic Salary'] && isNaN(parseFloat(row['Basic Salary']))) {
      rowErrors.push('Basic Salary must be a number');
    }
    
    if (row['Net Salary'] && isNaN(parseFloat(row['Net Salary']))) {
      rowErrors.push('Net Salary must be a number');
    }
    
    // Status validation
    if (row['Status'] && !['Pending', 'Paid', 'Failed'].includes(row['Status'])) {
      rowErrors.push('Status must be Pending, Paid, or Failed');
    }
    
    if (rowErrors.length === 0) {
      validData.push({
        ...row,
        rowNumber
      });
    } else {
      errors.push({
        rowNumber,
        errors: rowErrors,
        data: row
      });
    }
  });
  
  return { validData, errors };
};

module.exports = {
  exportPayrollsToExcel,
  exportSinglePayrollToExcel,
  saveExcelToFile,
  generatePayrollTemplate,
  parseExcelForImport,
  validateImportData
};