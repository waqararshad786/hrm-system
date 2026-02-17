const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

console.log('✅✅✅ UPLOAD MIDDLEWARE LOADED ✅✅✅');

// Create uploads directory if it doesn't exist
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Create subdirectories for different document types
const createSubDirectories = () => {
  const subDirs = [
    'profile-pictures',
    'cnic',
    'cv',
    'degrees',
    'experience-letters',
    'other-documents',
    'temp',
    'payroll-exports',
    'excel-imports',
    'reports'
  ];
  
  subDirs.forEach(dir => {
    const dirPath = path.join(uploadDir, dir);
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  });
};

createSubDirectories();

// ✅ ALLOWED FILE TYPES AND SIZE LIMITS
const ALLOWED_FILE_TYPES = {
  // Images
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  
  // Documents
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-excel': 'xls',
  'text/csv': 'csv',
  'text/plain': 'txt',
  
  // Archives
  'application/zip': 'zip',
  'application/x-rar-compressed': 'rar',
  'application/x-7z-compressed': '7z'
};

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB for images
const MAX_FILES = 10; // Maximum number of files per upload

// ✅ SECURITY: POTENTIALLY DANGEROUS FILE EXTENSIONS
const DANGEROUS_EXTENSIONS = [
  '.exe', '.bat', '.cmd', '.sh', '.php', '.js', '.html', '.htm',
  '.vbs', '.ps1', '.jar', '.apk', '.dmg', '.pkg'
];

// ✅ STORAGE CONFIGURATION
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let folder = 'temp'; // Default folder
    
    // Determine folder based on file field name or document type
    if (file.fieldname === 'profilePicture') {
      folder = 'profile-pictures';
    } else if (file.fieldname.includes('cnic')) {
      folder = 'cnic';
    } else if (file.fieldname === 'cv') {
      folder = 'cv';
    } else if (file.fieldname === 'degree') {
      folder = 'degrees';
    } else if (file.fieldname === 'experienceLetter') {
      folder = 'experience-letters';
    } else if (file.fieldname === 'payrollExport') {
      folder = 'payroll-exports';
    } else if (file.fieldname === 'excelImport') {
      folder = 'excel-imports';
    } else if (file.fieldname === 'report') {
      folder = 'reports';
    } else if (file.fieldname === 'otherDocument') {
      folder = 'other-documents';
    } else if (req.body.documentType) {
      // Sanitize document type to prevent path traversal
      const safeDocType = req.body.documentType.replace(/[^a-zA-Z0-9-_]/g, '');
      folder = safeDocType || 'other-documents';
    }
    
    const destination = path.join(uploadDir, folder);
    
    // Create folder if it doesn't exist
    if (!fs.existsSync(destination)) {
      fs.mkdirSync(destination, { recursive: true });
    }
    
    cb(null, destination);
  },
  
  filename: (req, file, cb) => {
    // Generate unique filename
    const uniqueSuffix = crypto.randomBytes(16).toString('hex');
    const timestamp = Date.now();
    const extension = ALLOWED_FILE_TYPES[file.mimetype] || 'bin';
    
    // Security: Check for dangerous extensions
    const originalExt = path.extname(file.originalname).toLowerCase();
    if (DANGEROUS_EXTENSIONS.includes(originalExt)) {
      const error = new Error(`File type not allowed: ${originalExt}`);
      error.code = 'DANGEROUS_FILE_TYPE';
      return cb(error, false);
    }
    
    let prefix = '';
    
    // Add prefix based on document type
    switch (file.fieldname) {
      case 'profilePicture':
        prefix = 'profile';
        break;
      case 'cnicFront':
        prefix = 'cnic_front';
        break;
      case 'cnicBack':
        prefix = 'cnic_back';
        break;
      case 'cv':
        prefix = 'cv';
        break;
      case 'degree':
        prefix = 'degree';
        break;
      case 'experienceLetter':
        prefix = 'exp_letter';
        break;
      case 'payrollExport':
        prefix = 'payroll_export';
        break;
      case 'excelImport':
        prefix = 'excel_import';
        break;
      case 'report':
        prefix = 'report';
        break;
      case 'otherDocument':
        prefix = 'other';
        break;
      default:
        prefix = 'doc';
    }
    
    // Include user/employee ID if available
    const employeeId = req.params.employeeId || req.body.employeeId || req.query.employeeId || req.user?.id || 'unknown';
    const sanitizedEmployeeId = employeeId.toString().replace(/[^a-zA-Z0-9-_]/g, '');
    
    // Sanitize filename
    const sanitizedOriginalName = file.originalname.replace(/[^a-zA-Z0-9-_.]/g, '_');
    const filename = `${prefix}_${sanitizedEmployeeId}_${timestamp}_${uniqueSuffix}.${extension}`;
    
    // Add file info to request for later use
    if (!req.uploadedFiles) {
      req.uploadedFiles = [];
    }
    
    const fileInfo = {
      fieldname: file.fieldname,
      originalname: sanitizedOriginalName,
      filename: filename,
      destination: path.join('uploads', folder),
      path: path.join('uploads', folder, filename),
      size: file.size,
      mimetype: file.mimetype,
      extension: extension,
      uploadTime: new Date(),
      url: `/uploads/${folder}/${filename}`,
      fullPath: path.join(uploadDir, folder, filename)
    };
    
    req.uploadedFiles.push(fileInfo);
    req.lastUploadedFile = fileInfo; // For single file uploads
    
    cb(null, filename);
  }
});

