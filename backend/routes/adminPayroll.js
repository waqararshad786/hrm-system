const express = require('express');
const router = express.Router();
const payrollController = require('../controllers/adminPayrollController');
const { protect, authorize } = require('../middleware/auth');
const multer = require('multer');

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        file.mimetype === 'application/vnd.ms-excel' ||
        file.mimetype === 'text/csv') {
      cb(null, true);
    } else {
      cb(new Error('Only Excel and CSV files are allowed'), false);
    }
  }
});

// All routes require admin authentication
router.use(protect);
router.use(authorize('admin'));

// ==================== PAYROLL MANAGEMENT ====================

// GET all payrolls with filters
router.get('/', payrollController.getAllPayrolls);

// GET payroll statistics
router.get('/stats', payrollController.getPayrollStatistics);

// GET months and years for filters
router.get('/months-years', payrollController.getMonthsYears);

// Generate individual payroll
router.post('/generate-individual', payrollController.generateIndividualPayroll);

// Bulk generate payrolls
router.post('/bulk-generate', payrollController.bulkGeneratePayroll);

// Export payrolls to Excel
router.get('/export', payrollController.exportPayrollToExcel);

// Import payrolls from Excel
router.post('/import', upload.single('file'), payrollController.importPayrollFromExcel);

// ==================== PAYROLL ACTIONS ====================

// Update payroll status
router.patch('/:id/status', payrollController.updatePayrollStatus);

// Process bank transfer
router.patch('/:id/bank-transfer', payrollController.processBankTransfer);

// Process bulk payment
router.patch('/:id/bulk-payment', payrollController.processBulkPayment);

// Update payroll details
router.put('/:id', payrollController.updatePayroll);

// Delete payroll
router.delete('/:id', payrollController.deletePayroll);

// ==================== PAYSLIP MANAGEMENT ====================

// Get payslip transcript (HTML format)
router.get('/:id/payslip-transcript', payrollController.getPayslipTranscript);

// Generate payslip PDF
router.get('/:id/payslip-pdf', payrollController.generatePayslipPDF);

// Send payslip email
router.post('/send-payslip', payrollController.sendPayslipEmail);

// ==================== BULK OPERATIONS ====================

// Bulk update payroll status (multiple IDs)
router.patch('/bulk/status', (req, res, next) => {
  const { payrollIds, status } = req.body;
  
  if (!payrollIds || !Array.isArray(payrollIds) || payrollIds.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'Payroll IDs array is required'
    });
  }
  
  if (!status || !['Pending', 'Paid', 'Failed'].includes(status)) {
    return res.status(400).json({
      success: false,
      error: 'Valid status is required (Pending, Paid, Failed)'
    });
  }
  
  // Process each payroll
  req.body.payrollIds = payrollIds;
  req.body.paymentStatus = status;
  next();
}, payrollController.updatePayrollStatus);

// Bulk delete payrolls
router.delete('/bulk/delete', async (req, res) => {
  try {
    const { payrollIds } = req.body;
    
    if (!payrollIds || !Array.isArray(payrollIds) || payrollIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Payroll IDs array is required'
      });
    }
    
    const result = await Payroll.deleteMany({
      _id: { $in: payrollIds },
      paymentStatus: { $ne: 'Paid' } // Cannot delete paid payrolls
    });
    
    res.status(200).json({
      success: true,
      message: `${result.deletedCount} payrolls deleted successfully`,
      data: result
    });
    
  } catch (error) {
    console.error('❌ Bulk delete payrolls error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error deleting payrolls'
    });
  }
});

module.exports = router;