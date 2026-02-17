const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();
const path = require('path');

// Import routes
const recruitmentRoutes = require('./routes/recruitmentRoutes');
const publicRoutes = require('./routes/publicRoutes');
const uploadRoutes = require('./routes/upload');

// Import controllers
const adminPayrollController = require('./controllers/adminPayrollController');
const payrollStatsController = require('./controllers/payrollStatsController');
const payrollPaymentController = require('./controllers/payrollPaymentController');
const payrollImportExportController = require('./controllers/payrollImportExportController');
const payslipController = require('./controllers/payslipController');

// Import other routes
const authRoutes = require('./routes/auth');
const employeeRoutes = require('./routes/employeeRoutes');
const adminPayrollRoutes = require('./routes/adminPayroll');
const employeePayrollRoutes = require('./routes/employeePayroll');

const app = express();

// ===== SECURITY & PERFORMANCE MIDDLEWARE =====

// Helmet for security headers
app.use(helmet({
  contentSecurityPolicy: false, // Disable CSP for development
  crossOriginEmbedderPolicy: false
}));

// CORS Configuration
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
  process.env.FRONTEND_URL // Add your production frontend URL
].filter(Boolean); // Remove undefined values

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) === -1) {
      const msg = `The CORS policy for this site does not allow access from the specified Origin: ${origin}`;
      console.warn('⚠️ CORS blocked origin:', origin);
      return callback(new Error(msg), false);
    }
    return callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'Accept',
    'Origin',
    'X-Requested-With',
    'X-Auth-Token',
    'X-Request-ID'
  ],
  exposedHeaders: [
    'Content-Length',
    'X-Request-ID'
  ],
  maxAge: 86400 // 24 hours
}));

// Handle preflight requests globally
app.options('*', cors());

// Rate limiting (you can add express-rate-limit later)
// const rateLimit = require('express-rate-limit');
// app.use('/api/', rateLimit({
//   windowMs: 15 * 60 * 1000, // 15 minutes
//   max: 100 // limit each IP to 100 requests per windowMs
// }));

// ===== LOGGING MIDDLEWARE =====

// Morgan for HTTP request logging
app.use(morgan(':method :url :status :response-time ms - :res[content-length]', {
  stream: {
    write: (message) => {
      console.log(message.trim());
    }
  }
}));

// Custom request logging
app.use((req, res, next) => {
  const requestId = Date.now().toString(36) + Math.random().toString(36).substr(2);
  req.requestId = requestId;
  
  console.log(`📥 [${requestId}] ${req.method} ${req.path} - Origin: ${req.headers.origin || 'No Origin'}`);
  
  // Log request body for non-GET requests (except sensitive data)
  if (req.method !== 'GET' && req.body) {
    const logBody = { ...req.body };
    
    // Remove sensitive data from logs
    if (logBody.password) delete logBody.password;
    if (logBody.confirmPassword) delete logBody.confirmPassword;
    if (logBody.token) delete logBody.token;
    if (logBody.creditCard) delete logBody.creditCard;
    
    if (Object.keys(logBody).length > 0) {
      console.log(`   📝 Body:`, JSON.stringify(logBody, null, 2));
    }
  }
  
  next();
});

// ===== BODY PARSING MIDDLEWARE =====
app.use(express.json({ 
  limit: '10mb',
  verify: (req, res, buf) => {
    req.rawBody = buf.toString();
  }
}));

app.use(express.urlencoded({ 
  extended: true, 
  limit: '10mb',
  parameterLimit: 100 // Limit number of form fields
}));

// ===== STATIC FILES =====
app.use('/uploads', express.static(path.join(__dirname, process.env.UPLOAD_DIR || 'uploads'), {
  maxAge: '1d', // Cache for 1 day
  setHeaders: (res, path) => {
    // Security headers for uploaded files
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('X-Frame-Options', 'DENY');
  }
}));

// ===== DIRECT CONTROLLER ROUTES =====

// Payroll Stats Routes
app.get('/api/admin/payroll/stats/dashboard', payrollStatsController.getDashboardStats);
app.get('/api/admin/payroll/stats/analytics', payrollStatsController.getAdvancedAnalytics);
app.get('/api/admin/payroll/stats/report', payrollStatsController.getPayrollSummaryReport);

// Payroll Payment Routes
app.post('/api/admin/payroll/:id/payment/process', payrollPaymentController.processIndividualPayment);
app.post('/api/admin/payroll/payment/bulk', payrollPaymentController.processBulkPayments);
app.post('/api/admin/payroll/:id/payment/bank-transfer', payrollPaymentController.processBankTransfer);
app.get('/api/admin/payroll/payments/pending', payrollPaymentController.getPendingPayments);
app.get('/api/admin/payroll/payments/history', payrollPaymentController.getPaymentHistory);

