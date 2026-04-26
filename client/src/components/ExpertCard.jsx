import { useNavigate } from 'react-router-dom';
import { Star } from 'lucide-react';

export default function ExpertCard({ expert }) {
  const navigate = useNavigate();

  const mapHref = expert.latitude != null && expert.longitude != null
    ? `https://www.google.com/maps?q=${expert.latitude},${expert.longitude}`
    : expert.location
      ? `https://www.google.com/maps?q=${encodeURIComponent(expert.location)}`
      : '';

  const handleClick = () => {
    navigate(`/expert/${expert.id || expert._id}`);
  };

  return (
    <article
      className="card border-0 shadow-sm h-100 expert-card"
      style={{ cursor: 'pointer' }}
      onClick={handleClick}
    >
      <div className="card-body p-4">
        <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
          <div>
            <h3 className="h5 mb-1">{expert.areaOfExpertise}</h3>
            <p className="text-secondary mb-0">{expert.sportType}</p>
          </div>
          <span className={`badge bg-${expert.verification === 'Approved' ? 'success' : 'warning'}`}>
            <span className="d-inline-flex align-items-center gap-1"><Star size={14} /> {expert.rating || 'New'}</span>
          </span>
        </div>

        <p className="small text-secondary mb-2">Availability: {expert.availability || 'To be announced'}</p>
        <p className="small text-secondary mb-2">Category: {expert.category || 'General'} | Class: {expert.classLevel || 'All Levels'}</p>
        <p className="small text-secondary mb-2">Location: {expert.location || 'Not provided'}</p>
        {mapHref && (
          <a
            className="small text-decoration-none"
            href={mapHref}
            target="_blank"
            rel="noreferrer"
            onClick={(event) => event.stopPropagation()}
          >
            Open on map
          </a>
        )}
        <p className="small text-secondary mb-0 fw-bold">Rs. {expert.hourlyPrice}/hr</p>
      </div>
    </article>
  );
}
