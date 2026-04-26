import { NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import {
  Calendar,
  ChevronDown,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  Settings,
  Shield,
  User
} from 'lucide-react';
import AdminAuthPage from './pages/AdminAuthPage';
import AdminDashboard from './pages/AdminDashboard';
import HomePage from './pages/HomePage';
import TrainersPage from './pages/TrainersPage';
import TrainerDetailPage from './pages/TrainerDetailPage';
import ExpertsPage from './pages/ExpertsPage';
import ExpertDetailPage from './pages/ExpertDetailPage';
import BookingsPage from './pages/BookingsPage';
import TrainerRegisterPage from './pages/TrainerRegisterPage';
import ExpertRegisterPage from './pages/ExpertRegisterPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import TrainerDashboardPage from './pages/TrainerDashboardPage';
import ExpertDashboardPage from './pages/ExpertDashboardPage';
import AdminDashboardPage from './pages/AdminDashboard';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';
import NotificationBell from './components/NotificationBell';
import { useAuth } from './context/auth';

export default function App() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const navbarToggleRef = useRef(null);
  const navbarCollapseRef = useRef(null);
  const isBookingUser = user?.role === 'user';
  const isTrainer = user?.role === 'trainer';
  const isExpert = user?.role === 'expert';
  const isAdmin = user?.role === 'admin';

  function closeNavbar() {
    if (navbarToggleRef.current && window.innerWidth < 992) {
      const navbar = new (window.bootstrap?.Collapse || function() {})(navbarCollapseRef.current, {
        toggle: false
      });
      if (navbar.hide) navbar.hide();
    }
  }

  function handleLogout() {
    logout();
    navigate('/');
    setShowUserMenu(false);
    closeNavbar();
  }

  useEffect(() => {
    const handleNavClick = () => {
      closeNavbar();
    };

    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
      link.addEventListener('click', handleNavClick);
    });

    // Close dropdown when clicking outside of it
    const handleClickOutside = (e) => {
      const dropdown = document.querySelector('.dropdown');
      if (dropdown && !dropdown.contains(e.target)) {
        setShowUserMenu(false);
      }
    };

    document.addEventListener('click', handleClickOutside);

    return () => {
      navLinks.forEach(link => {
        link.removeEventListener('click', handleNavClick);
      });
      document.removeEventListener('click', handleClickOutside);
    };
  }, []);

  return (
    <div className="app-shell">
      <nav className="navbar navbar-expand-lg navbar-dark app-navbar">
        <div className="container py-2">
          <NavLink className="navbar-brand fw-semibold" to="/">
            Sports Guide Hub
          </NavLink>
          <button
            ref={navbarToggleRef}
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#mainNav"
            aria-controls="mainNav"
            aria-expanded="false"
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon" />
          </button>
          <div ref={navbarCollapseRef} className="collapse navbar-collapse" id="mainNav">
            <div className="navbar-nav ms-auto gap-lg-3">
              <NavLink className="nav-link" to="/">
                Home
              </NavLink>
              {(!user || isBookingUser) && (
                <NavLink className="nav-link" to="/trainers">
                  Find Trainers
                </NavLink>
              )}
              {(!user || isBookingUser) && (
                <NavLink className="nav-link" to="/experts">
                  Find Experts
                </NavLink>
              )}
              {user && (
                <>
                  {isBookingUser && (
                    <NavLink className="nav-link" to="/bookings">
                      Bookings
                    </NavLink>
                  )}
                  {isTrainer && (
                    <NavLink className="nav-link" to="/trainer-dashboard">
                      Trainer Workspace
                    </NavLink>
                  )}
                  {isExpert && (
                    <NavLink className="nav-link" to="/expert-dashboard">
                      Expert Workspace
                    </NavLink>
                  )}
                  {isAdmin && (
                    <NavLink className="nav-link" to="/admin-dashboard">
                      Admin Panel
                    </NavLink>
                  )}
                </>
              )}
              {user && <NotificationBell />}
              <div className="nav-item">
                {user ? (
                  <div className="dropdown">
                    <button
                      className="btn btn-outline-light btn-sm dropdown-toggle user-menu-button"
                      type="button"
                      onClick={() => setShowUserMenu(!showUserMenu)}
                    >
                      <span className="nav-icon-item">
                        <User size={16} />
                        {user.name}
                        <ChevronDown size={16} />
                      </span>
                    </button>
                    <ul className={`dropdown-menu dropdown-menu-end user-dropdown-menu ${showUserMenu ? 'show' : ''}`}>
                      {isBookingUser && (
                        <li>
                          <NavLink
                            className="dropdown-item user-dropdown-item"
                            to="/bookings"
                            onClick={() => {
                              setShowUserMenu(false);
                              closeNavbar();
                            }}
                          >
                            <span className="nav-icon-item"><Calendar size={16} /> My Bookings</span>
                          </NavLink>
                        </li>
                      )}
                      {(isTrainer || isExpert || isAdmin) && (
                        <li>
                          <NavLink
                            className="dropdown-item user-dropdown-item"
                            to={isTrainer ? '/trainer-dashboard' : isExpert ? '/expert-dashboard' : '/admin-dashboard'}
                            onClick={() => {
                              setShowUserMenu(false);
                              closeNavbar();
                            }}
                          >
                            <span className="nav-icon-item">
                              {isAdmin ? <Shield size={16} /> : isTrainer ? <Dumbbell size={16} /> : <LayoutDashboard size={16} />}
                              Dashboard
                            </span>
                          </NavLink>
                        </li>
                      )}
                      <li>
                        <NavLink
                          className="dropdown-item user-dropdown-item"
                          to="/profile"
                          onClick={() => {
                            setShowUserMenu(false);
                            closeNavbar();
                          }}
                        >
                          <span className="nav-icon-item"><User size={16} /> My Profile</span>
                        </NavLink>
                      </li>
                      <li>
                        <NavLink
                          className="dropdown-item user-dropdown-item"
                          to="/settings"
                          onClick={() => {
                            setShowUserMenu(false);
                            closeNavbar();
                          }}
                        >
                          <span className="nav-icon-item"><Settings size={16} /> Settings</span>
                        </NavLink>
                      </li>
                      <li><hr className="dropdown-divider" /></li>
                      <li>
                        <button
                          className="dropdown-item user-dropdown-item text-danger"
                          onClick={handleLogout}
                        >
                          <span className="nav-icon-item"><LogOut size={16} /> Log out</span>
                        </button>
                      </li>
                    </ul>
                  </div>
                ) : (
                  <div className="d-flex gap-2 align-items-center">
                    <NavLink className="btn btn-outline-light btn-sm" to="/login">
                      Sign in
                    </NavLink>
                    <NavLink className="btn btn-light btn-sm" to="/signup">
                      Sign up
                    </NavLink>
                    <div className="dropdown" style={{ marginLeft: 4 }}>
                      <button
                        className="btn btn-link text-white p-1"
                        style={{ fontSize: '1.5rem', lineHeight: 1, textDecoration: 'none' }}
                        onClick={(e) => { e.stopPropagation(); setShowUserMenu(!showUserMenu); }}
                        title="More options"
                      >
                        ⋮
                      </button>
                      <ul className={`dropdown-menu dropdown-menu-end ${showUserMenu ? 'show' : ''}`}
                          style={{ minWidth: 140, borderRadius: 10 }}>
                        <li>
                          <button
                            className="dropdown-item fw-semibold"
                            onClick={() => { navigate(isAdmin ? '/admin' : '/admin-login'); setShowUserMenu(false); }}
                          >
                            🛡️ Admin
                          </button>
                        </li>
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>

      <main>
        <Routes>
          <Route path="/admin-login" element={<AdminAuthPage />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/trainers" element={<TrainersPage />} />
          <Route path="/trainer/:id" element={<TrainerDetailPage />} />
          <Route path="/experts" element={<ExpertsPage />} />
          <Route path="/expert/:id" element={<ExpertDetailPage />} />
          <Route path="/bookings" element={isBookingUser ? <BookingsPage /> : <LoginPage />} />
          <Route path="/register-trainer" element={isBookingUser ? <TrainerRegisterPage /> : <LoginPage />} />
          <Route path="/register-expert" element={isBookingUser ? <ExpertRegisterPage /> : <LoginPage />} />
          <Route path="/profile" element={user ? <ProfilePage /> : <LoginPage />} />
          <Route path="/settings" element={user ? <SettingsPage /> : <LoginPage />} />
          <Route path="/trainer-dashboard" element={isTrainer ? <TrainerDashboardPage /> : <LoginPage />} />
          <Route path="/expert-dashboard" element={isExpert ? <ExpertDashboardPage /> : <LoginPage />} />
          <Route path="/admin-dashboard" element={isAdmin ? <AdminDashboardPage /> : <LoginPage />} />
        </Routes>
      </main>
    </div>
  );
}
