const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

// ✅ CREATE EMAIL TRANSPORTER
const createTransporter = () => {
  try {
    // If email is disabled in development, return null
    if (process.env.NODE_ENV === 'development' && process.env.EMAIL_DISABLED === 'true') {
      console.log('📧 Email sending is disabled in development mode');
      return null;
    }

    // Check if email credentials are configured
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.warn('⚠️ Email credentials not configured. Please set EMAIL_USER and EMAIL_PASS in .env file');
      console.log('📧 Email sending will be simulated');
      return null;
    }

    return nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: process.env.EMAIL_PORT || 587,
      secure: process.env.EMAIL_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      },
      tls: {
        rejectUnauthorized: false
      }
    });
  } catch (error) {
    console.error('❌ Email transporter creation failed:', error.message);
    return null;
  }
};

// ✅ VERIFY EMAIL CONNECTION
const verifyConnection = async () => {
  try {
    const transporter = createTransporter();
    
    if (!transporter) {
      console.log('📧 Using simulated email service');
      return { success: true, mode: 'simulated' };
    }
    
    await transporter.verify();
    console.log('✅ Email server connection verified');
    return { success: true, mode: 'live' };
  } catch (error) {
    console.error('❌ Email connection verification failed:', error.message);
    return { success: false, error: error.message };
  }
};

