import { useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { getHealth } from './api/api';
import Navbar from './components/Navbar';
import JobDetailPage from './pages/JobDetailPage';
import JobsPage from './pages/JobsPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    let active = true;
    getHealth()
      .then((data) => {
        if (active) setHealth(data);
      })
      .catch(() => {
        if (active) setHealth({ status: 'unavailable', scorer: { status: 'unavailable' } });
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="app-shell">
      <Navbar health={health} />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<JobsPage />} />
          <Route path="/jobs/:id" element={<JobDetailPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </div>
  );
}
