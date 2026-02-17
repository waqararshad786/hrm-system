// middleware/validationMiddleware.js
const { body, param, query, validationResult } = require('express-validator');

// Handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  next();
};

// Payroll generation validation
const validatePayrollGeneration = [
  body('employeeId')
    .notEmpty().withMessage('Employee ID is required')
    .isMongoId().withMessage('Invalid Employee ID format'),
  
  body('month')
    .notEmpty().withMessage('Month is required')
    .isString().withMessage('Month must be a string'),
  
  body('year')
    .notEmpty().withMessage('Year is required')
    .isInt({ min: 2000, max: 2100 }).withMessage('Year must be between 2000-2100'),
  
  handleValidationErrors
];

// Payroll update validation
const validatePayrollUpdate = [
  param('id')
    .isMongoId().withMessage('Invalid payroll ID format'),
  
  body('basicSalary')
    .optional()
    .isFloat({ min: 0 }).withMessage('Basic salary must be positive'),
  
  body('netSalary')
    .optional()
    .isFloat({ min: 0 }).withMessage('Net salary must be positive'),
  
  handleValidationErrors
];

// Payroll status validation
const validatePayrollStatus = [
  param('id')
    .isMongoId().withMessage('Invalid payroll ID format'),
  
  body('paymentStatus')
    .notEmpty().withMessage('Payment status is required')
    .isIn(['Pending', 'Paid', 'Failed']).withMessage('Invalid payment status'),
  
  handleValidationErrors
];

// Employee creation validation
const validateEmployeeCreate = [
  body('name')
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  
  body('email')
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format'),
  
  body('phone')
    .notEmpty().withMessage('Phone number is required'),
  
  handleValidationErrors
];

// Employee update validation
const validateEmployeeUpdate = [
  param('id')
    .isMongoId().withMessage('Invalid employee ID format'),
  
  handleValidationErrors
];

module.exports = {
  validatePayrollGeneration,
  validatePayrollUpdate,
  validatePayrollStatus,
  validateEmployeeCreate,
  validateEmployeeUpdate,
  handleValidationErrors
};