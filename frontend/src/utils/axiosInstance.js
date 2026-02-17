import axios from 'axios';

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
});

// ==================== TOKEN MANAGEMENT ====================

// Sabhi possible token storage locations check karna
const getToken = () => {
  // Priority order: token, authToken
  const token = 
    localStorage.getItem('token') || 
    localStorage.getItem('authToken');
  
  return token;
};

// Token ko verify karna (basic check)
const isValidToken = (token) => {
  if (!token) return false;
  
  try {
    // JWT token format check (xxxxx.yyyyy.zzzzz)
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    
    // Decode token payload
    const payload = JSON.parse(atob(parts[1]));
    
    // Check expiration
    if (payload.exp) {
      const currentTime = Math.floor(Date.now() / 1000);
      if (payload.exp < currentTime) {
        console.log('⏰ Token expired');
        return false;
      }
    }
    
    return true;
  } catch (error) {
    console.error('❌ Token validation error:', error);
    return false;
  }
};

// ==================== REQUEST INTERCEPTOR ====================
axiosInstance.interceptors.request.use((config) => {
  console.log(`📤 ${config.method?.toUpperCase()} ${config.url}`);
  
  // Token get karo aur validate karo
  const token = getToken();
  const tokenValid = isValidToken(token);
  
  console.log('🔑 Token status:', {
    exists: !!token,
    valid: tokenValid
  });
  
  if (token && tokenValid) {
    config.headers.Authorization = `Bearer ${token}`;
    console.log('✅ Authorization header added');
  } else if (token && !tokenValid) {
    console.log('⚠️ Invalid/expired token detected');
    // Invalid token ko remove karo
    localStorage.removeItem('token');
    localStorage.removeItem('authToken');
  }
  
  // ❌ CORS issues ke liye custom headers REMOVE karein
  // Sirf standard headers use karein
  
  return config;
}, (error) => {
  console.error('❌ Request interceptor error:', error);
  return Promise.reject(error);
});

// ==================== RESPONSE INTERCEPTOR ====================
axiosInstance.interceptors.response.use(
  (response) => {
    console.log(`✅ ${response.status} ${response.config.url}`);
    
    // Response mein naya token aaya hai toh save karo
    const newToken = response.data?.token;
    
    if (newToken) {
      console.log('🔄 New token received from server');
      localStorage.setItem('token', newToken);
      
      // User info save karo
      if (response.data?.user) {
        localStorage.setItem('user', JSON.stringify(response.data.user));
        console.log('💾 User data updated');
      }
    }
    
    return response;
  },
  (error) => {
    const originalRequest = error.config;
    
    console.error('❌ Response error:', {
      url: originalRequest?.url,
      method: originalRequest?.method,
      status: error.response?.status,
      message: error.message,
      isCorsError: error.code === 'ERR_NETWORK' && error.message.includes('CORS')
    });
    
    // ===== CORS SPECIFIC ERROR =====
    if (error.code === 'ERR_NETWORK' && error.message.includes('CORS')) {
      console.error('🌐 CORS Error Detected');
      
      // Agar CORS error hai toh alert karein
      if (!originalRequest._corsAlerted) {
        originalRequest._corsAlerted = true;
        alert('CORS Error: Please check server configuration or contact administrator.');
      }
      
      return Promise.reject(new Error('CORS Error: Cannot connect to server'));
    }
    
    // ===== 401 UNAUTHORIZED =====
    if (error.response?.status === 401) {
      console.log('🔴 401 Unauthorized');
      
      // Clear auth data
      localStorage.removeItem('token');
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      
      // Redirect to login if not already there
      if (!window.location.pathname.includes('/login')) {
        setTimeout(() => {
          window.location.href = '/login';
        }, 1000);
      }
    }
    
    // ===== 403 FORBIDDEN =====
    else if (error.response?.status === 403) {
      console.log('🚫 403 Forbidden');
      alert('Access denied. You do not have permission for this action.');
    }
    
    // ===== 404 NOT FOUND =====
    else if (error.response?.status === 404) {
      console.log('🔍 404 Not Found');
    }
    
    // ===== 500 INTERNAL SERVER ERROR =====
    else if (error.response?.status === 500) {
      console.log('💥 500 Server Error');
      alert('Server error. Please try again later.');
    }
    
    // ===== NETWORK ERROR (Server down) =====
    else if (!error.response) {
      console.log('🌐 Network Error - Server may be down');
      checkServerHealth();
    }
    
    return Promise.reject(error);
  }
);

