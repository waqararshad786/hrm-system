// controllers/payrollImportExportController.js

const Payroll = require('../models/Payroll');
const Employee = require('../models/Employee');
const mongoose = require('mongoose');
const excel = require('exceljs');
const fs = require('fs');
const path = require('path');
const { processPayrollExcel, generatePayrollTemplate } = require('../utils/excelUtils');

console.log('✅✅✅ PAYROLL IMPORT/EXPORT CONTROLLER LOADED ✅✅✅');

// ===== EXPORT PAYROLLS TO EXCEL =====
exports.exportPayrollsToExcel = async (req, res) => {
  try {
    const { 
      year, 
      month = 'all', 
      status = 'all', 
      department = 'all',
      format = 'excel',
      includeAllFields = 'false'
    } = req.query;
    
    console.log('📤 Exporting payrolls to Excel:', { year, month, status, department, format });
    
    // Build filter
    const filter = {};
    if (year && year !== 'all') filter.year = parseInt(year);
    if (month && month !== 'all') filter.month = month;
    if (status && status !== 'all') filter.paymentStatus = status;
    if (department && department !== 'all') filter.employeeDepartment = department;
    
    // Find payrolls
    const payrolls = await Payroll.find(filter)
      .sort({ year: -1, month: -1, createdAt: -1 })
      .lean();
    
    if (payrolls.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No payroll data found for export'
      });
    }
    
    console.log(`✅ Found ${payrolls.length} payrolls for export`);
    
    // Create workbook
    const workbook = new excel.Workbook();
    workbook.creator = 'HRM Payroll System';
    workbook.created = new Date();
    
    // Add summary sheet
    const summarySheet = workbook.addWorksheet('Summary');
    
    // Add summary data
    summarySheet.columns = [
      { header: 'Report Type', key: 'type', width: 20 },
      { header: 'Value', key: 'value', width: 30 }
    ];
    
    // Calculate summary statistics
    const totalAmount = payrolls.reduce((sum, p) => sum + (p.netSalary || 0), 0);
    const paidCount = payrolls.filter(p => p.paymentStatus === 'Paid').length;
    const pendingCount = payrolls.filter(p => p.paymentStatus === 'Pending').length;
    const failedCount = payrolls.filter(p => p.paymentStatus === 'Failed').length;
    
    const summaryData = [
      { type: 'Total Payrolls', value: payrolls.length },
      { type: 'Total Amount', value: formatCurrency(totalAmount, payrolls[0]?.currency || 'PKR') },
      { type: 'Average Salary', value: formatCurrency(payrolls.length > 0 ? totalAmount / payrolls.length : 0, payrolls[0]?.currency || 'PKR') },
      { type: 'Paid Payrolls', value: paidCount },
      { type: 'Pending Payrolls', value: pendingCount },
      { type: 'Failed Payrolls', value: failedCount },
      { type: 'Export Date', value: new Date().toLocaleString() },
      { type: 'Filters Applied', value: `Year: ${year || 'All'}, Month: ${month || 'All'}, Status: ${status || 'All'}, Department: ${department || 'All'}` }
    ];
    
    summaryData.forEach(data => {
      summarySheet.addRow(data);
    });
    
    // Style summary sheet
    summarySheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: '2E86C1' }
      };
    });
    
    // Add main payroll data sheet
    const dataSheet = workbook.addWorksheet('Payroll Data');
    
    // Define columns based on includeAllFields flag
    const columns = includeAllFields === 'true' ? [
      { header: 'SR #', key: 'sr', width: 6 },
      { header: 'Payroll Number', key: 'payrollNumber', width: 15 },
      { header: 'Employee ID', key: 'employeeId', width: 15 },
      { header: 'Employee Name', key: 'employeeName', width: 25 },
      { header: 'Department', key: 'department', width: 20 },
      { header: 'Position', key: 'position', width: 20 },
      { header: 'Month', key: 'month', width: 12 },
      { header: 'Year', key: 'year', width: 8 },
      { header: 'Basic Salary', key: 'basicSalary', width: 15 },
      { header: 'Net Salary', key: 'netSalary', width: 15 },
      { header: 'Gross Salary', key: 'grossSalary', width: 15 },
      { header: 'HRA', key: 'hra', width: 12 },
      { header: 'DA', key: 'da', width: 12 },
      { header: 'Conveyance', key: 'conveyance', width: 15 },
      { header: 'Medical Allowance', key: 'medicalAllowance', width: 20 },
      { header: 'Special Allowance', key: 'specialAllowance', width: 20 },
      { header: 'Fuel Allowance', key: 'fuelAllowance', width: 15 },
      { header: 'Other Allowance', key: 'otherAllowance', width: 15 },
      { header: 'TDS', key: 'tds', width: 12 },
      { header: 'PF', key: 'pf', width: 12 },
      { header: 'Professional Tax', key: 'professionalTax', width: 18 },
      { header: 'Total Deductions', key: 'totalDeductions', width: 18 },
      { header: 'Payment Status', key: 'paymentStatus', width: 15 },
      { header: 'Payment Date', key: 'paymentDate', width: 15 },
      { header: 'Payment Method', key: 'paymentMethod', width: 20 },
      { header: 'Transaction ID', key: 'transactionId', width: 25 },
      { header: 'Bank Name', key: 'bankName', width: 20 },
      { header: 'Account Number', key: 'accountNumber', width: 20 },
      { header: 'IFSC Code', key: 'ifscCode', width: 15 },
      { header: 'Currency', key: 'currency', width: 10 },
      { header: 'Frequency', key: 'frequency', width: 12 },
      { header: 'Working Days', key: 'workingDays', width: 12 },
      { header: 'Present Days', key: 'presentDays', width: 12 },
      { header: 'Leave Days', key: 'leaveDays', width: 12 },
      { header: 'Absent Days', key: 'absentDays', width: 12 },
      { header: 'Attendance %', key: 'attendancePercentage', width: 12 },
      { header: 'Remarks', key: 'remarks', width: 30 },
      { header: 'Created At', key: 'createdAt', width: 20 },
      { header: 'Updated At', key: 'updatedAt', width: 20 }
    ] : [
      { header: 'SR #', key: 'sr', width: 6 },
      { header: 'Payroll Number', key: 'payrollNumber', width: 15 },
      { header: 'Employee ID', key: 'employeeId', width: 15 },
      { header: 'Employee Name', key: 'employeeName', width: 25 },
      { header: 'Department', key: 'department', width: 20 },
      { header: 'Month', key: 'month', width: 12 },
      { header: 'Year', key: 'year', width: 8 },
      { header: 'Basic Salary', key: 'basicSalary', width: 15 },
      { header: 'Net Salary', key: 'netSalary', width: 15 },
      { header: 'Payment Status', key: 'paymentStatus', width: 15 },
      { header: 'Payment Date', key: 'paymentDate', width: 15 },
      { header: 'Payment Method', key: 'paymentMethod', width: 20 },
      { header: 'Transaction ID', key: 'transactionId', width: 25 },
      { header: 'Bank Name', key: 'bankName', width: 20 },
      { header: 'Account Number', key: 'accountNumber', width: 20 },
      { header: 'Remarks', key: 'remarks', width: 30 },
      { header: 'Created At', key: 'createdAt', width: 20 }
    ];
    
    dataSheet.columns = columns;
    
    // Add data rows
    payrolls.forEach((payroll, index) => {
      const attendancePercentage = payroll.workingDays && payroll.presentDays 
        ? Math.round((payroll.presentDays / payroll.workingDays) * 100) 
        : 0;
      
      const rowData = includeAllFields === 'true' ? {
        sr: index + 1,
        payrollNumber: payroll.payrollNumber || '',
        employeeId: payroll.employeeId || '',
        employeeName: payroll.employeeName || '',
        department: payroll.employeeDepartment || '',
        position: payroll.employeePosition || '',
        month: payroll.month || '',
        year: payroll.year || '',
        basicSalary: payroll.basicSalary || 0,
        netSalary: payroll.netSalary || 0,
        grossSalary: payroll.grossSalary || 0,
        hra: payroll.hra || 0,
        da: payroll.da || 0,
        conveyance: payroll.conveyance || 0,
        medicalAllowance: payroll.medicalAllowance || 0,
        specialAllowance: payroll.specialAllowance || 0,
        fuelAllowance: payroll.fuelAllowance || 0,
        otherAllowance: payroll.otherAllowance || 0,
        tds: payroll.tds || 0,
        pf: payroll.pf || 0,
        professionalTax: payroll.professionalTax || 0,
        totalDeductions: payroll.totalDeductions || 0,
        paymentStatus: payroll.paymentStatus || '',
        paymentDate: payroll.paymentDate ? new Date(payroll.paymentDate).toLocaleDateString() : '',
        paymentMethod: payroll.paymentMethod || '',
        transactionId: payroll.transactionId || '',
        bankName: payroll.bankDetails?.bankName || '',
        accountNumber: payroll.bankDetails?.accountNumber || '',
        ifscCode: payroll.bankDetails?.ifscCode || '',
        currency: payroll.currency || 'PKR',
        frequency: payroll.salaryFrequency || '',
        workingDays: payroll.workingDays || 0,
        presentDays: payroll.presentDays || 0,
        leaveDays: payroll.leaveDays || 0,
        absentDays: payroll.absentDays || 0,
        attendancePercentage: `${attendancePercentage}%`,
        remarks: payroll.notes || '',
        createdAt: new Date(payroll.createdAt).toLocaleString(),
        updatedAt: new Date(payroll.updatedAt).toLocaleString()
      } : {
        sr: index + 1,
        payrollNumber: payroll.payrollNumber || '',
        employeeId: payroll.employeeId || '',
        employeeName: payroll.employeeName || '',
        department: payroll.employeeDepartment || '',
        month: payroll.month || '',
        year: payroll.year || '',
        basicSalary: payroll.basicSalary || 0,
        netSalary: payroll.netSalary || 0,
        paymentStatus: payroll.paymentStatus || '',
        paymentDate: payroll.paymentDate ? new Date(payroll.paymentDate).toLocaleDateString() : '',
        paymentMethod: payroll.paymentMethod || '',
        transactionId: payroll.transactionId || '',
        bankName: payroll.bankDetails?.bankName || '',
        accountNumber: payroll.bankDetails?.accountNumber || '',
        remarks: payroll.notes || '',
        createdAt: new Date(payroll.createdAt).toLocaleString()
      };
      
      dataSheet.addRow(rowData);
    });
    
    // Style data sheet header
    dataSheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: '27AE60' }
      };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    });
    
    // Format currency columns
    const currencyColumns = includeAllFields === 'true' ? 
      ['I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V'] : 
      ['H', 'I'];
    
    currencyColumns.forEach(col => {
      const column = dataSheet.getColumn(col);
      column.numFmt = '#,##0';
      column.alignment = { horizontal: 'right' };
    });
    
    // Add conditional formatting for payment status
    payrolls.forEach((payroll, index) => {
      const statusCell = dataSheet.getCell(`${includeAllFields === 'true' ? 'W' : 'J'}${index + 2}`);
      
      if (payroll.paymentStatus === 'Paid') {
        statusCell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: '27AE60' } // Green
        };
        statusCell.font = { color: { argb: 'FFFFFF' }, bold: true };
      } else if (payroll.paymentStatus === 'Pending') {
        statusCell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'F39C12' } // Orange
        };
        statusCell.font = { color: { argb: 'FFFFFF' }, bold: true };
      } else if (payroll.paymentStatus === 'Failed') {
        statusCell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'E74C3C' } // Red
        };
        statusCell.font = { color: { argb: 'FFFFFF' }, bold: true };
      }
    });
    
    // Add department summary sheet
    const departmentSheet = workbook.addWorksheet('Department Summary');
    
    departmentSheet.columns = [
      { header: 'Department', key: 'department', width: 25 },
      { header: 'Employee Count', key: 'count', width: 15 },
      { header: 'Total Amount', key: 'totalAmount', width: 20 },
      { header: 'Average Salary', key: 'avgSalary', width: 18 },
      { header: 'Paid Count', key: 'paidCount', width: 12 },
      { header: 'Pending Count', key: 'pendingCount', width: 14 },
      { header: 'Failed Count', key: 'failedCount', width: 13 }
    ];
    
    // Calculate department statistics
    const departmentStats = {};
    payrolls.forEach(payroll => {
      const dept = payroll.employeeDepartment || 'Unknown';
      if (!departmentStats[dept]) {
        departmentStats[dept] = {
          count: 0,
          totalAmount: 0,
          paidCount: 0,
          pendingCount: 0,
          failedCount: 0
        };
      }
      
      departmentStats[dept].count++;
      departmentStats[dept].totalAmount += payroll.netSalary || 0;
      
      if (payroll.paymentStatus === 'Paid') departmentStats[dept].paidCount++;
      else if (payroll.paymentStatus === 'Pending') departmentStats[dept].pendingCount++;
      else if (payroll.paymentStatus === 'Failed') departmentStats[dept].failedCount++;
    });
    
    // Add department rows
    Object.entries(departmentStats).forEach(([dept, stats]) => {
      departmentSheet.addRow({
        department: dept,
        count: stats.count,
        totalAmount: stats.totalAmount,
        avgSalary: stats.count > 0 ? stats.totalAmount / stats.count : 0,
        paidCount: stats.paidCount,
        pendingCount: stats.pendingCount,
        failedCount: stats.failedCount
      });
    });
    
    // Style department sheet
    departmentSheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: '9B59B6' }
      };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    });
    
    // Format currency columns in department sheet
    departmentSheet.getColumn('C').numFmt = '#,##0';
    departmentSheet.getColumn('D').numFmt = '#,##0';
    departmentSheet.getColumn('C').alignment = { horizontal: 'right' };
    departmentSheet.getColumn('D').alignment = { horizontal: 'right' };
    
    // Generate filename
    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    const filename = `payroll-export-${timestamp}.xlsx`;
    
    // Write to buffer
    const buffer = await workbook.xlsx.writeBuffer();
    
    // Set response headers
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    
    console.log(`✅ Excel export completed: ${filename} (${payrolls.length} records)`);
    
    res.status(200).send(buffer);
    
  } catch (error) {
    console.error('❌ Export payrolls to Excel error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error exporting payroll data'
    });
  }
};

