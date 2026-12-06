const fs = require('fs');
const config = require('../config/env');

function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(dateObj = new Date()) {
  return dateObj.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function renderShortlistRows(shortlistedCandidates) {
  return shortlistedCandidates
    .map((candidate, index) => {
      const matchedSkills = [
        ...(candidate.matched_required || []),
        ...(candidate.matched_nice_to_have || []),
      ];
      const skillsText = matchedSkills.length > 0 ? matchedSkills.join(', ') : 'None matched';
      const noteText = candidate.recruiter_note ? candidate.recruiter_note : '—';
      const contactParts = [candidate.email, candidate.phone].filter(Boolean);
      const contactLine = contactParts.length > 0 ? `<div class="sub">${escapeHtml(contactParts.join(' · '))}</div>` : '';

      return `
        <tr>
          <td class="num">${index + 1}</td>
          <td>
            <strong>${escapeHtml(candidate.name)}</strong>
            ${contactLine}
          </td>
          <td class="score">${escapeHtml(Number(candidate.score).toFixed(1))}%</td>
          <td>${escapeHtml(Number(candidate.years_experience).toFixed(1))} yrs</td>
          <td>${escapeHtml(skillsText)}</td>
          <td>${escapeHtml(noteText)}</td>
        </tr>
      `.trim();
    })
    .join('\n');
}

function generateShortlistReportHtml(job, allCandidates) {
  const template = fs.readFileSync(config.templatePath, 'utf8');

  const shortlisted = allCandidates
    .filter((c) => c.status === 'shortlisted')
    .sort((a, b) => Number(b.score) - Number(a.score));

  const requiredSkillsText =
    job.required_skills && job.required_skills.length > 0
      ? job.required_skills.join(', ')
      : 'None specified';

  const niceToHaveText =
    job.nice_to_have && job.nice_to_have.length > 0
      ? job.nice_to_have.join(', ')
      : 'None specified';

  const tableSection =
    shortlisted.length === 0
      ? `<div class="empty-state">No candidates shortlisted yet</div>`
      : `
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Candidate</th>
              <th>Match Score</th>
              <th>Experience</th>
              <th>Matched Skills</th>
              <th>Recruiter Note</th>
            </tr>
          </thead>
          <tbody>
            ${renderShortlistRows(shortlisted)}
          </tbody>
        </table>
      `;

  return template
    .replace(/\{\{JOB_TITLE\}\}/g, escapeHtml(job.title))
    .replace(/\{\{REPORT_DATE\}\}/g, escapeHtml(formatDate()))
    .replace(/\{\{TOTAL_APPLICANTS\}\}/g, escapeHtml(allCandidates.length))
    .replace(/\{\{SHORTLISTED_COUNT\}\}/g, escapeHtml(shortlisted.length))
    .replace(/\{\{REQUIRED_SKILLS\}\}/g, escapeHtml(requiredSkillsText))
    .replace(/\{\{NICE_TO_HAVE\}\}/g, escapeHtml(niceToHaveText))
    .replace(/\{\{MIN_EXPERIENCE\}\}/g, escapeHtml(job.min_experience_years))
    .replace(/\{\{SHORTLIST_CONTENT\}\}/g, tableSection);
}

module.exports = {
  escapeHtml,
  generateShortlistReportHtml,
};
