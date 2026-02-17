const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  // ✅ JOB IDENTIFICATION
  jobId: {
    type: String,
    unique: true,
    required: true,
    default: function() {
      const prefix = this.department?.substring(0, 3).toUpperCase() || 'JOB';
      const timestamp = Date.now().toString().slice(-6);
      const random = Math.floor(Math.random() * 900 + 100);
      return `${prefix}${timestamp}${random}`;
    }
  },

  // ✅ JOB BASIC INFORMATION
  jobDetails: {
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      minlength: [5, 'Job title must be at least 5 characters'],
      maxlength: [200, 'Job title cannot exceed 200 characters']
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
      default: function() {
        return this.jobDetails.title
          .toLowerCase()
          .replace(/[^\w\s]/gi, '')
          .replace(/\s+/g, '-');
      }
    },
    code: {
      type: String,
      unique: true,
      trim: true
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Department is required']
    },
    customDepartment: {
      type: String,
      trim: true,
      maxlength: [100, 'Department name cannot exceed 100 characters']
    },
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team'
    },
    reportingTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    hierarchyLevel: {
      type: String,
      enum: ['entry', 'junior', 'mid', 'senior', 'lead', 'manager', 'director', 'vp', 'c-level'],
      default: 'mid'
    }
  },

  // ✅ EMPLOYMENT DETAILS
  employment: {
    type: {
      type: String,
      required: [true, 'Job type is required'],
      enum: ['full-time', 'part-time', 'contract', 'internship', 'temporary', 'freelance', 'remote', 'hybrid', 'other'],
      default: 'full-time'
    },
    customType: {
      type: String,
      trim: true,
      maxlength: [50, 'Custom type cannot exceed 50 characters']
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true
    },
    locations: [{
      city: String,
      country: String,
      type: {
        type: String,
        enum: ['onsite', 'remote', 'hybrid']
      }
    }],
    workSchedule: {
      type: String,
      enum: ['9-to-5', 'flexible', 'shift', 'rotational', 'other'],
      default: '9-to-5'
    },
    workHours: {
      type: Number,
      min: [10, 'Work hours must be at least 10 per week'],
      max: [60, 'Work hours cannot exceed 60 per week'],
      default: 40
    },
    probationPeriod: {
      type: Number, // in months
      min: [0, 'Probation period cannot be negative'],
      default: 3
    }
  },

  // ✅ COMPENSATION & BENEFITS
  compensation: {
    salaryRange: {
      min: {
        type: Number,
        required: [true, 'Minimum salary is required'],
        min: [0, 'Salary cannot be negative']
      },
      max: {
        type: Number,
        required: [true, 'Maximum salary is required'],
        min: [0, 'Salary cannot be negative'],
        validate: {
          validator: function(v) {
            return v >= this.compensation.salaryRange.min;
          },
          message: 'Maximum salary must be greater than or equal to minimum salary'
        }
      },
      currency: {
        type: String,
        default: 'PKR',
        enum: ['PKR', 'USD', 'EUR', 'GBP', 'INR', 'AED', 'SAR']
      },
      frequency: {
        type: String,
        enum: ['hourly', 'daily', 'weekly', 'monthly', 'annual'],
        default: 'monthly'
      },
      isNegotiable: {
        type: Boolean,
        default: false
      },
      disclosed: {
        type: Boolean,
        default: true
      }
    },
    bonuses: [{
      type: {
        type: String,
        enum: ['performance', 'signing', 'retention', 'annual', 'quarterly', 'project']
      },
      amount: Number,
      description: String
    }],
    benefits: [{
      category: {
        type: String,
        enum: ['health', 'insurance', 'retirement', 'time-off', 'wellness', 'education', 'transport', 'meal', 'other']
      },
      name: String,
      description: String,
      value: Number
    }],
    equity: {
      type: String,
      enum: ['yes', 'no', 'negotiable'],
      default: 'no'
    }
  },

  // ✅ JOB DESCRIPTION
  description: {
    overview: {
      type: String,
      required: [true, 'Job overview is required'],
      minlength: [100, 'Job overview must be at least 100 characters']
    },
    detailedDescription: {
      type: String,
      required: [true, 'Detailed description is required']
    },
    objectives: [{
      title: String,
      description: String,
      timeline: String // e.g., "3 months", "6 months"
    }],
    impact: String // How this role impacts the organization
  },

  // ✅ REQUIREMENTS & QUALIFICATIONS
  requirements: {
    mustHave: [{
      type: String,
      required: [true, 'At least one must-have requirement is needed']
    }],
    niceToHave: [String],
    education: {
      degree: {
        type: String,
        enum: ['high-school', 'diploma', 'bachelors', 'masters', 'phd', 'any'],
        default: 'bachelors'
      },
      field: String,
      required: {
        type: Boolean,
        default: true
      }
    },
    experience: {
      years: {
        type: Number,
        required: [true, 'Experience years is required'],
        min: [0, 'Experience years cannot be negative'],
        default: 2
      },
      level: {
        type: String,
        enum: ['entry', 'junior', 'mid', 'senior', 'lead', 'executive'],
        default: 'mid'
      },
      type: String // e.g., "industry experience", "management experience"
    },
    certifications: [{
      name: String,
      required: {
        type: Boolean,
        default: false
      }
    }]
  },

  // ✅ RESPONSIBILITIES & TASKS
  responsibilities: {
    daily: [{
      type: String,
      required: [true, 'At least one daily responsibility is needed']
    }],
    weekly: [String],
    monthly: [String],
    keyResultAreas: [{
      area: String,
      metrics: [String]
    }],
    performanceMetrics: [{
      metric: String,
      target: String,
      frequency: String
    }]
  },

  // ✅ SKILLS & COMPETENCIES
  skills: {
    technical: [{
      name: String,
      level: {
        type: String,
        enum: ['basic', 'intermediate', 'advanced', 'expert'],
        default: 'intermediate'
      },
      required: {
        type: Boolean,
        default: true
      }
    }],
    softSkills: [{
      name: String,
      importance: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical'],
        default: 'medium'
      }
    }],
    tools: [{
      name: String,
      experience: String // e.g., "2 years", "Expert level"
    }]
  },

  // ✅ HIRING INFORMATION
  hiring: {
    vacancies: {
      type: Number,
      required: [true, 'Number of vacancies is required'],
      min: [1, 'At least one vacancy is required'],
      default: 1
    },
    headcountApproval: {
      approved: {
        type: Boolean,
        default: false
      },
      approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      approvedAt: Date,
      approvalRef: String
    },
    replacementFor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    budgetAllocation: {
      type: String,
      enum: ['approved', 'pending', 'over-budget'],
      default: 'pending'
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium'
    },
    timeline: {
      startDate: Date,
      expectedHireDate: Date,
      postingDuration: {
        type: Number, // in days
        default: 30
      }
    }
  },

  // ✅ APPLICATION PROCESS
  application: {
    process: {
      type: String,
      enum: ['standard', 'quick', 'assessment-first', 'multi-stage'],
      default: 'standard'
    },
    stages: [{
      name: String,
      order: Number,
      estimatedDuration: Number, // in days
      required: {
        type: Boolean,
        default: true
      }
    }],
    requirements: {
      coverLetter: {
        required: {
          type: Boolean,
          default: false
        },
        guidelines: String
      },
      portfolio: {
        required: {
          type: Boolean,
          default: false
        },
        type: String // e.g., "github", "behance", "personal-website"
      },
      videoIntroduction: {
        required: {
          type: Boolean,
          default: false
        },
        duration: Number // in minutes
      },
      assessments: [{
        type: String,
        enum: ['aptitude', 'technical', 'personality', 'case-study']
      }]
    },
    deadline: {
      type: Date,
      required: [true, 'Application deadline is required'],
      validate: {
        validator: function(v) {
          return v > new Date();
        },
        message: 'Deadline must be in the future'
      }
    },
    autoClose: {
      type: Boolean,
      default: true
    }
  },

  // ✅ STATUS & PUBLICATION
  status: {
    current: {
      type: String,
      enum: ['draft', 'awaiting-approval', 'approved', 'published', 'paused', 'closed', 'cancelled', 'filled'],
      default: 'draft'
    },
    publishedAt: Date,
    publishedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    closedAt: Date,
    closedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    closeReason: String,
    isFeatured: {
      type: Boolean,
      default: false
    },
    featuredUntil: Date,
    visibility: {
      type: String,
      enum: ['public', 'internal', 'confidential'],
      default: 'public'
    },
    source: {
      type: String,
      enum: ['new-position', 'backfill', 'expansion', 'project-based'],
      default: 'new-position'
    }
  },

  // ✅ METRICS & ANALYTICS
  metrics: {
    views: {
      type: Number,
      default: 0
    },
    uniqueViews: {
      type: Number,
      default: 0
    },
    applications: {
      type: Number,
      default: 0
    },
    qualifiedApplications: {
      type: Number,
      default: 0
    },
    shortlisted: {
      type: Number,
      default: 0
    },
    interviewed: {
      type: Number,
      default: 0
    },
    offered: {
      type: Number,
      default: 0
    },
    hired: {
      type: Number,
      default: 0
    },
    conversionRate: {
      type: Number,
      default: 0
    },
    avgTimeToApply: Number, // in days
    sourceBreakdown: {
      careerPage: { type: Number, default: 0 },
      jobBoard: { type: Number, default: 0 },
      referral: { type: Number, default: 0 },
      socialMedia: { type: Number, default: 0 },
      agency: { type: Number, default: 0 },
      other: { type: Number, default: 0 }
    }
  },

  // ✅ TAGS & CATEGORIZATION
  tags: [{
    name: String,
    type: {
      type: String,
      enum: ['skill', 'technology', 'industry', 'role', 'seniority', 'location', 'other']
    }
  }],
  
  industries: [String],
  keywords: [String],
  
  // ✅ TEAM & COLLABORATION
  hiringTeam: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: {
      type: String,
      enum: ['hiring-manager', 'recruiter', 'interviewer', 'coordinator', 'approver']
    },
    stages: [String] // Which stages they're involved in
  }],
  
  collaborators: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  // ✅ POSTING CHANNELS
  postingChannels: [{
    channel: {
      type: String,
      enum: ['career-page', 'linkedin', 'indeed', 'glassdoor', 'angel-list', 'internal', 'referral', 'agency', 'other']
    },
    postedAt: Date,
    postId: String,
    url: String,
    cost: Number,
    status: {
      type: String,
      enum: ['active', 'paused', 'expired', 'removed']
    }
  }],
  
  // ✅ ADDITIONAL INFORMATION
  companyInfo: {
    about: String,
    culture: String,
    growthOpportunities: String,
    teamDescription: String
  },
  
  faqs: [{
    question: String,
    answer: String
  }],
  
  // ✅ DOCUMENTS & ASSETS
  documents: {
    jdFile: String,
    approvalDocument: String,
    budgetSheet: String,
    other: [{
      name: String,
      url: String
    }]
  },
  
  // ✅ AUDIT TRAIL
  auditTrail: [{
    action: String,
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    performedAt: {
      type: Date,
      default: Date.now
    },
    details: mongoose.Schema.Types.Mixed,
    ipAddress: String
  }],
  
  // ✅ OWNERSHIP
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  lastModifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // ✅ CONFIGURATION
  settings: {
    autoExtend: {
      type: Boolean,
      default: false
    },
    extendDays: {
      type: Number,
      default: 30
    },
    notifyOnApplication: {
      type: Boolean,
      default: true
    },
    notificationEmails: [String],
    requireApproval: {
      type: Boolean,
      default: true
    }
  }

}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// ===== VIRTUAL FIELDS =====
jobSchema.virtual('isActive').get(function() {
  return this.status.current === 'published' && new Date() < this.application.deadline;
});

