import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/auth';
import { CircleUserRound, Star } from 'lucide-react';

const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function TrainerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [trainer, setTrainer] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState('');
  const mapHref = trainer?.latitude != null && trainer?.longitude != null
    ? `https://www.google.com/maps?q=${trainer.latitude},${trainer.longitude}`
    : trainer?.location
      ? `https://www.google.com/maps?q=${encodeURIComponent(trainer.location)}`
      : '';

  useEffect(() => {
    async function loadTrainer() {
      try {
        const response = await fetch(`${apiBaseUrl}/api/trainers/${id}`);
        if (!response.ok) throw new Error('Trainer not found');
        const data = await response.json();
        setTrainer(data);
        setIsLoading(false);
      } catch (error) {
        setMessage('Unable to load trainer profile');
        setIsLoading(false);
      }
    }

    loadTrainer();
  }, [id]);

  async function handleBookTrainer() {
    if (!user) {
      navigate('/login');
      return;
    }

    try {
      const response = await fetch(`${apiBaseUrl}/api/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          trainerId: trainer.id,
          sessionDate: new Date().toISOString(),
          notes: 'Booking request'
        })
      });

      if (!response.ok) throw new Error('Failed to book');
      
      setMessage('Booking request sent! Check your bookings page.');
      setTimeout(() => navigate('/bookings'), 2000);
    } catch (error) {
      setMessage(error.message || 'Failed to book trainer');
    }
  }

  if (isLoading) return <section className="container py-5"><p>Loading trainer profile...</p></section>;

  if (!trainer) return <section className="container py-5"><p>Trainer not found</p></section>;

  return (
    <section className="container py-5">
      <div className="row g-4">
        {/* Left Column - Photo & Quick Info */}
        <div className="col-lg-4">
          <div className="card border-0 shadow-sm sticky-top" style={{ top: '20px' }}>
            <div className="card-body p-4">
              {/* Photo placeholder */}
              <div className="bg-light rounded mb-4 p-5 text-center">
                {trainer.photoUrl ? (
                  <img
                    src={trainer.photoUrl}
                    alt="Trainer"
                    className="rounded"
                    style={{ width: '120px', height: '120px', objectFit: 'cover' }}
                  />
                ) : (
                  <>
                    <CircleUserRound size={52} className="text-secondary" />
                    <p className="text-secondary mt-2">No photo uploaded</p>
                  </>
                )}
              </div>

              <h2 className="h4 mb-1">{trainer.specialization}</h2>
              <p className="text-secondary mb-3">{trainer.experience} years experience</p>

              <div className="d-flex align-items-center gap-2 mb-4">
                <span className="h5 mb-0 d-inline-flex align-items-center gap-1"><Star size={18} /> {trainer.rating || 'New'}</span>
                <span className={`badge bg-${trainer.verification === 'Approved' ? 'success' : 'warning'}`}>
                  {trainer.verification}
                </span>
              </div>

              <div className="mb-4 p-3 bg-light rounded">
                <p className="text-secondary small mb-1">Hourly Rate</p>
                <h3 className="h3 mb-0">Rs. {trainer.hourlyRate}/hr</h3>
              </div>

              <button
                className="btn btn-primary w-100 mb-2"
                onClick={handleBookTrainer}
                disabled={trainer.verification !== 'Approved'}
              >
                {user ? 'Book Session' : 'Sign in to Book'}
              </button>

              <button className="btn btn-outline-secondary w-100" onClick={() => navigate('/trainers')}>
                Back to Trainers
              </button>

              {message && (
                <div className={`mt-3 p-2 rounded small ${
                  message.includes('successfully') || message.includes('sent')
                    ? 'bg-success bg-opacity-10 text-success'
                    : 'bg-danger bg-opacity-10 text-danger'
                }`}>
                  {message}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Details */}
        <div className="col-lg-8">
          {/* Bio Section */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body p-4">
              <h3 className="h5 mb-3">About</h3>
              <p className="text-secondary">{trainer.bio || 'No bio available'}</p>
            </div>
          </div>

          {/* Specialization Section */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body p-4">
              <h3 className="h5 mb-3">Specialization</h3>
              <div className="badge bg-info text-dark p-2" style={{ fontSize: '0.95rem' }}>
                {trainer.specialization}
              </div>
            </div>
          </div>

          {/* Availability Section */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body p-4">
              <h3 className="h5 mb-3">Availability</h3>
              <p className="mb-0">{trainer.availability || 'Available for scheduling'}</p>
            </div>
          </div>

          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body p-4">
              <h3 className="h5 mb-3">Location</h3>
              <p className="mb-2">{trainer.location || 'Location not provided'}</p>
              {mapHref && (
                <a href={mapHref} target="_blank" rel="noreferrer" className="btn btn-outline-dark btn-sm">
                  Open on map
                </a>
              )}
            </div>
          </div>

          {/* Certifications Section */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body p-4">
              <h3 className="h5 mb-3">Certifications & Portfolio</h3>
              {trainer.certifications && trainer.certifications.length > 0 ? (
                <div className="d-flex flex-wrap gap-2">
                  {trainer.certifications.map((cert, idx) => (
                    <div key={idx} className="badge bg-success p-2" style={{ fontSize: '0.9rem' }}>
                      ✓ {cert}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-secondary">No certifications listed</p>
              )}
            </div>
          </div>

          {/* Pricing & Session Info */}
          <div className="card border-0 shadow-sm">
            <div className="card-body p-4">
              <h3 className="h5 mb-3">Session Details</h3>
              <div className="row g-3">
                <div className="col-sm-6">
                  <p className="text-secondary small">Price Per Session</p>
                  <h4 className="h5">Rs. {trainer.hourlyRate}/hour</h4>
                </div>
                <div className="col-sm-6">
                  <p className="text-secondary small">Experience</p>
                  <h4 className="h5">{trainer.experience} Years</h4>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