// ✅ EMAIL TEMPLATES
const templates = {
  // 1. WELCOME EMAIL (Employee Account Creation)
  welcome: (data) => `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Welcome to ${data.companyName || 'HRM System'}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; background: #f5f5f5; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color: white; padding: 40px 30px; text-align: center; }
        .logo { font-size: 28px; font-weight: bold; margin-bottom: 10px; }
        .subtitle { font-size: 16px; opacity: 0.9; margin-top: 5px; }
        .content { padding: 40px 30px; }
        .welcome-text { font-size: 18px; margin-bottom: 30px; }
        .credentials-box { background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%); border: 2px solid #bae6fd; border-radius: 12px; padding: 25px; margin: 25px 0; }
        .info-item { margin-bottom: 15px; }
        .label { font-weight: 600; color: #0369a1; margin-bottom: 5px; }
        .value { font-size: 16px; color: #0c4a6e; }
        .password-box { background: #fef3c7; border: 1px solid #fbbf24; border-radius: 8px; padding: 15px; margin: 15px 0; }
        .password { font-family: 'Courier New', monospace; font-size: 18px; font-weight: bold; letter-spacing: 1px; color: #92400e; }
        .button { display: inline-block; background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; margin: 20px 0; }
        .warning-box { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 20px; margin: 25px 0; border-radius: 0 8px 8px 0; }
        .footer { background: #f8fafc; padding: 30px; text-align: center; color: #64748b; font-size: 14px; border-top: 1px solid #e2e8f0; }
        .contact-info { margin-top: 20px; font-size: 14px; }
        .security-note { background: #fee2e2; border: 1px solid #fca5a5; border-radius: 8px; padding: 15px; margin: 20px 0; color: #7f1d1d; font-size: 14px; }
        @media (max-width: 600px) {
          .content { padding: 20px; }
          .header { padding: 30px 20px; }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo">${data.companyName || 'HRM System'}</div>
          <div class="subtitle">Human Resource Management System</div>
        </div>
        
        <div class="content">
          <h2 class="welcome-text">Welcome aboard, ${data.name}!</h2>
          
          <p>We're excited to have you join our team. Your employee account has been successfully created in our HRM system.</p>
          
          <div class="credentials-box">
            <h3 style="color: #0369a1; margin-bottom: 20px;">Your Account Credentials</h3>
            
            <div class="info-item">
              <div class="label">Employee ID</div>
              <div class="value" style="font-size: 20px; font-weight: bold; color: #0c4a6e;">${data.employeeId}</div>
            </div>
            
            <div class="info-item">
              <div class="label">Full Name</div>
              <div class="value">${data.name}</div>
            </div>
            
            <div class="info-item">
              <div class="label">Email Address</div>
              <div class="value">${data.email}</div>
            </div>
            
            <div class="info-item">
              <div class="label">Department & Position</div>
              <div class="value">${data.department} • ${data.position}</div>
            </div>
            
            <div class="info-item">
              <div class="label">Joining Date</div>
              <div class="value">${new Date(data.joiningDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
            </div>
            
            <div class="password-box">
              <div class="label">Temporary Password</div>
              <div class="password">${data.password}</div>
              <small style="color: #92400e; display: block; margin-top: 8px;">This password expires in 24 hours</small>
            </div>
          </div>
          
          <a href="${data.loginUrl || (process.env.FRONTEND_URL || 'http://localhost:3000')}" class="button">
            Login to Your Account
          </a>
          
          <div class="warning-box">
            <h4 style="color: #92400e; margin-bottom: 10px;">🔐 Important Security Instructions</h4>
            <ul style="padding-left: 20px; color: #92400e;">
              <li>Change your password immediately after first login</li>
              <li>Never share your password with anyone</li>
              <li>Use a strong, unique password</li>
              <li>Enable two-factor authentication if available</li>
              <li>Log out after each session, especially on shared devices</li>
            </ul>
          </div>
          
          <div class="security-note">
            <strong>⚠️ Security Alert:</strong> This email contains sensitive information. If you received this email in error, please delete it immediately and contact the HR department.
          </div>
          
          <div style="margin-top: 30px;">
            <h4>Need Help?</h4>
            <p>If you encounter any issues logging in or have questions about your account, please contact:</p>
            <div class="contact-info">
              <strong>HR Department:</strong> ${process.env.HR_EMAIL || 'hr@company.com'}<br>
              <strong>IT Support:</strong> ${process.env.IT_SUPPORT_EMAIL || 'it-support@company.com'}<br>
              <strong>Phone:</strong> ${process.env.HR_PHONE || '+92-XXX-XXXXXXX'}
            </div>
          </div>
          
          <p style="margin-top: 30px; color: #475569;">
            Best regards,<br>
            <strong>HR Department</strong><br>
            ${data.companyName || 'HRM System'}
          </p>
        </div>
        
        <div class="footer">
          <p>This is an automated email. Please do not reply to this message.</p>
          <p style="margin-top: 10px; font-size: 12px; color: #94a3b8;">
            © ${new Date().getFullYear()} ${data.companyName || 'HRM System'}. All rights reserved.
          </p>
        </div>
      </div>
    </body>
    </html>
  `,

  // 2. PASSWORD RESET EMAIL
  passwordReset: (data) => `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; background: #f5f5f5; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: #dc2626; color: white; padding: 30px; text-align: center; }
        .content { padding: 40px; }
        .reset-box { background: #fef2f2; border: 2px solid #fecaca; border-radius: 10px; padding: 25px; margin: 25px 0; }
        .button { display: inline-block; background: #dc2626; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold; }
        .warning { color: #dc2626; font-weight: bold; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Password Reset Request</h1>
        </div>
        <div class="content">
          <h2>Hello ${data.name},</h2>
          <p>We received a request to reset your password for your employee account.</p>
          
          <div class="reset-box">
            <p><strong>To reset your password, click the button below:</strong></p>
            <a href="${data.resetUrl}" class="button">Reset Password</a>
            <p style="margin-top: 15px; color: #666;">This link will expire in 1 hour.</p>
          </div>
          
          <p class="warning">If you didn't request this password reset, please ignore this email or contact support immediately.</p>
          
          <p>Best regards,<br>HRM System Security Team</p>
        </div>
      </div>
    </body>
    </html>
  `,

  // 3. ACCOUNT DEACTIVATION EMAIL
  accountDeactivated: (data) => `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; background: #f5f5f5; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: #f97316; color: white; padding: 30px; text-align: center; }
        .content { padding: 40px; }
        .notice-box { background: #fffbeb; border: 2px solid #fbbf24; border-radius: 10px; padding: 25px; margin: 25px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Account Status Update</h1>
        </div>
        <div class="content">
          <h2>Dear ${data.name},</h2>
          
          <div class="notice-box">
            <h3>Your employee account has been deactivated.</h3>
            <p><strong>Effective Date:</strong> ${new Date(data.deactivationDate).toLocaleDateString()}</p>
            <p><strong>Reason:</strong> ${data.reason || 'Not specified'}</p>
          </div>
          
          <p>If you believe this is an error or have any questions, please contact the HR department.</p>
          
          <p>Best regards,<br>HR Department</p>
        </div>
      </div>
    </body>
    </html>
  `,

  // 4. SALARY SLIP EMAIL
  salarySlip: (data) => `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; background: #f5f5f5; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: #10b981; color: white; padding: 30px; text-align: center; }
        .content { padding: 40px; }
        .salary-box { background: #d1fae5; border: 2px solid #10b981; border-radius: 10px; padding: 25px; margin: 25px 0; }
        .amount { font-size: 32px; font-weight: bold; color: #065f46; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Salary Slip - ${data.monthYear}</h1>
        </div>
        <div class="content">
          <h2>Dear ${data.name},</h2>
          <p>Your salary for ${data.monthYear} has been processed.</p>
          
          <div class="salary-box">
            <p><strong>Net Salary:</strong></p>
            <div class="amount">${data.currency} ${data.netSalary.toLocaleString()}</div>
            <p style="margin-top: 15px;">
              <strong>Payment Date:</strong> ${new Date(data.paymentDate).toLocaleDateString()}<br>
              <strong>Transaction ID:</strong> ${data.transactionId}
            </p>
          </div>
          
          <p>The salary has been credited to your registered bank account. Please check your bank statement for confirmation.</p>
          
          <p>For detailed salary slip, please login to your employee portal.</p>
          
          <p>Best regards,<br>Finance Department</p>
        </div>
      </div>
    </body>
    </html>
  `,

  // 5. CNIC EXPIRY REMINDER
  cnicExpiryReminder: (data) => `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; background: #f5f5f5; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: #f59e0b; color: white; padding: 30px; text-align: center; }
        .content { padding: 40px; }
        .warning-box { background: #fef3c7; border: 2px solid #f59e0b; border-radius: 10px; padding: 25px; margin: 25px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Important: CNIC Expiry Reminder</h1>
        </div>
        <div class="content">
          <h2>Dear ${data.name},</h2>
          
          <div class="warning-box">
            <h3>⚠️ Your CNIC is about to expire!</h3>
            <p><strong>CNIC Number:</strong> ${data.cnicNumber}</p>
            <p><strong>Expiry Date:</strong> ${new Date(data.expiryDate).toLocaleDateString()}</p>
            <p><strong>Days Remaining:</strong> ${data.daysRemaining} days</p>
          </div>
          
          <p>Please renew your CNIC before the expiry date and submit the updated copy to the HR department.</p>
          <p><strong>Required Documents:</strong></p>
          <ul>
            <li>Renewed CNIC copy (front & back)</li>
            <li>Renewal receipt (if applicable)</li>
          </ul>
          
          <p>Failure to submit updated documents may result in account suspension.</p>
          
          <p>Best regards,<br>HR Department</p>
        </div>
      </div>
    </body>
    </html>
  `,

  // 6. LEAVE APPROVAL/NOTIFICATION
  leaveNotification: (data) => `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; background: #f5f5f5; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: #3b82f6; color: white; padding: 30px; text-align: center; }
        .content { padding: 40px; }
        .leave-box { background: #dbeafe; border: 2px solid #3b82f6; border-radius: 10px; padding: 25px; margin: 25px 0; }
        .status { padding: 5px 15px; border-radius: 20px; font-weight: bold; }
        .approved { background: #10b981; color: white; }
        .rejected { background: #ef4444; color: white; }
        .pending { background: #f59e0b; color: white; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Leave Application Update</h1>
        </div>
        <div class="content">
          <h2>Dear ${data.name},</h2>
          
          <div class="leave-box">
            <h3>Your leave application has been <span class="status ${data.status}">${data.status}</span></h3>
            <p><strong>Leave Type:</strong> ${data.leaveType}</p>
            <p><strong>Duration:</strong> ${data.fromDate} to ${data.toDate}</p>
            <p><strong>Total Days:</strong> ${data.totalDays} days</p>
            ${data.reason ? `<p><strong>Reason:</strong> ${data.reason}</p>` : ''}
            ${data.approverRemarks ? `<p><strong>Remarks:</strong> ${data.approverRemarks}</p>` : ''}
          </div>
          
          <p>${data.status === 'approved' ? 'Your leave has been approved. Please ensure all pending work is completed before proceeding on leave.' : 
            data.status === 'rejected' ? 'Your leave request has been rejected. Please contact your manager for more details.' : 
            'Your leave request is under review. You will be notified once a decision is made.'}</p>
          
          <p>Best regards,<br>HR Department</p>
        </div>
      </div>
    </body>
    </html>
  `
};

