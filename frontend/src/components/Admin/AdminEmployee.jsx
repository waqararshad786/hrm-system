import React, { useState, useEffect, useCallback } from 'react';
import axiosInstance from '../../utils/axiosInstance';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Eye, Edit, Trash2, UserPlus, RefreshCw, 
  Filter, Search, UserCheck, UserX, Download,
  Mail, Phone, Building, Briefcase, MapPin, DollarSign,
  Calendar, Users, Shield, FileText, Activity,
  ChevronLeft, ChevronRight, Award, GraduationCap,
  Home, CreditCard, AlertCircle, User, Globe,
  Smartphone, Heart, BookOpen, Languages, Target,
  Clock, CheckCircle, XCircle, Lock, Unlock
} from 'lucide-react';

const AdminEmployee = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, logout } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedRole, setSelectedRole] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [employeeToDelete, setEmployeeToDelete] = useState(null);
  const [viewMode, setViewMode] = useState('cards');
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [activeTab, setActiveTab] = useState('personal');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [exportLoading, setExportLoading] = useState(false);
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // Helper function to get image URL
  const getImageUrl = (path) => {
    if (!path) return null;
    
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    
    if (path.startsWith('/uploads/') || path.startsWith('uploads/')) {
      const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000';
      const cleanPath = path.startsWith('/') ? path : `/${path}`;
      return `${baseUrl}${cleanPath}`;
    }
    
    return `http://localhost:5000/uploads/${path}`;
  };

  // Check authentication
  const checkAuth = useCallback(() => {
    const token = localStorage.getItem('authToken') || localStorage.getItem('token');
    return !!token;
  }, []);

  // Fetch employees with pagination
  const fetchEmployees = useCallback(async (page = 1) => {
    try {
      setIsLoading(true);
      setError('');
      
      if (!checkAuth()) {
        setError('Please login to access this page');
        setTimeout(() => navigate('/login'), 2000);
        return;
      }
      
      const res = await axiosInstance.get('/employees', {
        params: {
          page,
          limit: itemsPerPage,
          search: searchTerm || undefined,
          department: selectedDepartment !== 'all' ? selectedDepartment : undefined,
          status: selectedStatus !== 'all' ? selectedStatus : undefined,
          role: selectedRole !== 'all' ? selectedRole : undefined,
          type: selectedType !== 'all' ? selectedType : undefined
        }
      });
      
      let employeeData = [];
      let total = 0;
      
      if (res.data.success) {
        if (Array.isArray(res.data.employees)) {
          employeeData = res.data.employees;
          total = res.data.total || res.data.employees.length;
        } else if (Array.isArray(res.data.data)) {
          employeeData = res.data.data;
          total = res.data.total || res.data.data.length;
        } else if (Array.isArray(res.data)) {
          employeeData = res.data;
          total = res.data.length;
        }
      }
      
      // Transform employee data - COMPATIBLE WITH AddEmployee FORM
      const transformedEmployees = employeeData.map(emp => {
        // Debug log for address data
        console.log('Raw employee address data:', {
          id: emp._id,
          name: emp.name,
          presentAddress: emp.presentAddress,
          address: emp.address,
          addressInfo: emp.addressInfo,
          city: emp.city
        });

        // Parse all possible nested structures
        const personalInfo = emp.personalInfo || {};
        const employmentInfo = emp.employmentInfo || {};
        const addressInfo = emp.addressInfo || {};
        const salaryInfo = emp.salaryInfo || {};
        const bankInfo = emp.bankInfo || {};
        const educationInfo = emp.educationInfo || {};
        const emergencyContacts = emp.emergencyContacts || [];
        
        // Get allowances from salaryInfo or direct from emp
        const allowances = salaryInfo.allowances || emp.allowances || {};
        
        // Extract address data from all possible sources
        const presentAddress = 
          emp.presentAddress || 
          addressInfo.presentAddress || 
          addressInfo.address || 
          emp.address || 
          '';
        
        const permanentAddress = 
          emp.permanentAddress || 
          addressInfo.permanentAddress || 
          '';
        
        const city = 
          emp.city || 
          addressInfo.city || 
          '';
        
        const state = 
          emp.state || 
          addressInfo.state || 
          '';
        
        const country = 
          emp.country || 
          addressInfo.country || 
          'Pakistan';
        
        const postalCode = 
          emp.postalCode || 
          addressInfo.postalCode || 
          '';

        return {
          _id: emp._id || emp.id,
          employeeId: emp.employeeId || `EMP${Math.floor(1000 + Math.random() * 9000)}`,
          
          // === BASIC INFORMATION (matches AddEmployee form) ===
          name: emp.name || emp.fullName || `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || 'Unnamed Employee',
          fatherName: emp.fatherName || personalInfo.fatherName || '',
          email: emp.email || personalInfo.email || '',
          phone: emp.phone || personalInfo.phone || '',
          alternatePhone: emp.alternatePhone || personalInfo.alternatePhone || '',
          idCardNumber: emp.idCardNumber || personalInfo.idCardNumber || emp.cnic || '',
          idCardIssueDate: emp.idCardIssueDate || personalInfo.idCardIssueDate || '',
          idCardExpiryDate: emp.idCardExpiryDate || personalInfo.idCardExpiryDate || '',
          dateOfBirth: emp.dateOfBirth || personalInfo.dateOfBirth || '',
          gender: emp.gender || personalInfo.gender || 'male',
          bloodGroup: emp.bloodGroup || personalInfo.bloodGroup || '',
          maritalStatus: emp.maritalStatus || personalInfo.maritalStatus || 'single',
          
          // === EMPLOYMENT INFORMATION ===
          employeeType: emp.employeeType || employmentInfo.employeeType || 'permanent',
          customEmployeeType: emp.customEmployeeType || '',
          department: emp.department || employmentInfo.department || 'General',
          customDepartment: emp.customDepartment || '',
          position: emp.position || employmentInfo.position || emp.jobTitle || 'Employee',
          customPosition: emp.customPosition || '',
          joiningDate: emp.joiningDate || employmentInfo.joiningDate || '',
          probationPeriod: emp.probationPeriod || employmentInfo.probationPeriod || '3',
          customProbationPeriod: emp.customProbationPeriod || '',
          reportingManager: emp.reportingManager || employmentInfo.reportingManager || '',
          role: emp.role || employmentInfo.role || 'employee',
          customSystemRole: emp.customSystemRole || '',
          isActive: emp.isActive !== undefined ? emp.isActive : true,
          hasSystemAccess: emp.hasSystemAccess !== undefined ? emp.hasSystemAccess : true,
          
          // === ADDRESS INFORMATION ===
          presentAddress,
          permanentAddress,
          city,
          state,
          country,
          postalCode,
          // Keep original addressInfo for debugging
          addressInfo: addressInfo,
          
          // === EMERGENCY CONTACTS ===
          emergencyContacts: emergencyContacts.map(contact => ({
            name: contact.name || '',
            phone: contact.phone || contact.mobile || '',
            relation: contact.relation || contact.relationship || 'parent'
          })),
          
          // === SALARY INFORMATION ===
          salaryAmount: salaryInfo.basicSalary || salaryInfo.salary || emp.salary || 0,
          fuelAllowance: salaryInfo.fuelAllowance || allowances.fuelAllowance || emp.fuelAllowance || 0,
          medicalAllowance: salaryInfo.medicalAllowance || allowances.medicalAllowance || emp.medicalAllowance || 0,
          specialAllowance: salaryInfo.specialAllowance || allowances.specialAllowance || emp.specialAllowance || 0,
          otherAllowance: salaryInfo.otherAllowance || allowances.otherAllowance || emp.otherAllowance || 0,
          totalSalary: salaryInfo.totalSalary || emp.totalSalary || 
            (parseFloat(salaryInfo.basicSalary || salaryInfo.salary || emp.salary || 0) +
             parseFloat(salaryInfo.fuelAllowance || allowances.fuelAllowance || emp.fuelAllowance || 0) +
             parseFloat(salaryInfo.medicalAllowance || allowances.medicalAllowance || emp.medicalAllowance || 0) +
             parseFloat(salaryInfo.specialAllowance || allowances.specialAllowance || emp.specialAllowance || 0) +
             parseFloat(salaryInfo.otherAllowance || allowances.otherAllowance || emp.otherAllowance || 0)).toString(),
          currency: salaryInfo.currency || emp.currency || 'PKR',
          salaryFrequency: salaryInfo.salaryFrequency || emp.salaryFrequency || 'monthly',
          
          // === BANK INFORMATION ===
          bankName: bankInfo.bankName || emp.bankName || '',
          bankAccountNumber: bankInfo.accountNumber || emp.bankAccountNumber || '',
          bankAccountTitle: bankInfo.accountTitle || emp.bankAccountTitle || '',
          bankBranchCode: bankInfo.branchCode || emp.branchCode || emp.bankBranchCode || '',
          ibanNumber: bankInfo.iban || emp.iban || emp.ibanNumber || '',
          
          // === QUALIFICATIONS & SKILLS ===
          qualifications: educationInfo.qualifications || emp.qualifications || '',
          experiences: emp.experiences || [],
          skills: emp.skills || [],
          
          // === PROFILE ===
          profilePicture: emp.profilePicture || personalInfo.profilePicture || '',
          
          // === SYSTEM INFORMATION ===
          username: emp.username || '',
          lastLogin: emp.lastLogin,
          loginCount: emp.loginCount || 0,
          twoFactorEnabled: emp.twoFactorEnabled || false,
          
          // === TIMESTAMPS ===
          createdAt: emp.createdAt || new Date(),
          updatedAt: emp.updatedAt || new Date()
        };
      });
      
      setEmployees(transformedEmployees);
      setTotalPages(Math.ceil(total / itemsPerPage));
      setCurrentPage(page);
      
    } catch (err) {
      console.error('Error fetching employees:', err);
      
      if (err.response?.status === 401) {
        const errorMsg = err.response.data?.error || 'Session expired';
        setError(`${errorMsg}. Please login again.`);
        
        localStorage.removeItem('authToken');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      } else {
        setError(err.response?.data?.message || err.message || 'Failed to fetch employees');
      }
    } finally {
      setLoading(false);
      setIsLoading(false);
    }
  }, [checkAuth, navigate, searchTerm, selectedDepartment, selectedStatus, selectedRole, selectedType, itemsPerPage]);

  // Filter employees locally for immediate feedback
  const filteredEmployees = employees.filter(emp => {
    if (!emp) return false;
    
    const matchesSearch = 
      (emp.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (emp.employeeId?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (emp.email?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (emp.position?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (emp.phone?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (emp.department?.toLowerCase() || '').includes(searchTerm.toLowerCase());
    
    const matchesDepartment = selectedDepartment === 'all' || emp.department === selectedDepartment;
    const matchesStatus = selectedStatus === 'all' || 
      (selectedStatus === 'active' && emp.isActive !== false) ||
      (selectedStatus === 'inactive' && emp.isActive === false);
    const matchesRole = selectedRole === 'all' || emp.role === selectedRole;
    const matchesType = selectedType === 'all' || emp.employeeType === selectedType;
    
    return matchesSearch && matchesDepartment && matchesStatus && matchesRole && matchesType;
  });

  // Get unique values for filters
  const departments = ['all', ...new Set(employees
    .map(emp => emp?.department)
    .filter(dept => dept && dept.trim() !== ''))];

  const roles = ['all', ...new Set(employees
    .map(emp => emp?.role)
    .filter(role => role))];

  const employeeTypes = ['all', ...new Set(employees
    .map(emp => emp?.employeeType)
    .filter(type => type))];

  // Calculate stats
  const stats = {
    total: employees.length,
    active: employees.filter(emp => emp?.isActive !== false).length,
    inactive: employees.filter(emp => emp?.isActive === false).length,
    admins: employees.filter(emp => emp?.role === 'admin').length,
    hr: employees.filter(emp => emp?.role === 'hr').length,
    regular: employees.filter(emp => emp?.role === 'employee').length,
    permanent: employees.filter(emp => emp?.employeeType === 'permanent').length,
    contract: employees.filter(emp => emp?.employeeType === 'contract').length,
    intern: employees.filter(emp => emp?.employeeType === 'intern').length
  };

  // Delete employee
  const handleDelete = (employee) => {
    setEmployeeToDelete(employee);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    try {
      await axiosInstance.delete(`/employees/${employeeToDelete._id}`);
      
      setEmployees(employees.filter(emp => emp._id !== employeeToDelete._id));
      setShowDeleteModal(false);
      setEmployeeToDelete(null);
      setSuccess('Employee deleted successfully');
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Error deleting employee:', err);
      setError(err.response?.data?.message || 'Failed to delete employee');
    }
  };

  // Toggle employee status
  const handleToggleStatus = async (id, currentStatus) => {
    try {
      await axiosInstance.put(`/employees/${id}`, 
        { isActive: !currentStatus }
      );
      
      fetchEmployees(currentPage);
      setSuccess('Status updated successfully');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Error updating status:', err);
      setError(err.response?.data?.message || 'Failed to update status');
    }
  };

  // View employee details
  const handleViewEmployee = (employee) => {
    console.log('Selected employee address data:', {
      name: employee.name,
      presentAddress: employee.presentAddress,
      address: employee.address,
      addressInfo: employee.addressInfo,
      city: employee.city,
      state: employee.state,
      country: employee.country
    });
    setSelectedEmployee(employee);
    setShowViewModal(true);
    setActiveTab('personal');
  };

  // Bulk actions
  const handleBulkAction = async (action) => {
    if (selectedEmployees.length === 0) {
      setError('Please select employees first');
      return;
    }

    try {
      if (action === 'activate') {
        await axiosInstance.put('/employees/bulk-activate', {
          ids: selectedEmployees
        });
        setSuccess('Selected employees activated successfully');
      } else if (action === 'deactivate') {
        await axiosInstance.put('/employees/bulk-deactivate', {
          ids: selectedEmployees
        });
        setSuccess('Selected employees deactivated successfully');
      } else if (action === 'delete') {
        if (!window.confirm(`Are you sure you want to delete ${selectedEmployees.length} employees?`)) {
          return;
        }
        await axiosInstance.post('/employees/bulk-delete', {
          ids: selectedEmployees
        });
        setSuccess('Selected employees deleted successfully');
      }

      fetchEmployees(currentPage);
      setSelectedEmployees([]);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to perform bulk action');
    }
  };

  // Select/deselect all
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedEmployees(filteredEmployees.map(emp => emp._id));
    } else {
      setSelectedEmployees([]);
    }
  };

  // Handle individual selection
  const handleSelectEmployee = (id) => {
    if (selectedEmployees.includes(id)) {
      setSelectedEmployees(selectedEmployees.filter(empId => empId !== id));
    } else {
      setSelectedEmployees([...selectedEmployees, id]);
    }
  };

  // Export to CSV
  const handleExport = async () => {
    try {
      setExportLoading(true);
      const res = await axiosInstance.get('/employees/export', {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `employees_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      setSuccess('Export completed successfully');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Export error:', err);
      setError('Failed to export data');
    } finally {
      setExportLoading(false);
    }
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-PK', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  // Format currency
  const formatCurrency = (amount, currency) => {
    if (!amount || amount === 0 || amount === '' || amount === '0') return 'N/A';
    
    const currencySymbols = {
      'PKR': 'Rs ',
      'USD': '$',
      'EUR': '€',
      'GBP': '£',
      'INR': '₹',
      'AED': 'د.إ',
      'SAR': 'ر.س'
    };
    
    const symbol = currencySymbols[currency] || `${currency} `;
    return `${symbol}${parseFloat(amount).toLocaleString()}`;
  };

  // Get employee type label
  const getEmployeeTypeLabel = (type) => {
    const types = {
      'permanent': 'Permanent',
      'contract': 'Contractual',
      'intern': 'Intern/Trainee',
      'probation': 'Probationary',
      'consultant': 'Consultant',
      'visitor': 'Visitor/Special Access',
      'part-time': 'Part-time Employee',
      'freelance': 'Freelance',
      'other': 'Other'
    };
    return types[type] || type;
  };

  // Get role label
  const getRoleLabel = (role) => {
    const roles = {
      'admin': 'Administrator',
      'hr': 'HR Manager',
      'manager': 'Manager',
      'team-lead': 'Team Lead',
      'employee': 'Employee',
      'super-admin': 'Super Admin'
    };
    return roles[role] || role;
  };

  // Calculate age
  const calculateAge = (dateOfBirth) => {
    if (!dateOfBirth) return null;
    try {
      const dob = new Date(dateOfBirth);
      const today = new Date();
      let age = today.getFullYear() - dob.getFullYear();
      const monthDiff = today.getMonth() - dob.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
        age--;
      }
      return age;
    } catch (error) {
      return null;
    }
  };

  // Reset filters
  const resetFilters = () => {
    setSearchTerm('');
    setSelectedDepartment('all');
    setSelectedStatus('all');
    setSelectedRole('all');
    setSelectedType('all');
    setCurrentPage(1);
  };

  // Pagination controls
  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages) return;
    fetchEmployees(page);
  };

  // Format duration
  const formatDuration = (startDate, endDate) => {
    if (!startDate) return 'N/A';
    
    const start = new Date(startDate);
    const end = endDate ? new Date(endDate) : new Date();
    
    const years = end.getFullYear() - start.getFullYear();
    const months = end.getMonth() - start.getMonth();
    
    if (years > 0) {
      return `${years} year${years > 1 ? 's' : ''}`;
    } else if (months > 0) {
      return `${months} month${months > 1 ? 's' : ''}`;
    } else {
      return 'Less than 1 month';
    }
  };

  useEffect(() => {
    if (!checkAuth()) {
      navigate('/login');
      return;
    }
    
    fetchEmployees();
  }, [checkAuth, navigate, fetchEmployees]);

  // Auto-refresh every 5 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchEmployees(currentPage);
      }
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [currentPage, fetchEmployees]);

  if (loading && employees.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading employees...</p>
          <p className="text-sm text-gray-500 mt-2">Please wait while we fetch your data</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 shadow-xl">
        <div className="px-6 py-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-white">Employee Management</h1>
              <p className="text-blue-100 mt-1">Manage your organization's workforce efficiently</p>
              {currentUser && (
                <p className="text-sm text-blue-200 mt-2">
                  Logged in as: <span className="font-semibold">{currentUser.name}</span> • {getRoleLabel(currentUser.role)}
                </p>
              )}
            </div>
            <div className="mt-4 md:mt-0 flex flex-wrap gap-3">
              <button
                onClick={() => navigate('/admin/employees/new')}
                className="inline-flex items-center px-4 py-2 bg-white text-blue-600 rounded-lg shadow-sm text-sm font-semibold hover:bg-gray-50 transition-colors"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Add Employee
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Dashboard */}
      <div className="px-6 py-6">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-9 gap-4">
          {[
            { label: 'Total', value: stats.total, color: 'bg-blue-500', icon: <Users className="w-5 h-5" /> },
            { label: 'Active', value: stats.active, color: 'bg-green-500', icon: <UserCheck className="w-5 h-5" /> },
            { label: 'Inactive', value: stats.inactive, color: 'bg-red-500', icon: <UserX className="w-5 h-5" /> },
            { label: 'Admins', value: stats.admins, color: 'bg-purple-500', icon: <Shield className="w-5 h-5" /> },
            { label: 'HR', value: stats.hr, color: 'bg-orange-500', icon: <FileText className="w-5 h-5" /> },
            { label: 'Regular', value: stats.regular, color: 'bg-cyan-500', icon: <Users className="w-5 h-5" /> },
            { label: 'Permanent', value: stats.permanent, color: 'bg-indigo-500', icon: <Building className="w-5 h-5" /> },
            { label: 'Contract', value: stats.contract, color: 'bg-yellow-500', icon: <Briefcase className="w-5 h-5" /> },
            { label: 'Interns', value: stats.intern, color: 'bg-pink-500', icon: <Activity className="w-5 h-5" /> }
          ].map((stat, index) => (
            <div key={index} className="bg-white rounded-xl shadow-sm p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{stat.label}</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
                </div>
                <div className={`${stat.color} p-2 rounded-lg text-white`}>
                  {stat.icon}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Filters and Actions */}
      <div className="px-6 pb-6">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            {/* Search and Filters */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Search */}
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Search className="w-4 h-4 inline mr-1" />
                  Search Employees
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search by name, ID, email, or phone..."
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <Search className="absolute left-3 top-3.5 w-4 h-4 text-gray-400" />
                </div>
              </div>
              
              {/* Department Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Building className="w-4 h-4 inline mr-1" />
                  Department
                </label>
                <select
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  value={selectedDepartment}
                  onChange={(e) => setSelectedDepartment(e.target.value)}
                >
                  {departments.map(dept => (
                    <option key={dept} value={dept}>
                      {dept === 'all' ? 'All Departments' : dept}
                    </option>
                  ))}
                </select>
              </div>
              
              {/* Status Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Activity className="w-4 h-4 inline mr-1" />
                  Status
                </label>
                <select
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              
              {/* Role Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Shield className="w-4 h-4 inline mr-1" />
                  Role
                </label>
                <select
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                >
                  {roles.map(role => (
                    <option key={role} value={role}>
                      {role === 'all' ? 'All Roles' : getRoleLabel(role)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex gap-2">
                <button
                  onClick={() => fetchEmployees(currentPage)}
                  className="inline-flex items-center px-4 py-2.5 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors"
                  title="Refresh"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button
                  onClick={resetFilters}
                  className="inline-flex items-center px-4 py-2.5 bg-gray-50 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
                  title="Reset Filters"
                >
                  <Filter className="w-4 h-4" />
                </button>
                <button
                  onClick={handleExport}
                  disabled={exportLoading}
                  className="inline-flex items-center px-4 py-2.5 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors disabled:opacity-50"
                  title="Export Data"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
              
              <div className="flex gap-2">
                <button
                  onClick={() => setViewMode('cards')}
                  className={`px-4 py-2.5 rounded-lg ${viewMode === 'cards' ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'} transition-colors`}
                  title="Card View"
                >
                  📇
                </button>
                <button
                  onClick={() => setViewMode('table')}
                  className={`px-4 py-2.5 rounded-lg ${viewMode === 'table' ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'} transition-colors`}
                  title="Table View"
                >
                  📊
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Alerts */}
      <div className="px-6 pb-4">
        {error && (
          <div className="mb-4 bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg">
            <div className="flex items-center">
              <span className="text-red-500 mr-3">❌</span>
              <div className="flex-1">
                <p className="text-red-800 font-medium">Error</p>
                <p className="text-red-700 text-sm">{error}</p>
              </div>
              <button
                onClick={() => setError('')}
                className="text-red-500 hover:text-red-700"
              >
                ×
              </button>
            </div>
          </div>
        )}

        {success && (
          <div className="mb-4 bg-green-50 border-l-4 border-green-500 p-4 rounded-r-lg">
            <div className="flex items-center">
              <span className="text-green-500 mr-3">✅</span>
              <div className="flex-1">
                <p className="text-green-800 font-medium">Success</p>
                <p className="text-green-700 text-sm">{success}</p>
              </div>
              <button
                onClick={() => setSuccess('')}
                className="text-green-500 hover:text-green-700"
              >
                ×
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bulk Actions */}
      {selectedEmployees.length > 0 && (
        <div className="px-6 pb-4">
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  checked={selectedEmployees.length === filteredEmployees.length}
                  onChange={handleSelectAll}
                  className="h-4 w-4 text-blue-600 rounded"
                />
                <span className="ml-3 font-medium text-yellow-800">
                  {selectedEmployees.length} employee(s) selected
                </span>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => handleBulkAction('activate')}
                  className="px-3 py-1.5 bg-green-100 text-green-700 rounded text-sm font-medium hover:bg-green-200 transition-colors"
                >
                  Activate
                </button>
                <button
                  onClick={() => handleBulkAction('deactivate')}
                  className="px-3 py-1.5 bg-yellow-100 text-yellow-700 rounded text-sm font-medium hover:bg-yellow-200 transition-colors"
                >
                  Deactivate
                </button>
                <button
                  onClick={() => handleBulkAction('delete')}
                  className="px-3 py-1.5 bg-red-100 text-red-700 rounded text-sm font-medium hover:bg-red-200 transition-colors"
                >
                  Delete
                </button>
                <button
                  onClick={() => setSelectedEmployees([])}
                  className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded text-sm font-medium hover:bg-gray-200 transition-colors"
                >
                  Clear Selection
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="px-6 pb-6">
        {/* Results Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Employees ({filteredEmployees.length} of {employees.length})
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              {searchTerm && `Search results for "${searchTerm}"`}
              {!searchTerm && selectedDepartment !== 'all' && `Filtered by ${selectedDepartment} department`}
              {!searchTerm && selectedDepartment === 'all' && 'Showing all employees'}
            </p>
          </div>
          
          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center space-x-2 mt-4 sm:mt-0">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="p-2 rounded-lg border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm text-gray-700">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="p-2 rounded-lg border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                  fetchEmployees(1);
                }}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
              >
                <option value="10">10 per page</option>
                <option value="25">25 per page</option>
                <option value="50">50 per page</option>
                <option value="100">100 per page</option>
              </select>
            </div>
          )}
        </div>

        {/* Cards View */}
        {viewMode === 'cards' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredEmployees.map((employee) => (
              <div key={employee._id} className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-300 overflow-hidden">
                {/* Card Header */}
                <div className="p-5 border-b border-gray-100">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="relative">
                        <div className="h-14 w-14 rounded-full overflow-hidden bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center">
                          {employee.profilePicture ? (
                            <img 
                              src={getImageUrl(employee.profilePicture)}
                              alt={employee.name}
                              className="h-full w-full object-cover"
                              onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.parentElement.innerHTML = `
                                  <span class="text-blue-600 font-bold text-xl">
                                    ${employee.name?.charAt(0)?.toUpperCase() || '?'}
                                  </span>
                                `;
                              }}
                            />
                          ) : (
                            <span className="text-blue-600 font-bold text-xl">
                              {employee.name?.charAt(0)?.toUpperCase() || '?'}
                            </span>
                          )}
                        </div>
                        <span className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white ${
                          employee.isActive !== false ? 'bg-green-500' : 'bg-red-500'
                        }`}></span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{employee.name}</h3>
                        <div className="flex items-center space-x-2 mt-1">
                          <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded">
                            {employee.employeeId}
                          </span>
                          <span className={`text-xs px-2 py-1 rounded ${
                            employee.employeeType === 'permanent' ? 'bg-green-50 text-green-700' :
                            employee.employeeType === 'contract' ? 'bg-yellow-50 text-yellow-700' :
                            'bg-blue-50 text-blue-700'
                          }`}>
                            {getEmployeeTypeLabel(employee.employeeType)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={selectedEmployees.includes(employee._id)}
                      onChange={() => handleSelectEmployee(employee._id)}
                      className="h-4 w-4 text-blue-600 rounded"
                    />
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-5">
                  <div className="space-y-4">
                    <div className="flex items-center">
                      <Mail className="w-4 h-4 text-gray-400 mr-3" />
                      <span className="text-sm text-gray-600 truncate">{employee.email}</span>
                    </div>
                    <div className="flex items-center">
                      <Building className="w-4 h-4 text-gray-400 mr-3" />
                      <span className="text-sm text-gray-600">{employee.department}</span>
                    </div>
                    <div className="flex items-center">
                      <Briefcase className="w-4 h-4 text-gray-400 mr-3" />
                      <span className="text-sm text-gray-600">{employee.position}</span>
                    </div>
                    <div className="flex items-center">
                      <Phone className="w-4 h-4 text-gray-400 mr-3" />
                      <span className="text-sm text-gray-600">{employee.phone}</span>
                    </div>
                    {employee.salaryAmount > 0 && (
                      <div className="flex items-center">
                        <DollarSign className="w-4 h-4 text-gray-400 mr-3" />
                        <span className="text-sm text-gray-600">
                          {formatCurrency(employee.salaryAmount, employee.currency)}/{employee.salaryFrequency}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer */}
                <div className="px-5 py-4 bg-gray-50 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                        employee.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                        employee.role === 'hr' ? 'bg-orange-100 text-orange-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {getRoleLabel(employee.role)}
                      </span>
                      <span className="text-xs text-gray-500">
                        Joined: {formatDate(employee.joiningDate)}
                      </span>
                    </div>
                    <div className="flex space-x-1">
                      <button
                        onClick={() => handleViewEmployee(employee)}
                        className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => navigate(`/admin/employees/edit/${employee._id}`)}
                        className="p-2 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleToggleStatus(employee._id, employee.isActive)}
                        className={`p-2 rounded-lg transition-colors ${
                          employee.isActive !== false
                            ? 'text-gray-600 hover:text-yellow-600 hover:bg-yellow-50'
                            : 'text-gray-600 hover:text-green-600 hover:bg-green-50'
                        }`}
                        title={employee.isActive !== false ? 'Deactivate' : 'Activate'}
                      >
                        {employee.isActive !== false ? (
                          <UserX className="w-4 h-4" />
                        ) : (
                          <UserCheck className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        onClick={() => handleDelete(employee)}
                        className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Table View */}
        {viewMode === 'table' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-4 text-left">
                      <input
                        type="checkbox"
                        checked={selectedEmployees.length === filteredEmployees.length && filteredEmployees.length > 0}
                        onChange={handleSelectAll}
                        className="h-4 w-4 text-blue-600 rounded"
                      />
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Employee</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Contact</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Employment</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Salary</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {filteredEmployees.map((employee) => (
                    <tr key={employee._id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <input
                          type="checkbox"
                          checked={selectedEmployees.includes(employee._id)}
                          onChange={() => handleSelectEmployee(employee._id)}
                          className="h-4 w-4 text-blue-600 rounded"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="h-10 w-10 rounded-full overflow-hidden bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center mr-4">
                            {employee.profilePicture ? (
                              <img 
                                src={getImageUrl(employee.profilePicture)}
                                alt={employee.name}
                                className="h-full w-full object-cover"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  e.target.parentElement.innerHTML = `
                                    <span class="text-blue-600 font-semibold">
                                      ${employee.name?.charAt(0)?.toUpperCase() || '?'}
                                    </span>
                                  `;
                                }}
                              />
                            ) : (
                              <span className="text-blue-600 font-semibold">
                                {employee.name?.charAt(0)?.toUpperCase() || '?'}
                              </span>
                            )}
                          </div>
                          <div>
                            <div className="font-medium text-gray-900">{employee.name}</div>
                            <div className="text-sm text-gray-500 mt-1">
                              <span className="inline-block bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs font-medium mr-2">
                                {employee.employeeId}
                              </span>
                              <span className="text-xs text-gray-400">
                                {getEmployeeTypeLabel(employee.employeeType)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <div className="flex items-center text-sm">
                            <Mail className="w-3 h-3 text-gray-400 mr-2" />
                            <span className="text-gray-900">{employee.email}</span>
                          </div>
                          <div className="flex items-center text-sm">
                            <Phone className="w-3 h-3 text-gray-400 mr-2" />
                            <span className="text-gray-600">{employee.phone || 'N/A'}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <div className="text-sm font-medium text-gray-900">{employee.department || '—'}</div>
                          <div className="text-sm text-gray-600">{employee.position || '—'}</div>
                          <div className="text-xs text-gray-400">
                            <Calendar className="w-3 h-3 inline mr-1" />
                            {formatDate(employee.joiningDate)}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {employee.salaryAmount > 0 ? (
                          <div>
                            <div className="font-medium text-gray-900">
                              {formatCurrency(employee.salaryAmount, employee.currency)}
                            </div>
                            <div className="text-xs text-gray-500 capitalize">{employee.salaryFrequency}</div>
                          </div>
                        ) : (
                          <span className="text-sm text-gray-500">N/A</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col space-y-2">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            employee.isActive !== false
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {employee.isActive !== false ? 'Active' : 'Inactive'}
                          </span>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            employee.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                            employee.role === 'hr' ? 'bg-orange-100 text-orange-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {getRoleLabel(employee.role)}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleViewEmployee(employee)}
                            className="inline-flex items-center px-3 py-1.5 bg-blue-50 text-blue-700 text-sm font-medium rounded-lg hover:bg-blue-100 transition-colors"
                          >
                            <Eye className="w-3 h-3 mr-1" />
                            View
                          </button>
                          <button
                            onClick={() => navigate(`/admin/employees/edit/${employee._id}`)}
                            className="inline-flex items-center px-3 py-1.5 bg-green-50 text-green-700 text-sm font-medium rounded-lg hover:bg-green-100 transition-colors"
                          >
                            <Edit className="w-3 h-3 mr-1" />
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Empty State */}
        {filteredEmployees.length === 0 && (
          <div className="text-center py-16 bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="mx-auto h-24 w-24 text-gray-300 mb-6">
              <Users className="w-full h-full" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No employees found</h3>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">
              {searchTerm || selectedDepartment !== 'all' || selectedStatus !== 'all' || selectedRole !== 'all'
                ? 'No employees match your current filters. Try adjusting your search criteria.'
                : 'Start building your team by adding the first employee.'}
            </p>
            <div className="space-x-4">
              {searchTerm || selectedDepartment !== 'all' || selectedStatus !== 'all' || selectedRole !== 'all' ? (
                <button
                  onClick={resetFilters}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Filter className="w-4 h-4 mr-2" />
                  Clear Filters
                </button>
              ) : (
                <button
                  onClick={() => navigate('/admin/employees/new')}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <UserPlus className="w-4 h-4 mr-2" />
                  Add First Employee
                </button>
              )}
              <button
                onClick={fetchEmployees}
                className="inline-flex items-center px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-200 transition-colors"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </button>
            </div>
          </div>
        )}

        {/* Bottom Pagination */}
        {filteredEmployees.length > 0 && totalPages > 1 && (
          <div className="mt-8 flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-700 mb-4 sm:mb-0">
              Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredEmployees.length)} of {filteredEmployees.length} results
            </p>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => handlePageChange(1)}
                disabled={currentPage === 1}
                className="px-3 py-2 text-sm border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                First
              </button>
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-3 py-2 text-sm border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Previous
              </button>
              <span className="px-3 py-2 text-sm text-gray-700">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-3 py-2 text-sm border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Next
              </button>
              <button
                onClick={() => handlePageChange(totalPages)}
                disabled={currentPage === totalPages}
                className="px-3 py-2 text-sm border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Last
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Employee View Modal */}
      {showViewModal && selectedEmployee && (
        <EmployeeViewModal
          employee={selectedEmployee}
          onClose={() => setShowViewModal(false)}
          onEdit={() => {
            setShowViewModal(false);
            navigate(`/admin/employees/edit/${selectedEmployee._id}`);
          }}
          getImageUrl={getImageUrl}
          formatDate={formatDate}
          formatCurrency={formatCurrency}
          getEmployeeTypeLabel={getEmployeeTypeLabel}
          getRoleLabel={getRoleLabel}
          calculateAge={calculateAge}
          formatDuration={formatDuration}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && employeeToDelete && (
        <DeleteConfirmationModal
          employee={employeeToDelete}
          onClose={() => setShowDeleteModal(false)}
          onConfirm={confirmDelete}
          getImageUrl={getImageUrl}
        />
      )}
    </div>
  );
};

// Employee View Modal Component - UPDATED with all AddEmployee fields
const EmployeeViewModal = ({
  employee,
  onClose,
  onEdit,
  getImageUrl,
  formatDate,
  formatCurrency,
  getEmployeeTypeLabel,
  getRoleLabel,
  calculateAge,
  formatDuration,
  activeTab,
  setActiveTab
}) => {
  const tabs = [
    { id: 'personal', label: 'Personal', icon: '👤' },
    { id: 'employment', label: 'Employment', icon: '💼' },
    { id: 'address', label: 'Address', icon: '🏠' },
    { id: 'emergency', label: 'Emergency', icon: '🚨' },
    { id: 'salary', label: 'Salary & Bank', icon: '💰' },
    { id: 'documents', label: 'Qualifications', icon: '🎓' },
    { id: 'system', label: 'System', icon: '⚙️' }
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-6xl w-full max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-8 py-6 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <div className="h-20 w-20 rounded-full overflow-hidden bg-white flex items-center justify-center ring-4 ring-white/20">
                  {employee.profilePicture ? (
                    <img 
                      src={getImageUrl(employee.profilePicture)}
                      alt={employee.name}
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.parentElement.innerHTML = `
                          <span class="text-blue-600 font-bold text-2xl">
                            ${employee.name?.charAt(0)?.toUpperCase() || '?'}
                          </span>
                        `;
                      }}
                    />
                  ) : (
                    <span className="text-blue-600 font-bold text-2xl">
                      {employee.name?.charAt(0)?.toUpperCase() || '?'}
                    </span>
                  )}
                </div>
                <span className={`absolute bottom-0 right-0 w-6 h-6 rounded-full border-4 border-white ${
                  employee.isActive !== false ? 'bg-green-500' : 'bg-red-500'
                }`}></span>
              </div>
              <div>
                <h2 className="text-2xl font-bold">{employee.name}</h2>
                <div className="flex items-center space-x-3 mt-2">
                  <span className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full text-sm">
                    {employee.employeeId}
                  </span>
                  <span className={`px-3 py-1 rounded-full text-sm ${
                    employee.role === 'admin' ? 'bg-purple-500/20' :
                    employee.role === 'hr' ? 'bg-orange-500/20' :
                    'bg-blue-500/20'
                  }`}>
                    {getRoleLabel(employee.role)}
                  </span>
                  <span className="px-3 py-1 bg-white/20 backdrop-blur-sm rounded-full text-sm">
                    {getEmployeeTypeLabel(employee.employeeType)}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:text-gray-200 text-2xl"
            >
              ×
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="border-b border-gray-200">
          <nav className="flex space-x-1 px-8 pt-4 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center px-4 py-3 text-sm font-medium rounded-t-lg border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600 bg-blue-50'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-8">
            {/* Personal Information */}
            {activeTab === 'personal' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-blue-50 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-blue-900 mb-4">
                    <User className="w-5 h-5 inline mr-2" />
                    Basic Information
                  </h3>
                  <div className="space-y-4">
                    <InfoRow label="Full Name" value={employee.name} />
                    <InfoRow label="Father Name" value={employee.fatherName} />
                    <InfoRow label="CNIC Number" value={employee.idCardNumber} />
                    <InfoRow label="CNIC Issue Date" value={formatDate(employee.idCardIssueDate)} />
                    <InfoRow label="CNIC Expiry Date" value={formatDate(employee.idCardExpiryDate)} />
                    <InfoRow label="Email" value={employee.email} type="email" />
                    <InfoRow label="Primary Phone" value={employee.phone} type="phone" />
                    <InfoRow label="Alternate Phone" value={employee.alternatePhone} type="phone" />
                  </div>
                </div>
                <div className="bg-green-50 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-green-900 mb-4">
                    <Heart className="w-5 h-5 inline mr-2" />
                    Personal Details
                  </h3>
                  <div className="space-y-4">
                    <InfoRow label="Date of Birth" value={formatDate(employee.dateOfBirth)} />
                    {employee.dateOfBirth && (
                      <InfoRow label="Age" value={`${calculateAge(employee.dateOfBirth)} years`} />
                    )}
                    <InfoRow label="Gender" value={employee.gender} />
                    <InfoRow label="Blood Group" value={employee.bloodGroup} />
                    <InfoRow label="Marital Status" value={employee.maritalStatus} />
                  </div>
                </div>
              </div>
            )}

            {/* Employment Information */}
            {activeTab === 'employment' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-indigo-50 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-indigo-900 mb-4">
                    <Briefcase className="w-5 h-5 inline mr-2" />
                    Employment Details
                  </h3>
                  <div className="space-y-4">
                    <InfoRow label="Employee Type" value={
                      employee.customEmployeeType || getEmployeeTypeLabel(employee.employeeType)
                    } />
                    <InfoRow label="Department" value={
                      employee.customDepartment || employee.department
                    } />
                    <InfoRow label="Position" value={
                      employee.customPosition || employee.position
                    } />
                    <InfoRow label="Employee ID" value={employee.employeeId} />
                    <InfoRow label="Joining Date" value={formatDate(employee.joiningDate)} />
                    <InfoRow label="Probation Period" value={
                      employee.customProbationPeriod || `${employee.probationPeriod} months`
                    } />
                  </div>
                </div>
                <div className="bg-purple-50 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-purple-900 mb-4">
                    <Target className="w-5 h-5 inline mr-2" />
                    System & Reporting
                  </h3>
                  <div className="space-y-4">
                    <InfoRow label="System Role" value={
                      employee.customSystemRole || getRoleLabel(employee.role)
                    } />
                    <InfoRow label="Reporting Manager" value={employee.reportingManager} />
                    <InfoRow label="Account Status" value={
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        employee.isActive !== false
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {employee.isActive !== false ? 'Active' : 'Inactive'}
                      </span>
                    } />
                    <InfoRow label="System Access" value={
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        employee.hasSystemAccess
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {employee.hasSystemAccess ? 'Granted' : 'Not Granted'}
                      </span>
                    } />
                  </div>
                </div>
              </div>
            )}

            {/* Address Information - FIXED */}
            {activeTab === 'address' && (
              <div className="space-y-8">
                {/* Present Address */}
                <div className="bg-orange-50 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-orange-900 mb-4">
                    <Home className="w-5 h-5 inline mr-2" />
                    Present Address
                  </h3>
                  <div className="space-y-4">
                    {/* Check all possible address fields */}
                    <InfoRow label="Address" value={
                      employee.presentAddress || 
                      employee.address || 
                      (employee.addressInfo && (employee.addressInfo.presentAddress || employee.addressInfo.address)) || 
                      'Not provided'
                    } multiline />
                    
                    <div className="grid grid-cols-2 gap-4">
                      <InfoRow label="City" value={
                        employee.city || 
                        (employee.addressInfo && employee.addressInfo.city) || 
                        'Not provided'
                      } />
                      
                      <InfoRow label="State" value={
                        employee.state || 
                        (employee.addressInfo && employee.addressInfo.state) || 
                        'Not provided'
                      } />
                      
                      <InfoRow label="Country" value={
                        employee.country || 
                        (employee.addressInfo && employee.addressInfo.country) || 
                        'Pakistan'
                      } />
                      
                      <InfoRow label="Postal Code" value={
                        employee.postalCode || 
                        (employee.addressInfo && employee.addressInfo.postalCode) || 
                        'Not provided'
                      } />
                    </div>
                  </div>
                </div>
                
                {/* Permanent Address - Check for all possible locations */}
                {(employee.permanentAddress || 
                  (employee.addressInfo && employee.addressInfo.permanentAddress)) ? (
                  
                  <div className="bg-yellow-50 rounded-xl p-6">
                    <h3 className="text-lg font-semibold text-yellow-900 mb-4">
                      <Home className="w-5 h-5 inline mr-2" />
                      Permanent Address
                    </h3>
                    <div className="space-y-4">
                      <InfoRow label="Address" value={
                        employee.permanentAddress || 
                        (employee.addressInfo && employee.addressInfo.permanentAddress) || 
                        'Not provided'
                      } multiline />
                      
                      {(employee.permanentAddress && employee.permanentAddress !== employee.presentAddress) && (
                        <div className="text-sm text-yellow-700 bg-yellow-100 p-3 rounded-lg">
                          ⚠️ Permanent address is different from present address
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="bg-gray-50 rounded-xl p-6">
                    <div className="text-center py-4">
                      <Home className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                      <p className="text-gray-600">Same as present address</p>
                      <p className="text-sm text-gray-500 mt-1">
                        Permanent address matches present address or not provided separately
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Emergency Contact */}
            {activeTab === 'emergency' && (
              <div className="bg-red-50 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-red-900 mb-6">
                  <AlertCircle className="w-5 h-5 inline mr-2" />
                  Emergency Contacts
                </h3>
                {employee.emergencyContacts && employee.emergencyContacts.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {employee.emergencyContacts.map((contact, index) => (
                      <div key={index} className="bg-white rounded-lg p-4 shadow-sm">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-medium text-gray-900">Contact #{index + 1}</h4>
                          <span className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full">
                            {contact.relation || 'Emergency'}
                          </span>
                        </div>
                        <div className="space-y-3">
                          <InfoRow label="Name" value={contact.name} />
                          <InfoRow label="Phone" value={contact.phone} type="phone" />
                          <InfoRow label="Relationship" value={contact.relation} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 bg-white rounded-lg">
                    <span className="text-4xl mb-4 block">📞</span>
                    <p className="text-gray-500">No emergency contact information available</p>
                  </div>
                )}
              </div>
            )}

            {/* Salary & Bank Information */}
            {activeTab === 'salary' && (
              <div className="space-y-8">
                <div className="bg-green-50 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-green-900 mb-4">
                    <DollarSign className="w-5 h-5 inline mr-2" />
                    Salary Details
                  </h3>
                  <div className="space-y-4">
                    <InfoRow label="Basic Salary" value={formatCurrency(employee.salaryAmount, employee.currency)} />
                    <div className="grid grid-cols-2 gap-4">
                      <InfoRow label="Fuel Allowance" value={formatCurrency(employee.fuelAllowance, employee.currency)} />
                      <InfoRow label="Medical Allowance" value={formatCurrency(employee.medicalAllowance, employee.currency)} />
                      <InfoRow label="Special Allowance" value={formatCurrency(employee.specialAllowance, employee.currency)} />
                      <InfoRow label="Other Allowance" value={formatCurrency(employee.otherAllowance, employee.currency)} />
                    </div>
                    <div className="bg-white p-4 rounded-lg border border-green-200">
                      <div className="flex justify-between items-center">
                        <span className="font-medium text-green-800">Total Salary:</span>
                        <span className="text-xl font-bold text-green-900">
                          {formatCurrency(employee.totalSalary, employee.currency)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm text-green-700 mt-2">
                        <span>Frequency: {employee.salaryFrequency}</span>
                        <span>Currency: {employee.currency}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-blue-50 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-blue-900 mb-4">
                    <CreditCard className="w-5 h-5 inline mr-2" />
                    Bank Account Details
                  </h3>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <InfoRow label="Bank Name" value={employee.bankName} />
                      <InfoRow label="Account Number" value={employee.bankAccountNumber} />
                      <InfoRow label="Account Title" value={employee.bankAccountTitle} />
                      <InfoRow label="Branch Code" value={employee.bankBranchCode} />
                    </div>
                    <InfoRow label="IBAN Number" value={employee.ibanNumber} />
                  </div>
                </div>
              </div>
            )}

            {/* Qualifications & Skills */}
            {activeTab === 'documents' && (
              <div className="space-y-8">
                <div className="bg-purple-50 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-purple-900 mb-4">
                    <GraduationCap className="w-5 h-5 inline mr-2" />
                    Qualifications & Experience
                  </h3>
                  <div className="space-y-4">
                    <InfoRow label="Qualifications" value={employee.qualifications} multiline />
                    
                    {employee.experiences && employee.experiences.length > 0 && (
                      <div>
                        <h4 className="font-medium text-gray-900 mb-3">Work Experience</h4>
                        <div className="space-y-3">
                          {employee.experiences.map((exp, index) => (
                            <div key={index} className="bg-white p-4 rounded-lg">
                              <div className="flex justify-between items-start">
                                <div>
                                  <h5 className="font-medium text-gray-900">{exp.position}</h5>
                                  <p className="text-sm text-gray-600">{exp.company}</p>
                                </div>
                                <span className="text-xs text-gray-500">{exp.duration}</span>
                              </div>
                              {exp.description && (
                                <p className="text-sm text-gray-700 mt-2">{exp.description}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-cyan-50 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-cyan-900 mb-4">
                    <Award className="w-5 h-5 inline mr-2" />
                    Skills
                  </h3>
                  {employee.skills && employee.skills.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {employee.skills.map((skill, index) => (
                        <div key={index} className="bg-white px-3 py-2 rounded-lg flex items-center">
                          <span className="font-medium text-gray-900">{skill.name}</span>
                          {skill.level && (
                            <span className="ml-2 px-2 py-1 bg-cyan-100 text-cyan-800 text-xs rounded-full">
                              {skill.level}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500">No skills listed</p>
                  )}
                </div>
              </div>
            )}

            {/* System Information */}
            {activeTab === 'system' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-gray-50 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    <Shield className="w-5 h-5 inline mr-2" />
                    Account Information
                  </h3>
                  <div className="space-y-4">
                    <InfoRow label="Username" value={employee.username} />
                    <InfoRow label="Account Created" value={formatDate(employee.createdAt)} />
                    <InfoRow label="Last Updated" value={formatDate(employee.updatedAt)} />
                    {employee.lastLogin && (
                      <InfoRow label="Last Login" value={formatDate(employee.lastLogin)} />
                    )}
                    {employee.loginCount !== undefined && (
                      <InfoRow label="Total Logins" value={employee.loginCount} />
                    )}
                  </div>
                </div>
                <div className="bg-gray-50 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    <Clock className="w-5 h-5 inline mr-2" />
                    Security Settings
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-white rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">Two-Factor Authentication</p>
                        <p className="text-sm text-gray-600">Additional security layer</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                        employee.twoFactorEnabled
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {employee.twoFactorEnabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-white rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">System Access Status</p>
                        <p className="text-sm text-gray-600">Can access HRM system</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                        employee.hasSystemAccess
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {employee.hasSystemAccess ? 'Access Granted' : 'Access Denied'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-8 py-6 bg-gray-50 border-t border-gray-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="text-sm text-gray-600">
            <div className="flex flex-wrap gap-4">
              <div>
                Employee ID: <span className="font-semibold text-gray-900">{employee.employeeId}</span>
              </div>
              {employee.lastLogin && (
                <div>
                  Last Login: <span className="font-medium">{formatDate(employee.lastLogin)}</span>
                </div>
              )}
              <div>
                Status: <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  employee.isActive !== false
                    ? 'bg-green-100 text-green-800'
                    : 'bg-red-100 text-red-800'
                }`}>
                  {employee.isActive !== false ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={onClose}
              className="px-5 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Close
            </button>
            <button
              onClick={onEdit}
              className="px-5 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center"
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit Employee
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Delete Confirmation Modal Component
const DeleteConfirmationModal = ({ employee, onClose, onConfirm, getImageUrl }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center">
              <Trash2 className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Confirm Delete</h3>
              <p className="text-sm text-gray-600">This action cannot be undone</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-500"
          >
            ×
          </button>
        </div>
        
        <div className="flex items-center p-4 bg-red-50 rounded-lg mb-6">
          <div className="h-16 w-16 rounded-full overflow-hidden bg-white flex items-center justify-center mr-4">
            {employee.profilePicture ? (
              <img 
                src={getImageUrl(employee.profilePicture)}
                alt={employee.name}
                className="h-full w-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentElement.innerHTML = `
                    <span class="text-red-600 font-bold text-xl">
                      ${employee.name?.charAt(0)?.toUpperCase() || '?'}
                    </span>
                  `;
                }}
              />
            ) : (
              <span className="text-red-600 font-bold text-xl">
                {employee.name?.charAt(0)?.toUpperCase() || '?'}
              </span>
            )}
          </div>
          <div>
            <p className="font-semibold text-gray-900">{employee.name}</p>
            <p className="text-sm text-gray-600">{employee.employeeId} • {employee.department}</p>
          </div>
        </div>
        
        <p className="text-gray-600 mb-6">
          Are you sure you want to delete <span className="font-semibold">{employee.name}</span>? 
          This will permanently remove all employee data from the system.
        </p>
        
        <div className="flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-5 py-2.5 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors inline-flex items-center"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Delete Employee
          </button>
        </div>
      </div>
    </div>
  );
};

// Info Row Component - UPDATED
const InfoRow = ({ label, value, type = 'text', multiline = false }) => {
  // Check all possible empty values
  const isEmpty = 
    value === undefined || 
    value === null || 
    value === '' || 
    value === 0 || 
    value === '0' ||
    (Array.isArray(value) && value.length === 0) ||
    (typeof value === 'object' && value !== null && Object.keys(value).length === 0);
  
  if (isEmpty) {
    return (
      <div className="flex justify-between items-start py-3 border-b border-gray-100">
        <span className="text-sm font-medium text-gray-600">{label}</span>
        <span className="text-sm text-gray-400">—</span>
      </div>
    );
  }
  
  let displayValue = value;
  
  if (type === 'email' && value) {
    displayValue = (
      <a href={`mailto:${value}`} className="text-blue-600 hover:text-blue-800 break-words">
        {value}
      </a>
    );
  } else if (type === 'phone' && value) {
    displayValue = (
      <a href={`tel:${value}`} className="text-blue-600 hover:text-blue-800">
        {value}
      </a>
    );
  } else if (React.isValidElement(value)) {
    displayValue = value;
  }
  
  if (multiline) {
    return (
      <div className="py-3 border-b border-gray-100">
        <span className="block text-sm font-medium text-gray-600 mb-2">{label}</span>
        <p className="text-sm text-gray-900 whitespace-pre-line bg-white p-3 rounded-lg border border-gray-200 break-words">
          {value}
        </p>
      </div>
    );
  }
  
  return (
    <div className="flex justify-between items-start py-3 border-b border-gray-100">
      <span className="text-sm font-medium text-gray-600 flex-shrink-0 pr-4">{label}</span>
      <span className="text-sm text-gray-900 text-right break-words max-w-[60%]">
        {displayValue}
      </span>
    </div>
  );
};

export default AdminEmployee;