jobSchema.virtual('daysRemaining').get(function() {
  if (!this.application.deadline) return null;
  const today = new Date();
  const deadline = new Date(this.application.deadline);
  const diffTime = deadline - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
});

jobSchema.virtual('fillRate').get(function() {
  if (this.hiring.vacancies === 0) return 0;
  return (this.metrics.hired / this.hiring.vacancies) * 100;
});

jobSchema.virtual('avgSalary').get(function() {
  return (this.compensation.salaryRange.min + this.compensation.salaryRange.max) / 2;
});

// ===== MIDDLEWARE =====
jobSchema.pre('save', function(next) {
  // Auto-generate slug if not provided
  if (this.jobDetails.title && !this.jobDetails.slug) {
    this.jobDetails.slug = this.jobDetails.title
      .toLowerCase()
      .replace(/[^\w\s]/gi, '')
      .replace(/\s+/g, '-')
      .substring(0, 100);
  }

  // Auto-generate job code if not provided
  if (!this.jobDetails.code) {
    const dept = this.jobDetails.customDepartment || 'GEN';
    const level = this.jobDetails.hierarchyLevel.substring(0, 1).toUpperCase();
    const seq = Math.floor(Math.random() * 1000);
    this.jobDetails.code = `${dept}-${level}-${seq}`;
  }

  // Update metrics
  if (this.isNew) {
    this.metrics.conversionRate = 0;
  } else {
    if (this.metrics.applications > 0) {
      this.metrics.conversionRate = (this.metrics.hired / this.metrics.applications) * 100;
    }
  }

  // Set published date when status changes to published
  if (this.isModified('status.current') && this.status.current === 'published' && !this.status.publishedAt) {
    this.status.publishedAt = new Date();
  }

  // Set closed date when status changes to closed
  if (this.isModified('status.current') && this.status.current === 'closed' && !this.status.closedAt) {
    this.status.closedAt = new Date();
  }

  next();
});