// ✅ SEND EMAIL FUNCTION
const sendEmail = async ({ to, subject, template, data, attachments = [] }) => {
  try {
    const transporter = createTransporter();
    
    // If no transporter (simulated mode), just log and return success
    if (!transporter) {
      console.log('📧 [SIMULATED] Email would be sent:');
      console.log('To:', to);
      console.log('Subject:', subject);
      console.log('Template:', template);
      console.log('Data:', JSON.stringify(data, null, 2));
      
      // Save email to file for debugging
      if (process.env.NODE_ENV === 'development') {
        const emailLog = {
          timestamp: new Date().toISOString(),
          to,
          subject,
          template,
          data,
          attachments: attachments.length
        };
        
        const logDir = path.join(__dirname, '../logs');
        if (!fs.existsSync(logDir)) {
          fs.mkdirSync(logDir, { recursive: true });
        }
        
        const logFile = path.join(logDir, 'emails.log');
        fs.appendFileSync(logFile, JSON.stringify(emailLog) + '\n');
      }
      
      return { 
        success: true, 
        messageId: 'simulated-' + Date.now(),
        mode: 'simulated' 
      };
    }
    
    // Generate HTML from template
    const html = templates[template](data);
    
    if (!html) {
      throw new Error(`Template '${template}' not found`);
    }
    
    const mailOptions = {
      from: `"${data.companyName || 'HRM System'}" <${process.env.EMAIL_USER}>`,
      to: Array.isArray(to) ? to.join(', ') : to,
      subject,
      html,
      attachments
    };
    
    const info = await transporter.sendMail(mailOptions);
    
    console.log(`✅ Email sent successfully to ${to}`);
    console.log(`📧 Message ID: ${info.messageId}`);
    
    return { 
      success: true, 
      messageId: info.messageId,
      mode: 'live' 
    };
    
  } catch (error) {
    console.error('❌ Send email error:', error.message);
    
    // Detailed error logging
    if (error.code === 'EAUTH') {
      console.error('🔐 Authentication error. Check email credentials in .env file');
    } else if (error.code === 'EENVELOPE') {
      console.error('📧 Envelope error. Check recipient email addresses');
    } else if (error.code === 'ECONNECTION') {
      console.error('🌐 Connection error. Check network and email server settings');
    }
    
    return { 
      success: false, 
      error: error.message,
      code: error.code 
    };
  }
};