// ✅ ENHANCED FILE FILTER
const fileFilter = (req, file, cb) => {
  // Check file type
  if (!ALLOWED_FILE_TYPES[file.mimetype]) {
    const error = new Error(`Invalid file type: ${file.mimetype}. Allowed types: ${Object.keys(ALLOWED_FILE_TYPES).join(', ')}`);
    error.code = 'INVALID_FILE_TYPE';
    return cb(error, false);
  }
  
  // Check file size based on type
  let maxSize = MAX_FILE_SIZE;
  if (file.mimetype.startsWith('image/')) {
    maxSize = MAX_IMAGE_SIZE;
  }
  
  if (file.size > maxSize) {
    const error = new Error(`File too large: ${file.originalname}. Maximum size is ${maxSize / (1024 * 1024)}MB`);
    error.code = 'FILE_TOO_LARGE';
    return cb(error, false);
  }
  
  // Check for dangerous file extensions
  const extension = path.extname(file.originalname).toLowerCase();
  if (DANGEROUS_EXTENSIONS.includes(extension)) {
    const error = new Error(`Dangerous file type not allowed: ${extension}`);
    error.code = 'DANGEROUS_FILE_TYPE';
    return cb(error, false);
  }
  
  // Check total files being uploaded
  if (req.files && req.files.length >= MAX_FILES) {
    const error = new Error(`Maximum ${MAX_FILES} files allowed per upload`);
    error.code = 'TOO_MANY_FILES';
    return cb(error, false);
  }
  
  // Additional security: Check file content (basic)
  // You could add magic number checking here
  
  cb(null, true);
};

// ✅ MULTER UPLOAD INSTANCES WITH ENHANCED CONFIG
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_FILES,
    fields: 20, // Maximum number of non-file fields
    parts: 30  // Maximum number of parts (files + fields)
  }
});

// ✅ SINGLE FILE UPLOAD MIDDLEWARES
const uploadProfilePicture = upload.single('profilePicture');
const uploadCV = upload.single('cv');
const uploadCNICFront = upload.single('cnicFront');
const uploadCNICBack = upload.single('cnicBack');
const uploadDegree = upload.single('degree');
const uploadExperienceLetter = upload.single('experienceLetter');
const uploadOtherDocument = upload.single('otherDocument');
const uploadExcelFile = upload.single('excelFile');
const uploadReport = upload.single('report');

// ✅ MULTIPLE FILES UPLOAD
const uploadMultiple = upload.array('files', MAX_FILES);

