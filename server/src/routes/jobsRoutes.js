const express = require('express');
const { createJob, listJobs, getJobById } = require('../controllers/jobsController');
const {
  ensureJobExists,
  uploadCandidates,
  listCandidatesForJob,
} = require('../controllers/candidatesController');
const { getJobReport } = require('../controllers/reportsController');
const { uploadResumesMiddleware } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.post('/', createJob);
router.get('/', listJobs);
router.get('/:id', getJobById);
router.post('/:id/candidates', ensureJobExists, uploadResumesMiddleware, uploadCandidates);
router.get('/:id/candidates', listCandidatesForJob);
router.get('/:id/report', getJobReport);

module.exports = router;
