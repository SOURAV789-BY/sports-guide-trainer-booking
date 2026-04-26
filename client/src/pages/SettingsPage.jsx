import { useState } from 'react';
import { useAuth } from '../context/auth';

export default function SettingsPage() {
  const { user } = useAuth();
  const [settings, setSettings] = useState({
    emailNotifications: true,
    bookingAlerts: true,
    profileVisibility: 'public',
    theme: 'light'
  });
  const [message, setMessage] = useState('');

  async function handleSaveSettings(e) {
    e.preventDefault();
    setMessage('');

    try {
      // In production, send to backend
      setMessage('Settings saved successfully!');
    } catch (error) {
      setMessage('Failed to save settings');
    }
  }

  return (
    <section className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-6">
          <div className="card border-0 shadow-sm">
            <div className="card-body p-4">
              <h1 className="h3 mb-4">Settings</h1>

              <form onSubmit={handleSaveSettings} className="d-grid gap-4">
                {/* Notifications Section */}
                <div className="border-bottom pb-3">
                  <h5 className="mb-3">Notifications</h5>
                  
                  <div className="form-check mb-3">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="emailNotifications"
                      checked={settings.emailNotifications}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          emailNotifications: e.target.checked
                        })
                      }
                    />
                    <label className="form-check-label" htmlFor="emailNotifications">
                      Email Notifications
                    </label>
                    <p className="text-secondary small">
                      Receive notifications about bookings and messages
                    </p>
                  </div>

                  <div className="form-check">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="bookingAlerts"
                      checked={settings.bookingAlerts}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          bookingAlerts: e.target.checked
                        })
                      }
                    />
                    <label className="form-check-label" htmlFor="bookingAlerts">
                      Booking Alerts
                    </label>
                    <p className="text-secondary small">
                      Get alerts for new booking requests
                    </p>
                  </div>
                </div>

                {/* Privacy Section */}
                <div className="border-bottom pb-3">
                  <h5 className="mb-3">Privacy</h5>

                  <label className="form-label">Profile Visibility</label>
                  <select
                    className="form-select mb-3"
                    value={settings.profileVisibility}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        profileVisibility: e.target.value
                      })
                    }
                  >
                    <option value="public">Public - Visible to all users</option>
                    <option value="private">Private - Hidden from search</option>
                    <option value="friends">Friends only</option>
                  </select>
                </div>

                {/* Display Section */}
                <div className="pb-3">
                  <h5 className="mb-3">Display</h5>

                  <label className="form-label">Theme</label>
                  <select
                    className="form-select"
                    value={settings.theme}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        theme: e.target.value
                      })
                    }
                  >
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                    <option value="auto">Auto (System)</option>
                  </select>
                </div>

                <div className="d-flex gap-2">
                  <button className="btn btn-primary flex-grow-1" type="submit">
                    Save Settings
                  </button>
                </div>
              </form>

              {message && (
                <div className={`mt-3 p-3 rounded ${
                  message.includes('successfully')
                    ? 'bg-success bg-opacity-10 text-success'
                    : 'bg-danger bg-opacity-10 text-danger'
                }`}>
                  {message}
                </div>
              )}
            </div>
          </div>

          {/* Account Section */}
          <div className="card border-0 shadow-sm mt-3">
            <div className="card-body p-4">
              <h5 className="mb-3">Account</h5>
              <button className="btn btn-outline-danger w-100">
                Delete Account
              </button>
              <p className="text-secondary small mt-2">
                This action cannot be undone
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
