import { useState } from 'react';
import ErrorMessage from './ErrorMessage';

function parseCommaList(input) {
  return input
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function JobForm({ onCreateJob }) {
  const [title, setTitle] = useState('');
  const [requiredSkillsText, setRequiredSkillsText] = useState('');
  const [niceToHaveText, setNiceToHaveText] = useState('');
  const [minExperience, setMinExperience] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccessMessage('');

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Job title is required.');
      return;
    }

    const expNumber = Number(minExperience);
    if (minExperience === '' || !Number.isFinite(expNumber) || expNumber < 0) {
      setError('Minimum experience must be a non-negative number.');
      return;
    }

    const requiredSkills = parseCommaList(requiredSkillsText);
    const niceToHave = parseCommaList(niceToHaveText);

    setSubmitting(true);
    try {
      const created = await onCreateJob({
        title: trimmedTitle,
        required_skills: requiredSkills,
        nice_to_have: niceToHave,
        min_experience_years: expNumber,
      });
      setTitle('');
      setRequiredSkillsText('');
      setNiceToHaveText('');
      setMinExperience('1');
      setSuccessMessage(`Created job "${created.title}".`);
    } catch (err) {
      setError(err.message || 'Failed to create job.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card form-card" aria-labelledby="create-job-heading">
      <h2 id="create-job-heading" className="card-title">Create Job Posting</h2>
      <p className="card-subtitle">
        Define role requirements to deterministically rank uploaded resumes.
      </p>

      <ErrorMessage message={error} onDismiss={() => setError('')} />
      {successMessage && (
        <div className="success-banner" role="status">
          {successMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="job-form" noValidate>
        <div className="form-group">
          <label htmlFor="job-title">Job Title *</label>
          <input
            id="job-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Frontend Developer Intern"
            disabled={submitting}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="required-skills">Required Skills (comma-separated)</label>
          <input
            id="required-skills"
            type="text"
            value={requiredSkillsText}
            onChange={(e) => setRequiredSkillsText(e.target.value)}
            placeholder="e.g. React, JavaScript, HTML, CSS"
            disabled={submitting}
          />
        </div>

        <div className="form-group">
          <label htmlFor="nice-to-have">Nice-to-Have Skills (comma-separated)</label>
          <input
            id="nice-to-have"
            type="text"
            value={niceToHaveText}
            onChange={(e) => setNiceToHaveText(e.target.value)}
            placeholder="e.g. Node.js, Git"
            disabled={submitting}
          />
        </div>

        <div className="form-group">
          <label htmlFor="min-experience">Minimum Experience (years) *</label>
          <input
            id="min-experience"
            type="number"
            min="0"
            max="50"
            step="0.5"
            value={minExperience}
            onChange={(e) => setMinExperience(e.target.value)}
            disabled={submitting}
            required
          />
        </div>

        <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
          {submitting ? 'Creating Job...' : 'Create Job'}
        </button>
      </form>
    </section>
  );
}
