// backend/routes/publicRoutes.js
const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const Job = require("../models/Job");
const Candidate = require("../models/Candidate");
const { body, validationResult } = require("express-validator");

// @desc    Get all open jobs (public) with pagination and filters
// @route   GET /api/public/jobs
// @access  Public
router.get("/jobs", async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      department,
      jobType,
      location,
      experienceLevel,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = req.query;

    // Build filter object
    const filter = { status: "Open" };

    if (department) filter.department = department;
    if (jobType) filter.jobType = jobType;
    if (location) filter.location = { $regex: location, $options: "i" };
    if (experienceLevel) filter.experienceLevel = experienceLevel;

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get jobs with pagination
    const jobs = await Job.find(filter)
      .select(
        "title department jobType location description salaryRange experienceLevel createdAt deadline applicantsCount skillsRequired requirements",
      )
      .sort({ [sortBy]: sortOrder === "desc" ? -1 : 1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count for pagination info
    const totalJobs = await Job.countDocuments(filter);
    const totalPages = Math.ceil(totalJobs / limit);

    res.json({
      success: true,
      count: jobs.length,
      total: totalJobs,
      page: parseInt(page),
      pages: totalPages,
      filters: {
        department,
        jobType,
        location,
        experienceLevel,
      },
      data: jobs,
    });
  } catch (error) {
    console.error("Error fetching public jobs:", error);
    res.status(500).json({
      success: false,
      error: "Server Error",
      message: error.message,
    });
  }
});

