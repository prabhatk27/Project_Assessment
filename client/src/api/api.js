import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

export function extractErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.error) {
    return error.response.data.error;
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
}

export async function getHealth() {
  const res = await apiClient.get('/health');
  return res.data;
}

export async function getJobs() {
  const res = await apiClient.get('/api/jobs');
  return res.data.jobs || [];
}

export async function createJob(payload) {
  const res = await apiClient.post('/api/jobs', payload);
  return res.data;
}

export async function getJobById(jobId) {
  const res = await apiClient.get(`/api/jobs/${jobId}`);
  return res.data;
}

export async function uploadResumes(jobId, files) {
  const formData = new FormData();
  for (const file of files) {
    formData.append('resumes', file);
  }
  const res = await apiClient.post(`/api/jobs/${jobId}/candidates`, formData, {
    timeout: 60000,
  });
  return res.data;
}

export async function getCandidates(jobId, { status = '', minScore = '', sort = 'score' } = {}) {
  const params = {};
  if (status) params.status = status;
  if (minScore !== '' && minScore !== null && minScore !== undefined) {
    params.minScore = minScore;
  }
  if (sort) params.sort = sort;

  const res = await apiClient.get(`/api/jobs/${jobId}/candidates`, { params });
  return res.data.candidates || [];
}

export async function updateCandidate(candidateId, payload) {
  const res = await apiClient.patch(`/api/candidates/${candidateId}`, payload);
  return res.data;
}

export function getReportUrl(jobId) {
  return `${API_BASE_URL}/api/jobs/${jobId}/report`;
}
