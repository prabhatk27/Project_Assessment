export default function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="state-box loading-box" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}
