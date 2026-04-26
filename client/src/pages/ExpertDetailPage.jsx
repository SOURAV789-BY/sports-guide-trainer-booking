import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/auth';
import { CircleUserRound, Star, Trophy } from 'lucide-react';

const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function ExpertDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [expert, setExpert] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState('');
  const mapHref = expert?.latitude != null && expert?.longitude != null
    ? `https://www.google.com/maps?q=${expert.latitude},${expert.longitude}`
    : expert?.location
      ? `https://www.google.com/maps?q=${encodeURIComponent(expert.location)}`
      : '';

  useEffect(() => {
    async function loadExpert() {
      try {
        const response = await fetch(`${apiBaseUrl}/api/experts/${id}`);
        if (!response.ok) throw new Error('Expert not found');
        const data = await response.json();
        setExpert(data);
        setIsLoading(false);
      } catch (error) {
        setMessage('Unable to load expert profile');
        setIsLoading(false);
      }
    }

    loadExpert();
  }, [id]);

  async function handleBookExpert() {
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
          trainerId: expert.id,
          sessionDate: new Date().toISOString(),
          notes: 'Expert session request',
          type: 'expert'
        })
      });

      if (!response.ok) throw new Error('Failed to book');
      
      setMessage('Booking request sent! Check your bookings page.');
      setTimeout(() => navigate('/bookings'), 2000);
    } catch (error) {
      setMessage(error.message || 'Failed to book expert');
    }
  }

  if (isLoading) return <section className="container py-5"><p>Loading expert profile...</p></section>;

  if (!expert) return <section className="container py-5"><p>Expert not found</p></section>;

  return (
    <section className="container py-5">
      <div className="row g-4">
        {/* Left Column - Photo & Quick Info */}
        <div className="col-lg-4">
          <div className="card border-0 shadow-sm sticky-top" style={{ top: '20px' }}>
            <div className="card-body p-4">
              {/* Photo placeholder */}
              <div className="bg-light rounded mb-4 p-5 text-center">
                {expert.photoUrl ? (
                  <img
                    src={expert.photoUrl}
                    alt="Expert"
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

              <h2 className="h4 mb-1">{expert.areaOfExpertise}</h2>
              <p className="text-secondary mb-3">{expert.sportType}</p>

              <div className="d-flex align-items-center gap-2 mb-4">
                <span className="h5 mb-0 d-inline-flex align-items-center gap-1"><Star size={18} /> {expert.rating || 'New'}</span>
                <span className={`badge bg-${expert.verification === 'Approved' ? 'success' : 'warning'}`}>
                  {expert.verification}
                </span>
              </div>

              <div className="mb-4 p-3 bg-light rounded">
                <p className="text-secondary small mb-1">Hourly Rate</p>
                <h3 className="h3 mb-0">Rs. {expert.hourlyPrice}/hr</h3>
              </div>

              <button
                className="btn btn-primary w-100 mb-2"
                onClick={handleBookExpert}
                disabled={expert.verification !== 'Approved'}
              >
                {user ? 'Book Consultation' : 'Sign in to Book'}
              </button>

              <button className="btn btn-outline-secondary w-100" onClick={() => navigate('/experts')}>
                Back to Experts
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
              <p className="text-secondary">{expert.bio || 'No bio available'}</p>
            </div>
          </div>

          {/* Sport Type Section */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body p-4">
              <h3 className="h5 mb-3">Expertise</h3>
              <div className="badge bg-info text-dark p-2" style={{ fontSize: '0.95rem' }}>
                {expert.sportType} - {expert.areaOfExpertise}
              </div>
            </div>
          </div>

          {/* Availability Section */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body p-4">
              <h3 className="h5 mb-3">Availability</h3>
              <p className="mb-0">{expert.availability || 'Available for scheduling'}</p>
            </div>
          </div>

          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body p-4">
              <h3 className="h5 mb-3">Location</h3>
              <p className="mb-2">{expert.location || 'Location not provided'}</p>
              {mapHref && (
                <a href={mapHref} target="_blank" rel="noreferrer" className="btn btn-outline-dark btn-sm">
                  Open on map
                </a>
              )}
            </div>
          </div>

          {/* Qualifications Section */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body p-4">
              <h3 className="h5 mb-3">Qualifications</h3>
              {expert.qualifications && expert.qualifications.length > 0 ? (
                <div className="d-flex flex-wrap gap-2">
                  {expert.qualifications.map((qual, idx) => (
                    <div key={idx} className="badge bg-success p-2" style={{ fontSize: '0.9rem' }}>
                      ✓ {qual}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-secondary">No qualifications listed</p>
              )}
            </div>
          </div>

          {/* Achievements Section */}
          <div className="card border-0 shadow-sm">
            <div className="card-body p-4">
              <h3 className="h5 mb-3">Achievements & Portfolio</h3>
              {expert.achievements && expert.achievements.length > 0 ? (
                <div className="d-flex flex-wrap gap-2">
                  {expert.achievements.map((ach, idx) => (
                    <div key={idx} className="badge bg-warning text-dark p-2" style={{ fontSize: '0.9rem' }}>
                      <span className="d-inline-flex align-items-center gap-1"><Trophy size={14} /> {ach}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-secondary">No achievements listed</p>
              )}
            </div>
          </div>

          {/* Pricing & Session Info */}
          <div className="card border-0 shadow-sm mt-4">
            <div className="card-body p-4">
              <h3 className="h5 mb-3">Consultation Details</h3>
              <div className="row g-3">
                <div className="col-sm-6">
                  <p className="text-secondary small">Price Per Hour</p>
                  <h4 className="h5">Rs. {expert.hourlyPrice}/hour</h4>
                </div>
                <div className="col-sm-6">
                  <p className="text-secondary small">Rating</p>
                  <h4 className="h5 d-inline-flex align-items-center gap-1"><Star size={18} /> {expert.rating || 'New'}</h4>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
