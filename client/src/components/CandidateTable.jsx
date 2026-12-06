import { useEffect, useState } from 'react';
import StatusBadge from './StatusBadge';

function getScoreTierClass(score) {
  if (score >= 75) return 'score-high';
  if (score >= 50) return 'score-mid';
  return 'score-low';
}

function CandidateRow({ candidate, updatingId, onUpdateCandidate }) {
  const [note, setNote] = useState(candidate.recruiter_note || '');
  const isBusy = updatingId === candidate.id;
  const noteDirty = note !== (candidate.recruiter_note || '');

  useEffect(() => {
    setNote(candidate.recruiter_note || '');
  }, [candidate.id, candidate.recruiter_note]);

  function handleDecision(newStatus) {
    onUpdateCandidate(candidate.id, {
      status: newStatus,
      recruiter_note: note,
    });
  }

  function handleSaveNote() {
    onUpdateCandidate(candidate.id, {
      recruiter_note: note,
    });
  }

  return (
    <tr>
      <td>
        <div className="candidate-name-row">
          <strong>{candidate.name}</strong>
          {candidate.is_duplicate && (
            <span
              className="dup-badge"
              title="Another applicant in this job shares this email or phone number"
            >
              Duplicate
            </span>
          )}
        </div>
        <div className="candidate-contact">
          {candidate.email && <span>{candidate.email}</span>}
          {candidate.phone && <span>{candidate.phone}</span>}
          {!candidate.email && !candidate.phone && (
            <span className="muted">No contact info extracted</span>
          )}
        </div>
        <div className="candidate-file muted">File: {candidate.original_filename}</div>
      </td>

      <td>
        <div className={`score-pill ${getScoreTierClass(candidate.score)}`}>
          {Number(candidate.score).toFixed(1)}%
        </div>
      </td>

      <td>
        <span className="exp-text">{Number(candidate.years_experience).toFixed(1)} yrs</span>
      </td>

      <td>
        <div className="skills-cell">
          {candidate.matched_required?.length > 0 && (
            <div className="skill-group">
              {candidate.matched_required.map((skill) => (
                <span key={`req-${skill}`} className="skill-chip skill-matched">
                  {skill}
                </span>
              ))}
            </div>
          )}
          {candidate.matched_nice_to_have?.length > 0 && (
            <div className="skill-group">
              {candidate.matched_nice_to_have.map((skill) => (
                <span key={`nice-${skill}`} className="skill-chip skill-nice">
                  +{skill}
                </span>
              ))}
            </div>
          )}
          {candidate.matched_required?.length === 0 &&
            candidate.matched_nice_to_have?.length === 0 && (
              <span className="muted">None matched</span>
            )}
        </div>
      </td>

      <td>
        <div className="skills-cell">
          {candidate.missing_required?.length > 0 ? (
            <div className="skill-group">
              {candidate.missing_required.map((skill) => (
                <span key={`miss-${skill}`} className="skill-chip skill-missing">
                  {skill}
                </span>
              ))}
            </div>
          ) : (
            <span className="muted">None</span>
          )}
        </div>
      </td>

      <td>
        <StatusBadge status={candidate.status} />
      </td>

      <td className="note-actions-cell">
        <div className="note-box">
          <label htmlFor={`note-${candidate.id}`} className="sr-only">
            Recruiter note for {candidate.name}
          </label>
          <textarea
            id={`note-${candidate.id}`}
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add recruiter note..."
            disabled={isBusy}
          />
          {noteDirty && (
            <button
              type="button"
              className="btn btn-xs btn-secondary"
              onClick={handleSaveNote}
              disabled={isBusy}
            >
              {isBusy ? 'Saving...' : 'Save Note'}
            </button>
          )}
        </div>

        <div className="row-actions">
          <button
            type="button"
            className={`btn btn-xs ${
              candidate.status === 'shortlisted' ? 'btn-success-active' : 'btn-success'
            }`}
            onClick={() => handleDecision('shortlisted')}
            disabled={isBusy || (candidate.status === 'shortlisted' && !noteDirty)}
          >
            {candidate.status === 'shortlisted' ? 'Shortlisted' : 'Shortlist'}
          </button>
          <button
            type="button"
            className={`btn btn-xs ${
              candidate.status === 'rejected' ? 'btn-danger-active' : 'btn-danger'
            }`}
            onClick={() => handleDecision('rejected')}
            disabled={isBusy || (candidate.status === 'rejected' && !noteDirty)}
          >
            {candidate.status === 'rejected' ? 'Rejected' : 'Reject'}
          </button>
        </div>
      </td>
    </tr>
  );
}

export default function CandidateTable({ candidates, updatingId, onUpdateCandidate }) {
  return (
    <div className="table-wrapper">
      <table className="candidate-table">
        <thead>
          <tr>
            <th>Candidate</th>
            <th>Score</th>
            <th>Experience</th>
            <th>Matched Skills</th>
            <th>Missing Required</th>
            <th>Status</th>
            <th>Recruiter Note &amp; Actions</th>
          </tr>
        </thead>
        <tbody>
          {candidates.map((candidate) => (
            <CandidateRow
              key={candidate.id}
              candidate={candidate}
              updatingId={updatingId}
              onUpdateCandidate={onUpdateCandidate}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
