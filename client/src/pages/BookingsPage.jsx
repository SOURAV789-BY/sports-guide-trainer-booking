import { useEffect, useMemo, useState, useCallback } from 'react';
import { useAuth } from '../context/auth';
import { useNotifications } from '../context/notification';

const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function isAvailableOnDate(availabilityText, isoDate) {
  if (!isoDate) return true;
  if (!availabilityText) return true;

  const text = availabilityText.toLowerCase();
  const date = new Date(`${isoDate}T00:00:00`);
  const shortDay = date.toLocaleDateString('en-US', { weekday: 'short' }).toLowerCase();
  const longDay = date.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
  const day = date.getDay();

  if (text.includes('daily') || text.includes('everyday') || text.includes('all days')) {
    return true;
  }

  if (text.includes('weekdays') && day >= 1 && day <= 5) {
    return true;
  }

  if (text.includes('weekends') && (day === 0 || day === 6)) {
    return true;
  }

  return text.includes(shortDay) || text.includes(longDay);
}

function getUpcomingSessions(bookings) {
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);

  return bookings.filter(
    (b) => b.status === 'Accepted' && (b.sessionDate === todayStr || b.sessionDate === tomorrowStr)
  );
}

export default function BookingsPage() {
  const [form, setForm] = useState({
    trainerId: '',
    type: 'trainer',
    sessionDate: '',
    notes: ''
  });
  const [trainers, setTrainers] = useState([]);
  const [experts, setExperts] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [selectedCoach, setSelectedCoach] = useState(null);
  const [search, setSearch] = useState({
    sessionDate: '',
    type: 'all',
    sport: ''
  });
  const [message, setMessage] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const { token } = useAuth();
  const { onBookingUpdate } = useNotifications();

  async function loadPageData() {
    try {
      const [trainerResponse, expertResponse, bookingResponse] = await Promise.all([
        fetch(`${apiBaseUrl}/api/trainers`),
        fetch(`${apiBaseUrl}/api/experts`),
        fetch(`${apiBaseUrl}/api/bookings`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        })
      ]);

      const trainerData = await trainerResponse.json();
      const expertData = await expertResponse.json();
      const bookingData = await bookingResponse.json();
      setTrainers(trainerData);
      setExperts(expertData);
      setBookings(bookingData);
    } catch (error) {
      setMessage('Unable to load booking data right now.');
    }
  }

  useEffect(() => {
    loadPageData();
  }, [token]);

  // Listen for real-time booking updates via socket
  const handleBookingUpdate = useCallback((data) => {
    if (!data || !data.booking) return;

    if (data.action === 'created') {
      setBookings((current) => {
        const exists = current.some((b) => b.id === (data.booking.id || data.booking._id));
        if (exists) return current;
        return [data.booking, ...current];
      });
    } else if (data.action === 'accepted' || data.action === 'rejected') {
      setBookings((current) =>
        current.map((b) =>
          b.id === (data.booking.id || data.booking._id) ? { ...b, ...data.booking } : b
        )
      );
      const statusText = data.action === 'accepted' ? 'accepted' : 'rejected';
      setToastMessage(`Your booking for ${data.booking.trainerName || 'a session'} has been ${statusText}!`);
      setTimeout(() => setToastMessage(''), 4000);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onBookingUpdate(handleBookingUpdate);
    return unsubscribe;
  }, [onBookingUpdate, handleBookingUpdate]);

  const availableCoaches = useMemo(() => {
    const coachList = [
      ...trainers.map((trainer) => ({
        id: trainer.id || trainer._id,
        type: 'trainer',
        title: trainer.specialization,
        sportKey: trainer.specialization || '',
        availability: trainer.availability || '',
        price: trainer.hourlyRate,
        rating: trainer.rating || 'New'
      })),
      ...experts.map((expert) => ({
        id: expert.id || expert._id,
        type: 'expert',
        title: expert.areaOfExpertise,
        sportKey: `${expert.sportType || ''} ${expert.areaOfExpertise || ''}`,
        availability: expert.availability || '',
        price: expert.hourlyPrice,
        rating: expert.rating || 'New'
      }))
    ];

    return coachList.filter((coach) => {
      const matchesType = search.type === 'all' || search.type === coach.type;
      const matchesSport = !search.sport || coach.sportKey.toLowerCase().includes(search.sport.toLowerCase());
      const matchesDate = isAvailableOnDate(coach.availability, search.sessionDate);
      return matchesType && matchesSport && matchesDate;
    });
  }, [trainers, experts, search.sessionDate, search.sport, search.type]);

  const upcomingSessions = useMemo(() => getUpcomingSessions(bookings), [bookings]);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');

    if (!selectedCoach || !form.trainerId) {
      setMessage('Please select an available coach first.');
      return;
    }

    if (!form.sessionDate) {
      setMessage('Please choose a session date.');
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
          trainerId: form.trainerId,
          sessionDate: form.sessionDate,
          notes: form.notes,
          type: form.type
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Booking failed');
      }

      setForm({ trainerId: '', type: 'trainer', sessionDate: '', notes: '' });
      setSelectedCoach(null);

      setMessage('Booking created successfully!');
      setBookings((current) => [data, ...current]);
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <section className="container py-5">
      {/* Toast notification for real-time status updates */}
      {toastMessage && (
        <div className="notification-toast">
          <div className="notification-toast-inner">
            {toastMessage}
          </div>
        </div>
      )}

      {/* Upcoming session reminders */}
      {upcomingSessions.length > 0 && (
        <div className="reminder-card mb-4">
          <div className="d-flex align-items-center gap-2 mb-2">
            <span style={{ fontSize: '1.3rem' }}>⏰</span>
            <h5 className="mb-0">Upcoming Sessions</h5>
          </div>
          {upcomingSessions.map((session) => {
            const isToday = session.sessionDate === new Date().toISOString().slice(0, 10);
            return (
              <div key={session.id} className="reminder-item">
                <span className={`badge ${isToday ? 'text-bg-danger' : 'text-bg-warning'} me-2`}>
                  {isToday ? 'Today' : 'Tomorrow'}
                </span>
                <span>{session.trainerName}</span>
                <span className="text-secondary ms-2 small">— {session.sessionDate}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body p-4">
              <span className="eyebrow">Availability search</span>
              <h1 className="h3 mt-2 mb-4">Find coaches by date and filter</h1>

              <div className="d-grid gap-3">
                <input
                  className="form-control"
                  type="date"
                  value={search.sessionDate}
                  onChange={(event) =>
                    setSearch((current) => ({ ...current, sessionDate: event.target.value }))
                  }
                />
                <select
                  className="form-select"
                  value={search.type}
                  onChange={(event) =>
                    setSearch((current) => ({ ...current, type: event.target.value }))
                  }
                >
                  <option value="all">All coaches</option>
                  <option value="trainer">Trainers</option>
                  <option value="expert">Experts</option>
                </select>
                <input
                  className="form-control"
                  type="text"
                  placeholder="Filter by sport or expertise"
                  value={search.sport}
                  onChange={(event) =>
                    setSearch((current) => ({ ...current, sport: event.target.value }))
                  }
                />

                <div className="d-grid gap-3 mt-2">
                  {availableCoaches.length === 0 && (
                    <p className="mb-0 text-secondary">No coaches matched this date/filter.</p>
                  )}

                  {availableCoaches.map((coach) => (
                    <div className="booking-row" key={`${coach.type}-${coach.id}`}>
                      <div>
                        <h3 className="h6 mb-1">{coach.title}</h3>
                        <p className="mb-1 small text-secondary">{coach.type === 'trainer' ? 'Trainer' : 'Expert'} | Rating: {coach.rating}</p>
                        <p className="mb-0 small text-secondary">Availability: {coach.availability || 'Flexible'}</p>
                      </div>
                      <div className="text-end">
                        <p className="mb-2 fw-semibold">Rs. {coach.price || 'N/A'}/hr</p>
                        <button
                          className={`btn btn-sm ${selectedCoach?.id === coach.id && selectedCoach?.type === coach.type ? 'btn-primary' : 'btn-outline-dark'}`}
                          type="button"
                          onClick={() => {
                            setSelectedCoach(coach);
                            setForm((current) => ({
                              ...current,
                              trainerId: coach.id,
                              type: coach.type,
                              sessionDate: search.sessionDate || current.sessionDate
                            }));
                          }}
                        >
                          {selectedCoach?.id === coach.id && selectedCoach?.type === coach.type ? 'Selected' : 'Select'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-6 d-grid gap-4">
          <div className="card border-0 shadow-sm">
            <div className="card-body p-4">
              <span className="eyebrow">Booking form</span>
              <h2 className="h3 mt-2 mb-3">Confirm your session</h2>

              <form className="d-grid gap-3" onSubmit={handleSubmit}>
                <input
                  className="form-control"
                  value={selectedCoach ? `${selectedCoach.title} (${selectedCoach.type})` : ''}
                  placeholder="Select a coach from search results"
                  readOnly
                />
                <input
                  className="form-control"
                  type="date"
                  value={form.sessionDate}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, sessionDate: event.target.value }))
                  }
                  required
                />
                <textarea
                  className="form-control"
                  rows="4"
                  placeholder="Training goals or notes"
                  value={form.notes}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, notes: event.target.value }))
                  }
                />
                <button className="btn btn-primary" type="submit">
                  Confirm Booking
                </button>
              </form>

              {message && <p className="mt-3 mb-0 text-secondary">{message}</p>}
            </div>
          </div>

          <div className="card border-0 shadow-sm h-100">
            <div className="card-body p-4">
              <span className="eyebrow">Booking history</span>
              <h2 className="h3 mt-2 mb-4">Your session requests</h2>
              <div className="d-grid gap-3">
                {bookings.length === 0 && <p className="mb-0">No bookings yet.</p>}
                {bookings.map((booking) => (
                  <div className="booking-row" key={booking.id}>
                    <div>
                      <h3 className="h6 mb-1">{booking.trainerName}</h3>
                      <p className="mb-1 text-secondary small text-uppercase">{booking.bookingType || 'trainer'} session</p>
                      <p className="mb-1 text-secondary">Session on {booking.sessionDate}</p>
                      <p className="mb-0 small text-secondary">{booking.notes || 'No notes added.'}</p>
                      {booking.coachMessage && (
                        <p className="mb-0 small text-secondary mt-1">Coach note: {booking.coachMessage}</p>
                      )}
                    </div>
                    <span className={`badge ${booking.status === 'Accepted' ? 'text-bg-success' : booking.status === 'Rejected' ? 'text-bg-danger' : 'text-bg-light'}`}>
                      {booking.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
