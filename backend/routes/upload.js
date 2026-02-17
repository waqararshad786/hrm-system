// routes/upload.js - Simplified and working version
const express = require('express');
const router = express.Router();
const uploadMiddleware = require('../middleware/uploadMiddleware');
const { protect, authorize } = require('../middleware/authMiddleware');

console.log('✅✅✅ UPLOAD ROUTES LOADED ✅✅✅');

// ==================== HELPER FUNCTIONS ====================

// Process file information
function processFileInfo(file) {
  return {
    id: file.filename,
    filename: file.filename,
    originalname: file.originalname,
    size: file.size,
    mimetype: file.mimetype,
    url: file.url,
    secureUrl: file.secureUrl,
    path: file.path,
    uploadedAt: new Date()
  };
}

// ==================== PUBLIC ROUTES ====================

// ✅ GET upload configuration
router.get('/config', (req, res) => {
  try {
    res.json({
      success: true,
      config: uploadMiddleware.getUploadConfig ? uploadMiddleware.getUploadConfig() : {},
      allowedTypes: Object.keys(uploadMiddleware.ALLOWED_FILE_TYPES || {}),
      maxFileSize: uploadMiddleware.MAX_FILE_SIZE || 10 * 1024 * 1024,
      maxFiles: uploadMiddleware.MAX_FILES || 10
    });
  } catch (error) {
    console.error('❌ Get upload config error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get upload configuration'
    });
  }
});

// ✅ GET file
router.get('/:folder/:filename', (req, res) => {
  try {
    const { folder, filename } = req.params;
    const path = require('path');
    const fs = require('fs');
    
    // Validate folder and filename
    const validFolders = ['profile-pictures', 'cnic', 'cv', 'degrees', 'experience-letters', 'other-documents'];
    
    if (!validFolders.includes(folder)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied to this folder'
      });
    }
    
    // Prevent directory traversal
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return res.status(400).json({
        success: false,
        error: 'Invalid filename'
      });
    }
    
    const filePath = path.join(__dirname, '../uploads', folder, filename);
    
    // Check if file exists
    fs.access(filePath, fs.constants.F_OK, (err) => {
      if (err) {
        return res.status(404).json({
          success: false,
          error: 'File not found'
        });
      }
      
      // Send file
      res.sendFile(filePath);
    });
  } catch (error) {
    console.error('❌ Get file error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve file'
    });
  }
});

// ==================== AUTHENTICATED ROUTES ====================
router.use(protect);

// ✅ POST single file upload
router.post('/single', 
  (req, res, next) => {
    // Check storage before upload
    if (uploadMiddleware.checkStorageBeforeUpload) {
      uploadMiddleware.checkStorageBeforeUpload(req, res, next);
    } else {
      next();
    }
  },
  (req, res, next) => {
    uploadMiddleware.uploadMultiple(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          success: false,
          error: err.message || 'Upload failed'
        });
      }
      next();
    });
  },
  (req, res) => {
    try {
      if (!req.file && !req.files) {
        return res.status(400).json({
          success: false,
          error: 'No file uploaded'
        });
      }
      
      const files = req.files || [req.file];
      
      res.status(200).json({
        success: true,
        message: 'File uploaded successfully',
        count: files.length,
        files: files.map(file => processFileInfo(file))
      });
    } catch (error) {
      console.error('❌ Upload single file error:', error);
      res.status(500).json({
        success: false,
        error: 'File upload failed'
      });
    }
  }
);

// ✅ POST multiple files upload
router.post('/multiple', 
  (req, res, next) => {
    uploadMiddleware.uploadMultiple(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          success: false,
          error: err.message || 'Upload failed'
        });
      }
      next();
    });
  },
  (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'No files uploaded'
        });
      }
      
      res.status(200).json({
        success: true,
        message: `${req.files.length} files uploaded successfully`,
        count: req.files.length,
        files: req.files.map(file => processFileInfo(file))
      });
    } catch (error) {
      console.error('❌ Upload multiple files error:', error);
      res.status(500).json({
        success: false,
        error: 'Files upload failed'
      });
    }
  }
);

// ✅ POST profile picture upload
router.post('/profile-picture', 
  (req, res, next) => {
    uploadMiddleware.uploadProfilePicture(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          success: false,
          error: err.message || 'Profile picture upload failed'
        });
      }
      next();
    });
  },
  (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: 'No file uploaded'
        });
      }
      
      // Validate it's an image
      if (!req.file.mimetype.startsWith('image/')) {
        return res.status(400).json({
          success: false,
          error: 'Only image files are allowed for profile pictures'
        });
      }
      
      res.status(200).json({
        success: true,
        message: 'Profile picture uploaded successfully',
        file: processFileInfo(req.file)
      });
    } catch (error) {
      console.error('❌ Upload profile picture error:', error);
      res.status(500).json({
        success: false,
        error: 'Profile picture upload failed'
      });
    }
  }
);

