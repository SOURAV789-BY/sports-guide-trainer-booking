import { useEffect, useState } from 'react';
import TrainerCard from '../components/TrainerCard';

const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function TrainersPage() {
  const [trainers, setTrainers] = useState([]);
  const [filters, setFilters] = useState({ sport: '', category: '', classLevel: '', location: '' });
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    async function loadTrainers() {
      setStatus('loading');

      try {
        const params = new URLSearchParams();

        if (filters.sport) {
          params.set('sport', filters.sport);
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

        const response = await fetch(`${apiBaseUrl}/api/trainers?${params.toString()}`);
        const data = await response.json();
        setTrainers(data);
        setStatus('ready');
      } catch (error) {
        setStatus('error');
      }
    }

    loadTrainers();
  }, [filters.category, filters.classLevel, filters.location, filters.sport]);

  return (
    <section className="container py-5">
      <div className="directory-hero d-flex flex-column flex-lg-row justify-content-between align-items-lg-end gap-3">
        <div>
          <span className="eyebrow">Trainer directory</span>
          <h1 className="h2 mt-2">Find the right trainer for your sport</h1>
        </div>
        <div className="row g-2 w-100 w-lg-auto directory-filters">
          <div className="col-sm-3">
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
          <div className="col-sm-3">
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
          <div className="col-sm-3">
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
          <div className="col-sm-3">
            <input
              className="form-control"
              type="text"
              placeholder="Filter by location"
              value={filters.location}
              onChange={(event) =>
                setFilters((current) => ({ ...current, location: event.target.value }))
              }
            />
          </div>
        </div>
      </div>

      {status === 'loading' && <p className="status-copy">Loading trainers...</p>}
      {status === 'error' && <p className="status-copy">Unable to load trainers right now.</p>}

      {status === 'ready' && (
        <div className="row g-4">
          {trainers.length === 0 && <p className="status-copy">No trainers matched the current filters.</p>}
          {trainers.map((trainer) => (
            <div className="col-md-6 col-xl-4" key={trainer.id}>
              <TrainerCard trainer={trainer} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