// ✅ SPECIFIC EMAIL FUNCTIONS

// Send welcome email to new employee
const sendWelcomeEmail = async (employeeData) => {
  const {
    email,
    name,
    employeeId,
    password,
    department,
    position,
    joiningDate,
    companyName = process.env.COMPANY_NAME || 'HRM System'
  } = employeeData;
  
  return await sendEmail({
    to: email,
    subject: `Welcome to ${companyName} - Your Employee Account is Ready`,
    template: 'welcome',
    data: {
      name,
      employeeId,
      email,
      password,
      department,
      position,
      joiningDate,
      companyName,
      loginUrl: process.env.FRONTEND_URL || 'http://localhost:3000/login'
    }
  });
};

// Send password reset email
const sendPasswordResetEmail = async (userEmail, resetToken, name) => {
  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;
  
  return await sendEmail({
    to: userEmail,
    subject: 'Password Reset Request - HRM System',
    template: 'passwordReset',
    data: {
      name,
      resetUrl
    }
  });
};

// Send account deactivation email
const sendAccountDeactivationEmail = async (employeeEmail, employeeName, deactivationDate, reason) => {
  return await sendEmail({
    to: employeeEmail,
    subject: 'Account Deactivation Notice - HRM System',
    template: 'accountDeactivated',
    data: {
      name: employeeName,
      deactivationDate,
      reason
    }
  });
};

