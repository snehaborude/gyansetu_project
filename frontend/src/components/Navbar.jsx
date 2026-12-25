import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  FaSignInAlt,
  FaSignOutAlt,
  FaTachometerAlt,
  FaUserPlus,
} from 'react-icons/fa';
import BrandLogo from './BrandLogo';
import { getDashboardPathByRole, useAuth } from '../context/AuthContext';

const PUBLIC_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/explore-books', label: 'Explore Books' },
  { to: '/find-ngos', label: 'Find NGOs' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/impact-stories', label: 'Impact Stories' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const navigate = useNavigate();

  const closeMenu = () => setExpanded(false);

  const handleLogout = () => {
    logout();
    closeMenu();
    navigate('/login');
  };

  return (
    <nav className="navbar navbar-expand-xl navbar-dark gs-navbar shadow-sm sticky-top">
      <div className="container">
        <Link
          className="navbar-brand fw-bold d-flex align-items-center gap-2 me-xl-4"
          to="/"
          onClick={closeMenu}
        >
          <BrandLogo size={36} variant="dark" className="flex-shrink-0" />
          <div className="d-flex flex-column lh-1">
            <span style={{ fontSize: '1.15rem', letterSpacing: '-0.02em' }}>GyanSetu</span>
            <span
              className="text-info opacity-75 fw-normal"
              style={{ fontSize: '0.62rem', letterSpacing: '0.06em' }}
            >
              BOOK DONATION PLATFORM
            </span>
          </div>
        </Link>

        <button
          className="navbar-toggler border-0"
          type="button"
          aria-label="Toggle navigation"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
        >
          <span className="navbar-toggler-icon" />
        </button>

        <div className={`collapse navbar-collapse ${expanded ? 'show' : ''}`}>
          <ul className="navbar-nav me-auto mb-2 mb-xl-0 gap-xl-1 mt-3 mt-xl-0">
            {PUBLIC_LINKS.map((link) => (
              <li className="nav-item" key={link.to}>
                <NavLink
                  className="nav-link"
                  to={link.to}
                  end={Boolean(link.end)}
                  onClick={closeMenu}
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="d-flex flex-column flex-xl-row align-items-xl-center gap-2 pb-2 pb-xl-0">
            {isAuthenticated ? (
              <>
                <Link
                  to={getDashboardPathByRole(user?.role)}
                  className="btn gs-btn-accent btn-sm px-3 d-inline-flex align-items-center justify-content-center gap-2"
                  onClick={closeMenu}
                >
                  <FaTachometerAlt size={13} />
                  <span>{user?.role} Dashboard</span>
                </Link>
                <span className="text-light opacity-75 small d-none d-xxl-inline px-1">
                  {user?.fullName}
                </span>
                <button
                  type="button"
                  className="btn btn-outline-light btn-sm px-3 d-inline-flex align-items-center justify-content-center gap-1"
                  onClick={handleLogout}
                >
                  <FaSignOutAlt size={13} />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  className="btn btn-outline-light btn-sm px-3 d-inline-flex align-items-center justify-content-center gap-1"
                  to="/login"
                  onClick={closeMenu}
                >
                  <FaSignInAlt size={12} />
                  <span>Login</span>
                </Link>
                <Link
                  className="btn gs-btn-accent btn-sm px-3 d-inline-flex align-items-center justify-content-center gap-1"
                  to="/register"
                  onClick={closeMenu}
                >
                  <FaUserPlus size={12} />
                  <span>Register</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
