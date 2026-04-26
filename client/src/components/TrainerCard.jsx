import { useNavigate } from 'react-router-dom';
import { Star } from 'lucide-react';

export default function TrainerCard({ trainer }) {
  const navigate = useNavigate();

  const mapHref = trainer.latitude != null && trainer.longitude != null
    ? `https://www.google.com/maps?q=${trainer.latitude},${trainer.longitude}`
    : trainer.location
      ? `https://www.google.com/maps?q=${encodeURIComponent(trainer.location)}`
      : '';

  const handleClick = () => {
    navigate(`/trainer/${trainer.id || trainer._id}`);
  };

  return (
    <article
      className="card border-0 shadow-sm h-100 trainer-card"
      style={{ cursor: 'pointer' }}
      onClick={handleClick}
    >
      <div className="card-body p-4">
        <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
          <div>
            <h3 className="h5 mb-1">{trainer.specialization}</h3>
            <p className="text-secondary mb-0">{trainer.experience} years experience</p>
          </div>
          <span className={`badge bg-${trainer.verification === 'Approved' ? 'success' : 'warning'}`}>
            <span className="d-inline-flex align-items-center gap-1"><Star size={14} /> {trainer.rating || 'New'}</span>
          </span>
        </div>

        <p className="small text-secondary mb-2">Availability: {trainer.availability}</p>
        <p className="small text-secondary mb-2">Category: {trainer.category || 'General'} | Class: {trainer.classLevel || 'All Levels'}</p>
        <p className="small text-secondary mb-2">Location: {trainer.location || 'Not provided'}</p>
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
        <p className="small text-secondary mb-0 fw-bold">Rs. {trainer.hourlyRate}/hr</p>
      </div>
    </article>
  );
}
