import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  extractErrorMessage,
  getCandidates,
  getJobById,
  getReportUrl,
  updateCandidate,
  uploadResumes,
} from '../api/api';
import CandidateFilters from '../components/CandidateFilters';
import CandidateTable from '../components/CandidateTable';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingState from '../components/LoadingState';

export default function JobDetailPage() {
  const { id: jobId } = useParams();
  const fileInputRef = useRef(null);

  const [job, setJob] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [loadingJob, setLoadingJob] = useState(true);
  const [loadingCandidates, setLoadingCandidates] = useState(true);
  const [error, setError] = useState('');

  // Upload state
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSummary, setUploadSummary] = useState(null);

  // Filter state
  const [statusFilter, setStatusFilter] = useState('');
  const [minScoreFilter, setMinScoreFilter] = useState('');
  const [sortOrder, setSortOrder] = useState('score');

  // Row update state
  const [updatingId, setUpdatingId] = useState(null);
  const [actionError, setActionError] = useState('');

  const loadJob = useCallback(async () => {
    setLoadingJob(true);
    setError('');
    try {
      const data = await getJobById(jobId);
      setJob(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load job details.'));
    } finally {
      setLoadingJob(false);
    }
  }, [jobId]);

  const loadCandidates = useCallback(async () => {
    setLoadingCandidates(true);
    setActionError('');
    try {
      const data = await getCandidates(jobId, {
        status: statusFilter,
        minScore: minScoreFilter,
        sort: sortOrder,
      });
      setCandidates(data);
    } catch (err) {
      setActionError(extractErrorMessage(err, 'Failed to load candidates.'));
    } finally {
      setLoadingCandidates(false);
    }
  }, [jobId, statusFilter, minScoreFilter, sortOrder]);

  useEffect(() => {
    loadJob();
  }, [loadJob]);

  useEffect(() => {
    loadCandidates();
  }, [loadCandidates]);

  function handleFileSelection(event) {
    const files = Array.from(event.target.files || []);
    setSelectedFiles(files);
    setUploadError('');
    setUploadSummary(null);
  }

  function handleClearFiles() {
    setSelectedFiles([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function handleUpload(event) {
    event.preventDefault();
    if (selectedFiles.length === 0) {
      setUploadError('Please select one or more .txt or .pdf resume files.');
      return;
    }

    setUploading(true);
    setUploadError('');
    setUploadSummary(null);

    try {
      const response = await uploadResumes(jobId, selectedFiles);
      setUploadSummary(response);
      handleClearFiles();
      await Promise.all([loadJob(), loadCandidates()]);
    } catch (err) {
      const serverResults = err?.response?.data?.results;
      if (Array.isArray(serverResults)) {
        setUploadSummary({
          uploaded_count: err.response.data.uploaded_count || 0,
          failed_count: err.response.data.failed_count || serverResults.length,
          results: serverResults,
        });
      }
      setUploadError(extractErrorMessage(err, 'Failed to upload resumes.'));
    } finally {
      setUploading(false);
    }
  }

  async function handleUpdateCandidate(candidateId, payload) {
    setUpdatingId(candidateId);
    setActionError('');
    try {
      await updateCandidate(candidateId, payload);
      await Promise.all([loadJob(), loadCandidates()]);
    } catch (err) {
      setActionError(extractErrorMessage(err, 'Failed to update candidate.'));
    } finally {
      setUpdatingId(null);
    }
  }

  function handleOpenReport() {
    window.open(getReportUrl(jobId), '_blank', 'noopener,noreferrer');
  }

  function handleResetFilters() {
    setStatusFilter('');
    setMinScoreFilter('');
    setSortOrder('score');
  }

  if (loadingJob) {
    return (
      <div className="page-container">
        <LoadingState message="Loading job details..." />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="page-container">
        <div className="breadcrumb">
          <Link to="/" className="back-link">← Back to Jobs</Link>
        </div>
        <ErrorMessage message={error || 'Job not found.'} />
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="breadcrumb">
        <Link to="/" className="back-link">← Back to Jobs</Link>
      </div>

      <section className="card job-hero" aria-labelledby="job-title-heading">
        <div className="job-hero-top">
          <div>
            <h1 id="job-title-heading">{job.title}</h1>
            <p className="page-subtitle">
              Minimum Experience: <strong>{job.min_experience_years} year{job.min_experience_years === 1 ? '' : 's'}</strong>
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleOpenReport}
          >
            Open Shortlist Report
          </button>
        </div>

        <div className="job-requirements-grid">
          <div>
            <span className="req-label">Required Skills</span>
            <div className="skill-group">
              {job.required_skills?.length > 0 ? (
                job.required_skills.map((skill) => (
                  <span key={skill} className="skill-chip skill-neutral">{skill}</span>
                ))
              ) : (
                <span className="muted">None specified</span>
              )}
            </div>
          </div>
          <div>
            <span className="req-label">Nice-to-Have</span>
            <div className="skill-group">
              {job.nice_to_have?.length > 0 ? (
                job.nice_to_have.map((skill) => (
                  <span key={skill} className="skill-chip skill-nice">{skill}</span>
                ))
              ) : (
                <span className="muted">None specified</span>
              )}
            </div>
          </div>
        </div>

        <div className="metrics-strip">
          <div className="metric-item">
            <span className="metric-value">{job.applicant_count ?? 0}</span>
            <span className="metric-label">Total Applicants</span>
          </div>
          <div className="metric-item">
            <span className="metric-value metric-shortlisted">{job.shortlisted_count ?? 0}</span>
            <span className="metric-label">Shortlisted</span>
          </div>
          <div className="metric-item">
            <span className="metric-value">{job.new_count ?? 0}</span>
            <span className="metric-label">Pending Review</span>
          </div>
          <div className="metric-item">
            <span className="metric-value">{job.average_score ?? 0}%</span>
            <span className="metric-label">Average Score</span>
          </div>
        </div>
      </section>

      <section className="card upload-card" aria-labelledby="upload-resumes-heading">
        <h2 id="upload-resumes-heading" className="card-title">Upload Resumes</h2>
        <p className="card-subtitle">
          Supported formats: <strong>.txt</strong> and <strong>.pdf</strong> · Maximum size: <strong>2 MB per file</strong>.
        </p>

        <ErrorMessage message={uploadError} onDismiss={() => setUploadError('')} />

        <form onSubmit={handleUpload} className="upload-form">
          <div className="upload-controls">
            <label htmlFor="resume-file-input" className="sr-only">
              Select resume files
            </label>
            <input
              ref={fileInputRef}
              id="resume-file-input"
              type="file"
              multiple
              accept=".txt,.pdf"
              onChange={handleFileSelection}
              disabled={uploading}
              className="file-input"
            />
            <div className="upload-buttons">
              {selectedFiles.length > 0 && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={handleClearFiles}
                  disabled={uploading}
                >
                  Clear
                </button>
              )}
              <button
                type="submit"
                className="btn btn-primary"
                disabled={uploading || selectedFiles.length === 0}
              >
                {uploading
                  ? `Scoring ${selectedFiles.length} Resume${selectedFiles.length === 1 ? '' : 's'}...`
                  : `Upload & Score (${selectedFiles.length})`}
              </button>
            </div>
          </div>

          {selectedFiles.length > 0 && (
            <ul className="selected-files-list">
              {selectedFiles.map((file, idx) => (
                <li key={`${file.name}-${idx}`}>
                  <span>{file.name}</span>
                  <span className="muted">{(file.size / 1024).toFixed(1)} KB</span>
                </li>
              ))}
            </ul>
          )}
        </form>

        {uploadSummary && (
          <div className="upload-results" aria-live="polite">
            <div className="upload-results-header">
              <strong>Upload Summary:</strong> {uploadSummary.uploaded_count} succeeded,{' '}
              {uploadSummary.failed_count} failed
            </div>
            <ul className="upload-result-items">
              {uploadSummary.results?.map((item, idx) => (
                <li
                  key={`${item.filename}-${idx}`}
                  className={item.status === 'success' ? 'result-ok' : 'result-fail'}
                >
                  <span className="result-file">{item.filename}</span>
                  {item.status === 'success' ? (
                    <span>
                      Scored <strong>{Number(item.candidate?.score || 0).toFixed(1)}%</strong> ({item.candidate?.name})
                    </span>
                  ) : (
                    <span>{item.error}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="card candidates-section" aria-labelledby="candidates-heading">
        <div className="section-header">
          <h2 id="candidates-heading" className="card-title">
            Ranked Candidates ({candidates.length})
          </h2>
        </div>

        <CandidateFilters
          statusFilter={statusFilter}
          minScoreFilter={minScoreFilter}
          sortOrder={sortOrder}
          onStatusChange={setStatusFilter}
          onMinScoreChange={setMinScoreFilter}
          onSortChange={setSortOrder}
          onReset={handleResetFilters}
        />

        <ErrorMessage message={actionError} onDismiss={() => setActionError('')} />

        {loadingCandidates ? (
          <LoadingState message="Loading candidates..." />
        ) : candidates.length === 0 ? (
          <EmptyState
            title={
              job.applicant_count === 0
                ? 'No candidates uploaded yet'
                : 'No candidates match the current filters'
            }
            description={
              job.applicant_count === 0
                ? 'Upload one or more .txt or .pdf resumes above to score and rank applicants.'
                : 'Try adjusting the status or minimum score filter to see more candidates.'
            }
            action={
              job.applicant_count > 0 ? (
                <button type="button" className="btn btn-secondary" onClick={handleResetFilters}>
                  Reset Filters
                </button>
              ) : null
            }
          />
        ) : (
          <CandidateTable
            candidates={candidates}
            updatingId={updatingId}
            onUpdateCandidate={handleUpdateCandidate}
          />
        )}
      </section>
    </div>
  );
}
