const fs = require('fs');
const path = require('path');
const config = require('../config/env');

const DEFAULT_DB = {
  jobs: [],
  candidates: [],
};

/**
 * Simple in-process write queue to serialize JSON file writes safely.
 */
let writeQueue = Promise.resolve();

function getDataFilePath(customPath) {
  return customPath || config.dataFile;
}

function ensureDatabaseFile(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(DEFAULT_DB, null, 2), 'utf8');
    return;
  }
  const content = fs.readFileSync(filePath, 'utf8').trim();
  if (!content) {
    fs.writeFileSync(filePath, JSON.stringify(DEFAULT_DB, null, 2), 'utf8');
  }
}

function readDatabase(customPath) {
  const filePath = getDataFilePath(customPath);
  ensureDatabaseFile(filePath);
  const raw = fs.readFileSync(filePath, 'utf8').trim();
  if (!raw) {
    return { jobs: [], candidates: [] };
  }
  const parsed = JSON.parse(raw);
  return {
    jobs: Array.isArray(parsed.jobs) ? parsed.jobs : [],
    candidates: Array.isArray(parsed.candidates) ? parsed.candidates : [],
  };
}

function writeDatabaseAtomic(data, customPath) {
  const filePath = getDataFilePath(customPath);
  ensureDatabaseFile(filePath);
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, filePath);
}

function mutateDatabase(mutatorFn, customPath) {
  const run = writeQueue.then(() => {
    const db = readDatabase(customPath);
    const result = mutatorFn(db);
    writeDatabaseAtomic(db, customPath);
    return result;
  });
  writeQueue = run.catch(() => {});
  return run;
}

function normalizeEmail(email) {
  if (!email || typeof email !== 'string') return '';
  return email.trim().toLowerCase();
}

function normalizePhone(phone) {
  if (!phone || typeof phone !== 'string') return '';
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  // Compare last 10 digits when country code is included so +91 98765 43210 matches 9876543210
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function findDuplicateCandidate(existingCandidates, jobId, email, phone) {
  const targetEmail = normalizeEmail(email);
  const targetPhone = normalizePhone(phone);

  if (!targetEmail && !targetPhone) {
    return null;
  }

  return (
    existingCandidates.find((candidate) => {
      if (candidate.job_id !== jobId) return false;
      const candEmail = normalizeEmail(candidate.email);
      const candPhone = normalizePhone(candidate.phone);
      const emailMatch = Boolean(targetEmail && candEmail && targetEmail === candEmail);
      const phoneMatch = Boolean(targetPhone && candPhone && targetPhone === candPhone);
      return emailMatch || phoneMatch;
    }) || null
  );
}

function buildJobSummary(job, allCandidates) {
  const jobCandidates = allCandidates.filter((c) => c.job_id === job.id);
  const applicant_count = jobCandidates.length;
  const shortlisted_count = jobCandidates.filter((c) => c.status === 'shortlisted').length;
  const rejected_count = jobCandidates.filter((c) => c.status === 'rejected').length;
  const new_count = jobCandidates.filter((c) => c.status === 'new').length;
  const average_score =
    applicant_count > 0
      ? Number(
          (jobCandidates.reduce((sum, c) => sum + Number(c.score || 0), 0) / applicant_count).toFixed(1)
        )
      : 0;

  return {
    ...job,
    applicant_count,
    shortlisted_count,
    rejected_count,
    new_count,
    average_score,
  };
}

module.exports = {
  readDatabase,
  mutateDatabase,
  findDuplicateCandidate,
  buildJobSummary,
  normalizeEmail,
  normalizePhone,
};