// Payroll Import/Export Routes
app.get('/api/admin/payroll/export/excel', payrollImportExportController.exportPayrollsToExcel);
app.get('/api/admin/payroll/export/csv', payrollImportExportController.exportPayrollsToCSV);
app.post('/api/admin/payroll/import/excel', payrollImportExportController.importPayrollsFromExcel);
app.get('/api/admin/payroll/template/download', payrollImportExportController.downloadImportTemplate);

// Payslip Routes
app.get('/api/payslip/:id/pdf', payslipController.generatePayslipPDF);
app.get('/api/payslip/:id/transcript', payslipController.generatePayslipTranscript);
app.post('/api/payslip/send/email', payslipController.sendPayslipEmail);
app.post('/api/payslip/send/bulk', payslipController.bulkSendPayslips);
app.get('/api/payslip/employee/history', payslipController.getEmployeePayslipHistory);

// ===== MONGODB CONNECTION =====
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000, // Timeout after 5 seconds
      socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
      maxPoolSize: 10, // Maintain up to 10 socket connections
      minPoolSize: 5, // Maintain at least 5 socket connections
      family: 4 // Use IPv4, skip trying IPv6
    });
    
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    console.log(`   Database: ${conn.connection.name}`);
    
    // Monitor connection events
    mongoose.connection.on('connected', () => {
      console.log('✅ MongoDB connection established');
    });
    
    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB connection error:', err.message);
    });
    
    mongoose.connection.on('disconnected', () => {
      console.log('⚠️ MongoDB connection disconnected');
    });
    
    // Graceful shutdown
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      console.log('⏹️ MongoDB connection closed due to app termination');
      process.exit(0);
    });
    
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    
    // Try to reconnect after 5 seconds
    setTimeout(connectDB, 5000);
  }
};

connectDB();

// ===== OPTIONAL ROUTES =====
// Optional routes (if they exist)
let attendanceRoutes, leaveRoutes, userRoutes, departmentRoutes;

try {
  attendanceRoutes = require('./routes/attendance');
} catch (e) { 
  console.log('⚠️ Attendance routes not found, skipping...');
  attendanceRoutes = null; 
}

try {
  leaveRoutes = require('./routes/leave');
} catch (e) { 
  console.log('⚠️ Leave routes not found, skipping...');
  leaveRoutes = null; 
}

try {
  userRoutes = require('./routes/user');
} catch (e) { 
  console.log('⚠️ User routes not found, skipping...');
  userRoutes = null; 
}

try {
  departmentRoutes = require('./routes/department');
} catch (e) { 
  console.log('⚠️ Department routes not found, skipping...');
  departmentRoutes = null; 
}

// ===== ROUTE REGISTRATION =====
console.log('\n📁 Registering Routes:');

// Core routes (always available)
const coreRoutes = [
  { path: '/api/auth', router: authRoutes, name: 'Authentication' },
  { path: '/api/employees', router: employeeRoutes, name: 'Employees' },
  { path: '/api/admin/payroll', router: adminPayrollRoutes, name: 'Admin Payroll' },
  { path: '/api/employee/payroll', router: employeePayrollRoutes, name: 'Employee Payroll' },
  { path: '/api/recruitment', router: recruitmentRoutes, name: 'Recruitment' },
  { path: '/api/public', router: publicRoutes, name: 'Public' },
  { path: '/api/upload', router: uploadRoutes, name: 'Upload' }
];

// Optional routes
const optionalRoutes = [
  { path: '/api/attendance', router: attendanceRoutes, name: 'Attendance' },
  { path: '/api/leave', router: leaveRoutes, name: 'Leave' },
  { path: '/api/users', router: userRoutes, name: 'Users' },
  { path: '/api/departments', router: departmentRoutes, name: 'Departments' }
];

// Register all routes
coreRoutes.forEach(route => {
  if (route.router) {
    app.use(route.path, route.router);
    console.log(`   ✅ ${route.name}: ${route.path}`);
  }
});

optionalRoutes.forEach(route => {
  if (route.router) {
    app.use(route.path, route.router);
    console.log(`   ✅ ${route.name}: ${route.path}`);
  } else {
    console.log(`   ⚠️ ${route.name}: Not found (skipping)`);
  }
});

// ===== HEALTH CHECK & SYSTEM INFO =====
app.get('/api/health', (req, res) => {
  const health = {
    success: true,
    message: '✅ HRM System API is running',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: {
      status: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      state: mongoose.STATES[mongoose.connection.readyState],
      host: mongoose.connection.host,
      name: mongoose.connection.name
    },
    system: {
      nodeVersion: process.version,
      platform: process.platform,
      memory: process.memoryUsage(),
      pid: process.pid
    },
    cors: {
      allowedOrigins: allowedOrigins,
      allowedMethods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']
    },
    requestId: req.requestId
  };
  
  res.status(200).json(health);
});

