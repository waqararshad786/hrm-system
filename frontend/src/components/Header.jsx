import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext'; // ✅ ADD THIS IMPORT
import {
  FaBrain, FaBook, FaHeartbeat, FaChartLine, FaUserTie, FaUsers, 
  FaCalendarAlt, FaMoneyBill, FaChartBar, FaCog, FaSignOutAlt, 
  FaBriefcase, FaFileContract, FaUserPlus, FaEye, FaHome,
  FaInfoCircle, FaConciergeBell, FaIdBadge, FaEnvelope
} from 'react-icons/fa';
import { FiChevronDown, FiBell, FiSettings } from 'react-icons/fi';

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [currentEmployeeId, setCurrentEmployeeId] = useState(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  
  // ✅ USE AUTH CONTEXT
  const { 
    currentUser, 
    isAuthenticated, 
    logout, 
    loading 
  } = useAuth();
  
  const location = useLocation();
  const navigate = useNavigate();

  // ✅ FIXED: Set employee ID from auth context
  useEffect(() => {
    if (currentUser?._id) {
      setCurrentEmployeeId(currentUser._id);
      console.log('Header: User updated', currentUser);
    }
  }, [currentUser]);

  // ✅ Handle notifications
  useEffect(() => {
    // Fetch notifications if needed
    // You can add your notification logic here
  }, []);

  const handleLogout = () => {
    logout();
    setIsMenuOpen(false);
    setIsProfileOpen(false);
  };

  const roleLinks = {
    admin: [
      { path: '/admin/dashboard', label: 'Dashboard', icon: <FaChartBar className="text-sm" /> },
      { path: '/admin/employees', label: 'Employees', icon: <FaUsers className="text-sm" /> },
      { path: '/admin/attendance', label: 'Attendance', icon: <FaCalendarAlt className="text-sm" /> },
      { path: '/admin/payroll', label: 'Payroll', icon: <FaMoneyBill className="text-sm" /> },
      { path: '/admin/departments', label: 'Departments', icon: <FaBriefcase className="text-sm" /> },
      { path: '/admin/reports', label: 'Reports', icon: <FaChartBar className="text-sm" /> },
    ],
    hr: [
      { path: '/hr/dashboard', label: 'Dashboard', icon: <FaChartBar className="text-sm" /> },
      { path: '/hr/recruitment', label: 'Recruitment', icon: <FaBriefcase className="text-sm" /> },
      { path: '/hr/employees', label: 'Employees', icon: <FaUsers className="text-sm" /> },
      { path: '/hr/leave', label: 'Leave', icon: <FaCalendarAlt className="text-sm" /> },
      { path: '/hr/attendance', label: 'Attendance', icon: <FaCalendarAlt className="text-sm" /> },
      { path: '/hr/contracts', label: 'Contracts', icon: <FaFileContract className="text-sm" /> },
    ],
    employee: [
      { path: '/employee/dashboard', label: 'Dashboard', icon: <FaChartBar className="text-sm" /> },
      { path: '/employee/attendance', label: 'Attendance', icon: <FaCalendarAlt className="text-sm" /> },
      { path: '/employee/payroll', label: 'Payroll', icon: <FaMoneyBill className="text-sm" /> },
      { path: '/employee/leave', label: 'Leave', icon: <FaCalendarAlt className="text-sm" /> },
      { path: '/employee/profile', label: 'My Profile', icon: <FaUserTie className="text-sm" /> },
    ],
  };

  const getLinks = () => {
    if (!currentUser || !isAuthenticated) return [];
    
    const role = currentUser.role || 'employee';
    return roleLinks[role] || roleLinks.employee;
  };

  const getProfileLinks = () => {
    if (!currentUser || !isAuthenticated) return [];
    
    const role = currentUser.role || 'employee';
    const baseLinks = [
      { 
        path: `/${role}/profile`, 
        label: 'My Profile', 
        icon: <FaUserTie className="text-sm" /> 
      },
      { 
        path: `/${role}/settings`, 
        label: 'Settings', 
        icon: <FaCog className="text-sm" /> 
      },
    ];

    if (currentEmployeeId && role === 'admin') {
      baseLinks.unshift({
        path: `/admin/employees/view/${currentEmployeeId}`,
        label: 'View My Profile',
        icon: <FaEye className="text-sm" />
      });
    }

    return baseLinks;
  };

  const NavItem = ({ path, label, icon, onClick }) => {
    const handleClick = (e) => {
      console.log(`Navigating to: ${path}`);
      if (onClick) onClick(e);
    };

    return (
      <Link
        to={path}
        onClick={handleClick}
        className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
          location.pathname === path
            ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg'
            : 'text-slate-300 hover:bg-slate-700 hover:text-white'
        }`}
      >
        {icon && <span className="flex-shrink-0">{icon}</span>}
        <span className="whitespace-nowrap">{label}</span>
      </Link>
    );
  };

  const DropdownLink = ({ to, children, onClick }) => (
    <Link
      to={to}
      onClick={onClick}
      className="flex items-center px-4 py-3 text-sm text-slate-300 hover:bg-slate-700 hover:text-white transition-colors group"
    >
      {children}
    </Link>
  );

  const handleMarkAllAsRead = () => {
    setUnreadNotifications(0);
    setNotificationsOpen(false);
  };

  // ✅ Show loading state or nothing if loading
  if (loading) {
    return (
      <header className="bg-gradient-to-r from-slate-900 to-slate-800 text-white sticky top-0 z-50 shadow-lg border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-center">
          <div className="animate-pulse flex items-center space-x-3">
            <div className="w-10 h-10 bg-slate-700 rounded-xl"></div>
            <div className="space-y-2">
              <div className="h-3 w-32 bg-slate-700 rounded"></div>
              <div className="h-2 w-24 bg-slate-700 rounded"></div>
            </div>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="bg-gradient-to-r from-slate-900 to-slate-800 text-white sticky top-0 z-50 shadow-lg border-b border-slate-700">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* LOGO */}
        <Link
          to={!isAuthenticated ? '/' : `/${currentUser?.role || 'employee'}/dashboard`}
          className="flex items-center space-x-3 hover:opacity-90 transition-opacity flex-shrink-0"
        >
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center shadow-lg">
            <FaUserTie className="text-lg" />
          </div>
          <div className="hidden sm:block">
            <div className="font-bold text-lg leading-tight bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              HRM System
            </div>
            <div className="text-xs text-slate-300 leading-tight">
              {isAuthenticated ? `${currentUser?.role?.toUpperCase()} Panel` : 'Human Resource Management'}
            </div>
          </div>
        </Link>

        {/* DESKTOP NAV */}
        <nav className="hidden md:flex items-center space-x-1 ml-4">
          {getLinks().map(link => (
            <NavItem key={link.path} {...link} />
          ))}

          {!isAuthenticated && (
            <NavItem 
              path="/login" 
              label="Login" 
              icon={<span className="text-sm">🔐</span>} 
            />
          )}

          {isAuthenticated && currentUser && (
            <div className="flex items-center space-x-2 ml-2">
              {/* Notifications */}
              <div className="relative">
                <button
                  onClick={() => setNotificationsOpen(!notificationsOpen)}
                  className="p-2 rounded-lg hover:bg-slate-700 transition-colors relative"
                >
                  <FiBell className="text-lg" />
                  {unreadNotifications > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-xs rounded-full flex items-center justify-center">
                      {unreadNotifications}
                    </span>
                  )}
                </button>

                {notificationsOpen && (
                  <>
                    <div className="absolute right-0 mt-2 w-80 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-50">
                      <div className="px-4 py-3 border-b border-slate-700 flex justify-between items-center">
                        <h3 className="font-semibold text-white">Notifications</h3>
                        <button
                          onClick={handleMarkAllAsRead}
                          className="text-xs text-blue-400 hover:text-blue-300"
                        >
                          Mark all as read
                        </button>
                      </div>
                      <div className="px-4 py-6 text-center">
                        <FiBell className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                        <p className="text-sm text-slate-300">No new notifications</p>
                      </div>
                    </div>
                    <div 
                      className="fixed inset-0 z-40"
                      onClick={() => setNotificationsOpen(false)}
                    />
                  </>
                )}
              </div>

              {/* Profile Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-xl hover:from-blue-700 hover:to-cyan-700 transition-all shadow-lg hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-slate-900"
                >
                  <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                    <span className="font-medium">
                      {currentUser.name?.charAt(0).toUpperCase() || 
                       currentUser.email?.charAt(0).toUpperCase() || 'U'}
                    </span>
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-medium leading-tight max-w-[120px] truncate">
                      {currentUser.name || currentUser.email || 'User'}
                    </div>
                    <div className="text-xs opacity-80 capitalize">
                      {currentUser.role || 'employee'}
                    </div>
                  </div>
                  <FiChevronDown className={`transition-transform ${isProfileOpen ? 'rotate-180' : ''}`} />
                </button>

                {isProfileOpen && (
                  <>
                    <div className="absolute right-0 mt-2 w-64 bg-slate-800 border border-slate-700 rounded-xl shadow-xl z-50">
                      {/* User Info */}
                      <div className="px-4 py-3 border-b border-slate-700">
                        <div className="font-semibold text-white truncate">
                          {currentUser.name || currentUser.email || 'User'}
                        </div>
                        <div className="text-xs text-slate-400 capitalize mt-1">
                          {currentUser.role || 'employee'}
                        </div>
                        <div className="text-xs text-slate-500 truncate mt-1">
                          {currentUser.email || 'No email'}
                        </div>
                        {currentUser.employeeId && (
                          <div className="text-xs text-slate-500 mt-1">
                            ID: {currentUser.employeeId}
                          </div>
                        )}
                      </div>

                      {/* Profile Links */}
                      <div className="py-1">
                        {getProfileLinks().map(link => (
                          <DropdownLink 
                            key={link.path} 
                            to={link.path} 
                            onClick={() => {
                              setIsProfileOpen(false);
                              setIsMenuOpen(false);
                            }}
                          >
                            <span className="mr-3 text-slate-400">{link.icon}</span>
                            <span>{link.label}</span>
                          </DropdownLink>
                        ))}
                      </div>

                      {/* Logout */}
                      <div className="border-t border-slate-700">
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center px-4 py-3 text-sm text-red-400 hover:bg-slate-700 hover:text-red-300 transition-colors"
                        >
                          <FaSignOutAlt className="mr-3" />
                          Logout
                        </button>
                      </div>
                    </div>
                    <div 
                      className="fixed inset-0 z-40"
                      onClick={() => setIsProfileOpen(false)}
                    />
                  </>
                )}
              </div>
            </div>
          )}
        </nav>

        {/* MOBILE MENU BUTTON */}
        <button
          className="md:hidden p-2 hover:bg-slate-700 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-label="Toggle menu"
        >
          {isMenuOpen ? (
            <span className="text-xl">✕</span>
          ) : (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </div>

      {/* MOBILE MENU */}
      {isMenuOpen && (
        <div className="md:hidden bg-slate-900 border-t border-slate-700 p-4 space-y-1">
          {getLinks().map(link => (
            <NavItem key={link.path} {...link} />
          ))}

          {!isAuthenticated && (
            <>
              <NavItem 
                path="/login" 
                label="Login" 
                icon={<span className="text-sm">🔐</span>} 
              />
              <div className="pt-3 border-t border-slate-700">
                <div className="px-3 py-2 text-xs uppercase tracking-wider text-slate-400 font-medium mb-1">
                  Public Links
                </div>
                <NavItem path="/" label="Home" icon={<FaHome className="text-sm" />} />
                <NavItem path="/about" label="About" icon={<FaInfoCircle className="text-sm" />} />
                <NavItem path="/careers" label="Careers" icon={<FaIdBadge className="text-sm" />} />
                <NavItem path="/contact" label="Contact" icon={<FaEnvelope className="text-sm" />} />
              </div>
            </>
          )}

          {isAuthenticated && currentUser && (
            <>
              <div className="pt-3 border-t border-slate-700">
                <div className="px-3 py-2 text-xs uppercase tracking-wider text-slate-400 font-medium mb-1">
                  Account
                </div>
                {getProfileLinks().map(link => (
                  <NavItem key={link.path} {...link} />
                ))}
              </div>

              <button
                onClick={handleLogout}
                className="w-full flex items-center space-x-2 px-3 py-2 text-sm font-medium text-red-400 hover:bg-slate-700 rounded transition-colors mt-2"
              >
                <FaSignOutAlt />
                <span>Logout</span>
              </button>
            </>
          )}
        </div>
      )}
    </header>
  );
};

export default Header;