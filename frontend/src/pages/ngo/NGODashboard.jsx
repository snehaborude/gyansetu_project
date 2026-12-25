import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FaBell,
  FaBookOpen,
  FaBuilding,
  FaCheck,
  FaCheckCircle,
  FaClipboardList,
  FaClock,
  FaExclamationTriangle,
  FaLightbulb,
  FaMapMarkerAlt,
  FaSearch,
  FaTruck,
} from 'react-icons/fa';
import { extractErrorMessage } from '../../api/axiosInstance';
import { getBrowseableBooks } from '../../api/bookApi';
import { getMyNgoProfile } from '../../api/ngoApi';
import { getMyRequests } from '../../api/requestApi';
import { getMyNotifications, markNotificationRead } from '../../api/userApi';
import {
  buildLast6MonthsSeries,
  DonutChartCard,
  MonthlyColumnChart,
  StatKpiCard,
} from '../../components/AnalyticsCharts';
import Loading from '../../components/Loading';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';

export default function NGODashboard() {
  const { toast } = useToast();
  const [profile, setProfile] = useState(null);
  const [profileMissing, setProfileMissing] = useState(false);
  const [requests, setRequests] = useState([]);
  const [availableBooks, setAvailableBooks] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const profilePromise = getMyNgoProfile()
        .then((data) => ({ ok: true, data }))
        .catch((err) => {
          if (err?.response?.status === 404) {
            return { ok: false, missing: true };
          }
          throw err;
        });

      const [profileRes, booksData, notifData] = await Promise.all([
        profilePromise,
        getBrowseableBooks(),
        getMyNotifications(),
      ]);

      if (profileRes.ok) {
        setProfile(profileRes.data);
        setProfileMissing(false);
        try {
          const reqs = await getMyRequests();
          setRequests(reqs || []);
        } catch (reqErr) {
          if (reqErr?.response?.status !== 403 && reqErr?.response?.status !== 404) {
            throw reqErr;
          }
          setRequests([]);
        }
      } else {
        setProfile(null);
        setProfileMissing(true);
        setRequests([]);
      }

      setAvailableBooks((booksData || []).filter((b) => b.status === 'AVAILABLE'));
      setNotifications(notifData || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load NGO dashboard data.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
      window.dispatchEvent(new Event('gyansetu:notifications-updated'));
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not update notification.'));
    }
  };

  if (loading) return <Loading message="Loading NGO Dashboard..." />;

  const status = profile?.verificationStatus;
  const pendingCount = requests.filter((r) => r.status === 'PENDING').length;
  const acceptedCount = requests.filter((r) => r.status === 'ACCEPTED').length;
  const pickedUpCount = requests.filter((r) => r.status === 'PICKED_UP').length;
  const deliveredCount = requests.filter((r) => r.status === 'DELIVERED').length;
  const closedCount = requests.filter(
    (r) => r.status === 'REJECTED' || r.status === 'CANCELLED'
  ).length;

  const statusSegments = [
    { label: 'Pending', value: pendingCount, color: '#d97706' },
    { label: 'Accepted', value: acceptedCount, color: '#0f2942' },
    { label: 'Picked Up', value: pickedUpCount, color: '#0284c7' },
    { label: 'Delivered', value: deliveredCount, color: '#0d9488' },
    { label: 'Rejected / Cancelled', value: closedCount, color: '#94a3b8' },
  ];

  const monthlyRequests = buildLast6MonthsSeries(requests, (r) => r.createdAt);
  const availableBooksCount = availableBooks.length;

  // Smart recommendations scored from real NGO city, past request categories, and quantity.
  const requestedBookIds = new Set(requests.map((r) => r.bookId));
  const preferredCategories = new Map();
  requests.forEach((r) => {
    const key = (r.categoryName || '').trim().toLowerCase();
    if (key) preferredCategories.set(key, (preferredCategories.get(key) || 0) + 1);
  });
  const ngoCity = (profile?.city || '').trim().toLowerCase();

  const recommendedBooks = availableBooks
    .filter((b) => !requestedBookIds.has(b.id))
    .map((b) => {
      let score = 0;
      const reasons = [];
      const bookCity = (b.pickupCity || '').trim().toLowerCase();
      const bookCat = (b.categoryName || '').trim().toLowerCase();

      if (ngoCity && bookCity && bookCity.includes(ngoCity)) {
        score += 5;
        reasons.push('Same city');
      }
      if (bookCat && preferredCategories.has(bookCat)) {
        score += 4 + Math.min(preferredCategories.get(bookCat), 3);
        reasons.push('Matches your request history');
      }
      if ((Number(b.quantity) || 1) >= 3) {
        score += 2;
        reasons.push(`${b.quantity} copies available`);
      }
      if (reasons.length === 0) {
        reasons.push('Recently donated');
      }
      return { ...b, score, reason: reasons.join(' · ') };
    })
    .sort((a, b) => b.score - a.score || (b.id || 0) - (a.id || 0))
    .slice(0, 3);

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="fw-bold gs-text-primary mb-1">NGO Dashboard</h2>
          <p className="text-muted small mb-0">
            Track your organization verification, browse {availableBooksCount} available books,
            and manage requests.
          </p>
        </div>
        <div className="d-flex gap-2">
          <Link to="/ngo/profile" className="btn gs-btn-outline-navy btn-sm px-3">
            <FaBuilding className="me-1" />
            {profileMissing ? 'Complete Profile' : 'NGO Profile'}
          </Link>
          <Link to="/ngo/browse-books" className="btn gs-btn-accent btn-sm px-3">
            <FaSearch className="me-1" />
            Browse Books
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-danger small">{error}</div>}

      {/* Verification Status Banner */}
      {profileMissing && (
        <div className="alert alert-warning d-flex align-items-start gap-2 small mb-4">
          <FaExclamationTriangle className="mt-1 flex-shrink-0" />
          <div>
            <strong>Organization profile required.</strong> Submit your NGO, school, or library
            details in{' '}
            <Link to="/ngo/profile" className="fw-semibold alert-link">
              NGO Profile
            </Link>{' '}
            so an administrator can verify your account before you request books.
          </div>
        </div>
      )}
      {status === 'PENDING' && (
        <div className="alert alert-info d-flex align-items-start gap-2 small mb-4">
          <FaClock className="mt-1 flex-shrink-0" />
          <div>
            <strong>Verification Pending.</strong> Your profile for{' '}
            <strong>{profile.organizationName}</strong> is under admin review. You can browse
            and bookmark books now; requesting unlocks once approved.
          </div>
        </div>
      )}
      {status === 'REJECTED' && (
        <div className="alert alert-danger d-flex align-items-start gap-2 small mb-4">
          <FaExclamationTriangle className="mt-1 flex-shrink-0" />
          <div>
            <strong>Verification Rejected.</strong>{' '}
            {profile.rejectionReason ? `Reason: ${profile.rejectionReason}` : ''}{' '}
            Update your details on{' '}
            <Link to="/ngo/profile" className="fw-semibold alert-link">
              NGO Profile
            </Link>
            .
          </div>
        </div>
      )}
      {status === 'VERIFIED' && (
        <div className="alert alert-success d-flex align-items-center justify-content-between gap-2 small mb-4 flex-wrap">
          <div className="d-flex align-items-center gap-2">
            <FaCheckCircle className="flex-shrink-0" />
            <span>
              <strong>Verified Organization:</strong> {profile.organizationName} is approved to
              request donated books.
            </span>
          </div>
          <span className="badge bg-success">VERIFIED</span>
        </div>
      )}

      {/* KPI Row */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-xl-3">
          <StatKpiCard
            label="Total Requested"
            value={requests.length}
            subtext={`${availableBooksCount} available books`}
            icon={FaClipboardList}
            tone="navy"
          />
        </div>
        <div className="col-6 col-xl-3">
          <StatKpiCard
            label="Pending Requests"
            value={pendingCount}
            subtext="Awaiting donor response"
            icon={FaClock}
            tone="amber"
          />
        </div>
        <div className="col-6 col-xl-3">
          <StatKpiCard
            label="Accepted / Picked Up"
            value={acceptedCount + pickedUpCount}
            subtext={`${pickedUpCount} in transit`}
            icon={FaTruck}
            tone="teal"
          />
        </div>
        <div className="col-6 col-xl-3">
          <StatKpiCard
            label="Completed Donations"
            value={deliveredCount}
            subtext="Delivery confirmed"
            icon={FaBookOpen}
            tone="emerald"
          />
        </div>
      </div>

      {/* Analytics Row */}
      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <MonthlyColumnChart
            title="Donation Requests (Last 6 Months)"
            subtitle="Live request timeline for your organization."
            data={monthlyRequests}
            emptyMessage="Submit a donation request to see monthly trends."
          />
        </div>
        <div className="col-lg-5">
          <DonutChartCard
            title="Request Status Distribution"
            subtitle="Breakdown across all submitted requests."
            segments={statusSegments}
            emptyMessage="No requests submitted yet."
          />
        </div>
      </div>

      {/* Smart Book Recommendations */}
      <div className="gs-card p-4 mb-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div>
            <h5 className="fw-bold gs-text-primary fs-6 mb-1 d-flex align-items-center gap-2">
              <FaLightbulb className="text-warning" />
              Smart Book Recommendations
            </h5>
            <p className="text-muted small mb-0">
              Ranked using your organization city, requested categories, and available quantity.
            </p>
          </div>
          <Link to="/ngo/browse-books" className="btn gs-btn-outline-navy btn-sm px-3">
            Explore All Books
          </Link>
        </div>

        {recommendedBooks.length === 0 ? (
          <p className="text-muted small mb-0">
            No additional available books to recommend right now. Check back as new donations arrive.
          </p>
        ) : (
          <div className="row g-3">
            {recommendedBooks.map((book) => (
              <div className="col-md-4" key={book.id}>
                <div className="p-3 rounded-3 border bg-light h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                      <span className="badge gs-bg-teal-soft gs-text-teal">
                        {book.categoryName || 'General'}
                      </span>
                      <span className="small text-muted">Qty: {book.quantity || 1}</span>
                    </div>
                    <h6 className="fw-bold gs-text-primary mb-1">{book.title}</h6>
                    <p className="small text-muted mb-2">{book.author || 'Unknown Author'}</p>
                    <div className="small text-secondary mb-2">
                      <FaMapMarkerAlt className="me-1 gs-text-teal" size={11} />
                      {book.pickupCity || 'City listed privately'}
                    </div>
                  </div>
                  <div className="border-top pt-2 d-flex justify-content-between align-items-center gap-2">
                    <span className="text-muted" style={{ fontSize: '0.73rem' }}>
                      {book.reason}
                    </span>
                    <Link
                      to={`/ngo/browse-books?search=${encodeURIComponent(book.title)}`}
                      className="btn gs-btn-accent btn-sm py-0 px-2 flex-shrink-0"
                    >
                      View
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Requests & Notifications */}
      <div className="row g-4">
        <div className="col-lg-7">
          <div className="gs-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold gs-text-primary fs-6 mb-0">Recent Donation Requests</h5>
              <Link to="/ngo/my-requests" className="small gs-text-teal text-decoration-none fw-semibold">
                Track All
              </Link>
            </div>
            {requests.length === 0 ? (
              <p className="text-muted small mb-0">
                {status === 'VERIFIED'
                  ? 'No donation requests yet. Browse books to submit your first request.'
                  : 'Once your organization is verified, your requests will appear here.'}
              </p>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover table-sm align-middle mb-0">
                  <thead>
                    <tr className="text-muted small">
                      <th>Book</th>
                      <th>Donor</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.slice(0, 6).map((req) => (
                      <tr key={req.id}>
                        <td className="fw-medium">{req.bookTitle}</td>
                        <td className="small">{req.donorName || '—'}</td>
                        <td>
                          <StatusBadge status={req.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-5">
          <div className="gs-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold gs-text-primary fs-6 mb-0 d-flex align-items-center gap-2">
                <FaBell className="gs-text-teal" />
                Notifications
              </h5>
              <Link to="/ngo/notifications" className="small gs-text-teal text-decoration-none fw-semibold">
                View All
              </Link>
            </div>
            {notifications.length === 0 ? (
              <p className="text-muted small mb-0">No notifications yet.</p>
            ) : (
              <div className="d-flex flex-column gap-2">
                {notifications.slice(0, 5).map((n) => (
                  <div
                    key={n.id}
                    className={`p-2 px-3 rounded-3 border small ${
                      n.read ? 'bg-light text-muted' : 'bg-white border-info'
                    }`}
                  >
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <strong className={n.read ? '' : 'gs-text-primary'}>{n.title}</strong>
                      {!n.read && (
                        <button
                          type="button"
                          className="btn btn-outline-primary btn-sm py-0 px-2"
                          onClick={() => handleMarkRead(n.id)}
                          title="Mark as read"
                        >
                          <FaCheck size={10} />
                        </button>
                      )}
                    </div>
                    <div className="mt-1">{n.message}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