// ✅ SPECIFIC DOCUMENT TYPE UPLOADS
const uploadDocuments = (fieldName, maxCount = 5) => {
  return upload.array(fieldName, maxCount);
};

// ✅ MIXED UPLOADS (files and fields)
const uploadMixed = upload.fields([
  { name: 'profilePicture', maxCount: 1 },
  { name: 'cnicFront', maxCount: 1 },
  { name: 'cnicBack', maxCount: 1 },
  { name: 'cv', maxCount: 1 },
  { name: 'degree', maxCount: 5 },
  { name: 'experienceLetter', maxCount: 5 }
]);

// ✅ ENHANCED UPLOAD HANDLER MIDDLEWARE WITH BETTER ERROR HANDLING
const handleUpload = (uploadFunction) => {
  return (req, res, next) => {
    // Check storage before upload
    const storageInfo = checkStorageUsage();
    if (storageInfo.percentage > 95) {
      return res.status(507).json({
        success: false,
        error: 'Storage limit exceeded. Please contact administrator.',
        storageInfo
      });
    }
    
    uploadFunction(req, res, (err) => {
      if (err) {
        console.error('❌ Upload error:', err.message, err.code);
        
        // Handle specific multer errors
        const errorResponses = {
          'LIMIT_FILE_SIZE': {
            status: 400,
            message: `File size exceeds limit of ${MAX_FILE_SIZE / (1024 * 1024)}MB`
          },
          'LIMIT_FILE_COUNT': {
            status: 400,
            message: `Maximum ${MAX_FILES} files allowed per upload`
          },
          'LIMIT_UNEXPECTED_FILE': {
            status: 400,
            message: 'Unexpected field in upload form'
          },
          'LIMIT_FIELD_KEY': {
            status: 400,
            message: 'Too many fields in form'
          },
          'LIMIT_FIELD_VALUE': {
            status: 400,
            message: 'Field value too large'
          },
          'LIMIT_FIELD_COUNT': {
            status: 400,
            message: 'Too many fields in form'
          },
          'LIMIT_PART_COUNT': {
            status: 400,
            message: 'Too many parts in form'
          },
          'INVALID_FILE_TYPE': {
            status: 400,
            message: err.message
          },
          'FILE_TOO_LARGE': {
            status: 400,
            message: err.message
          },
          'TOO_MANY_FILES': {
            status: 400,
            message: err.message
          },
          'DANGEROUS_FILE_TYPE': {
            status: 400,
            message: err.message
          }
        };
        
        if (errorResponses[err.code]) {
          return res.status(errorResponses[err.code].status).json({
            success: false,
            error: errorResponses[err.code].message,
            code: err.code
          });
        }
        
        // Handle general multer errors
        return res.status(400).json({
          success: false,
          error: 'File upload failed',
          details: err.message,
          code: 'UPLOAD_ERROR'
        });
      }
      
      // Check if any file was uploaded (unless optional)
      const isOptional = req.query.optional === 'true' || req.body.optional === 'true';
      
      if (!isOptional && !req.file && (!req.files || req.files.length === 0)) {
        return res.status(400).json({
          success: false,
          error: 'No file uploaded'
        });
      }
      
      // File uploaded successfully
      console.log('✅ File upload successful:', {
        count: req.files ? req.files.length : req.file ? 1 : 0,
        types: req.files ? req.files.map(f => f.mimetype) : req.file?.mimetype,
        sizes: req.files ? req.files.map(f => `${(f.size / 1024).toFixed(2)}KB`) : req.file ? `${(req.file.size / 1024).toFixed(2)}KB` : null
      });
      
      // Add URLs to uploaded files
      if (req.file) {
        const folder = req.file.destination.split(path.sep).pop();
        req.file.url = `/uploads/${folder}/${req.file.filename}`;
        req.file.secureUrl = `/api/uploads/${folder}/${req.file.filename}`; // API endpoint for secure access
      }
      
      if (req.files) {
        req.files.forEach(file => {
          const folder = file.destination.split(path.sep).pop();
          file.url = `/uploads/${folder}/${file.filename}`;
          file.secureUrl = `/api/uploads/${folder}/${file.filename}`;
        });
      }
      
      next();
    });
  };
};

