// backend/routes/recruitmentRoutes.js

const express = require('express');
const router = express.Router();
const {
  createJob,
  getJobs,
  getJob,
  updateJob,
  deleteJob,
  publishJob,
  closeJob,
  addCandidate,
  getCandidates,
  getCandidate,
  updateCandidateStatus,
  scheduleInterview,
  addInterviewFeedback,
  addCandidateNote,
  uploadResume,  // ✅ Yeh function import ho raha hai
  getRecruitmentAnalytics,
  getDashboardStats
} = require('../controllers/recruitmentController');

const { protect, authorize } = require('../middleware/authMiddleware');

// ✅ IMPORT CORRECTLY - Don't import 'upload', use the function directly
// const { upload } = require('../utils/uploadMiddleware'); // ❌ Remove this

// Job routes - UNCHANGED
router.route('/jobs')
  .get(protect, authorize('hr', 'admin'), getJobs)
  .post(protect, authorize('hr', 'admin'), createJob);

router.route('/jobs/:id')
  .get(protect, authorize('hr', 'admin'), getJob)
  .put(protect, authorize('hr', 'admin'), updateJob)
  .delete(protect, authorize('hr', 'admin'), deleteJob);

router.put('/jobs/:id/publish', protect, authorize('hr', 'admin'), publishJob);
router.put('/jobs/:id/close', protect, authorize('hr', 'admin'), closeJob);

// Candidate routes - UNCHANGED
router.route('/candidates')
  .get(protect, authorize('hr', 'admin'), getCandidates)
  .post(protect, authorize('hr', 'admin'), addCandidate);

router.route('/candidates/:id')
  .get(protect, authorize('hr', 'admin'), getCandidate);

router.put('/candidates/:id/status', protect, authorize('hr', 'admin'), updateCandidateStatus);
router.post('/candidates/:id/interview', protect, authorize('hr', 'admin'), scheduleInterview);
router.post('/candidates/:id/feedback', protect, authorize('hr', 'admin'), addInterviewFeedback);
router.post('/candidates/:id/notes', protect, authorize('hr', 'admin'), addCandidateNote);

// ✅ FIXED: Resume upload route - Use uploadResume function directly
router.post('/candidates/:id/resume', protect, authorize('hr', 'admin'), uploadResume);

// Analytics routes - UNCHANGED
router.get('/analytics', protect, authorize('hr', 'admin'), getRecruitmentAnalytics);
router.get('/dashboard', protect, authorize('hr', 'admin'), getDashboardStats);

// Public jobs route - UNCHANGED
router.get('/public/jobs', async (req, res) => {
  try {
    const Job = require('../models/Job');
    const jobs = await Job.find({ status: 'Open' })
      .select('title department jobType location description salaryRange experienceLevel createdAt deadline applicantsCount')
      .sort('-createdAt');
    
    res.json({
      success: true,
      count: jobs.length,
      data: jobs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
});

module.exports = router;