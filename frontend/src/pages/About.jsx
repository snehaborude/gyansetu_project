import { Link } from 'react-router-dom';
import {
  FaCheckDouble,
  FaDatabase,
  FaLock,
  FaRoute,
  FaServer,
  FaShieldAlt,
} from 'react-icons/fa';
import booksDeskImg from '../assets/books-desk.jpg';
import PageBanner from '../components/PageBanner';

export default function About() {
  return (
    <div>
      <PageBanner
        badge="Our Mission"
        title="About GyanSetu"
        subtitle="Building a verified, transparent bridge between surplus books and students who need them most."
      />

      <div className="container py-5">
        <div className="row align-items-center gy-4 mb-5">
          <div className="col-lg-6">
            <span className="gs-badge-teal mb-2">Why GyanSetu Exists</span>
            <h2 className="fw-bold gs-text-primary mb-3">
              Making Every Book Count for the Next Learner
            </h2>
            <p className="text-muted mb-3" style={{ lineHeight: 1.75 }}>
              Every academic year, thousands of valuable textbooks, exam preparation guides,
              and storybooks sit unused on shelves while community schools, rural libraries,
              and charitable trusts struggle with limited resources.
            </p>
            <p className="text-muted mb-4" style={{ lineHeight: 1.75 }}>
              GyanSetu solves the trust and coordination gap by verifying every receiving
              organization before requests are allowed, tracking every handover step in an
              append-only history, and keeping private donor details protected.
            </p>
            <div className="d-flex flex-wrap gap-2">
              <Link to="/register" className="btn gs-btn-accent px-4">
                Join as Donor or NGO
              </Link>
              <Link to="/explore-books" className="btn gs-btn-outline-navy px-4">
                Explore Books
              </Link>
            </div>
          </div>
          <div className="col-lg-6">
            <div className="gs-photo-frame" style={{ height: 340 }}>
              <img src={booksDeskImg} alt="Neatly stacked hardcover textbooks" />
            </div>
          </div>
        </div>

        <div className="row g-4 mb-5">
          <div className="col-md-4">
            <div className="gs-card gs-card-hover p-4 h-100">
              <div className="gs-step-icon mb-3">
                <FaCheckDouble size={22} />
              </div>
              <h5 className="fw-bold gs-text-primary fs-6 mb-2">Verified Organizations</h5>
              <p className="small text-muted mb-0">
                Every NGO, school, library, or trust submits registration credentials and is
                reviewed by an administrator before it can request books.
              </p>
            </div>
          </div>
          <div className="col-md-4">
            <div className="gs-card gs-card-hover p-4 h-100">
              <div className="gs-step-icon mb-3">
                <FaRoute size={22} />
              </div>
              <h5 className="fw-bold gs-text-primary fs-6 mb-2">End-to-End Tracking</h5>
              <p className="small text-muted mb-0">
                Requests progress cleanly through Pending, Accepted, Picked Up, and Delivered
                with timestamps and an immutable status timeline.
              </p>
            </div>
          </div>
          <div className="col-md-4">
            <div className="gs-card gs-card-hover p-4 h-100">
              <div className="gs-step-icon mb-3">
                <FaLock size={22} />
              </div>
              <h5 className="fw-bold gs-text-primary fs-6 mb-2">Security &amp; Privacy First</h5>
              <p className="small text-muted mb-0">
                Stateless JWT auth, BCrypt password hashing, role-based access control, and
                privacy-safe public discovery keep user data protected.
              </p>
            </div>
          </div>
        </div>

        <div className="gs-card p-4 p-md-5">
          <div className="text-center mb-4">
            <h3 className="fw-bold gs-text-primary mb-1">Tech Stack</h3>
            <p className="text-muted small mb-0">
              Built with React, Spring Boot, and MySQL.
            </p>
          </div>
          <div className="row g-3 text-center">
            <div className="col-md-4">
              <div className="border rounded-3 p-3 h-100">
                <FaShieldAlt className="gs-text-teal mb-2" size={24} />
                <h6 className="fw-bold gs-text-primary">React + Bootstrap 5</h6>
                <p className="small text-muted mb-0">
                  Responsive SPA with React Router DOM, centralized Axios client, and
                  role-aware dashboards.
                </p>
              </div>
            </div>
            <div className="col-md-4">
              <div className="border rounded-3 p-3 h-100">
                <FaServer className="gs-text-primary mb-2" size={24} />
                <h6 className="fw-bold gs-text-primary">Spring Boot 3 + Security 6</h6>
                <p className="small text-muted mb-0">
                  REST APIs with JWT authentication, pessimistic/optimistic locking, and
                  strict server-side authorization.
                </p>
              </div>
            </div>
            <div className="col-md-4">
              <div className="border rounded-3 p-3 h-100">
                <FaDatabase className="gs-text-teal mb-2" size={24} />
                <h6 className="fw-bold gs-text-primary">MySQL 8 + Hibernate JPA</h6>
                <p className="small text-muted mb-0">
                  Normalized relational schema with foreign keys, status history,
                  notifications, and audit logs.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