// ===== IMPORT PAYROLLS FROM EXCEL =====
exports.importPayrollsFromExcel = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    console.log('📥 Importing payrolls from Excel');
    
    // Check if file exists
    if (!req.file) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        error: 'Excel file is required'
      });
    }
    
    // Validate file type
    const fileExt = path.extname(req.file.originalname).toLowerCase();
    if (!['.xlsx', '.xls', '.csv'].includes(fileExt)) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        error: 'Only Excel files (.xlsx, .xls) and CSV files are allowed'
      });
    }
    
    // Process Excel file
    const result = await processPayrollExcel(req.file.buffer);
    
    if (!result.success) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        error: 'Excel processing failed',
        details: result.errors
      });
    }
    
    console.log(`✅ Excel file processed: ${result.data.length} records found`);
    
    const importResults = {
      created: 0,
      updated: 0,
      skipped: 0,
      failed: 0,
      errors: [],
      details: []
    };
    
    // Process each payroll record
    for (const payrollData of result.data) {
      try {
        // Validate required fields
        if (!payrollData.employeeId || !payrollData.employeeName || !payrollData.month || !payrollData.year) {
          importResults.skipped++;
          importResults.errors.push(`Skipped: Missing required fields for ${payrollData.employeeName}`);
          continue;
        }
        
        // Validate month
        const validMonths = [
          'January', 'February', 'March', 'April', 'May', 'June',
          'July', 'August', 'September', 'October', 'November', 'December'
        ];
        
        if (!validMonths.includes(payrollData.month)) {
          importResults.skipped++;
          importResults.errors.push(`Skipped ${payrollData.employeeName}: Invalid month "${payrollData.month}"`);
          continue;
        }
        
        // Check if payroll already exists
        const existingPayroll = await Payroll.findOne({
          employeeId: payrollData.employeeId,
          month: payrollData.month,
          year: payrollData.year
        }).session(session);
        
        // Get employee details
        const employee = await Employee.findOne({ employeeId: payrollData.employeeId }).session(session);
        
        // Prepare payroll data
        const payrollToSave = {
          employeeId: payrollData.employeeId,
          employeeName: payrollData.employeeName,
          employeeDepartment: payrollData.employeeDepartment || (employee?.department || 'General'),
          employeeEmail: payrollData.employeeEmail || (employee?.email || ''),
          employeePhone: payrollData.employeePhone || (employee?.phone || ''),
          employeePosition: payrollData.employeePosition || (employee?.position || 'Employee'),
          month: payrollData.month,
          year: payrollData.year,
          basicSalary: payrollData.basicSalary || 0,
          netSalary: payrollData.netSalary || 0,
          hra: payrollData.hra || 0,
          da: payrollData.da || 0,
          conveyance: payrollData.conveyance || 0,
          medicalAllowance: payrollData.medicalAllowance || 0,
          specialAllowance: payrollData.specialAllowance || 0,
          fuelAllowance: payrollData.fuelAllowance || 0,
          otherAllowance: payrollData.otherAllowance || 0,
          tds: payrollData.tds || 0,
          pf: payrollData.pf || 0,
          professionalTax: payrollData.professionalTax || 0,
          totalDeductions: payrollData.totalDeductions || 0,
          paymentStatus: payrollData.paymentStatus || 'Pending',
          paymentDate: payrollData.paymentDate || null,
          paymentMethod: payrollData.paymentMethod || 'Bank Transfer',
          transactionId: payrollData.transactionId || '',
          bankDetails: payrollData.bankDetails || {},
          currency: payrollData.currency || 'PKR',
          salaryFrequency: payrollData.salaryFrequency || 'monthly',
          notes: payrollData.notes || '',
          isImported: true,
          importedAt: new Date(),
          importedBy: req.user?._id || null,
          createdBy: req.user?._id || null
        };
        
        // Calculate gross salary if not provided
        if (!payrollToSave.grossSalary || payrollToSave.grossSalary === 0) {
          const totalAllowances = (payrollToSave.hra || 0) + (payrollToSave.da || 0) + 
                                 (payrollToSave.conveyance || 0) + (payrollToSave.medicalAllowance || 0) + 
                                 (payrollToSave.specialAllowance || 0) + (payrollToSave.fuelAllowance || 0) + 
                                 (payrollToSave.otherAllowance || 0);
          payrollToSave.grossSalary = (payrollToSave.basicSalary || 0) + totalAllowances;
        }
        
        if (existingPayroll) {
          // Update existing payroll
          Object.assign(existingPayroll, payrollToSave);
          existingPayroll.updatedAt = new Date();
          await existingPayroll.save({ session });
          importResults.updated++;
          importResults.details.push({
            employeeId: payrollData.employeeId,
            employeeName: payrollData.employeeName,
            month: payrollData.month,
            year: payrollData.year,
            action: 'updated',
            amount: payrollData.netSalary || 0
          });
        } else {
          // Create new payroll
          await Payroll.create([payrollToSave], { session });
          importResults.created++;
          importResults.details.push({
            employeeId: payrollData.employeeId,
            employeeName: payrollData.employeeName,
            month: payrollData.month,
            year: payrollData.year,
            action: 'created',
            amount: payrollData.netSalary || 0
          });
        }
        
      } catch (error) {
        console.error(`❌ Error processing payroll for ${payrollData.employeeName}:`, error.message);
        importResults.failed++;
        importResults.errors.push(`${payrollData.employeeName}: ${error.message}`);
      }
    }
    
    await session.commitTransaction();
    
    console.log('✅ Payroll import completed:', {
      created: importResults.created,
      updated: importResults.updated,
      failed: importResults.failed
    });
    
    res.status(200).json({
      success: true,
      message: `Payroll import completed. Created: ${importResults.created}, Updated: ${importResults.updated}, Failed: ${importResults.failed}`,
      data: {
        summary: {
          totalRecords: result.data.length,
          created: importResults.created,
          updated: importResults.updated,
          skipped: importResults.skipped,
          failed: importResults.failed,
          successRate: result.data.length > 0 
            ? Math.round(((importResults.created + importResults.updated) / result.data.length) * 10000) / 100 
            : 0
        },
        details: importResults.details.slice(0, 20), // Return first 20 details
        errors: importResults.errors.slice(0, 10) // Return first 10 errors
      }
    });
    
  } catch (error) {
    await session.abortTransaction();
    console.error('❌ Import payrolls from Excel error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error importing payroll data'
    });
  } finally {
    session.endSession();
  }
};

