import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const AddEmployee = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  
  const [formData, setFormData] = useState({
    // Basic Information
    name: '',
    fatherName: '',
    email: '',
    phone: '',
    idCardNumber: '',
    idCardIssueDate: '',
    idCardExpiryDate: '',
    dateOfBirth: '',
    gender: 'male',
    bloodGroup: '',
    maritalStatus: 'single',
    
    // Employment Information
    employeeType: 'permanent',
    showEmployeeTypeCustom: false,
    customEmployeeType: '',
    department: 'General',
    showDepartmentCustom: false,
    customDepartment: '',
    position: 'Employee',
    showPositionCustom: false,
    customPosition: '',
    joiningDate: '',
    probationPeriod: '3',
    reportingManager: '',
    systemRole: 'employee',
    showSystemRoleCustom: false,
    customSystemRole: '',
    
    // Address Information
    presentAddress: '',
    permanentAddress: '',
    city: '',
    state: '',
    country: 'Pakistan',
    postalCode: '',
    
    // Emergency Contact (Multiple)
    emergencyContacts: [
      { name: '', phone: '', relation: 'parent' }
    ],
    
    // Salary Information
    salaryAmount: '',
    fuelAllowance: '',
    medicalAllowance: '',
    specialAllowance: '',
    otherAllowance: '',
    totalSalary: '0',
    currency: 'PKR',
    salaryFrequency: 'monthly',
    bankName: '',
    bankAccountNumber: '',
    bankAccountTitle: '',
    bankBranchCode: '',
    ibanNumber: '',
    
    // Additional Information
    qualifications: '',
    experiences: [{ company: '', position: '', duration: '', description: '' }],
    skills: [{ name: '', level: 'intermediate' }],
    
    // System Information
    isActive: true,
    hasSystemAccess: true
  });
  
  const [documents, setDocuments] = useState({
    profilePicture: null,
    cv: null,
    cnicFront: null,
    cnicBack: null,
    degree: null,
    experienceLetters: [],
    otherDocuments: []
  });
  
  const [documentPreviews, setDocumentPreviews] = useState({});
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [generatedPassword, setGeneratedPassword] = useState('');
  const [generatedEmployeeId, setGeneratedEmployeeId] = useState('');
  const [positions, setPositions] = useState([]);
  const [loadingPositions, setLoadingPositions] = useState(false);
  const [emailChecking, setEmailChecking] = useState(false);
  const [cnicChecking, setCnicChecking] = useState(false);
  const [emailExists, setEmailExists] = useState(false);
  const [cnicExists, setCnicExists] = useState(false);
  
  // Departments list
  const departments = [
    'General',
    'IT',
    'Human Resources',
    'Finance',
    'Marketing',
    'Sales',
    'Operations',
    'Customer Service',
    'Research & Development',
    'Administration',
    'Engineering',
    'Product',
    'Quality Assurance',
    'Legal',
    'Procurement',
    'Logistics',
    'Healthcare',
    'Education'
  ];

  // Employee Types
  const employeeTypes = [
    { value: 'permanent', label: 'Permanent Employee' },
    { value: 'contract', label: 'Contractual Employee' },
    { value: 'intern', label: 'Intern/Trainee' },
    { value: 'probation', label: 'Probationary' },
    { value: 'consultant', label: 'Consultant' },
    { value: 'visitor', label: 'Visitor/Special Access' },
    { value: 'part-time', label: 'Part-time Employee' },
    { value: 'freelance', label: 'Freelance' },
    { value: 'other', label: 'Other (Add Custom)' }
  ];

  // Genders
  const genders = [
    { value: 'male', label: 'Male' },
    { value: 'female', label: 'Female' },
    { value: 'other', label: 'Other' },
    { value: 'prefer-not-to-say', label: 'Prefer not to say' }
  ];

  // Marital Status
  const maritalStatuses = [
    { value: 'single', label: 'Single' },
    { value: 'married', label: 'Married' },
    { value: 'divorced', label: 'Divorced' },
    { value: 'widowed', label: 'Widowed' },
    { value: 'separated', label: 'Separated' }
  ];

  // Blood Groups
  const bloodGroups = [
    { value: '', label: 'Select Blood Group' },
    { value: 'A+', label: 'A Positive (A+)' },
    { value: 'A-', label: 'A Negative (A-)' },
    { value: 'B+', label: 'B Positive (B+)' },
    { value: 'B-', label: 'B Negative (B-)' },
    { value: 'O+', label: 'O Positive (O+)' },
    { value: 'O-', label: 'O Negative (O-)' },
    { value: 'AB+', label: 'AB Positive (AB+)' },
    { value: 'AB-', label: 'AB Negative (AB-)' }
  ];

  // Emergency Contact Relations
  const emergencyRelations = [
    { value: 'parent', label: 'Parent' },
    { value: 'spouse', label: 'Spouse' },
    { value: 'sibling', label: 'Sibling' },
    { value: 'child', label: 'Child' },
    { value: 'friend', label: 'Friend' },
    { value: 'relative', label: 'Relative' },
    { value: 'colleague', label: 'Colleague' },
    { value: 'other', label: 'Other' }
  ];

  // Probation Periods (months)
  const probationPeriods = [
    { value: '1', label: '1 Month' },
    { value: '2', label: '2 Months' },
    { value: '3', label: '3 Months' },
    { value: '6', label: '6 Months' },
    { value: '12', label: '12 Months' },
    { value: 'none', label: 'No Probation' },
    { value: 'other', label: 'Other (Add Custom)' }
  ];

  // Pakistani Cities
  const pakistaniCities = [
    'Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan',
    'Peshawar', 'Quetta', 'Gujranwala', 'Sialkot', 'Sargodha', 'Bahawalpur',
    'Sukkur', 'Jhang', 'Sheikhupura', 'Mardan', 'Gujrat', 'Kasur', 'Rahim Yar Khan',
    'Other'
  ];

  // Salary frequencies
  const salaryFrequencies = ['hourly', 'daily', 'weekly', 'bi-weekly', 'monthly', 'annually'];
  
  // Currencies
  const currencies = [
    { code: 'PKR', name: 'Pakistani Rupee (₨)' },
    { code: 'USD', name: 'US Dollar ($)' },
    { code: 'EUR', name: 'Euro (€)' },
    { code: 'GBP', name: 'British Pound (£)' },
    { code: 'AED', name: 'UAE Dirham (د.إ)' },
    { code: 'SAR', name: 'Saudi Riyal (ر.س)' }
  ];

  // System Roles
  const systemRoles = [
    { value: 'employee', label: 'Employee (Basic Access)' },
    { value: 'team-lead', label: 'Team Lead' },
    { value: 'manager', label: 'Manager' },
    { value: 'hr', label: 'HR Personnel' },
    { value: 'admin', label: 'Administrator' },
    { value: 'super-admin', label: 'Super Admin' },
    { value: 'other', label: 'Other (Add Custom)' }
  ];

  // Skill Levels
  const skillLevels = [
    { value: 'beginner', label: 'Beginner' },
    { value: 'intermediate', label: 'Intermediate' },
    { value: 'advanced', label: 'Advanced' },
    { value: 'expert', label: 'Expert' }
  ];

  // Load draft data on component mount
  useEffect(() => {
    const savedDraft = localStorage.getItem('employeeDraft');
    const savedDocs = localStorage.getItem('employeeDocuments');
    
    if (savedDraft) {
      setFormData(JSON.parse(savedDraft));
    }
    if (savedDocs) {
      setDocuments(JSON.parse(savedDocs));
    }
  }, []);

  // Auto-save form data
  useEffect(() => {
    const saveDraft = () => {
      localStorage.setItem('employeeDraft', JSON.stringify(formData));
      localStorage.setItem('employeeDocuments', JSON.stringify(documents));
    };
    
    const timer = setTimeout(saveDraft, 2000);
    return () => clearTimeout(timer);
  }, [formData, documents]);

  // Fetch positions based on department
  useEffect(() => {
    const fetchPositions = async () => {
      if (formData.department && !formData.showDepartmentCustom) {
        setLoadingPositions(true);
        try {
          const token = localStorage.getItem('token');
          const response = await axios.get(
            `http://localhost:5000/api/positions?department=${formData.department}`,
            {
              headers: { 'Authorization': `Bearer ${token}` }
            }
          );
          setPositions(response.data);
        } catch (error) {
          console.error('Error fetching positions:', error);
        } finally {
          setLoadingPositions(false);
        }
      }
    };
    
    fetchPositions();
  }, [formData.department]);

  // Check email uniqueness
  useEffect(() => {
    const checkEmail = async () => {
      if (formData.email && formData.email.includes('@')) {
        setEmailChecking(true);
        try {
          const token = localStorage.getItem('token');
          const response = await axios.get(
            `http://localhost:5000/api/employees/check-email/${formData.email}`,
            {
              headers: { 'Authorization': `Bearer ${token}` }
            }
          );
          setEmailExists(response.data.exists);
          if (response.data.exists) {
            setErrors(prev => ({ ...prev, email: 'Email already registered' }));
          } else if (errors.email === 'Email already registered') {
            const newErrors = { ...errors };
            delete newErrors.email;
            setErrors(newErrors);
          }
        } catch (error) {
          console.error('Error checking email:', error);
        } finally {
          setEmailChecking(false);
        }
      }
    };

    const timer = setTimeout(checkEmail, 500);
    return () => clearTimeout(timer);
  }, [formData.email]);

  // Check CNIC uniqueness
  useEffect(() => {
    const checkCNIC = async () => {
      if (formData.idCardNumber && formData.idCardNumber.includes('-')) {
        setCnicChecking(true);
        try {
          const token = localStorage.getItem('token');
          const response = await axios.get(
            `http://localhost:5000/api/employees/check-cnic/${formData.idCardNumber}`,
            {
              headers: { 'Authorization': `Bearer ${token}` }
            }
          );
          setCnicExists(response.data.exists);
          if (response.data.exists) {
            setErrors(prev => ({ ...prev, idCardNumber: 'CNIC already registered' }));
          } else if (errors.idCardNumber === 'CNIC already registered') {
            const newErrors = { ...errors };
            delete newErrors.idCardNumber;
            setErrors(newErrors);
          }
        } catch (error) {
          console.error('Error checking CNIC:', error);
        } finally {
          setCnicChecking(false);
        }
      }
    };

    const timer = setTimeout(checkCNIC, 500);
    return () => clearTimeout(timer);
  }, [formData.idCardNumber]);

  // Calculate total salary when salary components change
  useEffect(() => {
    const calculateTotal = () => {
      const salary = parseFloat(formData.salaryAmount) || 0;
      const fuel = parseFloat(formData.fuelAllowance) || 0;
      const medical = parseFloat(formData.medicalAllowance) || 0;
      const special = parseFloat(formData.specialAllowance) || 0;
      const other = parseFloat(formData.otherAllowance) || 0;
      const total = salary + fuel + medical + special + other;
      
      setFormData(prev => ({
        ...prev,
        totalSalary: total.toString()
      }));
    };

    calculateTotal();
  }, [
    formData.salaryAmount, 
    formData.fuelAllowance, 
    formData.medicalAllowance, 
    formData.specialAllowance, 
    formData.otherAllowance
  ]);

  // Generate secure password
  const generatePassword = () => {
    const length = 12;
    const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
    let password = "";
    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    return password;
  };

  // Handle form field changes
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // Handle dropdown changes with "Other" option
  const handleDropdownChange = (e) => {
    const { name, value } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Show custom input field when "other" is selected
    if (value === 'other') {
      setFormData(prev => ({
        ...prev,
        [`show${name.charAt(0).toUpperCase() + name.slice(1)}Custom`]: true
      }));
    } else {
      // Hide custom input field for other selections
      setFormData(prev => ({
        ...prev,
        [`show${name.charAt(0).toUpperCase() + name.slice(1)}Custom`]: false
      }));
    }
  };

  // Handle dynamic array fields
  const handleArrayFieldChange = (field, index, subField, value) => {
    setFormData(prev => {
      const newArray = [...prev[field]];
      newArray[index] = {
        ...newArray[index],
        [subField]: value
      };
      return {
        ...prev,
        [field]: newArray
      };
    });
  };

  // Add new emergency contact
  const addEmergencyContact = () => {
    setFormData(prev => ({
      ...prev,
      emergencyContacts: [
        ...prev.emergencyContacts,
        { name: '', phone: '', relation: 'parent' }
      ]
    }));
  };

  // Remove emergency contact
  const removeEmergencyContact = (index) => {
    setFormData(prev => ({
      ...prev,
      emergencyContacts: prev.emergencyContacts.filter((_, i) => i !== index)
    }));
  };

  // Add new experience
  const addExperience = () => {
    setFormData(prev => ({
      ...prev,
      experiences: [
        ...prev.experiences,
        { company: '', position: '', duration: '', description: '' }
      ]
    }));
  };

  // Remove experience
  const removeExperience = (index) => {
    setFormData(prev => ({
      ...prev,
      experiences: prev.experiences.filter((_, i) => i !== index)
    }));
  };

  // Add new skill
  const addSkill = () => {
    setFormData(prev => ({
      ...prev,
      skills: [
        ...prev.skills,
        { name: '', level: 'intermediate' }
      ]
    }));
  };

  // Remove skill
  const removeSkill = (index) => {
    setFormData(prev => ({
      ...prev,
      skills: prev.skills.filter((_, i) => i !== index)
    }));
  };

  // Handle file upload for documents
  const handleDocumentUpload = (docType, e) => {
    const files = Array.from(e.target.files);
    
    if (files.length === 0) return;
    
    // For image previews
    if (docType === 'profilePicture' || docType === 'cnicFront' || docType === 'cnicBack') {
      const file = files[0];
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('File size should be less than 5MB');
        return;
      }
      
      setDocuments(prev => ({
        ...prev,
        [docType]: file
      }));
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setDocumentPreviews(prev => ({
          ...prev,
          [docType]: e.target.result
        }));
      };
      reader.readAsDataURL(file);
    } else if (docType === 'otherDocuments' || docType === 'experienceLetters') {
      // Validate multiple files
      const validFiles = files.filter(file => file.size <= 5 * 1024 * 1024);
      if (validFiles.length !== files.length) {
        alert('Some files exceed 5MB limit');
      }
      
      setDocuments(prev => ({
        ...prev,
        [docType]: [...prev[docType], ...validFiles]
      }));
    } else {
      // Single file uploads
      const file = files[0];
      if (file.size > 5 * 1024 * 1024) {
        alert('File size should be less than 5MB');
        return;
      }
      
      setDocuments(prev => ({
        ...prev,
        [docType]: file
      }));
    }
  };

  // Remove document
  const removeDocument = (docType, index = null) => {
    if (index !== null) {
      // Remove from array
      setDocuments(prev => ({
        ...prev,
        [docType]: prev[docType].filter((_, i) => i !== index)
      }));
    } else {
      // Remove single document
      setDocuments(prev => ({
        ...prev,
        [docType]: null
      }));
      
      // Clear preview for image documents
      if (docType === 'profilePicture' || docType === 'cnicFront' || docType === 'cnicBack') {
        setDocumentPreviews(prev => ({
          ...prev,
          [docType]: null
        }));
      }
    }
  };

  // Add custom option from "Other" selection
  const addCustomOption = (field) => {
    const customField = `custom${field.charAt(0).toUpperCase() + field.slice(1)}`;
    const customValue = formData[customField];
    
    if (customValue.trim()) {
      setFormData(prev => ({
        ...prev,
        [field]: customValue,
        [`show${field.charAt(0).toUpperCase() + field.slice(1)}Custom`]: false
      }));
    }
  };

  // API Error Handler
  const handleApiError = (error) => {
    if (error.response) {
      switch (error.response.status) {
        case 400:
          return error.response.data.error || 'Validation failed';
        case 401:
          localStorage.removeItem('token');
          navigate('/login');
          return 'Session expired. Please login again.';
        case 409:
          return 'Employee with this email or CNIC already exists';
        case 413:
          return 'File too large. Maximum size is 5MB';
        case 500:
          return 'Server error. Please try again later.';
        default:
          return 'An error occurred. Please try again.';
      }
    } else if (error.request) {
      return 'Network error. Please check your connection.';
    } else {
      return 'An unexpected error occurred.';
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    // Required fields validation
    const requiredFields = {
      name: 'Full name is required',
      fatherName: 'Father name is required',
      email: 'Email address is required',
      phone: 'Phone number is required',
      idCardNumber: 'CNIC number is required',
      idCardIssueDate: 'CNIC issue date is required',
      idCardExpiryDate: 'CNIC expiry date is required',
      employeeType: 'Employee type is required',
      department: 'Department is required',
      position: 'Position is required',
      joiningDate: 'Joining date is required',
      presentAddress: 'Present address is required',
      profilePicture: 'Profile picture is required'
    };
    
    Object.keys(requiredFields).forEach(field => {
      if (field === 'profilePicture') {
        if (!documents.profilePicture) {
          newErrors[field] = requiredFields[field];
        }
      } else if (!formData[field] || formData[field].trim() === '') {
        newErrors[field] = requiredFields[field];
      }
    });
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (formData.email && !emailRegex.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }
    
    // Phone validation - Pakistani format
    const phoneRegex = /^(\+92|0)[1-9]\d{9}$/;
    if (formData.phone && !phoneRegex.test(formData.phone)) {
      newErrors.phone = 'Please enter a valid Pakistani phone number (e.g., +923001234567 or 03001234567)';
    }
    
    // CNIC validation - Pakistani format
    if (formData.idCardNumber) {
      const cnicRegex = /^\d{5}-\d{7}-\d{1}$/;
      if (!cnicRegex.test(formData.idCardNumber)) {
        newErrors.idCardNumber = 'CNIC must be in format: 12345-1234567-1';
      }
    }
    
    // Date validations
    if (formData.dateOfBirth) {
      const dob = new Date(formData.dateOfBirth);
      const today = new Date();
      let age = today.getFullYear() - dob.getFullYear();
      const monthDiff = today.getMonth() - dob.getMonth();
      const dayDiff = today.getDate() - dob.getDate();
      
      if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
        age--;
      }
      
      if (age < 18) {
        newErrors.dateOfBirth = 'Employee must be at least 18 years old';
      }
    }
    
    // Check if CNIC issue date is before expiry date
    if (formData.idCardIssueDate && formData.idCardExpiryDate) {
      const issueDate = new Date(formData.idCardIssueDate);
      const expiryDate = new Date(formData.idCardExpiryDate);
      if (issueDate > expiryDate) {
        newErrors.idCardIssueDate = 'Issue date cannot be after expiry date';
      }
    }
    
    // Check if CNIC is expired
    if (formData.idCardExpiryDate) {
      const expiryDate = new Date(formData.idCardExpiryDate);
      const today = new Date();
      if (expiryDate < today) {
        newErrors.idCardExpiryDate = 'CNIC has expired';
      }
    }
    
    // Check if joining date is in future
    if (formData.joiningDate) {
      const joiningDate = new Date(formData.joiningDate);
      const today = new Date();
      if (joiningDate > today) {
        newErrors.joiningDate = 'Joining date cannot be in the future';
      }
    }
    
    // Salary validations
    const salaryFields = ['salaryAmount', 'fuelAllowance', 'medicalAllowance', 'specialAllowance', 'otherAllowance'];
    salaryFields.forEach(field => {
      if (formData[field]) {
        const value = parseFloat(formData[field]);
        if (isNaN(value) || value < 0) {
          newErrors[field] = 'Please enter a valid positive number';
        }
      }
    });
    
    // Field length validations
    const maxLengths = {
      name: 100,
      email: 100,
      phone: 20,
      idCardNumber: 20,
      presentAddress: 500,
      fatherName: 100
    };
    
    Object.keys(maxLengths).forEach(field => {
      if (formData[field] && formData[field].length > maxLengths[field]) {
        newErrors[field] = `Maximum ${maxLengths[field]} characters allowed`;
      }
    });
    
    // Emergency contacts validation
    formData.emergencyContacts.forEach((contact, index) => {
      if (index === 0) { // First contact is required
        if (!contact.name || contact.name.trim() === '') {
          newErrors[`emergencyContactName_${index}`] = 'Emergency contact name is required';
        }
        if (!contact.phone || contact.phone.trim() === '') {
          newErrors[`emergencyContactPhone_${index}`] = 'Emergency contact phone is required';
        }
      }
      
      if (contact.phone && !contact.name) {
        newErrors[`emergencyContactName_${index}`] = 'Name is required when phone is provided';
      }
      if (contact.name && !contact.phone) {
        newErrors[`emergencyContactPhone_${index}`] = 'Phone is required when name is provided';
      }
      
      // Validate phone format for emergency contacts
      if (contact.phone) {
        const phoneRegex = /^(\+92|0)[1-9]\d{9}$/;
        if (!phoneRegex.test(contact.phone)) {
          newErrors[`emergencyContactPhone_${index}`] = 'Invalid phone number format';
        }
      }
    });
    
    // Check duplicate email and CNIC
    if (emailExists) {
      newErrors.email = 'Email already registered in system';
    }
    
    if (cnicExists) {
      newErrors.idCardNumber = 'CNIC already registered in system';
    }
    
    return newErrors;
  };

 const handleSubmit = async (e) => {
  e.preventDefault();
  
  // Validate form
  const validationErrors = validateForm();
  if (Object.keys(validationErrors).length > 0) {
    setErrors(validationErrors);
    
    // Scroll to first error
    const firstErrorField = Object.keys(validationErrors)[0];
    const element = document.querySelector(`[name="${firstErrorField}"]`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element.focus();
    } else {
      // For profile picture error, scroll to profile picture section
      if (firstErrorField === 'profilePicture') {
        const profilePicSection = document.querySelector('h3:contains("Profile Picture")');
        if (profilePicSection) {
          profilePicSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    }
    return;
  }
  
  setLoading(true);
  
  try {
    const token = localStorage.getItem('token');
    const tempPassword = generatePassword();
    
    // Calculate total salary
    const salary = parseFloat(formData.salaryAmount) || 0;
    const fuel = parseFloat(formData.fuelAllowance) || 0;
    const medical = parseFloat(formData.medicalAllowance) || 0;
    const special = parseFloat(formData.specialAllowance) || 0;
    const other = parseFloat(formData.otherAllowance) || 0;
    const totalSalary = salary + fuel + medical + special + other;
    
    // ✅ FIXED: Employee data - salaryAmount use karo
    const employeeData = {
      // Basic Information
      name: formData.name.trim(),
      fatherName: formData.fatherName.trim(),
      email: formData.email.trim(),
      password: tempPassword,
      phone: formData.phone.trim(),
      idCardNumber: formData.idCardNumber.trim(),
      idCardIssueDate: formData.idCardIssueDate,
      idCardExpiryDate: formData.idCardExpiryDate,
      dateOfBirth: formData.dateOfBirth,
      gender: formData.gender,
      bloodGroup: formData.bloodGroup,
      maritalStatus: formData.maritalStatus,
      
      // Employment Information
      employeeType: formData.customEmployeeType || formData.employeeType,
      department: formData.customDepartment || formData.department,
      position: formData.customPosition || formData.position,
      joiningDate: formData.joiningDate,
      probationPeriod: formData.probationPeriod,
      reportingManager: formData.reportingManager.trim(),
      role: formData.customSystemRole || formData.systemRole,
      isActive: formData.isActive,
      hasSystemAccess: formData.hasSystemAccess,
      
      // Address Information
      presentAddress: formData.presentAddress.trim(),
      permanentAddress: formData.permanentAddress.trim() || formData.presentAddress.trim(),
      city: formData.city,
      state: formData.state.trim(),
      country: formData.country,
      postalCode: formData.postalCode.trim(),
      
      // Emergency Contacts
      emergencyContacts: formData.emergencyContacts.filter(contact => 
        contact.name && contact.phone
      ).map(contact => ({
        name: contact.name.trim(),
        phone: contact.phone.trim(),
        relation: contact.relation
      })),
      
      // ✅ FIXED: Salary Information - salaryAmount use karo
      salaryAmount: salary, // ✅ IMPORTANT CHANGE
      fuelAllowance: fuel,
      medicalAllowance: medical,
      specialAllowance: special,
      otherAllowance: other,
      totalSalary: totalSalary,
      currency: formData.currency,
      salaryFrequency: formData.salaryFrequency,
      
      // Bank Information
      bankName: formData.bankName.trim(),
      bankAccountNumber: formData.bankAccountNumber.trim(),
      bankAccountTitle: formData.bankAccountTitle.trim(),
      bankBranchCode: formData.bankBranchCode.trim(),
      ibanNumber: formData.ibanNumber.trim(),
      
      // Qualifications & Skills
      qualifications: formData.qualifications.trim(),
      experiences: formData.experiences.filter(exp => exp.company || exp.position).map(exp => ({
        company: exp.company.trim(),
        position: exp.position.trim(),
        duration: exp.duration.trim(),
        description: exp.description.trim()
      })),
      skills: formData.skills.filter(skill => skill.name).map(skill => ({
        name: skill.name.trim(),
        level: skill.level
      })),
      
      // Custom fields
      customEmployeeType: formData.customEmployeeType?.trim(),
      customDepartment: formData.customDepartment?.trim(),
      customPosition: formData.customPosition?.trim(),
      customSystemRole: formData.customSystemRole?.trim()
    };
    
    console.log('📤 Sending employee data to backend:', {
      name: employeeData.name,
      email: employeeData.email,
      department: employeeData.department,
      position: employeeData.position,
      salaryAmount: employeeData.salaryAmount // ✅ Fixed field name
    });
    
    // Create employee
    const response = await axios.post('http://localhost:5000/api/employees', employeeData, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (response.data.success) {
      const employeeId = response.data.employee._id;
      setGeneratedEmployeeId(response.data.employee.employeeId);
      setGeneratedPassword(tempPassword);
      
      // Upload profile picture if exists
      if (documents.profilePicture) {
        const profilePicFormData = new FormData();
        profilePicFormData.append('profilePicture', documents.profilePicture);
        
        await axios.post(
          `http://localhost:5000/api/employees/${employeeId}/upload-profile-picture`,
          profilePicFormData,
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'multipart/form-data'
            }
          }
        );
      }
      
      // Upload other documents
      const uploadPromises = [];
      
      // Single document uploads
      const singleDocs = ['cv', 'cnicFront', 'cnicBack', 'degree'];
      singleDocs.forEach(docType => {
        if (documents[docType]) {
          const formData = new FormData();
          formData.append('file', documents[docType]);
          formData.append('documentType', docType);
          
          uploadPromises.push(
            axios.post(
              `http://localhost:5000/api/employees/${employeeId}/upload-document`,
              formData,
              {
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'multipart/form-data'
                }
              }
            )
          );
        }
      });
      
      // Multiple document uploads
      const multiDocs = ['experienceLetters', 'otherDocuments'];
      multiDocs.forEach(docType => {
        if (documents[docType] && documents[docType].length > 0) {
          documents[docType].forEach(file => {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('documentType', docType);
            
            uploadPromises.push(
              axios.post(
                `http://localhost:5000/api/employees/${employeeId}/upload-document`,
                formData,
                {
                  headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                  }
                }
              )
            );
          });
        }
      });
      
      // Wait for all uploads to complete
      if (uploadPromises.length > 0) {
        await Promise.all(uploadPromises);
      }
      
      // ✅ SUCCESS
      console.log('✅ Employee created:', response.data.employee);
      setSuccessMessage('✅ Employee added successfully!');
      setShowPasswordModal(true);
      
      // Clear local storage drafts
      localStorage.removeItem('employeeDraft');
      localStorage.removeItem('employeeDocuments');
      
      // Clear form data
      setFormData({
        name: '',
        fatherName: '',
        email: '',
        phone: '',
        idCardNumber: '',
        idCardIssueDate: '',
        idCardExpiryDate: '',
        dateOfBirth: '',
        gender: 'male',
        bloodGroup: '',
        maritalStatus: 'single',
        employeeType: 'permanent',
        showEmployeeTypeCustom: false,
        customEmployeeType: '',
        department: 'General',
        showDepartmentCustom: false,
        customDepartment: '',
        position: 'Employee',
        showPositionCustom: false,
        customPosition: '',
        joiningDate: '',
        probationPeriod: '3',
        reportingManager: '',
        systemRole: 'employee',
        showSystemRoleCustom: false,
        customSystemRole: '',
        presentAddress: '',
        permanentAddress: '',
        city: '',
        state: '',
        country: 'Pakistan',
        postalCode: '',
        emergencyContacts: [
          { name: '', phone: '', relation: 'parent' }
        ],
        salaryAmount: '',
        fuelAllowance: '',
        medicalAllowance: '',
        specialAllowance: '',
        otherAllowance: '',
        totalSalary: '0',
        currency: 'PKR',
        salaryFrequency: 'monthly',
        bankName: '',
        bankAccountNumber: '',
        bankAccountTitle: '',
        bankBranchCode: '',
        ibanNumber: '',
        qualifications: '',
        experiences: [{ company: '', position: '', duration: '', description: '' }],
        skills: [{ name: '', level: 'intermediate' }],
        isActive: true,
        hasSystemAccess: true
      });
      
      // Clear documents
      setDocuments({
        profilePicture: null,
        cv: null,
        cnicFront: null,
        cnicBack: null,
        degree: null,
        experienceLetters: [],
        otherDocuments: []
      });
      
      setDocumentPreviews({});
      setErrors({});
      setServerError('');
      setEmailExists(false);
      setCnicExists(false);
    }
    
  } catch (error) {
    console.error('❌ Add employee error:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status
    });
    
    const errorMessage = handleApiError(error);
    setServerError(errorMessage);
    
    // Scroll to top to show error
    window.scrollTo({ top: 0, behavior: 'smooth' });
    
  } finally {
    setLoading(false);
  }
};

  const handleCancel = () => {
    if (window.confirm('Are you sure you want to cancel? Any unsaved changes will be lost.')) {
      // Clear drafts
      localStorage.removeItem('employeeDraft');
      localStorage.removeItem('employeeDocuments');
      navigate('/admin/employees');
    }
  };

  // Add Password Info Modal component
  const PasswordInfoModal = () => (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="mt-3 text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100">
            <span className="text-green-600">🔑</span>
          </div>
          <h3 className="text-lg leading-6 font-medium text-gray-900 mt-4">
            Employee Account Created Successfully
          </h3>
          <div className="mt-2 px-7 py-3">
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-4">
              <p className="text-sm font-medium text-gray-800">Login Credentials:</p>
              <div className="mt-2 space-y-2">
                <div>
                  <span className="text-sm text-gray-600">Employee ID:</span>
                  <p className="font-mono text-lg font-bold text-gray-900">{generatedEmployeeId || 'Generating...'}</p>
                </div>
                <div>
                  <span className="text-sm text-gray-600">Email:</span>
                  <p className="font-medium text-gray-900">{formData.email}</p>
                </div>
                {generatedPassword && (
                  <div>
                    <span className="text-sm text-gray-600">Temporary Password:</span>
                    <div className="flex items-center justify-between bg-yellow-50 p-2 rounded">
                      <code className="font-mono text-lg font-bold">{generatedPassword}</code>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(generatedPassword);
                          alert('Password copied to clipboard!');
                        }}
                        className="text-blue-600 hover:text-blue-800 text-sm"
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <p className="text-sm font-medium text-yellow-800">
                ⚠️ Important Instructions:
              </p>
              <ul className="mt-2 text-sm text-yellow-700 list-disc list-inside space-y-1">
                <li>Credentials have been sent to employee's email</li>
                <li>Employee must change password on first login</li>
                <li>Keep this password secure until employee confirms receipt</li>
                <li>Contact IT if email is not received within 15 minutes</li>
              </ul>
            </div>
          </div>
          <div className="items-center px-4 py-3">
            <button
              onClick={() => {
                setShowPasswordModal(false);
                navigate('/admin/employees');
              }}
              className="px-4 py-2 bg-blue-600 text-white text-base font-medium rounded-md w-full shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              OK, Return to Employees
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      {showPasswordModal && <PasswordInfoModal />}
      
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Add New Employee</h1>
              <p className="mt-2 text-gray-600">
                Complete employee profile for HRM system. All fields with * are required.
              </p>
            </div>
            <button
              onClick={() => navigate('/admin/employees')}
              className="px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg flex items-center"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to Employees
            </button>
          </div>
          
          {/* Progress Steps */}
          <div className="mt-6">
            <div className="flex items-center justify-between max-w-3xl">
              {['Basic Info', 'Employment', 'Address', 'Emergency', 'Salary', 'Documents'].map((step, index) => (
                <div key={step} className="flex items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    index < 5 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'
                  }`}>
                    {index + 1}
                  </div>
                  <span className="ml-2 text-sm font-medium">{step}</span>
                  {index < 5 && (
                    <div className="ml-4 w-16 h-0.5 bg-blue-600"></div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Success Message */}
        {successMessage && (
          <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-green-800">Success!</h3>
                <p className="text-sm text-green-700 mt-1">{successMessage}</p>
              </div>
            </div>
          </div>
        )}

        {/* Server Error */}
        {serverError && !successMessage && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">Error</h3>
                <p className="text-sm text-red-700 mt-1">{serverError}</p>
              </div>
            </div>
          </div>
        )}

        {/* Form */}
        <div className="bg-white shadow-xl rounded-lg overflow-hidden">
          <form onSubmit={handleSubmit} className="divide-y divide-gray-200">
            
            {/* Section 1: Personal Information */}
            <div className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6 pb-4 border-b border-gray-200 flex items-center">
                <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm mr-3">1</span>
                Personal Information
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="John Doe"
                    maxLength="100"
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                      errors.name ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.name && (
                    <p className="mt-2 text-sm text-red-600">{errors.name}</p>
                  )}
                </div>

                {/* Father Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Father Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="fatherName"
                    value={formData.fatherName}
                    onChange={handleChange}
                    placeholder="Father's Name"
                    maxLength="100"
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                      errors.fatherName ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.fatherName && (
                    <p className="mt-2 text-sm text-red-600">{errors.fatherName}</p>
                  )}
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="john.doe@company.com"
                      maxLength="100"
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                        errors.email ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {emailChecking && (
                      <div className="absolute right-3 top-3">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                      </div>
                    )}
                  </div>
                  {errors.email && (
                    <p className="mt-2 text-sm text-red-600">{errors.email}</p>
                  )}
                  {emailExists && !errors.email && (
                    <p className="mt-2 text-sm text-yellow-600">Email already registered</p>
                  )}
                </div>

                {/* Primary Phone */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Primary Phone <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+923001234567"
                    maxLength="20"
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                      errors.phone ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.phone && (
                    <p className="mt-2 text-sm text-red-600">{errors.phone}</p>
                  )}
                </div>

                {/* CNIC Number */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    CNIC Number <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      name="idCardNumber"
                      value={formData.idCardNumber}
                      onChange={handleChange}
                      placeholder="42101-1234567-1"
                      maxLength="20"
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                        errors.idCardNumber ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {cnicChecking && (
                      <div className="absolute right-3 top-3">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                      </div>
                    )}
                  </div>
                  {errors.idCardNumber && (
                    <p className="mt-2 text-sm text-red-600">{errors.idCardNumber}</p>
                  )}
                  {cnicExists && !errors.idCardNumber && (
                    <p className="mt-2 text-sm text-yellow-600">CNIC already registered</p>
                  )}
                </div>

                {/* CNIC Issue Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    CNIC Issue Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="idCardIssueDate"
                    value={formData.idCardIssueDate}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                      errors.idCardIssueDate ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.idCardIssueDate && (
                    <p className="mt-2 text-sm text-red-600">{errors.idCardIssueDate}</p>
                  )}
                </div>

                {/* CNIC Expiry Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    CNIC Expiry Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="idCardExpiryDate"
                    value={formData.idCardExpiryDate}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                      errors.idCardExpiryDate ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.idCardExpiryDate && (
                    <p className="mt-2 text-sm text-red-600">{errors.idCardExpiryDate}</p>
                  )}
                </div>

                {/* Date of Birth */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    name="dateOfBirth"
                    value={formData.dateOfBirth}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                      errors.dateOfBirth ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.dateOfBirth && (
                    <p className="mt-2 text-sm text-red-600">{errors.dateOfBirth}</p>
                  )}
                </div>

                {/* Gender */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Gender
                  </label>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {genders.map((gender) => (
                      <option key={gender.value} value={gender.value}>
                        {gender.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Blood Group */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Blood Group
                  </label>
                  <select
                    name="bloodGroup"
                    value={formData.bloodGroup}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {bloodGroups.map((group) => (
                      <option key={group.value} value={group.value}>
                        {group.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Marital Status */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Marital Status
                  </label>
                  <select
                    name="maritalStatus"
                    value={formData.maritalStatus}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {maritalStatuses.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Section 2: Employment Information */}
            <div className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6 pb-4 border-b border-gray-200 flex items-center">
                <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm mr-3">2</span>
                Employment Information
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Employee Type with "Other" option */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Employee Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="employeeType"
                    value={formData.employeeType}
                    onChange={handleDropdownChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                      errors.employeeType ? 'border-red-500' : 'border-gray-300'
                    }`}
                  >
                    <option value="">Select Type</option>
                    {employeeTypes.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                  
                  {/* Custom Employee Type Input */}
                  {formData.showEmployeeTypeCustom && (
                    <div className="mt-2">
                      <input
                        type="text"
                        name="customEmployeeType"
                        value={formData.customEmployeeType}
                        onChange={handleChange}
                        placeholder="Enter custom employee type"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => addCustomOption('employeeType')}
                        className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                      >
                        Add Custom Type
                      </button>
                    </div>
                  )}
                  
                  {errors.employeeType && (
                    <p className="mt-2 text-sm text-red-600">{errors.employeeType}</p>
                  )}
                </div>

                {/* Department with "Other" option */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Department <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="department"
                    value={formData.department}
                    onChange={handleDropdownChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                      errors.department ? 'border-red-500' : 'border-gray-300'
                    }`}
                  >
                    <option value="">Select Department</option>
                    {departments.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                    <option value="other">Other (Add Custom)</option>
                  </select>
                  
                  {/* Custom Department Input */}
                  {formData.showDepartmentCustom && (
                    <div className="mt-2">
                      <input
                        type="text"
                        name="customDepartment"
                        value={formData.customDepartment}
                        onChange={handleChange}
                        placeholder="Enter custom department"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => addCustomOption('department')}
                        className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                      >
                        Add Custom Department
                      </button>
                    </div>
                  )}
                  
                  {errors.department && (
                    <p className="mt-2 text-sm text-red-600">{errors.department}</p>
                  )}
                </div>

                {/* Position with "Other" option */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Position <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      name="position"
                      value={formData.position}
                      onChange={handleDropdownChange}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                        errors.position ? 'border-red-500' : 'border-gray-300'
                      }`}
                    >
                      <option value="">Select Position</option>
                      {loadingPositions ? (
                        <option value="" disabled>Loading positions...</option>
                      ) : positions.length > 0 ? (
                        positions.map((pos) => (
                          <option key={pos._id} value={pos.name}>
                            {pos.name}
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="Software Developer">Software Developer</option>
                          <option value="HR Manager">HR Manager</option>
                          <option value="Accountant">Accountant</option>
                          <option value="Marketing Executive">Marketing Executive</option>
                          <option value="Team Lead">Team Lead</option>
                          <option value="Project Manager">Project Manager</option>
                        </>
                      )}
                      <option value="other">Other (Add Custom)</option>
                    </select>
                    {loadingPositions && (
                      <div className="absolute right-3 top-3">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                      </div>
                    )}
                  </div>
                  
                  {/* Custom Position Input */}
                  {formData.showPositionCustom && (
                    <div className="mt-2">
                      <input
                        type="text"
                        name="customPosition"
                        value={formData.customPosition}
                        onChange={handleChange}
                        placeholder="Enter custom position"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => addCustomOption('position')}
                        className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                      >
                        Add Custom Position
                      </button>
                    </div>
                  )}
                  
                  {errors.position && (
                    <p className="mt-2 text-sm text-red-600">{errors.position}</p>
                  )}
                </div>

                {/* Joining Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Joining Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="joiningDate"
                    value={formData.joiningDate}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                      errors.joiningDate ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.joiningDate && (
                    <p className="mt-2 text-sm text-red-600">{errors.joiningDate}</p>
                  )}
                </div>

                {/* System Role with "Other" option */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    System Role
                  </label>
                  <select
                    name="systemRole"
                    value={formData.systemRole}
                    onChange={handleDropdownChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {systemRoles.map((role) => (
                      <option key={role.value} value={role.value}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                  
                  {/* Custom System Role Input */}
                  {formData.showSystemRoleCustom && (
                    <div className="mt-2">
                      <input
                        type="text"
                        name="customSystemRole"
                        value={formData.customSystemRole}
                        onChange={handleChange}
                        placeholder="Enter custom system role"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => addCustomOption('systemRole')}
                        className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                      >
                        Add Custom Role
                      </button>
                    </div>
                  )}
                </div>

                {/* Reporting Manager */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Reporting Manager
                  </label>
                  <input
                    type="text"
                    name="reportingManager"
                    value={formData.reportingManager}
                    onChange={handleChange}
                    placeholder="Manager's name"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Address Information */}
            <div className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6 pb-4 border-b border-gray-200 flex items-center">
                <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm mr-3">3</span>
                Address Information
              </h2>
              
              <div className="space-y-6">
                {/* Present Address */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Present Address <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="presentAddress"
                    value={formData.presentAddress}
                    onChange={handleChange}
                    placeholder="House #, Street, Area"
                    rows="3"
                    maxLength="500"
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                      errors.presentAddress ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.presentAddress && (
                    <p className="mt-2 text-sm text-red-600">{errors.presentAddress}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {/* City */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      City
                    </label>
                    <select
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select City</option>
                      {pakistaniCities.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* State/Province */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      State/Province
                    </label>
                    <input
                      type="text"
                      name="state"
                      value={formData.state}
                      onChange={handleChange}
                      placeholder="Sindh, Punjab, etc."
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  {/* Country */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Country
                    </label>
                    <input
                      type="text"
                      name="country"
                      value={formData.country}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  {/* Postal Code */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Postal Code
                    </label>
                    <input
                      type="text"
                      name="postalCode"
                      value={formData.postalCode}
                      onChange={handleChange}
                      placeholder="75000"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 4: Emergency Contacts */}
            <div className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6 pb-4 border-b border-gray-200 flex items-center">
                <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm mr-3">4</span>
                Emergency Contacts
              </h2>
              
              <div className="space-y-4">
                {formData.emergencyContacts.map((contact, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4 relative">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Contact Name {index === 0 && <span className="text-red-500">*</span>}
                        </label>
                        <input
                          type="text"
                          value={contact.name}
                          onChange={(e) => handleArrayFieldChange('emergencyContacts', index, 'name', e.target.value)}
                          placeholder="Full name"
                          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                            errors[`emergencyContactName_${index}`] ? 'border-red-500' : 'border-gray-300'
                          }`}
                        />
                        {errors[`emergencyContactName_${index}`] && (
                          <p className="mt-2 text-sm text-red-600">{errors[`emergencyContactName_${index}`]}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Contact Phone {index === 0 && <span className="text-red-500">*</span>}
                        </label>
                        <input
                          type="tel"
                          value={contact.phone}
                          onChange={(e) => handleArrayFieldChange('emergencyContacts', index, 'phone', e.target.value)}
                          placeholder="+923001234567"
                          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                            errors[`emergencyContactPhone_${index}`] ? 'border-red-500' : 'border-gray-300'
                          }`}
                        />
                        {errors[`emergencyContactPhone_${index}`] && (
                          <p className="mt-2 text-sm text-red-600">{errors[`emergencyContactPhone_${index}`]}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Relationship
                        </label>
                        <select
                          value={contact.relation}
                          onChange={(e) => handleArrayFieldChange('emergencyContacts', index, 'relation', e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                          {emergencyRelations.map((relation) => (
                            <option key={relation.value} value={relation.value}>
                              {relation.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    
                    {index > 0 && (
                      <button
                        type="button"
                        onClick={() => removeEmergencyContact(index)}
                        className="absolute top-2 right-2 text-red-600 hover:text-red-800"
                      >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>
                ))}
                
                <button
                  type="button"
                  onClick={addEmergencyContact}
                  className="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:text-gray-900 hover:border-gray-400 flex items-center justify-center"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  Add Another Emergency Contact
                </button>
              </div>
            </div>

            {/* Section 5: Salary Information */}
            <div className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6 pb-4 border-b border-gray-200 flex items-center">
                <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm mr-3">5</span>
                Salary Information
              </h2>
              
              <div className="space-y-6">
                {/* Salary Components */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Basic Salary
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
                        {formData.currency === 'PKR' ? '₨' : '$'}
                      </span>
                      <input
                        type="number"
                        name="salaryAmount"
                        value={formData.salaryAmount}
                        onChange={handleChange}
                        placeholder="50000"
                        step="0.01"
                        min="0"
                        className={`flex-1 min-w-0 block w-full px-3 py-3 rounded-none rounded-r-md border focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                          errors.salaryAmount ? 'border-red-500' : 'border-gray-300'
                        }`}
                      />
                    </div>
                    {errors.salaryAmount && (
                      <p className="mt-2 text-sm text-red-600">{errors.salaryAmount}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Fuel Allowance
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
                        {formData.currency === 'PKR' ? '₨' : '$'}
                      </span>
                      <input
                        type="number"
                        name="fuelAllowance"
                        value={formData.fuelAllowance}
                        onChange={handleChange}
                        placeholder="5000"
                        step="0.01"
                        min="0"
                        className={`flex-1 min-w-0 block w-full px-3 py-3 rounded-none rounded-r-md border focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                          errors.fuelAllowance ? 'border-red-500' : 'border-gray-300'
                        }`}
                      />
                    </div>
                    {errors.fuelAllowance && (
                      <p className="mt-2 text-sm text-red-600">{errors.fuelAllowance}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Medical Allowance
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
                        {formData.currency === 'PKR' ? '₨' : '$'}
                      </span>
                      <input
                        type="number"
                        name="medicalAllowance"
                        value={formData.medicalAllowance}
                        onChange={handleChange}
                        placeholder="3000"
                        step="0.01"
                        min="0"
                        className={`flex-1 min-w-0 block w-full px-3 py-3 rounded-none rounded-r-md border focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                          errors.medicalAllowance ? 'border-red-500' : 'border-gray-300'
                        }`}
                      />
                    </div>
                    {errors.medicalAllowance && (
                      <p className="mt-2 text-sm text-red-600">{errors.medicalAllowance}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Special Allowance
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
                        {formData.currency === 'PKR' ? '₨' : '$'}
                      </span>
                      <input
                        type="number"
                        name="specialAllowance"
                        value={formData.specialAllowance}
                        onChange={handleChange}
                        placeholder="2000"
                        step="0.01"
                        min="0"
                        className={`flex-1 min-w-0 block w-full px-3 py-3 rounded-none rounded-r-md border focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                          errors.specialAllowance ? 'border-red-500' : 'border-gray-300'
                        }`}
                      />
                    </div>
                    {errors.specialAllowance && (
                      <p className="mt-2 text-sm text-red-600">{errors.specialAllowance}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Other Allowance
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
                        {formData.currency === 'PKR' ? '₨' : '$'}
                      </span>
                      <input
                        type="number"
                        name="otherAllowance"
                        value={formData.otherAllowance}
                        onChange={handleChange}
                        placeholder="1000"
                        step="0.01"
                        min="0"
                        className={`flex-1 min-w-0 block w-full px-3 py-3 rounded-none rounded-r-md border focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                          errors.otherAllowance ? 'border-red-500' : 'border-gray-300'
                        }`}
                      />
                    </div>
                    {errors.otherAllowance && (
                      <p className="mt-2 text-sm text-red-600">{errors.otherAllowance}</p>
                    )}
                  </div>
                </div>

                {/* Total Salary Display */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm font-medium text-blue-800">Total Monthly Salary:</p>
                      <p className="text-2xl font-bold text-blue-900">
                        {formData.currency === 'PKR' ? '₨' : '$'}
                        {parseFloat(formData.totalSalary || 0).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-blue-700">Frequency: {formData.salaryFrequency}</p>
                      <p className="text-sm text-blue-700">Currency: {formData.currency}</p>
                    </div>
                  </div>
                </div>

                {/* Bank Information */}
                <div className="pt-6 border-t border-gray-200">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Bank Account Details</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Bank Name
                      </label>
                      <input
                        type="text"
                        name="bankName"
                        value={formData.bankName}
                        onChange={handleChange}
                        placeholder="e.g., HBL, MCB, UBL"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Account Number
                      </label>
                      <input
                        type="text"
                        name="bankAccountNumber"
                        value={formData.bankAccountNumber}
                        onChange={handleChange}
                        placeholder="1234567890123"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Account Title
                      </label>
                      <input
                        type="text"
                        name="bankAccountTitle"
                        value={formData.bankAccountTitle}
                        onChange={handleChange}
                        placeholder="As per bank records"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        IBAN Number
                      </label>
                      <input
                        type="text"
                        name="ibanNumber"
                        value={formData.ibanNumber}
                        onChange={handleChange}
                        placeholder="PK00XXXX0000000000000000"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 6: Additional Information & Documents */}
            <div className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6 pb-4 border-b border-gray-200 flex items-center">
                <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm mr-3">6</span>
                Additional Information & Documents
              </h2>
              
              <div className="space-y-8">
                {/* Qualifications */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Qualifications
                  </label>
                  <textarea
                    name="qualifications"
                    value={formData.qualifications}
                    onChange={handleChange}
                    placeholder="e.g., BS Computer Science, MBA, Certifications"
                    rows="2"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                {/* Experiences */}
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Work Experience</h3>
                  <div className="space-y-4">
                    {formData.experiences.map((exp, index) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-4 relative">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Company
                            </label>
                            <input
                              type="text"
                              value={exp.company}
                              onChange={(e) => handleArrayFieldChange('experiences', index, 'company', e.target.value)}
                              placeholder="Company name"
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Position
                            </label>
                            <input
                              type="text"
                              value={exp.position}
                              onChange={(e) => handleArrayFieldChange('experiences', index, 'position', e.target.value)}
                              placeholder="Job title"
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Duration
                            </label>
                            <input
                              type="text"
                              value={exp.duration}
                              onChange={(e) => handleArrayFieldChange('experiences', index, 'duration', e.target.value)}
                              placeholder="e.g., 2 years"
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Description
                            </label>
                            <input
                              type="text"
                              value={exp.description}
                              onChange={(e) => handleArrayFieldChange('experiences', index, 'description', e.target.value)}
                              placeholder="Brief description"
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                          </div>
                        </div>
                        
                        <button
                          type="button"
                          onClick={() => removeExperience(index)}
                          className="absolute top-2 right-2 text-red-600 hover:text-red-800"
                        >
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                    
                    <button
                      type="button"
                      onClick={addExperience}
                      className="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:text-gray-900 hover:border-gray-400 flex items-center justify-center"
                    >
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                      Add Work Experience
                    </button>
                  </div>
                </div>

                {/* Skills */}
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Skills</h3>
                  <div className="space-y-4">
                    {formData.skills.map((skill, index) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-4 relative">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Skill Name
                            </label>
                            <input
                              type="text"
                              value={skill.name}
                              onChange={(e) => handleArrayFieldChange('skills', index, 'name', e.target.value)}
                              placeholder="e.g., JavaScript, React, Project Management"
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Skill Level
                            </label>
                            <select
                              value={skill.level}
                              onChange={(e) => handleArrayFieldChange('skills', index, 'level', e.target.value)}
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            >
                              {skillLevels.map((level) => (
                                <option key={level.value} value={level.value}>
                                  {level.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                        
                        <button
                          type="button"
                          onClick={() => removeSkill(index)}
                          className="absolute top-2 right-2 text-red-600 hover:text-red-800"
                        >
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                    
                    <button
                      type="button"
                      onClick={addSkill}
                      className="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:text-gray-900 hover:border-gray-400 flex items-center justify-center"
                    >
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                      Add Skill
                    </button>
                  </div>
                </div>

                {/* Profile Picture Section */}
                <div className="pt-6 border-t border-gray-200">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Profile Picture <span className="text-red-500">*</span></h3>
                  
                  <div className="max-w-md">
                    <div className={`border-2 border-dashed rounded-lg p-6 text-center ${
                      errors.profilePicture ? 'border-red-500 bg-red-50' : 'border-gray-300'
                    }`}>
                      {documentPreviews.profilePicture ? (
                        <div className="relative mx-auto max-w-xs">
                          <img 
                            src={documentPreviews.profilePicture} 
                            alt="Profile" 
                            className="mx-auto h-48 w-48 rounded-full object-cover border-4 border-white shadow-lg"
                          />
                          <button
                            type="button"
                            onClick={() => removeDocument('profilePicture')}
                            className="absolute top-0 right-0 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                          >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      ) : (
                        <>
                          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                          <p className="mt-2 text-sm text-gray-500">Upload Profile Picture</p>
                        </>
                      )}
                      <input
                        type="file"
                        onChange={(e) => handleDocumentUpload('profilePicture', e)}
                        accept="image/*"
                        className="mt-4 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                      />
                      <p className="mt-2 text-xs text-gray-500">JPG, PNG (Max 5MB, Recommended: 300x300px)</p>
                    </div>
                    {errors.profilePicture && (
                      <p className="mt-2 text-sm text-red-600">{errors.profilePicture}</p>
                    )}
                  </div>
                </div>

                {/* Documents Upload */}
                <div className="pt-6 border-t border-gray-200">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Documents Upload</h3>
                  
                  <div className="space-y-6">
                    {/* CV Upload */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        CV/Resume (PDF)
                      </label>
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                        {documents.cv ? (
                          <div className="flex items-center justify-between bg-blue-50 p-4 rounded-lg">
                            <div className="flex items-center">
                              <svg className="h-8 w-8 text-blue-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                              <div>
                                <p className="text-sm font-medium text-gray-900">{documents.cv.name}</p>
                                <p className="text-xs text-gray-500">{(documents.cv.size / 1024).toFixed(2)} KB</p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeDocument('cv')}
                              className="text-red-600 hover:text-red-800"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>
                        ) : (
                          <>
                            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <p className="mt-2 text-sm text-gray-500">Upload CV/Resume</p>
                          </>
                        )}
                        <input
                          type="file"
                          onChange={(e) => handleDocumentUpload('cv', e)}
                          accept=".pdf,.doc,.docx"
                          className="mt-4 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        />
                        <p className="mt-2 text-xs text-gray-500">PDF, DOC, DOCX (Max 5MB)</p>
                      </div>
                    </div>

                    {/* CNIC Upload */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          CNIC Front Side
                        </label>
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                          {documents.cnicFront ? (
                            <div className="relative">
                              <img 
                                src={documentPreviews.cnicFront} 
                                alt="CNIC Front" 
                                className="mx-auto h-32 object-contain"
                              />
                              <button
                                type="button"
                                onClick={() => removeDocument('cnicFront')}
                                className="absolute top-0 right-0 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                              >
                                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            </div>
                          ) : (
                            <>
                              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              <p className="mt-2 text-sm text-gray-500">Upload CNIC Front</p>
                            </>
                          )}
                          <input
                            type="file"
                            onChange={(e) => handleDocumentUpload('cnicFront', e)}
                            accept="image/*"
                            className="mt-4 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          CNIC Back Side
                        </label>
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                          {documents.cnicBack ? (
                            <div className="relative">
                              <img 
                                src={documentPreviews.cnicBack} 
                                alt="CNIC Back" 
                                className="mx-auto h-32 object-contain"
                              />
                              <button
                                type="button"
                                onClick={() => removeDocument('cnicBack')}
                                className="absolute top-0 right-0 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                              >
                                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            </div>
                          ) : (
                            <>
                              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              <p className="mt-2 text-sm text-gray-500">Upload CNIC Back</p>
                            </>
                          )}
                          <input
                            type="file"
                            onChange={(e) => handleDocumentUpload('cnicBack', e)}
                            accept="image/*"
                            className="mt-4 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Other Documents */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Other Documents (Certificates, Experience Letters, etc.)
                      </label>
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
                        {documents.otherDocuments.length > 0 ? (
                          <div className="space-y-3">
                            {documents.otherDocuments.map((file, index) => (
                              <div key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                                <div className="flex items-center">
                                  <svg className="h-6 w-6 text-gray-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                  </svg>
                                  <div>
                                    <p className="text-sm font-medium text-gray-900">{file.name}</p>
                                    <p className="text-xs text-gray-500">{(file.size / 1024).toFixed(2)} KB</p>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeDocument('otherDocuments', index)}
                                  className="text-red-600 hover:text-red-800"
                                >
                                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                  </svg>
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center">
                            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <p className="mt-2 text-sm text-gray-500">Upload Other Documents</p>
                          </div>
                        )}
                        <input
                          type="file"
                          onChange={(e) => handleDocumentUpload('otherDocuments', e)}
                          accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                          multiple
                          className="mt-4 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Account Status */}
                <div className="pt-6 border-t border-gray-200">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          name="isActive"
                          checked={formData.isActive}
                          onChange={handleChange}
                          className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        />
                        <div className="ml-3">
                          <label className="text-sm font-medium text-gray-900">
                            Active Account
                          </label>
                          <p className="text-sm text-gray-500">
                            Employee will have immediate access to the system
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          name="hasSystemAccess"
                          checked={formData.hasSystemAccess}
                          onChange={handleChange}
                          className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        />
                        <div className="ml-3">
                          <label className="text-sm font-medium text-gray-900">
                            Grant System Access
                          </label>
                          <p className="text-sm text-gray-500">
                            Employee will receive login credentials
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Form Actions */}
            <div className="p-6 bg-gray-50 border-t border-gray-200">
              <div className="flex flex-col sm:flex-row justify-between items-center space-y-4 sm:space-y-0">
                <div className="text-sm text-gray-600">
                  <p className="font-medium">All fields marked with * are required</p>
                  <p className="mt-1">Employee ID will be automatically generated by the system</p>
                </div>
                
                <div className="flex space-x-4">
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors"
                    disabled={loading || uploading}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading || uploading}
                    className="px-8 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center min-w-[160px] justify-center"
                  >
                    {(loading || uploading) ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        {uploading ? 'Uploading...' : 'Processing...'}
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                        Add Employee
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* Information Panel */}
        <div className="mt-8 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-medium text-blue-900 mb-3">📋 HRM Employee Creation Guidelines</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <h4 className="font-medium text-blue-800 mb-2">Required Documents</h4>
              <ul className="text-sm text-gray-700 space-y-1">
                <li>• Profile Picture (Required)</li>
                <li>• CNIC (Front & Back)</li>
                <li>• CV/Resume</li>
                <li>• Educational Certificates</li>
                <li>• Experience Letters</li>
              </ul>
            </div>
            
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <h4 className="font-medium text-blue-800 mb-2">Salary Components</h4>
              <ul className="text-sm text-gray-700 space-y-1">
                <li>• Basic Salary</li>
                <li>• Fuel Allowance</li>
                <li>• Medical Allowance</li>
                <li>• Special Allowance</li>
                <li>• Other Allowances</li>
              </ul>
            </div>
            
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <h4 className="font-medium text-blue-800 mb-2">System Access</h4>
              <ul className="text-sm text-gray-700 space-y-1">
                <li>• Login credentials auto-generated</li>
                <li>• Email notification sent automatically</li>
                <li>• Password reset required on first login</li>
                <li>• Role-based access control</li>
              </ul>
            </div>
          </div>
          
          <div className="mt-6 pt-6 border-t border-blue-200">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-blue-800">
                  <strong>Note:</strong> Profile picture is required for employee ID card and system access. 
                  Use a clear, recent photo with professional appearance. 
                  All employee data is encrypted and stored securely.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddEmployee;