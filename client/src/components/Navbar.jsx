import { Link, useLocation } from 'react-router-dom';

export default function Navbar({ health }) {
  const location = useLocation();
  const scorerStatus = health?.scorer?.status;

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand-link" aria-label="HireLens Jobs Dashboard">
          <span className="brand-mark" aria-hidden="true">HL</span>
          <span className="brand-text">
            <strong>HireLens</strong>
            <span>Recruiter Portal</span>
          </span>
        </Link>

        <nav className="navbar-nav" aria-label="Main navigation">
          <Link
            to="/"
            className={`nav-link ${location.pathname === '/' ? 'nav-link-active' : ''}`}
          >
            Jobs
          </Link>

          {health && (
            <span
              className={`service-pill ${
                scorerStatus === 'ok' ? 'service-pill-ok' : 'service-pill-warn'
              }`}
              title={`API: ok | Scorer: ${scorerStatus || 'unknown'}`}
            >
              <span className="service-dot" aria-hidden="true" />
              {scorerStatus === 'ok' ? 'Scorer Online' : 'Scorer Offline'}
            </span>
          )}
        </nav>
      </div>
    </header>
  );
}
