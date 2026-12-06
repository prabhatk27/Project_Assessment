import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="page-container">
      <div className="card state-box">
        <h1>404 — Page Not Found</h1>
        <p>The page you are looking for does not exist in HireLens.</p>
        <Link to="/" className="btn btn-primary">
          Back to Jobs Dashboard
        </Link>
      </div>
    </div>
  );
}
