const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const {
  readDatabase,
  mutateDatabase,
  findDuplicateCandidate,
} = require('../services/storageService');
const {
  extractPdfText,
  scoreResume,
} = require('../services/scorerService');
const {
  createValidationError,
  validateCandidateQuery,
  validateUpdateCandidateBody,
} = require('../utils/validation');

function cleanupUploadedFiles(files) {
  if (!Array.isArray(files)) return;
  for (const file of files) {
    if (file && file.path && fs.existsSync(file.path)) {
      try {
        fs.unlinkSync(file.path);
      } catch (cleanupErr) {
        console.warn(`Failed to delete temp file ${file.filename}: ${cleanupErr.message}`);
      }
    }
  }
}

function ensureJobExists(req, _res, next) {
  try {
    const db = readDatabase();
    const job = db.jobs.find((j) => j.id === req.params.id);
    if (!job) {
      throw createValidationError('Job not found.', 404);
    }
    req.jobRecord = job;
    return next();
  } catch (err) {
    return next(err);
  }
}

async function uploadCandidates(req, res, next) {
  const uploadedFiles = Array.isArray(req.files) ? req.files : [];
  const rejectedFiles = Array.isArray(req.rejectedFiles) ? req.rejectedFiles : [];

  try {
    const job = req.jobRecord || readDatabase().jobs.find((j) => j.id === req.params.id);
    if (!job) {
      throw createValidationError('Job not found.', 404);
    }

    if (uploadedFiles.length === 0 && rejectedFiles.length === 0) {
      throw createValidationError('Please upload at least one .txt or .pdf resume file using field "resumes".', 400);
    }

    if (uploadedFiles.length === 0 && rejectedFiles.length > 0) {
      return res.status(400).json({
        error: rejectedFiles[0].error,
        uploaded_count: 0,
        failed_count: rejectedFiles.length,
        results: rejectedFiles,
      });
    }

    const results = [...rejectedFiles];
    const candidatesToInsert = [];

    // Snapshot existing candidates in this job to detect duplicates across existing + current batch
    const currentDb = readDatabase();
    const knownJobCandidates = currentDb.candidates.filter((c) => c.job_id === job.id);

    for (const file of uploadedFiles) {
      const ext = path.extname(file.originalname || '').toLowerCase();
      let resumeText = '';

      try {
        if (ext === '.txt') {
          resumeText = fs.readFileSync(file.path, 'utf8');
        } else if (ext === '.pdf') {
          resumeText = await extractPdfText(file.path, file.originalname);
        } else {
          results.push({
            filename: file.originalname,
            status: 'failed',
            error: `Unsupported file type (${ext}).`,
          });
          continue;
        }

        if (!resumeText || !resumeText.trim()) {
          results.push({
            filename: file.originalname,
            status: 'failed',
            error: 'Resume file is empty or contains no readable text.',
          });
          continue;
        }

        const scored = await scoreResume(job, resumeText);
        const duplicateMatch = findDuplicateCandidate(
          [...knownJobCandidates, ...candidatesToInsert],
          job.id,
          scored.email,
          scored.phone
        );

        const now = new Date().toISOString();
        const candidateRecord = {
          id: uuidv4(),
          job_id: job.id,
          original_filename: file.originalname,
          name: scored.name,
          email: scored.email,
          phone: scored.phone,
          skills_found: scored.skills_found || [],
          years_experience: Number(scored.years_experience || 0),
          matched_required: scored.matched_required || [],
          missing_required: scored.missing_required || [],
          matched_nice_to_have: scored.matched_nice_to_have || [],
          score: Number(scored.score || 0),
          status: 'new',
          recruiter_note: '',
          is_duplicate: Boolean(duplicateMatch),
          duplicate_of: duplicateMatch ? duplicateMatch.id : null,
          created_at: now,
          updated_at: now,
        };

        candidatesToInsert.push(candidateRecord);
        results.push({
          filename: file.originalname,
          status: 'success',
          candidate: candidateRecord,
        });
      } catch (fileErr) {
        if (fileErr.statusCode === 503 || fileErr.statusCode === 502) {
          throw fileErr;
        }
        results.push({
          filename: file.originalname,
          status: 'failed',
          error: fileErr.message || 'Failed to process resume.',
        });
      }
    }

    if (candidatesToInsert.length > 0) {
      await mutateDatabase((db) => {
        db.candidates.push(...candidatesToInsert);
      });
    }

    const failedCount = results.filter((r) => r.status === 'failed').length;
    if (candidatesToInsert.length === 0 && failedCount > 0) {
      const firstError = results.find((r) => r.status === 'failed')?.error || 'All uploaded files failed validation.';
      return res.status(400).json({
        error: firstError,
        uploaded_count: 0,
        failed_count: failedCount,
        results,
      });
    }

    return res.status(201).json({
      uploaded_count: candidatesToInsert.length,
      failed_count: failedCount,
      results,
    });
  } catch (err) {
    return next(err);
  } finally {
    cleanupUploadedFiles(uploadedFiles);
  }
}

function listCandidatesForJob(req, res, next) {
  try {
    const db = readDatabase();
    const job = db.jobs.find((j) => j.id === req.params.id);
    if (!job) {
      throw createValidationError('Job not found.', 404);
    }

    const filters = validateCandidateQuery(req.query);
    let candidates = db.candidates.filter((c) => c.job_id === job.id);

    if (filters.status) {
      candidates = candidates.filter((c) => c.status === filters.status);
    }

    if (filters.minScore !== null) {
      candidates = candidates.filter((c) => Number(c.score) >= filters.minScore);
    }

    candidates = [...candidates].sort((a, b) => {
      if (filters.sort === 'score_asc') {
        if (a.score !== b.score) return a.score - b.score;
      } else if (filters.sort === 'newest') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      } else {
        // Default: score descending
        if (a.score !== b.score) return b.score - a.score;
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    return res.json({ candidates });
  } catch (err) {
    return next(err);
  }
}

async function updateCandidate(req, res, next) {
  try {
    const update = validateUpdateCandidateBody(req.body);

    const updatedCandidate = await mutateDatabase((db) => {
      const index = db.candidates.findIndex((c) => c.id === req.params.id);
      if (index === -1) {
        return null;
      }
      const existing = db.candidates[index];
      const nextRecord = {
        ...existing,
        ...(update.status !== undefined ? { status: update.status } : {}),
        ...(update.recruiter_note !== undefined ? { recruiter_note: update.recruiter_note } : {}),
        updated_at: new Date().toISOString(),
      };
      db.candidates[index] = nextRecord;
      return nextRecord;
    });

    if (!updatedCandidate) {
      throw createValidationError('Candidate not found.', 404);
    }

    return res.json(updatedCandidate);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  ensureJobExists,
  uploadCandidates,
  listCandidatesForJob,
  updateCandidate,
};