// ===== DOWNLOAD IMPORT TEMPLATE =====
exports.downloadImportTemplate = async (req, res) => {
  try {
    const { type = 'payroll' } = req.query;
    
    console.log('📋 Downloading import template:', type);
    
    let workbook;
    
    if (type === 'payroll') {
      // Generate payroll template
      workbook = generatePayrollTemplate();
    } else if (type === 'employee') {
      // Generate employee template (you might need to create this)
      workbook = await generateEmployeeTemplate();
    } else {
      return res.status(400).json({
        success: false,
        error: 'Invalid template type. Use "payroll" or "employee"'
      });
    }
    
    // Generate filename
    const filename = `${type}-import-template.xlsx`;
    
    // Write to buffer
    const buffer = await workbook.xlsx.writeBuffer();
    
    // Set response headers
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    
    console.log(`✅ Template downloaded: ${filename}`);
    
    res.status(200).send(buffer);
    
  } catch (error) {
    console.error('❌ Download import template error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error generating import template'
    });
  }
};

// ===== EXPORT PAYROLLS TO CSV =====
exports.exportPayrollsToCSV = async (req, res) => {
  try {
    const { year, month = 'all', status = 'all' } = req.query;
    
    console.log('📤 Exporting payrolls to CSV:', { year, month, status });
    
    // Build filter
    const filter = {};
    if (year && year !== 'all') filter.year = parseInt(year);
    if (month && month !== 'all') filter.month = month;
    if (status && status !== 'all') filter.paymentStatus = status;
    
    // Find payrolls
    const payrolls = await Payroll.find(filter)
      .sort({ year: -1, month: -1 })
      .select('employeeId employeeName employeeDepartment month year basicSalary netSalary paymentStatus paymentDate paymentMethod transactionId bankDetails notes')
      .lean();
    
    if (payrolls.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No payroll data found for export'
      });
    }
    
    // Create CSV content
    let csvContent = 'Employee ID,Employee Name,Department,Month,Year,Basic Salary,Net Salary,Payment Status,Payment Date,Payment Method,Transaction ID,Bank Name,Account Number,Remarks\n';
    
    payrolls.forEach(payroll => {
      const row = [
        `"${payroll.employeeId || ''}"`,
        `"${payroll.employeeName || ''}"`,
        `"${payroll.employeeDepartment || ''}"`,
        `"${payroll.month || ''}"`,
        `"${payroll.year || ''}"`,
        payroll.basicSalary || 0,
        payroll.netSalary || 0,
        `"${payroll.paymentStatus || ''}"`,
        `"${payroll.paymentDate ? new Date(payroll.paymentDate).toLocaleDateString() : ''}"`,
        `"${payroll.paymentMethod || ''}"`,
        `"${payroll.transactionId || ''}"`,
        `"${payroll.bankDetails?.bankName || ''}"`,
        `"${payroll.bankDetails?.accountNumber || ''}"`,
        `"${(payroll.notes || '').replace(/"/g, '""')}"`
      ].join(',');
      
      csvContent += row + '\n';
    });
    
    // Generate filename
    const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const filename = `payroll-export-${timestamp}.csv`;
    
    // Set response headers
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    
    console.log(`✅ CSV export completed: ${filename} (${payrolls.length} records)`);
    
    res.status(200).send(csvContent);
    
  } catch (error) {
    console.error('❌ Export payrolls to CSV error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error exporting payroll data to CSV'
    });
  }
};

