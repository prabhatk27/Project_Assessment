export default function StatusBadge({ status }) {
  const normalized = (status || 'new').toLowerCase();
  const labels = {
    new: 'New',
    shortlisted: 'Shortlisted',
    rejected: 'Rejected',
  };

  return (
    <span className={`status-badge status-${normalized}`}>
      {labels[normalized] || status}
    </span>
  );
}
