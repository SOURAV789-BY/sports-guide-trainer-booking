import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useAuth } from '../context/auth';
import { useNotifications } from '../context/notification';
import MapLocationPicker from '../components/MapLocationPicker';

const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function parseCommaSeparatedList(value) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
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

export default function ExpertDashboardPage() {
  const [profile, setProfile] = useState(null);
  const [listings, setListings] = useState([]);
  const [selectedListingId, setSelectedListingId] = useState('');
  const [noProfile, setNoProfile] = useState(false);
  const [incomingBookings, setIncomingBookings] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [coachMessage, setCoachMessage] = useState('');
  const [processingBookingId, setProcessingBookingId] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [toastMessage, setToastMessage] = useState('');
  const [message, setMessage] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const { user, token } = useAuth();
  const { onBookingUpdate } = useNotifications();
  const selectedListingIdRef = useRef('');
  const previousPendingCountRef = useRef(0);
  const toastTimerRef = useRef(null);

  function buildEmptyProfile() {
    return {
      sportType: '',
      areaOfExpertise: '',
      category: 'Cricket',
      classLevel: 'Intermediate',
      hourlyPrice: '',
      availability: '',
      location: '',
      latitude: '',
      longitude: '',
      bio: '',
      qualifications: [],
      achievements: []
    };
  }

  function handleSelectListing(listingId) {
    setSelectedListingId(listingId);
    selectedListingIdRef.current = listingId;
    const selected = listings.find((item) => item.id === listingId);
    if (selected) {
      setProfile(selected);
      setEditForm(selected);
      setNoProfile(false);
    }
  }

  function playNotificationTone() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = 880;
      gain.gain.value = 0.07;
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start();
      oscillator.stop(ctx.currentTime + 0.12);
    } catch {
      // Ignore browser audio restrictions.
    }
  }

  function showToast(text) {
    setToastMessage(text);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 3000);
  }

  async function loadProfile() {
    try {
      const [profileResponse, listingsResponse, bookingsResponse, analyticsResponse] = await Promise.all([
        fetch(`${apiBaseUrl}/api/experts/me/profile`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`${apiBaseUrl}/api/experts/me/listings`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`${apiBaseUrl}/api/bookings/coach/live`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`${apiBaseUrl}/api/bookings/coach/analytics`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);

      if (!listingsResponse.ok) throw new Error('Failed to fetch expert listings');
      if (!bookingsResponse.ok) throw new Error('Failed to fetch coach bookings');
      if (!analyticsResponse.ok) throw new Error('Failed to fetch coach analytics');

      const listingsData = await listingsResponse.json();
      const bookingsData = await bookingsResponse.json();
      const analyticsData = await analyticsResponse.json();
      const pendingCount = bookingsData.filter((booking) => booking.status === 'Pending').length;

      if (previousPendingCountRef.current > 0 && pendingCount > previousPendingCountRef.current) {
        const delta = pendingCount - previousPendingCountRef.current;
        setUnreadCount((count) => count + delta);
        showToast(`${delta} new booking request${delta > 1 ? 's' : ''} arrived.`);
        playNotificationTone();
      }
      previousPendingCountRef.current = pendingCount;

      const normalizedListings = Array.isArray(listingsData) ? listingsData : [];
      setListings(normalizedListings);

      if (profileResponse.ok) {
        const expertProfile = await profileResponse.json();
        const preferredListingId =
          selectedListingIdRef.current && normalizedListings.some((item) => item.id === selectedListingIdRef.current)
            ? selectedListingIdRef.current
            : expertProfile.id || normalizedListings[0]?.id || '';
        selectedListingIdRef.current = preferredListingId;
        setSelectedListingId(preferredListingId);

        const activeListing =
          normalizedListings.find((item) => item.id === preferredListingId) || expertProfile;
        setProfile(activeListing);
        setEditForm(activeListing);
        setNoProfile(false);
      } else if (profileResponse.status === 404) {
        selectedListingIdRef.current = '';
        setSelectedListingId('');
        setNoProfile(true);
        setEditForm(buildEmptyProfile());
        setMessage('No expert profile found. Please complete it below.');
      } else {
        throw new Error('Failed to fetch expert profile');
      }
      setIncomingBookings(bookingsData);
      setAnalytics(analyticsData);
      setIsLoading(false);
    } catch (error) {
      if (error.message === 'Failed to fetch expert profile' || error.message === 'Failed to fetch expert listings') {
        setNoProfile(true);
        setEditForm(buildEmptyProfile());
        setMessage('No expert profile found. Please complete it below.');
      } else {
        setMessage('Unable to load profile');
      }
      setIsLoading(false);
    }
  }

  useEffect(() => {
    let intervalId;
    if (user && token) {
      loadProfile();
      if (!isEditing) {
        // Extended poll interval since we now have socket-driven updates
        intervalId = setInterval(loadProfile, 60000);
      }
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [token, user, isEditing]);

  // Listen for real-time booking updates via socket
  const handleBookingUpdate = useCallback((data) => {
    if (!data || !data.booking) return;

    if (data.action === 'created') {
      // A new booking came in — reload data to get populated userId info
      loadProfile();
      showToast('New booking request received!');
      playNotificationTone();
    } else if (data.action === 'accepted' || data.action === 'rejected') {
      // We processed it ourselves, update locally
      setIncomingBookings((current) =>
        current.map((b) =>
          b.id === (data.booking.id || data.booking._id) ? { ...b, ...data.booking } : b
        )
      );
    }
  }, [token]);

  useEffect(() => {
    const unsubscribe = onBookingUpdate(handleBookingUpdate);
    return unsubscribe;
  }, [onBookingUpdate, handleBookingUpdate]);

  const upcomingSessions = useMemo(() => getUpcomingSessions(incomingBookings), [incomingBookings]);

  async function handleBookingDecision(bookingId, status) {
    setProcessingBookingId(bookingId);
    setMessage('');

    try {
      const response = await fetch(`${apiBaseUrl}/api/bookings/coach/${bookingId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          status,
          coachMessage
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Unable to update booking status');
      }

      setIncomingBookings((current) =>
        current.map((booking) => (booking.id === bookingId ? data : booking))
      );

      const analyticsResponse = await fetch(`${apiBaseUrl}/api/bookings/coach/analytics`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (analyticsResponse.ok) {
        const analyticsData = await analyticsResponse.json();
        setAnalytics(analyticsData);
      }

      setCoachMessage('');
      setMessage(`Booking ${status.toLowerCase()} and customer notified.`);
      if (status === 'Accepted' || status === 'Rejected') {
        setUnreadCount((count) => Math.max(0, count - 1));
      }
    } catch (error) {
      setMessage(error.message || 'Unable to update booking status');
    } finally {
      setProcessingBookingId('');
    }
  }

  async function handleUpdateProfile(event) {
    event.preventDefault();
    setMessage('');

    try {
      const payload = new FormData();
      payload.append('sportType', editForm.sportType || '');
      payload.append('areaOfExpertise', editForm.areaOfExpertise || '');
      payload.append('category', editForm.category || 'Cricket');
      payload.append('classLevel', editForm.classLevel || 'Intermediate');
      payload.append('hourlyPrice', String(editForm.hourlyPrice || '0'));
      payload.append('availability', editForm.availability || '');
      payload.append('location', editForm.location || '');
      payload.append('latitude', editForm.latitude === '' ? '' : String(editForm.latitude || ''));
      payload.append('longitude', editForm.longitude === '' ? '' : String(editForm.longitude || ''));
      payload.append('bio', editForm.bio || '');
      payload.append('qualificationsText', Array.isArray(editForm.qualifications) ? editForm.qualifications.join(', ') : '');
      payload.append('achievementsText', Array.isArray(editForm.achievements) ? editForm.achievements.join(', ') : '');
      if (selectedPhoto) {
        payload.append('photo', selectedPhoto);
      }

      const activeListingId = selectedListingId || profile?.id;
      const endpoint = noProfile || !activeListingId
        ? `${apiBaseUrl}/api/experts`
        : `${apiBaseUrl}/api/experts/${activeListingId}`;
      const method = noProfile || !activeListingId ? 'POST' : 'PUT';

      const response = await fetch(endpoint, {
        method,
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: payload
      });

      if (!response.ok) throw new Error('Failed to update profile');

      const updatedProfile = await response.json();
      setProfile(updatedProfile);
      setEditForm(updatedProfile);
      setListings((current) => {
        const existingIndex = current.findIndex((item) => item.id === updatedProfile.id);
        if (existingIndex === -1) {
          return [updatedProfile, ...current];
        }
        const next = [...current];
        next[existingIndex] = updatedProfile;
        return next;
      });
      setSelectedListingId(updatedProfile.id);
      selectedListingIdRef.current = updatedProfile.id;
      setSelectedPhoto(null);
      setNoProfile(false);
      setMessage(noProfile ? 'Profile created successfully.' : 'Profile updated successfully.');
      setIsEditing(false);
    } catch (error) {
      setMessage(error.message || 'Failed to update profile.');
    }
  }

  if (isLoading) return <p className="container py-5">Loading...</p>;

  return (
    <section className="container py-5">
      <div className="row g-4">
        <div className="col-lg-8 d-grid gap-4">
          {/* Upcoming session reminders */}
          {upcomingSessions.length > 0 && (
            <div className="reminder-card">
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
                    <span>{session.userId?.name || 'Customer'}</span>
                    <span className="text-secondary ms-2 small">— {session.sessionDate}</span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="card border-0 shadow-sm">
            <div className="card-body p-4">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                <h2 className="h3 mb-0">Live Customer Bookings</h2>
                <div className="d-flex align-items-center gap-2">
                  <span className="badge text-bg-warning">Unread {unreadCount}</span>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-dark"
                    onClick={() => setUnreadCount(0)}
                  >
                    Mark seen
                  </button>
                </div>
              </div>
              <p className="text-secondary mb-3">Booking requests update in real-time via notifications.</p>

              <textarea
                className="form-control mb-3"
                rows="2"
                placeholder="Add a note for customer (optional)"
                value={coachMessage}
                onChange={(event) => setCoachMessage(event.target.value)}
              />

              <div className="d-grid gap-3">
                {incomingBookings.length === 0 && <p className="mb-0 text-secondary">No bookings yet.</p>}
                {incomingBookings.map((booking) => (
                  <div className="booking-row" key={booking.id}>
                    <div>
                      <h3 className="h6 mb-1">{booking.userId?.name || 'Customer'}</h3>
                      <p className="mb-1 text-secondary small">{booking.userId?.email || 'No email'}</p>
                      <p className="mb-1 text-secondary small">{booking.userId?.phone || 'No phone'}</p>
                      <p className="mb-1 text-secondary">Session date: {booking.sessionDate}</p>
                      <p className="mb-0 small text-secondary">{booking.notes || 'No notes.'}</p>
                    </div>
                    <div className="d-grid gap-2" style={{ minWidth: '160px' }}>
                      <span className={`badge ${booking.status === 'Accepted' ? 'text-bg-success' : booking.status === 'Rejected' ? 'text-bg-danger' : 'text-bg-light'}`}>
                        {booking.status}
                      </span>
                      <span className="small text-secondary">Rs. {booking.sessionFee || 0}</span>
                      <button
                        type="button"
                        className="btn btn-sm btn-success"
                        disabled={processingBookingId === booking.id || booking.status !== 'Pending'}
                        onClick={() => handleBookingDecision(booking.id, 'Accepted')}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        disabled={processingBookingId === booking.id || booking.status !== 'Pending'}
                        onClick={() => handleBookingDecision(booking.id, 'Rejected')}
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {toastMessage && (
                <div className="alert alert-warning mt-3 mb-0 py-2" role="alert">
                  {toastMessage}
                </div>
              )}
            </div>
          </div>

          <div className="card border-0 shadow-sm">
            <div className="card-body p-4">
              <h2 className="h3 mb-3">Earnings Analytics</h2>
              <div className="row g-3 mb-4">
                <div className="col-sm-4">
                  <div className="info-block h-100">
                    <h3 className="h6">Total Bookings</h3>
                    <p className="h4 mb-0">{analytics?.totalBookings || 0}</p>
                  </div>
                </div>
                <div className="col-sm-4">
                  <div className="info-block h-100">
                    <h3 className="h6">Total Earnings</h3>
                    <p className="h4 mb-0">Rs. {analytics?.totalEarnings || 0}</p>
                  </div>
                </div>
                <div className="col-sm-4">
                  <div className="info-block h-100">
                    <h3 className="h6">This Month</h3>
                    <p className="h4 mb-0">Rs. {analytics?.monthlyEarnings || 0}</p>
                  </div>
                </div>
              </div>

              <h3 className="h5 mb-2">Monthly Revenue Graph</h3>
              <div className="d-grid gap-2">
                {(analytics?.monthlySeries || []).map((item) => {
                  const maxValue = Math.max(...(analytics?.monthlySeries || []).map((row) => row.earnings), 1);
                  const width = `${Math.max(8, Math.round((item.earnings / maxValue) * 100))}%`;
                  return (
                    <div key={item.month}>
                      <div className="d-flex justify-content-between small mb-1">
                        <span>{item.month}</span>
                        <span>Rs. {item.earnings}</span>
                      </div>
                      <div className="progress" role="progressbar" aria-label="Monthly earnings">
                        <div className="progress-bar" style={{ width }} />
                      </div>
                    </div>
                  );
                })}
                {(analytics?.monthlySeries || []).length === 0 && (
                  <p className="mb-0 text-secondary">No accepted bookings yet for graph data.</p>
                )}
              </div>
            </div>
          </div>

          <div className="card border-0 shadow-sm">
            <div className="card-body p-4">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <h2 className="h5 mb-0">My Listings</h2>
                <span className="badge text-bg-light">{listings.length} total</span>
              </div>
              <div className="d-flex flex-wrap gap-2 mb-4">
                <select
                  className="form-select"
                  style={{ maxWidth: '360px' }}
                  value={selectedListingId}
                  onChange={(event) => handleSelectListing(event.target.value)}
                  disabled={listings.length === 0}
                >
                  {listings.length === 0 && <option value="">No listings yet</option>}
                  {listings.map((item, index) => (
                    <option key={item.id} value={item.id}>
                      {item.category || 'Sport'} - {item.areaOfExpertise || `Listing ${index + 1}`}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-outline-primary"
                  onClick={() => {
                    setNoProfile(true);
                    setIsEditing(true);
                    setProfile(null);
                    setSelectedListingId('');
                    selectedListingIdRef.current = '';
                    setEditForm(buildEmptyProfile());
                    setMessage('Creating a new listing. Fill details and save.');
                  }}
                >
                  Create New Listing
                </button>
              </div>

              <h1 className="h3 mb-4">{noProfile ? 'Create Expert Profile' : 'Sport Expert Profile'}</h1>

              {!isEditing ? (
                <div className="d-grid gap-3">
                  <div className="profile-item">
                    <span className="text-secondary">Profile Photo:</span>
                    <div className="mt-2">
                      {editForm.photoUrl ? (
                        <img
                          src={editForm.photoUrl}
                          alt="Expert profile"
                          className="rounded"
                          style={{ width: '120px', height: '120px', objectFit: 'cover' }}
                        />
                      ) : (
                        <span className="text-secondary small">No photo added</span>
                      )}
                    </div>
                  </div>
                  <div className="profile-item">
                    <span className="text-secondary">Name:</span>
                    <span className="ms-2">{user?.name}</span>
                  </div>
                  <div className="profile-item">
                    <span className="text-secondary">Email:</span>
                    <span className="ms-2">{user?.email}</span>
                  </div>
                  <div className="profile-item">
                    <span className="text-secondary">Sport Type:</span>
                    <span className="ms-2">{editForm.sportType || 'Not set'}</span>
                  </div>
                  <div className="profile-item">
                    <span className="text-secondary">Area of Expertise:</span>
                    <span className="ms-2">{editForm.areaOfExpertise || 'Not set'}</span>
                  </div>
                  <div className="profile-item">
                    <span className="text-secondary">Category:</span>
                    <span className="ms-2">{editForm.category || 'Not set'}</span>
                  </div>
                  <div className="profile-item">
                    <span className="text-secondary">Class:</span>
                    <span className="ms-2">{editForm.classLevel || 'Not set'}</span>
                  </div>
                  <div className="profile-item">
                    <span className="text-secondary">Hourly Price:</span>
                    <span className="ms-2">Rs. {editForm.hourlyPrice || 'Not set'}</span>
                  </div>
                  <div className="profile-item">
                    <span className="text-secondary">Availability:</span>
                    <span className="ms-2">{editForm.availability || 'Not set'}</span>
                  </div>
                  <div className="profile-item">
                    <span className="text-secondary">Location:</span>
                    <span className="ms-2">{editForm.location || 'Not set'}</span>
                  </div>
                  <div className="profile-item">
                    <span className="text-secondary">Bio:</span>
                    <span className="ms-2">{editForm.bio || 'Not set'}</span>
                  </div>
                  <div className="profile-item">
                    <span className="text-secondary">Verification Status:</span>
                    <span className={`ms-2 badge bg-${editForm.verification === 'Approved' ? 'success' : 'warning'}`}>
                      {editForm.verification || 'Pending'}
                    </span>
                  </div>

                  <button
                    className="btn btn-primary mt-3"
                    onClick={() => setIsEditing(true)}
                  >
                    Edit Profile
                  </button>
                </div>
              ) : (
                <form onSubmit={handleUpdateProfile} className="d-grid gap-3">
                  <input
                    className="form-control"
                    placeholder="Sport Type"
                    value={editForm.sportType || ''}
                    onChange={(e) =>
                      setEditForm({ ...editForm, sportType: e.target.value })
                    }
                  />
                  <input
                    className="form-control"
                    placeholder="Area of Expertise"
                    value={editForm.areaOfExpertise || ''}
                    onChange={(e) =>
                      setEditForm({ ...editForm, areaOfExpertise: e.target.value })
                    }
                  />
                  <select
                    className="form-select"
                    value={editForm.category || 'Cricket'}
                    onChange={(e) =>
                      setEditForm({ ...editForm, category: e.target.value })
                    }
                  >
                    <option value="Cricket">Cricket</option>
                    <option value="Badminton">Badminton</option>
                    <option value="Football">Football</option>
                    <option value="Basketball">Basketball</option>
                    <option value="Tennis">Tennis</option>
                    <option value="Swimming">Swimming</option>
                    <option value="Athletics">Athletics</option>
                    <option value="Volleyball">Volleyball</option>
                  </select>
                  <select
                    className="form-select"
                    value={editForm.classLevel || 'Intermediate'}
                    onChange={(e) =>
                      setEditForm({ ...editForm, classLevel: e.target.value })
                    }
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                    <option value="All Levels">All Levels</option>
                  </select>
                  <input
                    className="form-control"
                    type="number"
                    placeholder="Hourly price (Rs.)"
                    value={editForm.hourlyPrice || ''}
                    onChange={(e) =>
                      setEditForm({ ...editForm, hourlyPrice: e.target.value })
                    }
                  />
                  <input
                    className="form-control"
                    placeholder="Availability"
                    value={editForm.availability || ''}
                    onChange={(e) =>
                      setEditForm({ ...editForm, availability: e.target.value })
                    }
                  />
                  <MapLocationPicker
                    location={editForm.location || ''}
                    latitude={editForm.latitude || ''}
                    longitude={editForm.longitude || ''}
                    onChange={(locationData) =>
                      setEditForm((current) => ({
                        ...current,
                        location: locationData.location,
                        latitude: locationData.latitude,
                        longitude: locationData.longitude
                      }))
                    }
                  />
                  <textarea
                    className="form-control"
                    rows="3"
                    placeholder="Bio"
                    value={editForm.bio || ''}
                    onChange={(e) =>
                      setEditForm({ ...editForm, bio: e.target.value })
                    }
                  />
                  <input
                    className="form-control"
                    type="file"
                    accept="image/*"
                    onChange={(e) => setSelectedPhoto(e.target.files?.[0] || null)}
                  />
                  <textarea
                    className="form-control"
                    rows="2"
                    placeholder="Qualifications (comma separated)"
                    value={Array.isArray(editForm.qualifications) ? editForm.qualifications.join(', ') : ''}
                    onChange={(e) =>
                      setEditForm({ ...editForm, qualifications: parseCommaSeparatedList(e.target.value) })
                    }
                  />
                  <textarea
                    className="form-control"
                    rows="2"
                    placeholder="Achievements (comma separated)"
                    value={Array.isArray(editForm.achievements) ? editForm.achievements.join(', ') : ''}
                    onChange={(e) =>
                      setEditForm({ ...editForm, achievements: parseCommaSeparatedList(e.target.value) })
                    }
                  />

                  <div className="d-flex gap-2">
                    <button className="btn btn-primary flex-grow-1" type="submit">
                      Save Changes
                    </button>
                    <button
                      className="btn btn-secondary"
                      type="button"
                      onClick={() => setIsEditing(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {message && (
                <div className={`mt-3 p-3 rounded text-sm ${
                  message.includes('successfully')
                    ? 'bg-success bg-opacity-10 text-success'
                    : 'bg-danger bg-opacity-10 text-danger'
                }`}>
                  {message}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="card border-0 shadow-sm mb-3">
            <div className="card-body p-4">
              <h3 className="h5 mb-3">Qualifications</h3>
              <ul className="list-unstyled mb-0">
                {Array.isArray(editForm.qualifications) && editForm.qualifications.length > 0 ? editForm.qualifications.map((qual, idx) => (
                  <li key={idx} className="mb-2">
                    <span className="badge bg-info">{qual}</span>
                  </li>
                )) : <li className="text-secondary small">No qualifications added yet.</li>}
              </ul>
            </div>
          </div>

          <div className="card border-0 shadow-sm">
            <div className="card-body p-4">
              <h3 className="h5 mb-3">Achievements</h3>
              <ul className="list-unstyled mb-0">
                {Array.isArray(editForm.achievements) && editForm.achievements.length > 0 ? editForm.achievements.map((ach, idx) => (
                  <li key={idx} className="mb-2">
                    <span className="badge bg-success">{ach}</span>
                  </li>
                )) : <li className="text-secondary small">No achievements added yet.</li>}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