// ===== BULK UPDATE PAYROLLS FROM EXCEL =====
exports.bulkUpdatePayrolls = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    console.log('🔄 Bulk updating payrolls from Excel');
    
    // Check if file exists
    if (!req.file) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        error: 'Excel file is required'
      });
    }
    
    // Process Excel file
    const result = await processPayrollExcel(req.file.buffer);
    
    if (!result.success) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        error: 'Excel processing failed',
        details: result.errors
      });
    }
    
    console.log(`✅ Excel file processed for bulk update: ${result.data.length} records found`);
    
    const updateResults = {
      updated: 0,
      created: 0,
      skipped: 0,
      failed: 0,
      errors: [],
      details: []
    };
    
    // Process each payroll record for update
    for (const payrollData of result.data) {
      try {
        // Validate required fields
        if (!payrollData.employeeId || !payrollData.month || !payrollData.year) {
          updateResults.skipped++;
          updateResults.errors.push(`Skipped: Missing employee ID, month, or year`);
          continue;
        }
        
        // Find existing payroll
        const existingPayroll = await Payroll.findOne({
          employeeId: payrollData.employeeId,
          month: payrollData.month,
          year: payrollData.year
        }).session(session);
        
        if (!existingPayroll) {
          updateResults.skipped++;
          updateResults.errors.push(`Skipped: Payroll not found for ${payrollData.employeeId} - ${payrollData.month} ${payrollData.year}`);
          continue;
        }
        
        // Update only specific fields (don't overwrite everything)
        const updates = {};
        
        // Update salary fields if provided
        if (payrollData.basicSalary !== undefined) updates.basicSalary = payrollData.basicSalary;
        if (payrollData.netSalary !== undefined) updates.netSalary = payrollData.netSalary;
        
        // Update allowances if provided
        if (payrollData.hra !== undefined) updates.hra = payrollData.hra;
        if (payrollData.da !== undefined) updates.da = payrollData.da;
        if (payrollData.conveyance !== undefined) updates.conveyance = payrollData.conveyance;
        if (payrollData.medicalAllowance !== undefined) updates.medicalAllowance = payrollData.medicalAllowance;
        if (payrollData.specialAllowance !== undefined) updates.specialAllowance = payrollData.specialAllowance;
        
        // Update deductions if provided
        if (payrollData.tds !== undefined) updates.tds = payrollData.tds;
        if (payrollData.pf !== undefined) updates.pf = payrollData.pf;
        if (payrollData.professionalTax !== undefined) updates.professionalTax = payrollData.professionalTax;
        
        // Update payment info if provided
        if (payrollData.paymentStatus !== undefined) updates.paymentStatus = payrollData.paymentStatus;
        if (payrollData.paymentDate !== undefined) updates.paymentDate = payrollData.paymentDate;
        if (payrollData.paymentMethod !== undefined) updates.paymentMethod = payrollData.paymentMethod;
        if (payrollData.transactionId !== undefined) updates.transactionId = payrollData.transactionId;
        
        // Update bank details if provided
        if (payrollData.bankDetails) {
          updates.bankDetails = {
            ...existingPayroll.bankDetails,
            ...payrollData.bankDetails
          };
        }
        
        // Update notes if provided
        if (payrollData.notes !== undefined) updates.notes = payrollData.notes;
        
        // Only update if there are changes
        if (Object.keys(updates).length > 0) {
          Object.assign(existingPayroll, updates);
          existingPayroll.updatedAt = new Date();
          existingPayroll.isManuallyAdjusted = true;
          existingPayroll.adjustedAt = new Date();
          existingPayroll.adjustedBy = req.user?._id || null;
          existingPayroll.adjustmentReason = 'Bulk update from Excel';
          
          await existingPayroll.save({ session });
          updateResults.updated++;
          
          updateResults.details.push({
            employeeId: payrollData.employeeId,
            employeeName: existingPayroll.employeeName,
            month: payrollData.month,
            year: payrollData.year,
            action: 'updated',
            fieldsUpdated: Object.keys(updates)
          });
        } else {
          updateResults.skipped++;
        }
        
      } catch (error) {
        console.error(`❌ Error updating payroll:`, error.message);
        updateResults.failed++;
        updateResults.errors.push(`Update failed: ${error.message}`);
      }
    }
    
    await session.commitTransaction();
    
    console.log('✅ Bulk update completed:', {
      updated: updateResults.updated,
      skipped: updateResults.skipped,
      failed: updateResults.failed
    });
    
    res.status(200).json({
      success: true,
      message: `Bulk update completed. Updated: ${updateResults.updated}, Skipped: ${updateResults.skipped}, Failed: ${updateResults.failed}`,
      data: {
        summary: updateResults
      }
    });
    
  } catch (error) {
    await session.abortTransaction();
    console.error('❌ Bulk update payrolls error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error bulk updating payrolls'
    });
  } finally {
    session.endSession();
  }
};