// ===== INSTANCE METHODS =====
jobSchema.methods.incrementView = function(isUnique = false) {
  this.metrics.views += 1;
  if (isUnique) {
    this.metrics.uniqueViews += 1;
  }
  return this.save();
};

jobSchema.methods.incrementApplication = function(isQualified = false) {
  this.metrics.applications += 1;
  if (isQualified) {
    this.metrics.qualifiedApplications += 1;
  }
  return this.save();
};

jobSchema.methods.updateStageCount = function(stage, increment = 1) {
  if (this.metrics[stage] !== undefined) {
    this.metrics[stage] += increment;
  }
  return this.save();
};

jobSchema.methods.addToAuditTrail = function(action, userId, details = {}) {
  this.auditTrail.push({
    action,
    performedBy: userId,
    details,
    performedAt: new Date()
  });
  return this.save();
};

// ===== STATIC METHODS =====
jobSchema.statics.findActiveJobs = function() {
  return this.find({
    'status.current': 'published',
    'application.deadline': { $gt: new Date() }
  });
};

jobSchema.statics.findByDepartment = function(departmentId) {
  return this.find({
    'jobDetails.department': departmentId,
    'status.current': { $in: ['published', 'awaiting-approval', 'approved'] }
  });
};

jobSchema.statics.getJobStatistics = async function(timeframe = 'month') {
  const stats = await this.aggregate([
    {
      $match: {
        createdAt: {
          $gte: new Date(new Date().setDate(new Date().getDate() - 30))
        }
      }
    },
    {
      $group: {
        _id: '$status.current',
        count: { $sum: 1 },
        totalViews: { $sum: '$metrics.views' },
        totalApplications: { $sum: '$metrics.applications' },
        avgSalary: { $avg: { $avg: ['$compensation.salaryRange.min', '$compensation.salaryRange.max'] } }
      }
    }
  ]);
  
  return stats;
};

// ===== INDEXES =====
jobSchema.index({ 'jobDetails.slug': 1 }, { unique: true });
jobSchema.index({ 'jobDetails.code': 1 }, { unique: true });
jobSchema.index({ 'jobDetails.title': 'text', 'description.overview': 'text', 'description.detailedDescription': 'text', 'keywords': 'text' });
jobSchema.index({ 'status.current': 1, 'application.deadline': 1 });
jobSchema.index({ 'employment.type': 1, 'employment.location': 1 });
jobSchema.index({ 'jobDetails.department': 1, 'jobDetails.hierarchyLevel': 1 });
jobSchema.index({ 'compensation.salaryRange.min': 1, 'compensation.salaryRange.max': 1 });
jobSchema.index({ 'hiring.priority': 1, createdAt: -1 });
jobSchema.index({ createdAt: -1 });
jobSchema.index({ 'metrics.views': -1 });
jobSchema.index({ tags: 1 });

const Job = mongoose.model('Job', jobSchema);

module.exports = Job;