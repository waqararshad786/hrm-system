import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axiosInstance, { 
  isAdminUser, 
  getCurrentUser,
  getTokenExpiryInfo 
} from '../utils/axiosInstance';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [hasUnlimitedToken, setHasUnlimitedToken] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Token validation helper
  const validateToken = (token) => {
    if (!token) return false;
    
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return false;
      
      const payload = JSON.parse(atob(parts[1]));
      
      // Check expiration
      if (payload.exp) {
        const currentTime = Math.floor(Date.now() / 1000);
        return payload.exp > currentTime;
      }
      
      return true;
    } catch (error) {
      return false;
    }
  };

  // Initialize auth immediately from localStorage
  const initializeAuthFromStorage = useCallback(() => {
    console.log('🔍 Initializing auth from localStorage...');
    
    const token = localStorage.getItem('token') || localStorage.getItem('authToken');
    const userStr = localStorage.getItem('user');
    
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr);
        const isValid = validateToken(token);
        
        console.log('📦 Auth initialization:', {
          userExists: !!user,
          tokenValid: isValid,
          user: user.email
        });
        
        if (isValid) {
          // IMMEDIATELY set state for navbar to show
          setCurrentUser(user);
          setTokenValid(true);
          setIsAdmin(user.role === 'admin' || user.role === 'super_admin');
          setHasUnlimitedToken(user.hasUnlimitedToken === true);
          setIsAuthenticated(true); // ✅ CRITICAL: Set immediately
          
          console.log('✅ Auth initialized successfully');
          return true;
        } else {
          console.log('❌ Token invalid, clearing storage');
          localStorage.removeItem('token');
          localStorage.removeItem('user');
        }
      } catch (error) {
        console.error('Error parsing user data:', error);
      }
    }
    
    // If no valid auth data
    setCurrentUser(null);
    setTokenValid(false);
    setIsAdmin(false);
    setHasUnlimitedToken(false);
    setIsAuthenticated(false);
    
    console.log('❌ No valid auth data found');
    return false;
  }, []);

  // Token ki status check karna aur validate karna (server-side validation)
  const checkAndValidateToken = useCallback(async () => {
    console.log('🔄 Checking and validating token with server...');
    
    const initialized = initializeAuthFromStorage();
    
    if (!initialized) {
      setLoading(false);
      return false;
    }
    
    try {
      // Optional: Validate with server for extra security
      const response = await axiosInstance.get('/auth/validate-token', {
        timeout: 5000
      });
      
      if (response.data.success) {
        console.log('✅ Server validated token');
        setLoading(false);
        return true;
      } else {
        console.log('❌ Server validation failed');
        logout();
        return false;
      }
    } catch (error) {
      console.log('⚠️ Server validation skipped, using client-side validation');
      // If server is down, continue with client-side validation
      setLoading(false);
      return true;
    }
  }, [initializeAuthFromStorage]);

  // ADDED: checkAdminTokenStatus function (replacement)
  const checkAdminTokenStatus = () => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    
    if (!token || !userStr) {
      return { isAdmin: false, hasUnlimitedToken: false, tokenValid: false };
    }
    
    try {
      const user = JSON.parse(userStr);
      const tokenValid = validateToken(token);
      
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

  // Mount par aur token changes par check karna
  useEffect(() => {
    console.log('🚀 AuthProvider mounting...');
    
    // Immediately initialize from localStorage
    const initialized = initializeAuthFromStorage();
    
    if (initialized) {
      // Then validate with server in background
      checkAndValidateToken();
    } else {
      setLoading(false);
      
      // Redirect to login if not on login page
      if (!window.location.pathname.includes('/login') && 
          !window.location.pathname.includes('/auth')) {
        console.log('🔄 Redirecting to login...');
        setTimeout(() => {
          window.location.href = '/login';
        }, 1500);
      }
    }
    
    // Token changes ko listen karna (agar multiple tabs ho)
    const handleStorageChange = (e) => {
      if (e.key === 'token' || e.key === 'user') {
        console.log('🔄 Storage changed:', e.key);
        initializeAuthFromStorage();
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [initializeAuthFromStorage, checkAndValidateToken]);

  // Admin token ki expiry check karna (for info only)
  const checkAdminTokenExpiry = () => {
    const expiryInfo = getTokenExpiryInfo ? getTokenExpiryInfo() : null;
    if (expiryInfo) {
      console.log('📅 Token expiry info:', expiryInfo);
      return expiryInfo;
    }
    return null;
  };

  // Login function (IMPROVED - Fixes navbar issue)
  const login = async (email, password) => {
    try {
      console.log('🔐 Attempting login for:', email);
      
      const response = await axiosInstance.post('/auth/login', {
        email,
        password
      });
      
      if (response.data.success) {
        const { token, user } = response.data;
        
        console.log('✅ Login successful:', user.email);
        
        // Save to localStorage
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        
        // CRITICAL: IMMEDIATELY set state for navbar
        setCurrentUser(user);
        setTokenValid(true);
        setIsAdmin(user.role === 'admin' || user.role === 'super_admin');
        setHasUnlimitedToken(user.hasUnlimitedToken === true);
        setIsAuthenticated(true);
        
        // Trigger storage event for other tabs
        window.dispatchEvent(new Event('storage'));
        
        console.log('🔄 Auth state updated immediately for navbar');
        
        return { success: true, user };
      }
      
      return { success: false, message: response.data.message || 'Login failed' };
      
    } catch (error) {
      console.error('❌ Login error:', error.response?.data || error.message);
      
      const errorMessage = error.response?.data?.message || 
                          error.message || 
                          'Login failed. Please check your credentials.';
      
      return { success: false, message: errorMessage };
    }
  };

  // Register function (IMPROVED)
  const register = async (userData) => {
    try {
      console.log('📝 Attempting registration for:', userData.email);
      
      const response = await axiosInstance.post('/auth/register', userData);
      
      if (response.data.success) {
        const { token, user } = response.data;
        
        console.log('✅ Registration successful:', user.email);
        
        // Auto login after registration
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        
        // CRITICAL: IMMEDIATELY set state
        setCurrentUser(user);
        setTokenValid(true);
        setIsAdmin(user.role === 'admin' || user.role === 'super_admin');
        setHasUnlimitedToken(user.hasUnlimitedToken === true);
        setIsAuthenticated(true);
        
        // Trigger storage event
        window.dispatchEvent(new Event('storage'));
        
        return { success: true, user };
      }
      
      return { success: false, message: response.data.message };
      
    } catch (error) {
      console.error('❌ Registration error:', error.response?.data || error.message);
      
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error ||
                          'Registration failed';
      
      return { success: false, message: errorMessage };
    }
  };

  // Logout function (IMPROVED)
  const logout = async (message = null) => {
    console.log('🚪 Logging out...');
    
    try {
      // Server ko logout notify karna (optional)
      await axiosInstance.post('/auth/logout');
    } catch (error) {
      console.log('⚠️ Server logout failed, continuing with client logout');
    }
    
    // Clear localStorage
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('authToken');
    
    // Clear state IMMEDIATELY
    setCurrentUser(null);
    setTokenValid(false);
    setIsAdmin(false);
    setHasUnlimitedToken(false);
    setIsAuthenticated(false);
    
    // Trigger storage event
    window.dispatchEvent(new Event('storage'));
    
    // Show message if provided
    if (message) {
      console.log('💬 Logout message:', message);
      setTimeout(() => {
        alert(message);
        window.location.href = '/login';
      }, 100);
    } else if (window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
  };

  // Logout all devices
  const logoutAllDevices = async () => {
    try {
      console.log('🚫 Logging out from all devices...');
      
      const response = await axiosInstance.post('/auth/logout-all');
      
      if (response.data.success) {
        logout('You have been logged out from all devices.');
        return { success: true };
      }
      
      return { success: false, message: response.data.message };
      
    } catch (error) {
      console.error('❌ Logout all devices error:', error);
      return { 
        success: false, 
        message: error.response?.data?.message || 'Failed to logout from all devices' 
      };
    }
  };

  // Refresh token
  const refreshToken = async () => {
    try {
      console.log('🔄 Attempting token refresh...');
      
      const response = await axiosInstance.post('/auth/refresh-token');
      
      if (response.data.success) {
        const { token, user } = response.data;
        
        console.log('✅ Token refreshed successfully');
        
        // Update token in localStorage
        localStorage.setItem('token', token);
        
        // Update user if new user data received
        const updatedUser = user || currentUser;
        localStorage.setItem('user', JSON.stringify(updatedUser));
        
        // Update state
        setCurrentUser(updatedUser);
        setTokenValid(true);
        setIsAuthenticated(true);
        
        return { success: true, token };
      }
      
      return { success: false, message: response.data.message };
      
    } catch (error) {
      console.error('❌ Token refresh error:', error);
      
      // Agar refresh fail ho aur non-admin hai toh logout
      const userStr = localStorage.getItem('user');
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          if (user.role !== 'admin' && user.role !== 'super_admin') {
            logout('Session expired. Please login again.');
          }
        } catch (e) {
          // Ignore parse errors
        }
      }
      
      return { 
        success: false, 
        message: error.response?.data?.message || 'Failed to refresh token' 
      };
    }
  };

  // Get current token
  const getToken = () => {
    return localStorage.getItem('token');
  };

  // Check if user has specific role
  const hasRole = (role) => {
    if (!currentUser) return false;
    
    // super_admin ko sab permissions hain
    if (currentUser.role === 'super_admin') return true;
    
    // Specific role check
    if (Array.isArray(role)) {
      return role.includes(currentUser.role);
    }
    
    return currentUser.role === role;
  };

  // Check permissions
  const can = (permission) => {
    if (!currentUser) return false;
    
    // super_admin ko sab permissions hain
    if (currentUser.role === 'super_admin') return true;
    
    // Admin ke basic permissions
    if (currentUser.role === 'admin') {
      const adminPermissions = [
        'view_dashboard', 'manage_users', 'manage_payroll', 
        'manage_settings', 'view_reports', 'manage_employees'
      ];
      return adminPermissions.includes(permission);
    }
    
    // Role-based permissions (simplified for now)
    const rolePermissions = {
      hr: ['view_dashboard', 'manage_employees', 'view_reports'],
      manager: ['view_dashboard', 'view_reports', 'manage_team'],
      employee: ['view_dashboard', 'view_own_data']
    };
    
    return rolePermissions[currentUser.role]?.includes(permission) || false;
  };

  // Check authentication status
  const checkAuth = () => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    
    if (!token || !userStr) {
      return false;
    }
    
    try {
      const user = JSON.parse(userStr);
      return validateToken(token) && !!user;
    } catch (error) {
      return false;
    }
  };

  // Value object for context
  const value = {
    // State
    currentUser,
    loading,
    tokenValid,
    isAdmin,
    hasUnlimitedToken,
    isAuthenticated: isAuthenticated || checkAuth(), // ✅ FIXED: Use both state and check
    
    // Auth actions
    login,
    register,
    logout,
    logoutAllDevices,
    refreshToken,
    getToken,
    checkAuth,
    
    // Permissions
    hasRole,
    can,
    
    // Admin token functions
    checkAdminTokenExpiry,
    checkAdminTokenStatus,
  };

  console.log('🔄 AuthProvider rendering:', {
    currentUser: currentUser?.email,
    loading,
    tokenValid,
    isAdmin,
    hasUnlimitedToken,
    isAuthenticated: value.isAuthenticated
  });

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};