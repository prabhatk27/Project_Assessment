const fs = require('fs');
const path = require('path');
const axios = require('axios');
const config = require('../config/env');

function createScorerClient() {
  return axios.create({
    baseURL: config.scorerUrl,
    timeout: config.scorerTimeoutMs,
  });
}

function createServiceError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function isScorerConnectivityError(error) {
  if (!error) return false;
  if (error.code === 'ECONNREFUSED' || error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT' || error.code === 'ENOTFOUND') {
    return true;
  }
  if (!error.response && error.request) {
    return true;
  }
  if (error.response && error.response.status >= 500) {
    return true;
  }
  return false;
}

async function checkScorerHealth() {
  const client = createScorerClient();
  try {
    const res = await client.get('/health', { timeout: 3000 });
    return { status: res.data?.status === 'ok' ? 'ok' : 'degraded', url: config.scorerUrl };
  } catch (_err) {
    return { status: 'unavailable', url: config.scorerUrl };
  }
}

async function extractPdfText(filePath, originalName) {
  const client = createScorerClient();
  const buffer = fs.readFileSync(filePath);
  const formData = new FormData();
  const blob = new Blob([buffer], { type: 'application/pdf' });
  formData.append('file', blob, path.basename(originalName || 'resume.pdf'));

  try {
    const response = await client.post('/extract-pdf', formData);
    return response.data.text;
  } catch (error) {
    if (isScorerConnectivityError(error)) {
      throw createServiceError('Resume scoring service is unavailable or timed out.', 503);
    }
    const detail = error.response?.data?.detail || 'Failed to extract text from PDF.';
    throw createServiceError(detail, 400);
  }
}

async function scoreResume(job, resumeText) {
  const client = createScorerClient();
  try {
    const response = await client.post('/score', {
      job: {
        required_skills: job.required_skills || [],
        nice_to_have: job.nice_to_have || [],
        min_experience_years: Number(job.min_experience_years || 0),
      },
      resume_text: resumeText,
    });
    return response.data;
  } catch (error) {
    if (isScorerConnectivityError(error)) {
      throw createServiceError('Resume scoring service is unavailable or timed out.', 503);
    }
    const detail = error.response?.data?.detail;
    const msg = typeof detail === 'string' ? detail : 'Resume scoring service rejected the input.';
    throw createServiceError(msg, error.response?.status === 422 ? 400 : 502);
  }
}

module.exports = {
  checkScorerHealth,
  extractPdfText,
  scoreResume,
};
