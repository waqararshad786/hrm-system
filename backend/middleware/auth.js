const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    let token;
    
    // ✅ Get token from multiple sources
    // 1. From Authorization header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    // 2. From cookies (if using cookies)
    else if (req.cookies?.token) {
      token = req.cookies.token;
    }
    // 3. From query parameter (for testing)
    else if (req.query?.token) {
      token = req.query.token;
    }
    
    if (!token) {
      console.log('❌ No token provided');
      return res.status(401).json({
        success: false,
        error: 'Not authorized to access this route. Please login.'
      });
    }
    
    // ✅ Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || 'hrm-secret-key-2024');
    } catch (jwtError) {
      console.error('❌ JWT verification error:', jwtError.message);
      
      if (jwtError.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          error: 'Your session has expired. Please login again.'
        });
      }
      
      if (jwtError.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          error: 'Invalid authentication token.'
        });
      }
      
      return res.status(401).json({
        success: false,
        error: 'Authentication failed.'
      });
    }
    
    // ✅ Get user from token
    const user = await User.findById(decoded.id).select('+password +passwordHistory');
    
    if (!user) {
      console.log('❌ User not found for token');
      return res.status(401).json({
        success: false,
        error: 'User not found. Please login again.'
      });
    }
    
    // ✅ Check if user is active
    if (!user.isActive) {
      console.log(`❌ User ${user.email} is deactivated`);
      return res.status(401).json({
        success: false,
        error: 'Your account has been deactivated. Please contact administrator.'
      });
    }
    
    // ✅ Check if account is locked
    if (user.lockUntil && user.lockUntil > new Date()) {
      console.log(`❌ User ${user.email} is locked until ${user.lockUntil}`);
      return res.status(423).json({
        success: false,
        error: 'Account is locked due to too many failed login attempts. Please try again later or contact administrator.'
      });
    }
    
    // ✅ Check if password has been changed after token was issued
    if (user.changedPasswordAfter(decoded.iat)) {
      console.log(`❌ Password changed after token issued for ${user.email}`);
      return res.status(401).json({
        success: false,
        error: 'Password was recently changed. Please login again.'
      });
    }
    
    // ✅ Check if password is expired (optional)
    if (user.passwordExpiryDate && new Date() > user.passwordExpiryDate) {
      console.log(`⚠️ Password expired for ${user.email}`);
      // You might want to allow access but force password change
    }
    
    // ✅ Attach user to request (exclude sensitive data)
    req.user = {
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      employeeId: user.employeeId,
      employeeProfile: user.employeeProfile,
      isActive: user.isActive,
      department: user.department,
      position: user.position,
      lastLogin: user.lastLogin
    };
    
    // ✅ Log successful authentication
    console.log(`✅ User authenticated: ${user.email} (${user.role})`);
    
    next();
    
  } catch (error) {
    console.error('❌ Auth middleware error:', error);
    
    // Handle specific database errors
    if (error.name === 'CastError') {
      return res.status(401).json({
        success: false,
        error: 'Invalid user ID in token'
      });
    }
    
    // Handle network/database errors
    if (error.name === 'MongoNetworkError') {
      return res.status(503).json({
        success: false,
        error: 'Database connection error. Please try again later.'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Authentication server error'
    });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'User not authenticated'
      });
    }
    
    if (!roles.includes(req.user.role)) {
      console.log(`❌ Authorization failed: User ${req.user.email} (${req.user.role}) tried to access ${req.originalUrl}`);
      
      // Return different message for admin routes
      const isAdminRoute = req.originalUrl.includes('/admin/') || req.originalUrl.includes('/employees');
      const message = isAdminRoute 
        ? 'You do not have permission to access admin features.'
        : `User role ${req.user.role} is not authorized to access this route.`;
      
      return res.status(403).json({
        success: false,
        error: message
      });
    }
    
    // ✅ Log authorized access
    console.log(`✅ User ${req.user.email} authorized for ${req.originalUrl}`);
    next();
  };
};

// ✅ Add optional authentication middleware (for routes that can work with or without auth)
const optionalProtect = async (req, res, next) => {
  try {
    let token;
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    if (!token) {
      // No token, but still allow the request
      req.user = null;
      return next();
    }
    
    // Try to verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'hrm-secret-key-2024');
    
    const user = await User.findById(decoded.id).select('-password -passwordHistory');
    
    if (user && user.isActive) {
      req.user = {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        employeeId: user.employeeId,
        employeeProfile: user.employeeProfile
      };
    }
    
    next();
  } catch (error) {
    // If token is invalid, still proceed without user
    req.user = null;
    next();
  }
};

// ✅ Add employee-specific authorization
const authorizeEmployee = () => {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
    }
    
    // Admin and HR can access all employee data
    if (req.user.role === 'admin' || req.user.role === 'hr') {
      return next();
    }
    
    // Employee can only access their own data
    const employeeId = req.params.id || req.params.employeeId;
    
    // If employee is trying to access their own profile
    if (req.user.employeeProfile?.toString() === employeeId) {
      return next();
    }
    
    // If employee is trying to access data by employee ID that matches theirs
    const employee = await User.findOne({ 
      _id: req.user.employeeProfile 
    });
    
    if (employee && employee.employeeId === employeeId) {
      return next();
    }
    
    return res.status(403).json({
      success: false,
      error: 'You can only access your own employee data'
    });
  };
};

// ✅ Add rate limiting check
const checkRateLimit = (req, res, next) => {
  // This is a simple rate limiter. You might want to use a proper rate limiting library
  const clientIp = req.ip || req.connection.remoteAddress;
  const now = Date.now();
  
  // Simple rate limiting logic (you should implement proper rate limiting)
  console.log(`📊 Rate limit check for IP: ${clientIp}`);
  
  next();
};

module.exports = { 
  protect, 
  authorize, 
  optionalProtect, 
  authorizeEmployee,
  checkRateLimit 
};