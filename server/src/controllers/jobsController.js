const { v4: uuidv4 } = require('uuid');
const {
  readDatabase,
  mutateDatabase,
  buildJobSummary,
} = require('../services/storageService');
const {
  createValidationError,
  validateCreateJobBody,
} = require('../utils/validation');

async function createJob(req, res, next) {
  try {
    const validated = validateCreateJobBody(req.body);
    const now = new Date().toISOString();

    const newJob = {
      id: uuidv4(),
      title: validated.title,
      required_skills: validated.required_skills,
      nice_to_have: validated.nice_to_have,
      min_experience_years: validated.min_experience_years,
      created_at: now,
      updated_at: now,
    };

    await mutateDatabase((db) => {
      db.jobs.push(newJob);
    });

    return res.status(201).json({
      ...newJob,
      applicant_count: 0,
      shortlisted_count: 0,
      rejected_count: 0,
      new_count: 0,
      average_score: 0,
    });
  } catch (err) {
    return next(err);
  }
}

function listJobs(_req, res, next) {
  try {
    const db = readDatabase();
    const sortedJobs = [...db.jobs].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    const jobsWithCounts = sortedJobs.map((job) => buildJobSummary(job, db.candidates));
    return res.json({ jobs: jobsWithCounts });
  } catch (err) {
    return next(err);
  }
}

function getJobById(req, res, next) {
  try {
    const db = readDatabase();
    const job = db.jobs.find((j) => j.id === req.params.id);
    if (!job) {
      throw createValidationError('Job not found.', 404);
    }
    return res.json(buildJobSummary(job, db.candidates));
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createJob,
  listJobs,
  getJobById,
};
