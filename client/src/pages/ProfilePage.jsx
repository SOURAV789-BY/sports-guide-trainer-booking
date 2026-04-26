import { useState, useEffect } from 'react';
import { useAuth } from '../context/auth';

export default function ProfilePage() {
  const { user } = useAuth();
  const [profileData, setProfileData] = useState({
    name: '',
    email: ''
  });
  const [isEditing, setIsEditing] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name,
        email: user.email
      });
    }
  }, [user]);

  async function handleUpdateProfile(e) {
    e.preventDefault();
    setMessage('');

    try {
      // In production, you'd send this to the backend
      setMessage('Profile updated successfully!');
      setIsEditing(false);
    } catch (error) {
      setMessage('Failed to update profile');
    }
  }

  return (
    <section className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-6">
          <div className="card border-0 shadow-sm">
            <div className="card-body p-4">
              <h1 className="h3 mb-4">My Profile</h1>

              {!isEditing ? (
                <div className="d-grid gap-3">
                  <div className="profile-item p-3 bg-light rounded">
                    <p className="text-secondary small mb-1">Full Name</p>
                    <h5 className="mb-0">{profileData.name}</h5>
                  </div>

                  <div className="profile-item p-3 bg-light rounded">
                    <p className="text-secondary small mb-1">Email</p>
                    <h5 className="mb-0">{profileData.email}</h5>
                  </div>

                  <div className="profile-item p-3 bg-light rounded">
                    <p className="text-secondary small mb-1">Account Type</p>
                    <h5 className="mb-0">
                      <span className="badge bg-info">{user?.role}</span>
                    </h5>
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
                  <div>
                    <label className="form-label">Full Name</label>
                    <input
                      type="text"
                      className="form-control"
                      value={profileData.name}
                      onChange={(e) =>
                        setProfileData({ ...profileData, name: e.target.value })
                      }
                    />
                  </div>

                  <div>
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-control"
                      value={profileData.email}
                      disabled
                    />
                  </div>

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
        </div>
      </div>
    </section>
  );
}