// API version info
app.get('/api/version', (req, res) => {
  const packageJson = require('./package.json');
  res.json({
    name: packageJson.name,
    version: packageJson.version,
    description: packageJson.description,
    author: packageJson.author,
    license: packageJson.license,
    repository: packageJson.repository
  });
});

// ===== ROOT ROUTE =====
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: '🚀 Welcome to HRM System API',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      version: '/api/version',
      docs: '/api/docs', // If you add API documentation
      authentication: '/api/auth',
      employees: '/api/employees',
      payroll: {
        admin: '/api/admin/payroll',
        employee: '/api/employee/payroll'
      },
      recruitment: '/api/recruitment',
      upload: '/api/upload',
      public: '/api/public'
    },
    documentation: 'Add Swagger/OpenAPI documentation here',
    support: process.env.SUPPORT_EMAIL || 'support@example.com'
  });
});

// ===== API DOCUMENTATION (Placeholder) =====
app.get('/api/docs', (req, res) => {
  res.json({
    message: 'API Documentation',
    note: 'Add Swagger or OpenAPI documentation here',
    endpoints: [
      { method: 'GET', path: '/api/health', description: 'System health check' },
      { method: 'GET', path: '/api/employees', description: 'Get all employees' },
      { method: 'POST', path: '/api/auth/login', description: 'User login' },
      { method: 'POST', path: '/api/upload/single', description: 'Upload single file' },
      { method: 'GET', path: '/api/admin/payroll', description: 'Get all payrolls (Admin)' },
      { method: 'POST', path: '/api/recruitment/applications', description: 'Submit job application' }
    ]
  });
});

// ===== 404 HANDLER =====
app.use('*', (req, res) => {
  console.log(`❌ 404: Route not found: ${req.originalUrl}`);
  
  res.status(404).json({
    success: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`,
    requestId: req.requestId,
    timestamp: new Date().toISOString(),
    availableRoutes: [
      '/api/health',
      '/api/employees',
      '/api/auth/login',
      '/api/upload',
      '/api/admin/payroll',
      '/api/recruitment'
    ]
  });
});

// ===== ERROR HANDLER =====
app.use((err, req, res, next) => {
  console.error(`❌ [${req.requestId}] Server Error:`, {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    body: req.body
  });
  
  // Handle specific error types
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: 'Validation Error',
      message: err.message,
      details: err.errors,
      requestId: req.requestId
    });
  }
  
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      error: 'Invalid ID format',
      message: `Invalid ${err.path}: ${err.value}`,
      requestId: req.requestId
    });
  }
  
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    return res.status(400).json({
      success: false,
      error: 'Duplicate Key Error',
      message: `${field} already exists`,
      requestId: req.requestId
    });
  }
  
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      error: 'Invalid Token',
      message: 'Authentication token is invalid',
      requestId: req.requestId
    });
  }
  
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      error: 'Token Expired',
      message: 'Authentication token has expired',
      requestId: req.requestId
    });
  }
  
  // Default error
  const statusCode = err.status || 500;
  const message = err.message || 'Internal server error';
  
  res.status(statusCode).json({
    success: false,
    error: message,
    requestId: req.requestId,
    timestamp: new Date().toISOString(),
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// ===== START SERVER =====
const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';

const server = app.listen(PORT, HOST, () => {
  console.log(`\n🚀 ========================================`);
  console.log(`   HRM System Server Started`);
  console.log(`   🌐 URL: http://${HOST}:${PORT}`);
  console.log(`   📍 Host: ${HOST}`);
  console.log(`   🔗 CORS: Enabled`);
  console.log(`   📊 Health: http://${HOST}:${PORT}/api/health`);
  console.log(`   ⏰ Time: ${new Date().toLocaleString()}`);
  console.log(`   🚦 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`=========================================\n`);
  
  console.log('📋 Available Endpoints:');
  console.log('   GET  /api/health          - System health check');
  console.log('   GET  /api/employees       - Employee management');
  console.log('   POST /api/auth/login      - User authentication');
  console.log('   POST /api/upload/single   - File upload');
  console.log('   GET  /api/admin/payroll   - Admin payroll management');
  console.log('   POST /api/recruitment/applications - Job applications');
  console.log('');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\n⚠️ SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    console.log('⏹️ HTTP server closed');
    mongoose.connection.close(false, () => {
      console.log('⏹️ MongoDB connection closed');
      process.exit(0);
    });
  });
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

module.exports = app; // For testing