// ✅ POST employee documents upload
router.post('/employee-documents', 
  authorize('admin', 'hr'),
  (req, res, next) => {
    if (uploadMiddleware.uploadMixed) {
      uploadMiddleware.uploadMixed(req, res, (err) => {
        if (err) {
          return res.status(400).json({
            success: false,
            error: err.message || 'Document upload failed'
          });
        }
        next();
      });
    } else {
      // Fallback to multiple upload
      uploadMiddleware.uploadMultiple(req, res, (err) => {
        if (err) {
          return res.status(400).json({
            success: false,
            error: err.message || 'Document upload failed'
          });
        }
        next();
      });
    }
  },
  (req, res) => {
    try {
      const files = req.files || {};
      const uploadedFiles = {};
      
      // Process uploaded files
      if (files.profilePicture && files.profilePicture[0]) {
        uploadedFiles.profilePicture = processFileInfo(files.profilePicture[0]);
      }
      
      if (files.cv && files.cv[0]) {
        uploadedFiles.cv = processFileInfo(files.cv[0]);
      }
      
      if (files.cnicFront && files.cnicFront[0]) {
        uploadedFiles.cnicFront = processFileInfo(files.cnicFront[0]);
      }
      
      if (files.cnicBack && files.cnicBack[0]) {
        uploadedFiles.cnicBack = processFileInfo(files.cnicBack[0]);
      }
      
      if (files.degree && files.degree.length > 0) {
        uploadedFiles.degree = files.degree.map(processFileInfo);
      }
      
      if (files.experienceLetter && files.experienceLetter.length > 0) {
        uploadedFiles.experienceLetter = files.experienceLetter.map(processFileInfo);
      }
      
      // Check if any files were uploaded
      if (Object.keys(uploadedFiles).length === 0) {
        return res.status(400).json({
          success: false,
          error: 'No files uploaded'
        });
      }
      
      res.status(200).json({
        success: true,
        message: 'Employee documents uploaded successfully',
        documents: uploadedFiles,
        count: Object.keys(uploadedFiles).reduce((acc, key) => {
          return acc + (Array.isArray(uploadedFiles[key]) ? uploadedFiles[key].length : 1);
        }, 0)
      });
    } catch (error) {
      console.error('❌ Upload employee documents error:', error);
      res.status(500).json({
        success: false,
        error: 'Employee documents upload failed'
      });
    }
  }
);

// ✅ POST Excel file upload
router.post('/excel', 
  authorize('admin', 'hr'),
  (req, res, next) => {
    // Use uploadMultiple as fallback if uploadExcelFile doesn't exist
    const uploadFunction = uploadMiddleware.uploadExcelFile || uploadMiddleware.uploadMultiple;
    
    uploadFunction(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          success: false,
          error: err.message || 'Excel upload failed'
        });
      }
      next();
    });
  },
  (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: 'No file uploaded'
        });
      }
      
      // Validate it's an Excel file
      const excelMimeTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
        'application/vnd.ms-excel.sheet.macroEnabled.12'
      ];
      
      if (!excelMimeTypes.includes(req.file.mimetype)) {
        return res.status(400).json({
          success: false,
          error: 'Only Excel files (.xlsx, .xls) are allowed'
        });
      }
      
      res.status(200).json({
        success: true,
        message: 'Excel file uploaded successfully',
        file: processFileInfo(req.file)
      });
    } catch (error) {
      console.error('❌ Upload Excel file error:', error);
      res.status(500).json({
        success: false,
        error: 'Excel file upload failed'
      });
    }
  }
);

// ✅ POST document by type
router.post('/:documentType', 
  (req, res, next) => {
    const { documentType } = req.params;
    const allowedTypes = ['cv', 'degree', 'experience', 'cnic', 'other'];
    
    if (!allowedTypes.includes(documentType)) {
      return res.status(400).json({
        success: false,
        error: `Invalid document type. Allowed: ${allowedTypes.join(', ')}`
      });
    }
    
    // Continue with upload
    next();
  },
  (req, res, next) => {
    uploadMiddleware.uploadMultiple(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          success: false,
          error: err.message || 'Document upload failed'
        });
      }
      next();
    });
  },
  (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'No files uploaded'
        });
      }
      
      res.status(200).json({
        success: true,
        message: `${req.files.length} document(s) uploaded successfully`,
        documentType: req.params.documentType,
        files: req.files.map(file => processFileInfo(file))
      });
    } catch (error) {
      console.error('❌ Upload document error:', error);
      res.status(500).json({
        success: false,
        error: 'Document upload failed'
      });
    }
  }
);

// ==================== FILE MANAGEMENT ROUTES ====================

// ✅ DELETE file
router.delete('/:folder/:filename', authorize('admin', 'hr'), async (req, res) => {
  try {
    const { folder, filename } = req.params;
    const path = require('path');
    
    // Security validation
    const validFolders = ['profile-pictures', 'cnic', 'cv', 'degrees', 'experience-letters', 'other-documents'];
    if (!validFolders.includes(folder)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied to this folder'
      });
    }
    
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return res.status(400).json({
        success: false,
        error: 'Invalid filename'
      });
    }
    
    const filePath = path.join(__dirname, '../uploads', folder, filename);
    const fs = require('fs').promises;
    
    try {
      await fs.unlink(filePath);
      res.status(200).json({
        success: true,
        message: 'File deleted successfully'
      });
    } catch (error) {
      if (error.code === 'ENOENT') {
        res.status(404).json({
          success: false,
          error: 'File not found'
        });
      } else {
        throw error;
      }
    }
  } catch (error) {
    console.error('❌ Delete file error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete file'
    });
  }
});

// ==================== ERROR HANDLING ====================

// 404 for undefined routes
router.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Upload route not found'
  });
});

module.exports = router;