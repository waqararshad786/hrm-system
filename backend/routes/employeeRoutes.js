const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employeeController');
const authMiddleware = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware').upload;

// Apply authentication middleware to all routes
router.use(authMiddleware.protect);

// ✅ EMPLOYEE ROUTES
router.post('/', employeeController.createEmployee);
router.get('/', employeeController.getAllEmployees);
router.get('/search', employeeController.searchEmployees);
router.get('/stats', employeeController.getEmployeeStats);
router.get('/department-stats', employeeController.getDepartmentStats);
router.get('/with-bank-details', employeeController.getEmployeesWithBankDetails);

// Check email and CNIC
router.get('/check-email/:email', employeeController.checkEmail);
router.get('/check-cnic/:cnic', employeeController.checkCNIC);

// Single employee routes
router.get('/:id', employeeController.getEmployee);
// PUT route for update will be added later if needed

// Document upload routes
router.post('/:id/upload-profile-picture', 
  upload.single('profilePicture'), 
  employeeController.uploadProfilePicture
);

router.post('/:id/upload-document', 
  upload.single('file'), 
  employeeController.uploadDocument
);

module.exports = router;