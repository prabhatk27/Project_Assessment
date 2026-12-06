export default function CandidateFilters({
  statusFilter,
  minScoreFilter,
  sortOrder,
  onStatusChange,
  onMinScoreChange,
  onSortChange,
  onReset,
}) {
  const hasFilters = statusFilter !== '' || minScoreFilter !== '' || sortOrder !== 'score';

  return (
    <div className="filters-bar" role="region" aria-label="Candidate filters">
      <div className="filter-field">
        <label htmlFor="filter-status">Status</label>
        <select
          id="filter-status"
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="new">New</option>
          <option value="shortlisted">Shortlisted</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="filter-field">
        <label htmlFor="filter-min-score">Min Score</label>
        <input
          id="filter-min-score"
          type="number"
          min="0"
          max="100"
          step="1"
          placeholder="e.g. 50"
          value={minScoreFilter}
          onChange={(e) => onMinScoreChange(e.target.value)}
        />
      </div>

      <div className="filter-field">
        <label htmlFor="filter-sort">Sort By</label>
        <select
          id="filter-sort"
          value={sortOrder}
          onChange={(e) => onSortChange(e.target.value)}
        >
          <option value="score">Score (High to Low)</option>
          <option value="score_asc">Score (Low to High)</option>
          <option value="newest">Newest Uploaded</option>
        </select>
      </div>

      {hasFilters && (
        <div className="filter-actions">
          <button type="button" className="btn btn-ghost" onClick={onReset}>
            Clear Filters
          </button>
        </div>
      )}
    </div>
  );
}