// ✅ ENHANCED DELETE FILE HELPER FUNCTION
const deleteFile = (filePath) => {
  return new Promise((resolve, reject) => {
    if (!filePath) {
      return resolve(false);
    }
    
    const fullPath = path.isAbsolute(filePath) ? filePath : path.join(__dirname, '..', filePath);
    
    // Security: Prevent directory traversal
    const normalizedPath = path.normalize(fullPath);
    if (!normalizedPath.startsWith(uploadDir)) {
      console.error('❌ Security: Attempted to delete file outside upload directory');
      return reject(new Error('Invalid file path'));
    }
    
    fs.unlink(fullPath, (err) => {
      if (err) {
        if (err.code === 'ENOENT') {
          console.warn('⚠️ File not found for deletion:', filePath);
          resolve(false); // File doesn't exist, consider it deleted
        } else {
          console.error('❌ Error deleting file:', err.message);
          reject(err);
        }
      } else {
        console.log('✅ File deleted:', filePath);
        resolve(true);
      }
    });
  });
};

// ✅ DELETE MULTIPLE FILES
const deleteFiles = async (filePaths) => {
  const results = [];
  
  for (const filePath of filePaths) {
    try {
      const result = await deleteFile(filePath);
      results.push({ filePath, success: result });
    } catch (error) {
      results.push({ filePath, success: false, error: error.message });
    }
  }
  
  return results;
};

// ✅ GET FILE URL HELPER WITH CACHE BUSTING
const getFileUrl = (filename, documentType, cacheBust = false) => {
  let folder = 'other-documents';
  
  switch (documentType) {
    case 'profilePicture':
      folder = 'profile-pictures';
      break;
    case 'cnic':
      folder = 'cnic';
      break;
    case 'cv':
      folder = 'cv';
      break;
    case 'degree':
      folder = 'degrees';
      break;
    case 'experienceLetter':
      folder = 'experience-letters';
      break;
    case 'payrollExport':
      folder = 'payroll-exports';
      break;
    case 'excelImport':
      folder = 'excel-imports';
      break;
    case 'report':
      folder = 'reports';
      break;
  }
  
  let url = `/uploads/${folder}/${filename}`;
  
  if (cacheBust) {
    const timestamp = Date.now();
    url += `?v=${timestamp}`;
  }
  
  return url;
};

// ✅ GET SECURE FILE URL (requires authentication)
const getSecureFileUrl = (filename, documentType) => {
  let folder = 'other-documents';
  
  switch (documentType) {
    case 'profilePicture':
      folder = 'profile-pictures';
      break;
    case 'cnic':
      folder = 'cnic';
      break;
    case 'cv':
      folder = 'cv';
      break;
    case 'degree':
      folder = 'degrees';
      break;
    case 'experienceLetter':
      folder = 'experience-letters';
      break;
  }
  
  return `/api/uploads/${folder}/${filename}`;
};

// ✅ VALIDATE FILE EXISTS
const validateFileExists = (filePath) => {
  return new Promise((resolve, reject) => {
    if (!filePath) {
      return resolve(false);
    }
    
    const fullPath = path.isAbsolute(filePath) ? filePath : path.join(__dirname, '..', filePath);
    
    // Security check
    const normalizedPath = path.normalize(fullPath);
    if (!normalizedPath.startsWith(uploadDir)) {
      return reject(new Error('Invalid file path'));
    }
    
    fs.access(fullPath, fs.constants.F_OK, (err) => {
      if (err) {
        resolve(false);
      } else {
        resolve(true);
      }
    });
  });
};