// @desc    Get job statistics (public)
// @route   GET /api/public/stats
// @access  Public
router.get("/stats", async (req, res) => {
  try {
    const totalJobs = await Job.countDocuments({ status: "Open" });

    const jobsByDepartment = await Job.aggregate([
      { $match: { status: "Open" } },
      { $group: { _id: "$department", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const jobsByType = await Job.aggregate([
      { $match: { status: "Open" } },
      { $group: { _id: "$jobType", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    res.json({
      success: true,
      data: {
        totalJobs,
        jobsByDepartment,
        jobsByType,
        lastUpdated: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("Error fetching job stats:", error);
    res.status(500).json({
      success: false,
      error: "Server Error",
    });
  }
});

// @desc    Get single job (public)
// @route   GET /api/public/jobs/:id
// @access  Public
router.get("/jobs/:id", async (req, res) => {
  try {
    // Validate ID format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        error: "Invalid job ID format",
      });
    }

    const job = await Job.findOne({
      _id: req.params.id,
      status: "Open",
    }).select("-postedBy -__v");

    if (!job) {
      return res.status(404).json({
        success: false,
        error: "Job not found or not open",
      });
    }

    // Get similar jobs
    const similarJobs = await Job.find({
      _id: { $ne: job._id },
      status: "Open",
      $or: [
        { department: job.department },
        { jobType: job.jobType },
        { experienceLevel: job.experienceLevel },
      ],
    })
      .select("title department jobType location salaryRange experienceLevel")
      .limit(5);

    res.json({
      success: true,
      data: job,
      similarJobs: similarJobs,
    });
  } catch (error) {
    console.error("Error fetching job:", error);
    res.status(500).json({
      success: false,
      error: "Server Error",
      message: error.message,
    });
  }
});

// @desc    Submit job application (public)
// @route   POST /api/public/apply
// @access  Public
router.post(
  "/apply",
  [
    // Validation middleware
    body("jobId").notEmpty().withMessage("Job ID is required"),
    body("firstName").trim().notEmpty().withMessage("First name is required"),
    body("lastName").trim().notEmpty().withMessage("Last name is required"),
    body("email")
      .isEmail()
      .normalizeEmail()
      .withMessage("Valid email is required"),
    body("phone").notEmpty().withMessage("Phone number is required"),
    body("skills").optional().isString(),
    body("coverLetter").optional().isString().isLength({ max: 2000 }),
    body("currentSalary").optional().isFloat({ min: 0 }),
    body("expectedSalary").optional().isFloat({ min: 0 }),
    body("totalExperience").optional().isInt({ min: 0, max: 50 }),
  ],
  async (req, res) => {
    try {
      // Check validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array(),
          message: "Validation failed",
        });
      }

      const {
        jobId,
        firstName,
        lastName,
        email,
        phone,
        currentCompany,
        currentPosition,
        totalExperience,
        currentSalary,
        expectedSalary,
        noticePeriod,
        coverLetter,
        skills,
        resumeUrl,
        portfolioUrl,
        linkedinUrl,
      } = req.body;

      console.log("Public application received for job:", jobId);

      // Validate job ID format
      if (!mongoose.Types.ObjectId.isValid(jobId)) {
        return res.status(400).json({
          success: false,
          error: "Invalid job ID format",
        });
      }

      // Map noticePeriod
      const noticePeriodMap = {
        0: "Immediate",
        15: "15 days",
        30: "30 days",
        60: "60 days",
        90: "90 days",
      };

      const finalNoticePeriod =
        noticePeriodMap[noticePeriod] ||
        (noticePeriod ? `${noticePeriod} days` : "15 days");

      // Check if job exists and is open
      const job = await Job.findOne({
        _id: jobId,
        status: { $in: ["Open", "Active"] },
      });

      if (!job) {
        return res.status(400).json({
          success: false,
          error: "Job not found or applications are closed",
        });
      }

      // Check if application deadline has passed
      if (job.deadline && new Date(job.deadline) < new Date()) {
        return res.status(400).json({
          success: false,
          error: "Application deadline has passed",
        });
      }

      // Check for duplicate application (same email for same job)
      const existingApplication = await Candidate.findOne({
        email: email.toLowerCase().trim(),
        jobId: jobId,
      });

      if (existingApplication) {
        return res.status(400).json({
          success: false,
          error: "You have already applied for this position",
        });
      }

      // Build candidate data
      const candidateData = {
        jobId: new mongoose.Types.ObjectId(jobId),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.toLowerCase().trim(),
        phone: phone.trim(),
        currentCompany: currentCompany?.trim() || "",
        currentPosition: currentPosition?.trim() || "",
        noticePeriod: finalNoticePeriod,
        coverLetter: coverLetter?.trim() || "",
        skills: skills
          ? skills
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
        status: "Applied",
        source: "Company Website",
        addedBy: new mongoose.Types.ObjectId("696a8f7d24b9d3066d9f83fe"), // Default HR ID
        applicationDate: new Date(),
      };

      // Add optional fields
      if (totalExperience)
        candidateData.totalExperience = { years: parseInt(totalExperience) };
      if (currentSalary)
        candidateData.currentSalary = parseFloat(currentSalary);
      if (expectedSalary)
        candidateData.expectedSalary = parseFloat(expectedSalary);
      if (resumeUrl) candidateData.resumeUrl = resumeUrl.trim();
      if (portfolioUrl) candidateData.portfolioUrl = portfolioUrl.trim();
      if (linkedinUrl) candidateData.linkedinUrl = linkedinUrl.trim();

      // Create candidate
      const candidate = await Candidate.create(candidateData);

      // Update job applicants count
      job.applicantsCount = (job.applicantsCount || 0) + 1;
      await job.save();

      // Send success response
      res.status(201).json({
        success: true,
        message: "Application submitted successfully!",
        data: {
          applicationId: candidate._id,
          fullName: `${candidate.firstName} ${candidate.lastName}`,
          email: candidate.email,
          jobTitle: job.title,
          applicationDate: candidate.applicationDate,
        },
      });
    } catch (error) {
      console.error("Application submission error:", error);

      // Handle duplicate key error (email)
      if (error.code === 11000) {
        return res.status(400).json({
          success: false,
          error: "This email has already been used for an application",
        });
      }

      // Handle validation errors
      if (error.name === "ValidationError") {
        const messages = Object.values(error.errors).map((val) => val.message);
        return res.status(400).json({
          success: false,
          error: messages.join(", "),
        });
      }

      res.status(500).json({
        success: false,
        error: "Failed to submit application",
        message:
          process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  },
);

// @desc    Check application status
// @route   GET /api/public/application/:id/status
// @access  Public
router.get("/application/:id/status", async (req, res) => {
  try {
    const application = await Candidate.findById(req.params.id)
      .select("firstName lastName email status jobId applicationDate")
      .populate("jobId", "title department");

    if (!application) {
      return res.status(404).json({
        success: false,
        error: "Application not found",
      });
    }

    res.json({
      success: true,
      data: {
        fullName: `${application.firstName} ${application.lastName}`,
        email: application.email,
        status: application.status,
        jobTitle: application.jobId?.title,
        department: application.jobId?.department,
        applicationDate: application.applicationDate,
      },
    });
  } catch (error) {
    console.error("Error checking application status:", error);
    res.status(500).json({
      success: false,
      error: "Server Error",
    });
  }
});

// @desc    Get all departments (for filter dropdown)
// @route   GET /api/public/departments
// @access  Public
router.get("/departments", async (req, res) => {
  try {
    const departments = await Job.distinct("department", { status: "Open" });
    res.json({
      success: true,
      data: departments.filter((dept) => dept).sort(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Server Error",
    });
  }
});

// @desc    Get all job types
// @route   GET /api/public/job-types
// @access  Public
router.get("/job-types", async (req, res) => {
  try {
    const jobTypes = await Job.distinct("jobType", { status: "Open" });
    res.json({
      success: true,
      data: jobTypes.filter((type) => type).sort(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Server Error",
    });
  }
});

module.exports = router;