// ===== GET IMPORT/EXPORT HISTORY =====
exports.getImportExportHistory = async (req, res) => {
  try {
    const { type, page = 1, limit = 20 } = req.query;
    
    console.log('📜 Getting import/export history:', type);
    
    // This would typically come from a separate ImportExportHistory model
    // For now, we'll return a simulated response
    
    const history = [
      {
        id: '1',
        type: 'export',
        fileName: 'payroll-export-2024-01-15.xlsx',
        records: 150,
        status: 'completed',
        initiatedBy: 'Admin User',
        createdAt: new Date('2024-01-15T10:30:00Z'),
        downloadUrl: '/api/payroll/export/history/1'
      },
      {
        id: '2',
        type: 'import',
        fileName: 'payroll-data-jan.xlsx',
        records: 45,
        status: 'completed',
        initiatedBy: 'HR Manager',
        createdAt: new Date('2024-01-10T14:20:00Z'),
        details: 'Created: 45, Updated: 0, Failed: 2'
      },
      {
        id: '3',
        type: 'export',
        fileName: 'department-report-dec.csv',
        records: 80,
        status: 'completed',
        initiatedBy: 'Finance Dept',
        createdAt: new Date('2023-12-28T16:45:00Z'),
        downloadUrl: '/api/payroll/export/history/3'
      }
    ];
    
    // Filter by type if specified
    const filteredHistory = type ? history.filter(item => item.type === type) : history;
    
    // Pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const startIndex = (pageNum - 1) * limitNum;
    const endIndex = startIndex + limitNum;
    const paginatedHistory = filteredHistory.slice(startIndex, endIndex);
    
    res.status(200).json({
      success: true,
      data: {
        history: paginatedHistory,
        pagination: {
          total: filteredHistory.length,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(filteredHistory.length / limitNum)
        },
        summary: {
          totalExports: filteredHistory.filter(item => item.type === 'export').length,
          totalImports: filteredHistory.filter(item => item.type === 'import').length,
          lastExport: filteredHistory.find(item => item.type === 'export')?.createdAt,
          lastImport: filteredHistory.find(item => item.type === 'import')?.createdAt
        }
      }
    });
    
  } catch (error) {
    console.error('❌ Get import/export history error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error fetching import/export history'
    });
  }
};

