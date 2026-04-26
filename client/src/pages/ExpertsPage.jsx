import { useEffect, useState } from 'react';
import ExpertCard from '../components/ExpertCard';

const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function ExpertsPage() {
  const [experts, setExperts] = useState([]);
  const [filters, setFilters] = useState({ sport: '', expertise: '', category: '', classLevel: '', location: '' });
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    async function loadExperts() {
      setStatus('loading');

      try {
        const params = new URLSearchParams();

        if (filters.sport) {
          params.set('sport', filters.sport);
        }

        if (filters.expertise) {
          params.set('expertise', filters.expertise);
        }

        if (filters.category) {
          params.set('category', filters.category);
        }

        if (filters.classLevel) {
          params.set('classLevel', filters.classLevel);
        }

        if (filters.location) {
          params.set('location', filters.location);
        }

        const response = await fetch(`${apiBaseUrl}/api/experts?${params.toString()}`);
        const data = await response.json();
        setExperts(data);
        setStatus('ready');
      } catch (error) {
        setStatus('error');
      }
    }

    loadExperts();
  }, [filters.sport, filters.expertise, filters.category, filters.classLevel, filters.location]);

  return (
    <section className="container py-5">
      <div className="directory-hero d-flex flex-column flex-lg-row justify-content-between align-items-lg-end gap-3">
        <div>
          <span className="eyebrow">Expert directory</span>
          <h1 className="h2 mt-2">Get strategic guidance from sport experts</h1>
        </div>
        <div className="row g-2 w-100 w-lg-auto directory-filters">
          <div className="col-sm-6 col-lg-2">
            <input
              className="form-control"
              type="text"
              placeholder="Filter by sport"
              value={filters.sport}
              onChange={(event) =>
                setFilters((current) => ({ ...current, sport: event.target.value }))
              }
            />
          </div>
          <div className="col-sm-6 col-lg-2">
            <input
              className="form-control"
              type="text"
              placeholder="Filter by expertise"
              value={filters.expertise}
              onChange={(event) =>
                setFilters((current) => ({ ...current, expertise: event.target.value }))
              }
            />
          </div>
          <div className="col-sm-6 col-lg-3">
            <select
              className="form-select"
              value={filters.category}
              onChange={(event) =>
                setFilters((current) => ({ ...current, category: event.target.value }))
              }
            >
              <option value="">All categories</option>
              <option value="Cricket">Cricket</option>
              <option value="Badminton">Badminton</option>
              <option value="Football">Football</option>
              <option value="Basketball">Basketball</option>
              <option value="Tennis">Tennis</option>
              <option value="Swimming">Swimming</option>
              <option value="Athletics">Athletics</option>
              <option value="Volleyball">Volleyball</option>
            </select>
          </div>
          <div className="col-sm-6 col-lg-3">
            <select
              className="form-select"
              value={filters.classLevel}
              onChange={(event) =>
                setFilters((current) => ({ ...current, classLevel: event.target.value }))
              }
            >
              <option value="">All classes</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
              <option value="All Levels">All Levels</option>
            </select>
          </div>
          <div className="col-sm-12 col-lg-2">
            <input
              className="form-control"
              type="text"
              placeholder="Location"
              value={filters.location}
              onChange={(event) =>
                setFilters((current) => ({ ...current, location: event.target.value }))
              }
            />
          </div>
        </div>
      </div>

      {status === 'loading' && <p className="status-copy">Loading experts...</p>}
      {status === 'error' && <p className="status-copy">Unable to load experts right now.</p>}

      {status === 'ready' && (
        <div className="row g-4">
          {experts.length === 0 && <p className="status-copy">No experts matched the current filters.</p>}
          {experts.map((expert) => (
            <div className="col-md-6 col-xl-4" key={expert.id}>
              <ExpertCard expert={expert} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
