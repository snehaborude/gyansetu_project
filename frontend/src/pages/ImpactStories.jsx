import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FaBookOpen,
  FaBuilding,
  FaCheckCircle,
  FaHeart,
  FaMapMarkerAlt,
  FaUsers,
} from 'react-icons/fa';
import { extractErrorMessage } from '../api/axiosInstance';
import { getPublicStats, getPublicStories } from '../api/publicApi';
import studentsSharingImg from '../assets/students-sharing.jpg';
import EmptyState from '../components/EmptyState';
import PageBanner from '../components/PageBanner';
import { SkeletonGrid } from '../components/SkeletonCard';

export default function ImpactStories() {
  const [stories, setStories] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError('');
      try {
        const [storiesData, statsData] = await Promise.all([
          getPublicStories(24),
          getPublicStats(),
        ]);
        setStories(storiesData || []);
        setStats(statsData);
      } catch (err) {
        setError(
          extractErrorMessage(
            err,
            'Could not load live impact stories. Ensure Spring Boot backend is running.'
          )
        );
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div>
      <PageBanner
        badge="Real Outcomes"
        title="Impact Stories"
        subtitle="Every confirmed delivery represents books placed into the hands of real students, schools, and community readers."
      />

      <div className="container py-5">
        {/* Highlight Feature */}
        <div className="gs-card overflow-hidden mb-5">
          <div className="row g-0 align-items-center">
            <div className="col-lg-6">
              <img
                src={studentsSharingImg}
                alt="Students sorting donated textbooks"
                style={{ width: '100%', height: 320, objectFit: 'cover', display: 'block' }}
              />
            </div>
            <div className="col-lg-6 p-4 p-lg-5">
              <span className="gs-badge-teal mb-2">Live Impact Summary</span>
              <h3 className="fw-bold gs-text-primary mb-3">
                Verified Giving, Measurable Reach
              </h3>
              <div className="row g-3">
                <div className="col-6">
                  <div className="p-3 rounded-3 bg-light">
                    <FaCheckCircle className="gs-text-teal mb-1" />
                    <div className="fs-4 fw-bold gs-text-primary">
                      {stats ? stats.completedDonations : '—'}
                    </div>
                    <div className="small text-muted">Completed Donations</div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="p-3 rounded-3 bg-light">
                    <FaBookOpen className="gs-text-primary mb-1" />
                    <div className="fs-4 fw-bold gs-text-primary">
                      {stats ? stats.deliveredCopies : '—'}
                    </div>
                    <div className="small text-muted">Copies Delivered</div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="p-3 rounded-3 bg-light">
                    <FaBuilding className="gs-text-teal mb-1" />
                    <div className="fs-4 fw-bold gs-text-primary">
                      {stats ? stats.verifiedNgos : '—'}
                    </div>
                    <div className="small text-muted">Verified NGOs</div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="p-3 rounded-3 bg-light">
                    <FaUsers className="gs-text-primary mb-1" />
                    <div className="fs-4 fw-bold gs-text-primary">
                      {stats ? stats.totalDonors : '—'}
                    </div>
                    <div className="small text-muted">Active Donors</div>
                  </div>
                </div>
                <div className="col-12">
                  <div
                    className="p-3 rounded-3 d-flex justify-content-between align-items-center"
                    style={{ backgroundColor: 'rgba(13, 148, 136, 0.09)' }}
                  >
                    <div>
                      <div className="small fw-semibold gs-text-teal">
                        Estimated Beneficiaries
                      </div>
                      <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                        Estimated at ~3 students/readers per delivered copy
                      </div>
                    </div>
                    <div className="fs-3 fw-bold gs-text-primary">
                      {stats
                        ? (stats.estimatedBeneficiaries ?? stats.deliveredCopies * 3)
                        : '—'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {error && <div className="alert alert-danger small">{error}</div>}

        <h3 className="fw-bold gs-text-primary mb-4">Completed Handovers</h3>

        {loading ? (
          <SkeletonGrid count={6} colClass="col-md-6 col-lg-4" />
        ) : stories.length === 0 ? (
          <EmptyState
            icon={FaHeart}
            title="No completed deliveries recorded yet"
            description="As soon as donors complete pickups and verified NGOs confirm delivery, those real stories will appear here automatically."
            action={
              <Link to="/explore-books" className="btn gs-btn-accent btn-sm px-4">
                Explore Available Books
              </Link>
            }
          />
        ) : (
          <div className="row g-4">
            {stories.map((story) => (
              <div className="col-md-6 col-lg-4" key={story.requestId}>
                <div className="gs-card gs-card-hover p-4 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <span className="badge gs-bg-teal-soft gs-text-teal">
                        {story.categoryName || 'General'}
                      </span>
                      <span className="small text-muted">
                        {story.deliveredAt
                          ? new Date(story.deliveredAt).toLocaleDateString()
                          : ''}
                      </span>
                    </div>
                    <h5 className="fw-bold gs-text-primary fs-6 mb-2">{story.bookTitle}</h5>
                    <p className="small text-muted mb-3">
                      {story.note ||
                        `Successfully donated by ${story.donorName || 'a donor'} and confirmed by ${story.ngoOrganizationName}.`}
                    </p>
                  </div>
                  <div className="border-top pt-3 small">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <strong className="gs-text-primary">{story.ngoOrganizationName}</strong>
                      <span className="badge bg-light text-dark border">
                        {story.ngoType || 'NGO'}
                      </span>
                    </div>
                    <div className="d-flex justify-content-between text-muted">
                      <span>
                        <FaMapMarkerAlt className="me-1 gs-text-teal" size={11} />
                        {[story.city, story.state].filter(Boolean).join(', ') || 'India'}
                      </span>
                      <span>Qty: {story.quantity || 1}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