// ==================== HELPER FUNCTIONS ====================

// Server health check
const checkServerHealth = async () => {
  try {
    // Simple GET request to health endpoint
    const response = await fetch('http://localhost:5000/api/health');
    const data = await response.json();
    
    if (data.success) {
      console.log('✅ Server is running');
      return true;
    } else {
      console.log('❌ Server health check failed');
      return false;
    }
  } catch (error) {
    console.log('❌ Cannot connect to server');
    alert('Cannot connect to server. Please make sure the server is running on http://localhost:5000');
    return false;
  }
};

// ==================== EXPORTED FUNCTIONS ====================

// Check if user is admin
export const isAdminUser = () => {
  const userStr = localStorage.getItem('user');
  if (!userStr) return false;
  
  try {
    const user = JSON.parse(userStr);
    return user.role === 'admin' || user.role === 'super_admin';
  } catch (error) {
    return false;
  }
};

// ✅ ADDED BACK: Admin token status check
export const checkAdminTokenStatus = () => {
  const token = getToken();
  const userStr = localStorage.getItem('user');
  
  if (!token || !userStr) {
    return { isAdmin: false, hasUnlimitedToken: false, tokenValid: false };
  }
  
  try {
    const user = JSON.parse(userStr);
    const tokenValid = isValidToken(token);
    
    return {
      isAdmin: user.role === 'admin' || user.role === 'super_admin',
      hasUnlimitedToken: user.hasUnlimitedToken === true,
      tokenValid,
      role: user.role,
      email: user.email
    };
  } catch (error) {
    return { isAdmin: false, hasUnlimitedToken: false, tokenValid: false };
  }
};

// Set auth data
export const setAuthData = (token, userData) => {
  if (token) {
    localStorage.setItem('token', token);
  }
  if (userData) {
    localStorage.setItem('user', JSON.stringify(userData));
  }
};

// Clear auth data
export const clearAuthData = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('authToken');
  localStorage.removeItem('user');
  localStorage.removeItem('refreshToken');
};

// Get current user
export const getCurrentUser = () => {
  const userStr = localStorage.getItem('user');
  if (!userStr) return null;
  
  try {
    return JSON.parse(userStr);
  } catch (error) {
    return null;
  }
};

// ✅ ADDED BACK: Manual token set
export const setAuthToken = (token, userData = null) => {
  if (token) {
    localStorage.setItem('token', token);
    console.log('💾 Token saved');
    
    if (userData) {
      localStorage.setItem('user', JSON.stringify(userData));
      console.log('👤 User data saved:', userData.email);
    }
  }
};

// ✅ ADDED BACK: Token expiry info
export const getTokenExpiryInfo = () => {
  const token = getToken();
  if (!token) return null;
  
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    
    const payload = JSON.parse(atob(parts[1]));
    
    return {
      expiresAt: payload.exp ? new Date(payload.exp * 1000) : null,
      role: payload.role,
      hasUnlimitedToken: payload.hasUnlimitedToken === true,
      isAdmin: payload.role === 'admin' || payload.role === 'super_admin',
      daysLeft: payload.exp ? 
        Math.ceil((payload.exp * 1000 - Date.now()) / (1000 * 60 * 60 * 24)) : 
        'unlimited'
    };
  } catch (error) {
    console.error('❌ Token expiry check error:', error);
    return null;
  }
};

// Public request without authorization
export const publicRequest = async (method, url, data = null) => {
  try {
    const response = await axios({
      method,
      url: `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}${url}`,
      data,
      headers: {
        'Content-Type': 'application/json'
      }
    });
    return response.data;
  } catch (error) {
    console.error('Public request error:', error);
    throw error;
  }
};

// Check server status on app load
window.addEventListener('load', () => {
  // Check server health after 2 seconds
  setTimeout(() => {
    checkServerHealth();
  }, 2000);
});

export default axiosInstance;