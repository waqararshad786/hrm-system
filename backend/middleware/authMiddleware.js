const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect routes - check if user is authenticated
const protect = async (req, res, next) => {
  let token;

  // Check if token exists in headers
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'payroll-secret-key-2024');

      // Get user from token (excluding password)
      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'User not found'
        });
      }

      // Check if user is active
      if (!req.user.isActive) {
        return res.status(401).json({
          success: false,
          error: 'User account is deactivated'
        });
      }

      // Check if user has system access
      if (!req.user.hasSystemAccess) {
        return res.status(401).json({
          success: false,
          error: 'System access is disabled for this account'
        });
      }

      next();
    } catch (error) {
      console.error('Auth middleware error:', error.message);
      
      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          error: 'Invalid token'
        });
      }
      
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          error: 'Token expired'
        });
      }

      res.status(401).json({
        success: false,
        error: 'Not authorized'
      });
    }
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Not authorized, no token'
    });
  }
};

// Authorize roles (admin, hr, employee)
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Not authorized'
      });
    }

    // Handle custom system roles
    let userRole = req.user.role;
    if (req.user.customSystemRole && roles.includes(req.user.customSystemRole)) {
      userRole = req.user.customSystemRole;
    }

    if (!roles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        error: `User role ${userRole} is not authorized to access this resource`
      });
    }

    next();
  };
};

// Check if user is admin
const isAdmin = (req, res, next) => {
  const userRole = req.user.customSystemRole || req.user.role;
  
  if (req.user && userRole === 'admin') {
    next();
  } else {
    res.status(403).json({
      success: false,
      error: 'Admin access required'
    });
  }
};

// Check if user is HR or Admin
const isHRorAdmin = (req, res, next) => {
  const userRole = req.user.customSystemRole || req.user.role;
  
  if (req.user && (userRole === 'hr' || userRole === 'admin')) {
    next();
  } else {
    res.status(403).json({
      success: false,
      error: 'HR or Admin access required'
    });
  }
};

// Check if user is employee (self access)
const isEmployee = (req, res, next) => {
  const userRole = req.user.customSystemRole || req.user.role;
  
  if (req.user && userRole === 'employee') {
    next();
  } else {
    res.status(403).json({
      success: false,
      error: 'Employee access required'
    });
  }
};

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || 'payroll-secret-key-2024',
    { expiresIn: '30d' }
  );
};

// Check ownership (user can only access their own data unless admin/hr)
const checkOwnership = (req, res, next) => {
  const userRole = req.user.customSystemRole || req.user.role;
  
  if (userRole === 'admin' || userRole === 'hr') {
    return next();
  }

  // For employee, check if they're accessing their own data
  if (req.params.id && req.params.id !== req.user.id.toString()) {
    return res.status(403).json({
      success: false,
      error: 'You can only access your own data'
    });
  }

  next();
};

// Check if user is authenticated (for optional routes)
const optionalAuth = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'payroll-secret-key-2024');
      req.user = await User.findById(decoded.id).select('-password');
      
      // Check if user is active and has system access
      if (req.user && (!req.user.isActive || !req.user.hasSystemAccess)) {
        req.user = null; // Clear user if not active
      }
    } catch (error) {
      console.error('Optional auth error:', error.message);
      // Don't throw error, just continue without user
    }
  }

  next();
};

// Rate limiting middleware (simplified)
const rateLimit = (req, res, next) => {
  // You can implement rate limiting logic here
  // For now, just pass through
  next();
};

// Validate user input middleware
const validateUserInput = (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      error: 'Please provide email and password'
    });
  }

  // Basic email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      error: 'Please provide a valid email address'
    });
  }

  // Password validation
  if (password.length < 8) {
    return res.status(400).json({
      success: false,
      error: 'Password must be at least 8 characters long'
    });
  }

  next();
};

// Log request middleware (for debugging)
const logRequest = (req, res, next) => {
  console.log(`${req.method} ${req.originalUrl} - ${new Date().toISOString()}`);
  next();
};

// Check employee system access
const checkSystemAccess = (req, res, next) => {
  if (req.user && !req.user.hasSystemAccess) {
    return res.status(403).json({
      success: false,
      error: 'System access is disabled for your account'
    });
  }
  next();
};

module.exports = {
  protect,
  authorize,
  isAdmin,
  isHRorAdmin,
  isEmployee,
  generateToken,
  checkOwnership,
  optionalAuth,
  rateLimit,
  validateUserInput,
  logRequest,
  checkSystemAccess
};