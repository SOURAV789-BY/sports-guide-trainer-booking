import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/auth';

const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function SignupPage() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [showLoginCta, setShowLoginCta] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setShowLoginCta(false);
    setIsLoading(true);

    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim().toLowerCase(),
        password,
        role
      };

      const response = await fetch(`${apiBaseUrl}/api/auth/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const contentType = response.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? await response.json()
        : { message: 'Unable to create account right now.' };

      if (!response.ok) {
        if (response.status === 409) {
          setShowLoginCta(true);
        }
        throw new Error(data.message || 'Signup failed');
      }

      login(data.token, data.user);
      setMessageType('success');
      setMessage('Account created! Redirecting...');

      setTimeout(() => {
        if (role === 'trainer') {
          navigate('/trainer-dashboard');
          return;
        }
        if (role === 'expert') {
          navigate('/expert-dashboard');
          return;
        }
        navigate('/bookings');
      }, 1000);
    } catch (error) {
      setMessageType('error');
      setMessage(error.message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-5">
          <div className="card border-0 shadow-lg">
            <div className="card-body p-5">
              <h1 className="h2 mb-4">Create Account</h1>

              <form className="d-grid gap-3" onSubmit={handleSubmit}>
                <input
                  className="form-control form-control-lg"
                  placeholder="Full name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                />

                <input
                  className="form-control form-control-lg"
                  placeholder="Email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />

                <input
                  className="form-control form-control-lg"
                  placeholder="Phone number"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  required
                />

                <input
                  className="form-control form-control-lg"
                  placeholder="Password (at least 6 characters)"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />

                <div className="d-flex gap-3">
                  <label className="flex-grow-1 d-flex align-items-center cursor-pointer">
                    <input
                      type="radio"
                      name="role"
                      value="user"
                      checked={role === 'user'}
                      onChange={(event) => setRole(event.target.value)}
                      className="form-check-input me-2"
                    />
                    <span>I need a booking account</span>
                  </label>
                  <label className="flex-grow-1 d-flex align-items-center cursor-pointer">
                    <input
                      type="radio"
                      name="role"
                      value="trainer"
                      checked={role === 'trainer'}
                      onChange={(event) => setRole(event.target.value)}
                      className="form-check-input me-2"
                    />
                    <span>I am creating a trainer account</span>
                  </label>
                  <label className="flex-grow-1 d-flex align-items-center cursor-pointer">
                    <input
                      type="radio"
                      name="role"
                      value="expert"
                      checked={role === 'expert'}
                      onChange={(event) => setRole(event.target.value)}
                      className="form-check-input me-2"
                    />
                    <span>I am creating an expert account</span>
                  </label>
                </div>

                <button
                  className="btn btn-primary btn-lg"
                  type="submit"
                  disabled={isLoading}
                >
                  {isLoading ? 'Creating account...' : 'Sign Up'}
                </button>
              </form>

              <p className="text-center mt-4 mb-0">
                Already have an account?{' '}
                <a href="/login" className="fw-bold text-decoration-none">
                  Sign in here
                </a>
              </p>

              {message && (
                <div
                  className={`mt-4 p-3 rounded text-sm ${
                    messageType === 'success'
                      ? 'bg-success bg-opacity-10 text-success'
                      : 'bg-danger bg-opacity-10 text-danger'
                  }`}
                >
                  {message}
                  {showLoginCta && (
                    <div className="mt-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-dark"
                        onClick={() => navigate('/login')}
                      >
                        Go to Sign In
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