// ===== HELPER FUNCTIONS =====

// Format currency for display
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

// Generate employee template
async function generateEmployeeTemplate() {
  const workbook = new excel.Workbook();
  const worksheet = workbook.addWorksheet('Employee Template');
  
  worksheet.columns = [
    { header: 'Employee ID*', key: 'employeeId', width: 15 },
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
    { header: 'Status', key: 'status', width: 10 }
  ];
  
  // Add sample data
  const sampleData = [
    {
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
      fgColor: { argb: '27AE60' }
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  });
  
  // Add instructions
  worksheet.addRow([]);
  const instructionRow = worksheet.addRow(['Instructions:']);
  worksheet.mergeCells(`A${instructionRow.number}:O${instructionRow.number}`);
  instructionRow.getCell(1).font = { bold: true, color: { argb: 'FF0000' } };
  
  const instructions = [
    '1. Required fields are marked with *',
    '2. Date format: YYYY-MM-DD',
    '3. CNIC format: 12345-1234567-1',
    '4. Status can be: Active, Inactive',
    '5. Employee Type can be: Permanent, Contract, Temporary, Probation',
    '6. Remove sample data before importing'
  ];
  
  instructions.forEach(instruction => {
    const row = worksheet.addRow([instruction]);
    worksheet.mergeCells(`A${row.number}:O${row.number}`);
  });
  
  return workbook;
}

// ===== MODULE EXPORTS =====
module.exports = {
  exportPayrollsToExcel: exports.exportPayrollsToExcel,
  importPayrollsFromExcel: exports.importPayrollsFromExcel,
  downloadImportTemplate: exports.downloadImportTemplate,
  exportPayrollsToCSV: exports.exportPayrollsToCSV,
  bulkUpdatePayrolls: exports.bulkUpdatePayrolls,
  getImportExportHistory: exports.getImportExportHistory
};