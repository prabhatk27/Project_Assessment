const VALID_STATUSES = ['new', 'shortlisted', 'rejected'];
const VALID_SORT_OPTIONS = ['score', 'score_desc', 'score_asc', 'newest'];

function normalizeSkillsArray(value, fieldName) {
  if (value === undefined || value === null) {
    return [];
  }
  if (!Array.isArray(value)) {
    throw createValidationError(`${fieldName} must be an array of skill strings.`);
  }
  const seen = new Set();
  const result = [];
  for (const item of value) {
    if (typeof item !== 'string') {
      throw createValidationError(`${fieldName} items must be strings.`);
    }
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

function createValidationError(message, statusCode = 400) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function validateCreateJobBody(body) {
  if (!body || typeof body !== 'object') {
    throw createValidationError('Request body must be a JSON object.');
  }

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title) {
    throw createValidationError('Job title is required.');
  }
  if (title.length > 150) {
    throw createValidationError('Job title must be 150 characters or fewer.');
  }

  if (!Array.isArray(body.required_skills)) {
    throw createValidationError('required_skills must be an array of strings.');
  }
  const required_skills = normalizeSkillsArray(body.required_skills, 'required_skills');
  const nice_to_have = normalizeSkillsArray(body.nice_to_have, 'nice_to_have');

  const rawMinExp = body.min_experience_years;
  if (rawMinExp === undefined || rawMinExp === null || rawMinExp === '') {
    throw createValidationError('min_experience_years is required and must be a non-negative number.');
  }
  const min_experience_years = Number(rawMinExp);
  if (!Number.isFinite(min_experience_years) || min_experience_years < 0 || min_experience_years > 50) {
    throw createValidationError('min_experience_years must be a number between 0 and 50.');
  }

  return {
    title,
    required_skills,
    nice_to_have,
    min_experience_years,
  };
}

function validateCandidateQuery(query) {
  const filters = {
    status: null,
    minScore: null,
    sort: 'score',
  };

  if (query.status !== undefined && query.status !== '') {
    const status = String(query.status).trim().toLowerCase();
    if (!VALID_STATUSES.includes(status)) {
      throw createValidationError(`Invalid status filter. Allowed values: ${VALID_STATUSES.join(', ')}.`);
    }
    filters.status = status;
  }

  if (query.minScore !== undefined && query.minScore !== '') {
    const minScore = Number(query.minScore);
    if (!Number.isFinite(minScore) || minScore < 0 || minScore > 100) {
      throw createValidationError('minScore must be a valid number between 0 and 100.');
    }
    filters.minScore = minScore;
  }

  if (query.sort !== undefined && query.sort !== '') {
    const sort = String(query.sort).trim().toLowerCase();
    if (!VALID_SORT_OPTIONS.includes(sort)) {
      throw createValidationError(`Invalid sort parameter. Allowed values: ${VALID_SORT_OPTIONS.join(', ')}.`);
    }
    filters.sort = sort;
  }

  return filters;
}

function validateUpdateCandidateBody(body) {
  if (!body || typeof body !== 'object') {
    throw createValidationError('Request body must be a JSON object.');
  }

  const update = {};

  if (body.status !== undefined) {
    if (typeof body.status !== 'string') {
      throw createValidationError('status must be a string.');
    }
    const status = body.status.trim().toLowerCase();
    if (!VALID_STATUSES.includes(status)) {
      throw createValidationError(`Invalid status. Allowed values: ${VALID_STATUSES.join(', ')}.`);
    }
    update.status = status;
  }

  if (body.recruiter_note !== undefined) {
    if (body.recruiter_note !== null && typeof body.recruiter_note !== 'string') {
      throw createValidationError('recruiter_note must be a string.');
    }
    const note = body.recruiter_note === null ? '' : body.recruiter_note.trim();
    if (note.length > 2000) {
      throw createValidationError('recruiter_note must be 2000 characters or fewer.');
    }
    update.recruiter_note = note;
  }

  if (Object.keys(update).length === 0) {
    throw createValidationError('At least one of status or recruiter_note must be provided.');
  }

  return update;
}

module.exports = {
  VALID_STATUSES,
  createValidationError,
  validateCreateJobBody,
  validateCandidateQuery,
  validateUpdateCandidateBody,
};
