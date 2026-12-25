import { Link } from 'react-router-dom';
import {
  FaEnvelope,
  FaMapMarkerAlt,
  FaShieldAlt,
} from 'react-icons/fa';
import BrandLogo from './BrandLogo';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="gs-footer pt-5 pb-4 mt-auto">
      <div className="container">
        <div className="row g-4 pb-4 border-bottom border-secondary border-opacity-25">
          <div className="col-lg-4 col-md-6">
            <div className="d-flex align-items-center gap-2 mb-3">
              <BrandLogo size={34} variant="dark" className="flex-shrink-0" />
              <span className="fw-bold fs-5 text-white">GyanSetu</span>
            </div>
            <p className="small text-light opacity-75 mb-3" style={{ maxWidth: 320 }}>
              Give Books, Share Knowledge, Build Futures. Bridging generous donors with
              verified NGOs, schools, and community libraries through transparent tracking.
            </p>
            <div className="d-flex align-items-center gap-2 small text-info">
              <FaShieldAlt />
              <span>Admin-Verified Organizations &amp; Audit History</span>
            </div>
          </div>

          <div className="col-lg-2 col-md-6 col-6">
            <h6 className="text-white fw-bold mb-3 small text-uppercase">Explore</h6>
            <ul className="list-unstyled small d-flex flex-column gap-2 mb-0">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/explore-books">Explore Books</Link></li>
              <li><Link to="/find-ngos">Find NGOs</Link></li>
              <li><Link to="/impact-stories">Impact Stories</Link></li>
            </ul>
          </div>

          <div className="col-lg-3 col-md-6 col-6">
            <h6 className="text-white fw-bold mb-3 small text-uppercase">Platform</h6>
            <ul className="list-unstyled small d-flex flex-column gap-2 mb-0">
              <li><Link to="/how-it-works">How It Works</Link></li>
              <li><Link to="/about">About Us</Link></li>
              <li><Link to="/contact">Contact Us</Link></li>
              <li><Link to="/register">Become a Donor or NGO</Link></li>
            </ul>
          </div>

          <div className="col-lg-3 col-md-6">
            <h6 className="text-white fw-bold mb-3 small text-uppercase">Get in Touch</h6>
            <ul className="list-unstyled small d-flex flex-column gap-2 mb-0 text-light opacity-75">
              <li className="d-flex align-items-center gap-2">
                <FaMapMarkerAlt className="text-info flex-shrink-0" />
                <span>Pune, Maharashtra, India</span>
              </li>
              <li className="d-flex align-items-center gap-2">
                <FaEnvelope className="text-info flex-shrink-0" />
                <span>support@gyansetu.org</span>
              </li>
            </ul>
            <div className="mt-3 d-flex gap-2">
              <Link to="/login" className="btn btn-outline-light btn-sm px-3">
                Login
              </Link>
              <Link to="/register" className="btn gs-btn-accent btn-sm px-3">
                Register
              </Link>
            </div>
          </div>
        </div>

        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center pt-3 gap-2 small text-light opacity-75">
          <span>&copy; {year} GyanSetu. All rights reserved.</span>
          <span>Built with React, Bootstrap 5, Spring Boot &amp; MySQL 8.</span>
        </div>
      </div>
    </footer>
  );
}
