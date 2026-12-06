import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { createJob, extractErrorMessage, getJobs } from '../api/api';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import JobForm from '../components/JobForm';
import LoadingState from '../components/LoadingState';

export default function JobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getJobs();
      setJobs(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load jobs.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  async function handleCreateJob(payload) {
    try {
      const created = await createJob(payload);
      await loadJobs();
      return created;
    } catch (err) {
      throw new Error(extractErrorMessage(err, 'Failed to create job.'));
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Jobs Dashboard</h1>
          <p className="page-subtitle">
            Manage open roles, upload resumes, and build deterministic candidate shortlists.
          </p>
        </div>
      </div>

      <div className="jobs-layout">
        <div className="jobs-sidebar">
          <JobForm onCreateJob={handleCreateJob} />
        </div>

        <section className="jobs-main" aria-labelledby="open-jobs-heading">
          <div className="section-header">
            <h2 id="open-jobs-heading">Open Roles ({jobs.length})</h2>
          </div>

          <ErrorMessage message={error} onDismiss={() => setError('')} />

          {loading ? (
            <LoadingState message="Loading job postings..." />
          ) : jobs.length === 0 ? (
            <EmptyState
              title="No jobs posted yet"
              description="Create your first job posting using the form to start uploading and scoring resumes."
            />
          ) : (
            <div className="jobs-grid">
              {jobs.map((job) => (
                <Link key={job.id} to={`/jobs/${job.id}`} className="card job-card">
                  <div className="job-card-top">
                    <h3>{job.title}</h3>
                    <span className="exp-badge">
                      Min {job.min_experience_years} yr{job.min_experience_years === 1 ? '' : 's'}
                    </span>
                  </div>

                  <div className="job-skills-preview">
                    {job.required_skills?.length > 0 ? (
                      job.required_skills.map((skill) => (
                        <span key={skill} className="skill-chip skill-neutral">
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="muted">No required skills specified</span>
                    )}
                  </div>

                  {job.nice_to_have?.length > 0 && (
                    <div className="job-nice-preview">
                      <span className="muted">Nice-to-have: </span>
                      {job.nice_to_have.join(', ')}
                    </div>
                  )}

                  <div className="job-card-footer">
                    <div className="job-stats">
                      <span>
                        <strong>{job.applicant_count ?? 0}</strong> applicants
                      </span>
                      <span>
                        <strong>{job.shortlisted_count ?? 0}</strong> shortlisted
                      </span>
                      <span>
                        <strong>{job.average_score ?? 0}%</strong> avg score
                      </span>
                    </div>
                    <span className="card-cta">Review →</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
