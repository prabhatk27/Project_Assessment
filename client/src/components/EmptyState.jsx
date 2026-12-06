export default function EmptyState({ title, description, action }) {
  return (
    <div className="state-box empty-box">
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}