// ✅ GET FILE INFORMATION
const getFileInfo = (filePath) => {
  return new Promise((resolve, reject) => {
    if (!filePath) {
      return reject(new Error('File path is required'));
    }
    
    const fullPath = path.isAbsolute(filePath) ? filePath : path.join(__dirname, '..', filePath);
    
    // Security check
    const normalizedPath = path.normalize(fullPath);
    if (!normalizedPath.startsWith(uploadDir)) {
      return reject(new Error('Invalid file path'));
    }
    
    fs.stat(fullPath, (err, stats) => {
      if (err) {
        reject(err);
      } else {
        resolve({
          exists: true,
          size: stats.size,
          created: stats.birthtime,
          modified: stats.mtime,
          accessed: stats.atime,
          isFile: stats.isFile(),
          isDirectory: stats.isDirectory()
        });
      }
    });
  });
};

// ✅ ENHANCED STORAGE USAGE CHECK
const checkStorageUsage = () => {
  const getFolderSize = (folder) => {
    let size = 0;
    let fileCount = 0;
    let folderCount = 0;
    
    const getSize = (dir) => {
      try {
        const items = fs.readdirSync(dir, { withFileTypes: true });
        
        for (const item of items) {
          const fullPath = path.join(dir, item.name);
          
          if (item.isDirectory()) {
            folderCount++;
            getSize(fullPath);
          } else {
            fileCount++;
            const stats = fs.statSync(fullPath);
            size += stats.size;
          }
        }
      } catch (err) {
        console.error('Error calculating folder size:', err.message);
      }
    };
    
    getSize(folder);
    return { size, fileCount, folderCount };
  };
  
  const total = getFolderSize(uploadDir);
  const maxStorage = 500 * 1024 * 1024; // 500MB max storage
  
  return {
    used: total.size,
    max: maxStorage,
    percentage: (total.size / maxStorage) * 100,
    fileCount: total.fileCount,
    folderCount: total.folderCount,
    needsCleanup: (total.size / maxStorage) > 0.85, // Cleanup if >85% used
    humanReadable: {
      used: formatBytes(total.size),
      max: formatBytes(maxStorage),
      free: formatBytes(maxStorage - total.size)
    }
  };
};

// ✅ FORMAT BYTES TO HUMAN READABLE
const formatBytes = (bytes, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

// ✅ ENHANCED CLEANUP OLD FILES
const cleanupOldFiles = (daysOld = 30, folder = null) => {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);
  
  let deletedCount = 0;
  let errorCount = 0;
  let totalSizeFreed = 0;
  
  const deleteOldFiles = (dir) => {
    try {
      const items = fs.readdirSync(dir, { withFileTypes: true });
      
      for (const item of items) {
        const fullPath = path.join(dir, item.name);
        
        if (item.isDirectory()) {
          // Skip temp folder for now (it has special cleanup rules)
          if (item.name === 'temp') {
            cleanupTempFolder();
            continue;
          }
          deleteOldFiles(fullPath);
        } else {
          const stats = fs.statSync(fullPath);
          if (stats.mtime < cutoffDate) {
            try {
              fs.unlinkSync(fullPath);
              deletedCount++;
              totalSizeFreed += stats.size;
              console.log(`🗑️ Deleted old file: ${path.relative(uploadDir, fullPath)} (${formatBytes(stats.size)})`);
            } catch (err) {
              errorCount++;
              console.error(`❌ Error deleting file ${fullPath}:`, err.message);
            }
          }
        }
      }
    } catch (err) {
      console.error('Cleanup error in directory:', dir, err.message);
      errorCount++;
    }
  };
  
  const startDir = folder ? path.join(uploadDir, folder) : uploadDir;
  
  try {
    deleteOldFiles(startDir);
    return { 
      success: true, 
      message: 'Cleanup completed',
      stats: {
        deletedCount,
        errorCount,
        totalSizeFreed: formatBytes(totalSizeFreed),
        dateCutoff: cutoffDate.toISOString().split('T')[0]
      }
    };
  } catch (err) {
    console.error('Cleanup error:', err);
    return { 
      success: false, 
      error: err.message,
      stats: { deletedCount, errorCount, totalSizeFreed: formatBytes(totalSizeFreed) }
    };
  }
};