// Send salary slip email
const sendSalarySlipEmail = async (employeeData) => {
  return await sendEmail({
    to: employeeData.email,
    subject: `Salary Slip - ${employeeData.monthYear}`,
    template: 'salarySlip',
    data: employeeData
  });
};

// Send CNIC expiry reminder
const sendCnicExpiryReminder = async (employeeData) => {
  return await sendEmail({
    to: employeeData.email,
    subject: '⚠️ IMPORTANT: Your CNIC is About to Expire',
    template: 'cnicExpiryReminder',
    data: employeeData
  });
};

// Send leave notification
const sendLeaveNotification = async (employeeData) => {
  return await sendEmail({
    to: employeeData.email,
    subject: `Leave Application ${employeeData.status.toUpperCase()} - ${employeeData.leaveType}`,
    template: 'leaveNotification',
    data: employeeData
  });
};

// ✅ BULK EMAIL SENDING
const sendBulkEmail = async (recipients, subject, template, data) => {
  const results = [];
  
  for (const recipient of recipients) {
    try {
      const result = await sendEmail({
        to: recipient.email,
        subject: data.companyName ? `${subject} - ${data.companyName}` : subject,
        template,
        data: { ...data, ...recipient }
      });
      
      results.push({
        email: recipient.email,
        success: result.success,
        messageId: result.messageId,
        error: result.error
      });
      
      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 100));
      
    } catch (error) {
      results.push({
        email: recipient.email,
        success: false,
        error: error.message
      });
    }
  }
  
  return results;
};

// ✅ TEST EMAIL FUNCTION
const testEmailService = async (testEmail) => {
  console.log('🧪 Testing email service...');
  
  const connection = await verifyConnection();
  console.log('Connection status:', connection);
  
  if (!connection.success) {
    return connection;
  }
  
  const testData = {
    name: 'Test User',
    employeeId: 'TEST001',
    email: testEmail,
    password: 'Test@123',
    department: 'Testing',
    position: 'Test Engineer',
    joiningDate: new Date(),
    companyName: 'HRM Test System'
  };
  
  console.log('Sending test email to:', testEmail);
  
  const result = await sendWelcomeEmail(testData);
  
  return {
    connection,
    emailSent: result.success,
    messageId: result.messageId,
    mode: result.mode
  };
};

// ✅ EMAIL CONFIGURATION CHECK
const checkEmailConfiguration = () => {
  const requiredEnvVars = ['EMAIL_USER', 'EMAIL_PASS'];
  const missing = [];
  
  for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
      missing.push(envVar);
    }
  }
  
  return {
    configured: missing.length === 0,
    missing,
    mode: process.env.EMAIL_DISABLED === 'true' ? 'simulated' : 'live',
    fromEmail: process.env.EMAIL_USER,
    companyName: process.env.COMPANY_NAME
  };
};

// ✅ EXPORT ALL FUNCTIONS
module.exports = {
  // Core function
  sendEmail,
  
  // Specific email functions
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendAccountDeactivationEmail,
  sendSalarySlipEmail,
  sendCnicExpiryReminder,
  sendLeaveNotification,
  
  // Utility functions
  sendBulkEmail,
  testEmailService,
  verifyConnection,
  checkEmailConfiguration,
  createTransporter,
  
  // Templates (for debugging/testing)
  templates
};