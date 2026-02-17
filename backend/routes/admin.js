// backend/routes/admin.js - UPDATED VERSION
const express = require('express');
const router = express.Router();
const { verifyToken, verifyAdmin } = require('../middleware/authMiddleware');
const User = require('../models/User');
const bcrypt = require('bcryptjs');

// Get admin profile
router.get('/profile', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const admin = await User.findById(req.user.userId)
      .select('-password -passwordHistory -tokenVersion')
      .lean();
    
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }
    
    res.json({
      success: true,
      data: admin,
      isAdmin: true,
      hasUnlimitedToken: admin.hasUnlimitedToken || false
    });
  } catch (error) {
    console.error('Admin profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// Update admin profile
router.put('/profile', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { name, email, phone, department } = req.body;
    
    const admin = await User.findByIdAndUpdate(
      req.user.userId,
      { 
        $set: { 
          name: name?.trim(),
          email: email?.toLowerCase().trim(),
          phone: phone?.trim(),
          department: department?.trim()
        } 
      },
      { new: true }
    ).select('-password -passwordHistory -tokenVersion');
    
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: admin
    });
  } catch (error) {
    console.error('Update admin profile error:', error);
    
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to update profile'
    });
  }
});

// Change password
router.put('/change-password', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required'
      });
    }
    
    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters'
      });
    }
    
    const admin = await User.findById(req.user.userId).select('+password');
    
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }
    
    // Verify current password
    const isMatch = await admin.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }
    
    // Update password (model ke pre-save middleware hash karega)
    admin.password = newPassword;
    admin.passwordChanged = true;
    admin.lastPasswordChange = new Date();
    
    // Increment token version to invalidate existing tokens
    await admin.incrementTokenVersion();
    
    await admin.save();
    
    // Generate new token
    const newToken = admin.generateToken();
    
    res.json({
      success: true,
      message: 'Password changed successfully',
      token: newToken,
      data: {
        id: admin._id,
        email: admin.email,
        name: admin.name
      }
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to change password'
    });
  }
});

// Toggle 2FA
router.post('/toggle-2fa', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const admin = await User.findById(req.user.userId);
    
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }
    
    admin.twoFactorEnabled = !admin.twoFactorEnabled;
    await admin.save();
    
    res.json({
      success: true,
      twoFactorEnabled: admin.twoFactorEnabled,
      message: admin.twoFactorEnabled 
        ? 'Two-factor authentication enabled' 
        : 'Two-factor authentication disabled'
    });
  } catch (error) {
    console.error('Toggle 2FA error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update 2FA settings'
    });
  }
});

// Get system statistics
router.get('/system-stats', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalAdmins = await User.countDocuments({ 
      role: { $in: ['admin', 'super_admin'] } 
    });
    const totalEmployees = await User.countDocuments({ role: 'employee' });
    const totalActiveUsers = await User.countDocuments({ isActive: true });
    
    res.json({
      success: true,
      data: {
        totalUsers,
        totalAdmins,
        totalEmployees,
        totalActiveUsers,
        adminUsers: totalAdmins,
        employeeUsers: totalEmployees,
        activeUsersPercentage: Math.round((totalActiveUsers / totalUsers) * 100) || 0,
        system: {
          uptime: process.uptime(),
          nodeVersion: process.version,
          memoryUsage: process.memoryUsage(),
          timestamp: new Date().toISOString()
        }
      }
    });
  } catch (error) {
    console.error('System stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch system stats'
    });
  }
});

// Update notification preferences
router.put('/notifications', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { preferences } = req.body;
    
    if (!preferences || typeof preferences !== 'object') {
      return res.status(400).json({
        success: false,
        message: 'Invalid preferences format'
      });
    }
    
    const admin = await User.findByIdAndUpdate(
      req.user.userId,
      { 
        $set: { 
          emailNotificationPreferences: preferences 
        } 
      },
      { new: true }
    ).select('-password');
    
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Notification preferences updated',
      preferences: admin.emailNotificationPreferences
    });
  } catch (error) {
    console.error('Update notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update notifications'
    });
  }
});

// Run system backup
router.post('/backup', verifyToken, verifyAdmin, async (req, res) => {
  try {
    // Simulate backup process
    const backupId = 'backup_' + Date.now();
    
    // In production, you would implement actual backup logic here
    console.log(`💾 Admin ${req.user.email} initiated backup: ${backupId}`);
    
    res.json({
      success: true,
      message: 'Backup initiated successfully',
      backupId: backupId,
      timestamp: new Date().toISOString(),
      status: 'completed',
      downloadUrl: `/api/admin/backup/${backupId}/download`
    });
  } catch (error) {
    console.error('Backup error:', error);
    res.status(500).json({
      success: false,
      message: 'Backup failed'
    });
  }
});

// Download backup
router.get('/backup/:backupId/download', verifyToken, verifyAdmin, (req, res) => {
  try {
    const { backupId } = req.params;
    
    res.json({
      success: true,
      message: 'Backup download endpoint',
      backupId,
      note: 'In production, this would serve the backup file'
    });
  } catch (error) {
    console.error('Download backup error:', error);
    res.status(500).json({
      success: false,
      message: 'Download failed'
    });
  }
});

// Get admin token info (special for admin)
router.get('/token-info', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const admin = await User.findById(req.user.userId);
    
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }
    
    // Token expiry info
    const tokenExpiryInfo = {
      adminTokenExpiry: admin.adminTokenExpiry,
      unlimitedToken: admin.unlimitedToken,
      hasUnlimitedToken: admin.hasUnlimitedToken,
      tokenExpiryDuration: admin.tokenExpiryDuration,
      tokenVersion: admin.tokenVersion,
      lastTokenRefresh: admin.lastTokenRefresh,
      willNeverExpire: admin.adminTokenExpiry === 'never',
      isAdmin: admin.role === 'admin' || admin.role === 'super_admin'
    };
    
    res.json({
      success: true,
      message: 'Admin token information',
      data: tokenExpiryInfo,
      user: {
        id: admin._id,
        email: admin.email,
        role: admin.role,
        name: admin.name
      }
    });
  } catch (error) {
    console.error('Token info error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch token info'
    });
  }
});

// Get all users (admin only)
router.get('/users', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const users = await User.find({})
      .select('-password -passwordHistory -tokenVersion')
      .sort({ createdAt: -1 })
      .lean();
    
    res.json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users'
    });
  }
});

// Test admin route
router.get('/test', verifyToken, verifyAdmin, (req, res) => {
  res.json({
    success: true,
    message: '✅ Admin routes are working!',
    user: req.user,
    timestamp: new Date().toISOString()
  });
});

module.exports = router;