// ✅ CLEANUP TEMP FOLDER (files older than 24 hours)
const cleanupTempFolder = () => {
  const tempDir = path.join(uploadDir, 'temp');
  if (!fs.existsSync(tempDir)) return;
  
  const cutoffDate = new Date();
  cutoffDate.setHours(cutoffDate.getHours() - 24); // 24 hours old
  
  let deletedCount = 0;
  
  try {
    const items = fs.readdirSync(tempDir, { withFileTypes: true });
    
    for (const item of items) {
      const fullPath = path.join(tempDir, item.name);
      
      if (!item.isDirectory()) {
        const stats = fs.statSync(fullPath);
        if (stats.mtime < cutoffDate) {
          try {
            fs.unlinkSync(fullPath);
            deletedCount++;
            console.log(`🗑️ Deleted temp file: ${item.name}`);
          } catch (err) {
            console.error(`❌ Error deleting temp file ${item.name}:`, err.message);
          }
        }
      }
    }
  } catch (err) {
    console.error('Temp folder cleanup error:', err.message);
  }
  
  return deletedCount;
};

// ✅ MIDDLEWARE TO CHECK STORAGE BEFORE UPLOAD
const checkStorageBeforeUpload = (req, res, next) => {
  const storageInfo = checkStorageUsage();
  
  if (storageInfo.percentage > 95) {
    return res.status(507).json({
      success: false,
      error: 'Storage limit exceeded. Please contact administrator.',
      storageInfo: storageInfo.humanReadable
    });
  }
  
  if (storageInfo.needsCleanup) {
    console.warn(`⚠️ Storage is ${storageInfo.percentage.toFixed(2)}% full. Performing cleanup...`);
    
    // Perform cleanup in background
    setImmediate(() => {
      cleanupOldFiles(7); // Cleanup files older than 7 days
    });
  }
  
  next();
};

// ✅ GET UPLOAD CONFIGURATION (for frontend)
const getUploadConfig = () => {
  return {
    allowedTypes: Object.keys(ALLOWED_FILE_TYPES),
    maxFileSize: MAX_FILE_SIZE,
    maxImageSize: MAX_IMAGE_SIZE,
    maxFiles: MAX_FILES,
    uploadUrl: '/api/uploads',
    chunkSize: 1024 * 1024, // 1MB chunks for large files
    retryAttempts: 3,
    concurrentUploads: 3
  };
};

// ✅ EXPORT ALL MIDDLEWARES AND HELPERS
module.exports = {
  // Upload middlewares
  upload,
  uploadProfilePicture: handleUpload(uploadProfilePicture),
  uploadCV: handleUpload(uploadCV),
  uploadCNICFront: handleUpload(uploadCNICFront),
  uploadCNICBack: handleUpload(uploadCNICBack),
  uploadDegree: handleUpload(uploadDegree),
  uploadExperienceLetter: handleUpload(uploadExperienceLetter),
  uploadOtherDocument: handleUpload(uploadOtherDocument),
  uploadExcelFile: handleUpload(uploadExcelFile),
  uploadReport: handleUpload(uploadReport),
  uploadMultiple: handleUpload(uploadMultiple),
  uploadMixed: handleUpload(uploadMixed),
  uploadDocuments: (fieldName, maxCount) => handleUpload(upload.array(fieldName, maxCount)),
  
  // Helper functions
  deleteFile,
  deleteFiles,
  getFileUrl,
  getSecureFileUrl,
  validateFileExists,
  getFileInfo,
  checkStorageUsage,
  cleanupOldFiles,
  cleanupTempFolder,
  checkStorageBeforeUpload,
  getUploadConfig,
  formatBytes,
  
  // Configuration
  ALLOWED_FILE_TYPES,
  MAX_FILE_SIZE,
  MAX_IMAGE_SIZE,
  MAX_FILES,
  uploadDir,
  
  // Constants for frontend
  constants: {
    FILE_TYPES: ALLOWED_FILE_TYPES,
    MAX_SIZE: MAX_FILE_SIZE,
    MAX_IMAGE: MAX_IMAGE_SIZE,
    DANGEROUS_EXTENSIONS
  }
};