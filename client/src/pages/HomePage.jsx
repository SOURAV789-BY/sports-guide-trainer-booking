import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import TrainerCard from '../components/TrainerCard';
import ExpertCard from '../components/ExpertCard';

const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const highlights = [
  'Find verified trainers and sport experts by discipline',
  'Book practical sessions or strategic consultations instantly',
  'Manage upcoming sessions from one athlete dashboard',
  'Build long-term growth plans with certified professionals'
];

export default function HomePage() {
  const [featuredTrainers, setFeaturedTrainers] = useState([]);
  const [featuredExperts, setFeaturedExperts] = useState([]);

  useEffect(() => {
    async function loadFeatured() {
      try {
        const [trainersResponse, expertsResponse] = await Promise.all([
          fetch(`${apiBaseUrl}/api/trainers`),
          fetch(`${apiBaseUrl}/api/experts`)
        ]);

        if (!trainersResponse.ok || !expertsResponse.ok) {
          return;
        }

        const trainers = await trainersResponse.json();
        const experts = await expertsResponse.json();

        setFeaturedTrainers((Array.isArray(trainers) ? trainers : []).slice(0, 3));
        setFeaturedExperts((Array.isArray(experts) ? experts : []).slice(0, 3));
      } catch {
        setFeaturedTrainers([]);
        setFeaturedExperts([]);
      }
    }

    loadFeatured();
  }, []);

  return (
    <div>
      <section className="hero-section">
        <div className="container py-5">
          <div className="row align-items-center g-4 py-lg-5">
            <div className="col-lg-7">
              <span className="eyebrow">Sports coaching platform</span>
              <h1 className="display-5 fw-bold mt-3 mb-3">
                Get your coaching and guidance lined up right here.
              </h1>
              <p className="lead text-secondary mb-4">
                Sportify helps players connect with trusted coaches and domain experts,
                compare specializations, and book sessions in minutes.
              </p>
              <div className="d-flex flex-wrap gap-3">
                <Link className="btn btn-primary btn-lg" to="/trainers">
                  Choose Trainers
                </Link>
                <Link className="btn btn-outline-dark btn-lg" to="/bookings">
                  Manage Sessions
                </Link>
              </div>
            </div>
            <div className="col-lg-5">
              <div className="hero-panel shadow-lg">
                <h2 className="h4 mb-3">Why players pick Sportify</h2>
                <div className="d-grid gap-3">
                  {highlights.map((item) => (
                    <div className="feature-row" key={item}>
                      <span className="feature-dot" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container py-5">
        <div className="row g-4">
          <div className="col-md-4">
            <div className="info-block h-100">
              <h2 className="h5">Certified Trainers</h2>
              <p className="mb-0 text-secondary">
                Practical coaching for fitness, technique, and performance progression.
              </p>
            </div>
          </div>
          <div className="col-md-4">
            <div className="info-block h-100">
              <h2 className="h5">Sport Experts</h2>
              <p className="mb-0 text-secondary">
                Tactical analysis, game intelligence, and advanced guidance modules.
              </p>
            </div>
          </div>
          <div className="col-md-4">
            <div className="info-block h-100">
              <h2 className="h5">Session Management</h2>
              <p className="mb-0 text-secondary">
                One place to book, review, and track your complete training journey.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="container py-5">
        <div className="d-flex justify-content-between align-items-end mb-3">
          <div>
            <span className="eyebrow">Featured</span>
            <h2 className="h3 mb-0">Featured Trainers</h2>
          </div>
          <Link className="btn btn-outline-dark btn-sm" to="/trainers">View all trainers</Link>
        </div>
        <div className="row g-4">
          {featuredTrainers.length === 0 && (
            <p className="text-secondary mb-0">No trainer listings available yet.</p>
          )}
          {featuredTrainers.map((trainer) => (
            <div className="col-md-6 col-xl-4" key={trainer.id}>
              <TrainerCard trainer={trainer} />
            </div>
          ))}
        </div>
      </section>

      <section className="container pb-5">
        <div className="d-flex justify-content-between align-items-end mb-3">
          <div>
            <span className="eyebrow">Featured</span>
            <h2 className="h3 mb-0">Featured Experts</h2>
          </div>
          <Link className="btn btn-outline-dark btn-sm" to="/experts">View all experts</Link>
        </div>
        <div className="row g-4">
          {featuredExperts.length === 0 && (
            <p className="text-secondary mb-0">No expert listings available yet.</p>
          )}
          {featuredExperts.map((expert) => (
            <div className="col-md-6 col-xl-4" key={expert.id}>
              <ExpertCard expert={expert} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
