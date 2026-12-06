const { readDatabase } = require('../services/storageService');
const { generateShortlistReportHtml } = require('../services/reportService');
const { createValidationError } = require('../utils/validation');

function getJobReport(req, res, next) {
  try {
    const db = readDatabase();
    const job = db.jobs.find((j) => j.id === req.params.id);
    if (!job) {
      throw createValidationError('Job not found.', 404);
    }

    const jobCandidates = db.candidates.filter((c) => c.job_id === job.id);
    const html = generateShortlistReportHtml(job, jobCandidates);

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(200).send(html);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getJobReport,
};
