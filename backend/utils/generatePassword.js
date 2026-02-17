const crypto = require('crypto');

// ✅ PASSWORD GENERATION FOR EMPLOYEES
const generateEmployeePassword = (employeeData) => {
  const length = 12;
  const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
  let password = "";
  
  for (let i = 0; i < length; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  
  return password;
};

// ✅ PASSWORD STRENGTH CHECKER
const checkPasswordStrength = (password) => {
  if (!password || typeof password !== 'string') {
    return {
      score: 0,
      level: 'Invalid'
    };
  }
  
  let score = 0;
  
  // Length check
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  
  // Character variety
  if (/[a-z]/.test(password)) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  
  // Determine level
  let level;
  if (score >= 5) level = 'Strong';
  else if (score >= 3) level = 'Medium';
  else level = 'Weak';
  
  return {
    score: score,
    level: level
  };
};

// ✅ SIMPLE PASSWORD VALIDATION
const validatePassword = (password) => {
  if (!password) {
    return {
      valid: false,
      error: 'Password is required'
    };
  }
  
  if (password.length < 8) {
    return {
      valid: false,
      error: 'Password must be at least 8 characters long'
    };
  }
  
  const strength = checkPasswordStrength(password);
  
  return {
    valid: true,
    strength: strength
  };
};

module.exports = {
  generateEmployeePassword,
  checkPasswordStrength,
  validatePassword
};