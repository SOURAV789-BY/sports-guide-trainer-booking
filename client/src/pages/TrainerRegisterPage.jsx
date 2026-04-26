import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/auth';
import MapLocationPicker from '../components/MapLocationPicker';

const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const initialForm = {
  name: '',
  specialization: '',
  category: 'Cricket',
  classLevel: 'Beginner',
  experience: '',
  location: '',
  latitude: '',
  longitude: '',
  availability: '',
  fee: '',
  bio: '',
  photo: null,
  certificationsText: ''
};

export default function TrainerRegisterPage() {
  const [form, setForm] = useState(initialForm);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { token } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setIsLoading(true);

    if (!token) {
      setMessageType('error');
      setMessage('Please sign in before registering as a trainer.');
      setIsLoading(false);
      return;
    }

    try {
      const payload = new FormData();
      payload.append('specialization', form.specialization);
      payload.append('category', form.category);
      payload.append('classLevel', form.classLevel);
      payload.append('experience', String(parseInt(form.experience)));
      payload.append('location', form.location);
      payload.append('latitude', form.latitude === '' ? '' : String(form.latitude));
      payload.append('longitude', form.longitude === '' ? '' : String(form.longitude));
      payload.append('availability', form.availability);
      payload.append('fee', String(parseInt(form.fee)));
      payload.append('bio', form.bio);
      payload.append('certificationsText', form.certificationsText);
      if (form.photo) {
        payload.append('photo', form.photo);
      }

      const response = await fetch(`${apiBaseUrl}/api/trainers`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: payload
      });

      const rawBody = await response.text();
      let data = {};
      if (rawBody) {
        try {
          data = JSON.parse(rawBody);
        } catch {
          data = {};
        }
      }

      if (!response.ok) {
        throw new Error(data.message || 'Registration failed');
      }

      setMessageType('success');
      setMessage('Registration successful! Redirecting to trainer profile...');
      setForm(initialForm);

      setTimeout(() => {
        navigate('/trainer-dashboard');
      }, 1500);
    } catch (error) {
      setMessageType('error');
      setMessage(error.message);
    } finally {
      setIsLoading(false);
    }
  }

  function handleChange(event) {
    const { name, value, files } = event.target;
    if (name === 'photo') {
      setForm((current) => ({ ...current, photo: files?.[0] || null }));
      return;
    }
    setForm((current) => ({ ...current, [name]: value }));
  }

  return (
    <section className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-6">
          <div className="card border-0 shadow-lg">
            <div className="card-body p-5">
              <span className="eyebrow">Trainer signup</span>
              <h1 className="h2 mt-2 mb-4">Register as a sports guide or trainer</h1>

              <form className="d-grid gap-3" onSubmit={handleSubmit}>
                <input
                  className="form-control"
                  placeholder="Full name"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                />

                <input
                  className="form-control"
                  placeholder="Sport or specialization (e.g., Cricket Coach)"
                  name="specialization"
                  value={form.specialization}
                  onChange={handleChange}
                  required
                />

                <select
                  className="form-select"
                  name="category"
                  value={form.category}
                  onChange={handleChange}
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
                  name="classLevel"
                  value={form.classLevel}
                  onChange={handleChange}
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                  <option value="All Levels">All Levels</option>
                </select>

                <input
                  className="form-control"
                  placeholder="Years of experience"
                  type="number"
                  name="experience"
                  min="0"
                  value={form.experience}
                  onChange={handleChange}
                  required
                />

                <MapLocationPicker
                  location={form.location}
                  latitude={form.latitude}
                  longitude={form.longitude}
                  onChange={(locationData) =>
                    setForm((current) => ({
                      ...current,
                      location: locationData.location,
                      latitude: locationData.latitude,
                      longitude: locationData.longitude
                    }))
                  }
                />

                <input
                  className="form-control"
                  placeholder="Availability (e.g., Mon, Wed, Fri or Daily evenings)"
                  name="availability"
                  value={form.availability}
                  onChange={handleChange}
                  required
                />

                <input
                  className="form-control"
                  placeholder="Fee per session (in Rs.)"
                  type="number"
                  name="fee"
                  min="0"
                  value={form.fee}
                  onChange={handleChange}
                  required
                />

                <textarea
                  className="form-control"
                  rows="3"
                  placeholder="Professional bio"
                  name="bio"
                  value={form.bio}
                  onChange={handleChange}
                />

                <input
                  className="form-control"
                  type="file"
                  accept="image/*"
                  name="photo"
                  onChange={handleChange}
                />

                <textarea
                  className="form-control"
                  rows="2"
                  placeholder="Certifications (comma separated)"
                  name="certificationsText"
                  value={form.certificationsText}
                  onChange={handleChange}
                />

                <button
                  className="btn btn-primary btn-lg"
                  type="submit"
                  disabled={isLoading}
                >
                  {isLoading ? 'Registering...' : 'Register as Trainer'}
                </button>
              </form>

              {message && (
                <div
                  className={`mt-4 p-3 rounded text-sm ${
                    messageType === 'success'
                      ? 'bg-success bg-opacity-10 text-success'
                      : 'bg-danger bg-opacity-10 text-danger'
                  }`}
                >
                  {message}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
