import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FaBell,
  FaBook,
  FaBookMedical,
  FaCheck,
  FaCheckCircle,
  FaClock,
  FaLayerGroup,
} from 'react-icons/fa';
import { extractErrorMessage } from '../../api/axiosInstance';
import { getMyBooks } from '../../api/bookApi';
import { getDonorRequests } from '../../api/requestApi';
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

export default function DonorDashboard() {
  const { toast } = useToast();
  const [books, setBooks] = useState([]);
  const [requests, setRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = async () => {
    setLoading(true);
    setError('');
    try {
      const [booksData, requestsData, notifData] = await Promise.all([
        getMyBooks(),
        getDonorRequests(),
        getMyNotifications(),
      ]);
      setBooks(booksData || []);
      setRequests(requestsData || []);
      setNotifications(notifData || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load donor dashboard data.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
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

  if (loading) return <Loading message="Loading Donor Dashboard..." />;

  const availableCount = books.filter(
    (b) => b.status === 'AVAILABLE' || b.status === 'REQUESTED'
  ).length;
  const pendingReqCount = requests.filter((r) => r.status === 'PENDING').length;
  const inProgressCount = books.filter(
    (b) => b.status === 'ACCEPTED' || b.status === 'PICKED_UP'
  ).length;
  const deliveredCount = books.filter((b) => b.status === 'DELIVERED').length;
  const cancelledCount = books.filter((b) => b.status === 'CANCELLED').length;
  const totalCopies = books.reduce((sum, b) => sum + (Number(b.quantity) || 1), 0);

  const bookSegments = [
    { label: 'Available / Requested', value: availableCount, color: '#0d9488' },
    { label: 'Accepted / Picked Up', value: inProgressCount, color: '#0f2942' },
    { label: 'Delivered', value: deliveredCount, color: '#059669' },
    { label: 'Cancelled', value: cancelledCount, color: '#94a3b8' },
  ];

  const monthlyListings = buildLast6MonthsSeries(books, (b) => b.createdAt);

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="fw-bold gs-text-primary mb-1">Donor Dashboard</h2>
          <p className="text-muted small mb-0">
            Track your {totalCopies} donated book cop{totalCopies === 1 ? 'y' : 'ies'}, incoming
            NGO requests, and deliveries.
          </p>
        </div>
        <Link to="/donor/add-book" className="btn gs-btn-accent px-3">
          <FaBookMedical className="me-2" />
          Donate a Book
        </Link>
      </div>

      {error && <div className="alert alert-danger small">{error}</div>}

      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-xl-3">
          <StatKpiCard
            label="Total Donated Books"
            value={books.length}
            subtext={`${totalCopies} total cop${totalCopies === 1 ? 'y' : 'ies'}`}
            icon={FaBook}
            tone="navy"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatKpiCard
            label="Available Books"
            value={availableCount}
            subtext="Open for verified NGOs"
            icon={FaLayerGroup}
            tone="teal"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatKpiCard
            label="Pending Requests"
            value={pendingReqCount}
            subtext="Awaiting your decision"
            icon={FaClock}
            tone="amber"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatKpiCard
            label="Completed Donations"
            value={deliveredCount}
            subtext="Confirmed by NGOs"
            icon={FaCheckCircle}
            tone="emerald"
          />
        </div>
      </div>

      {/* Live Visual Analytics */}
      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <MonthlyColumnChart
            title="Books Listed (Last 6 Months)"
            subtitle="Computed directly from your real donation listings."
            data={monthlyListings}
            emptyMessage="Add your first book to see monthly donation activity."
          />
        </div>
        <div className="col-lg-5">
          <DonutChartCard
            title="Book Status Breakdown"
            subtitle="Live lifecycle distribution across your listings."
            segments={bookSegments}
            emptyMessage="No books listed yet."
          />
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="gs-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold gs-text-primary fs-6 mb-0">Recent Incoming Requests</h5>
              <Link to="/donor/requests" className="small gs-text-teal text-decoration-none fw-semibold">
                Manage All
              </Link>
            </div>
            {requests.length === 0 ? (
              <p className="text-muted small mb-0">
                No NGO requests received yet. List books to start receiving requests.
              </p>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover table-sm align-middle mb-0">
                  <thead>
                    <tr className="text-muted small">
                      <th>Book</th>
                      <th>NGO</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.slice(0, 6).map((req) => (
                      <tr key={req.id}>
                        <td className="fw-medium">{req.bookTitle}</td>
                        <td className="small">{req.ngoOrganizationName}</td>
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
                Recent Notifications
              </h5>
              <Link to="/donor/notifications" className="small gs-text-teal text-decoration-none fw-semibold">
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
