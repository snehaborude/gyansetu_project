import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FaBook,
  FaBuilding,
  FaCheckCircle,
  FaClipboardList,
  FaClock,
  FaDownload,
  FaExternalLinkAlt,
  FaHandHoldingHeart,
  FaPlusCircle,
  FaUsers,
} from 'react-icons/fa';
import {
  createCategory,
  getAdminStats,
  getAllBooksAdmin,
  getAllRequestsAdmin,
  getAllUsers,
  getPendingNgos,
} from '../../api/adminApi';
import { extractErrorMessage } from '../../api/axiosInstance';
import {
  BarChartCard,
  buildLast6MonthsSeries,
  DonutChartCard,
  MonthlyColumnChart,
  StatKpiCard,
} from '../../components/AnalyticsCharts';
import Loading from '../../components/Loading';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { downloadCsv } from '../../utils/csvExport';

export default function AdminDashboard() {
  const { toast } = useToast();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [books, setBooks] = useState([]);
  const [pendingNgos, setPendingNgos] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catSubmitting, setCatSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError('');
      try {
        const [statsData, usersData, booksData, pendingData, requestsData] =
          await Promise.all([
            getAdminStats(),
            getAllUsers(),
            getAllBooksAdmin(),
            getPendingNgos(),
            getAllRequestsAdmin(),
          ]);
        setStats(statsData);
        setUsers(usersData || []);
        setBooks(booksData || []);
        setPendingNgos(pendingData || []);
        setRequests(requestsData || []);
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load admin dashboard statistics.'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!catName.trim() || catName.trim().length < 2) {
      toast.warning('Category name must be at least 2 characters.');
      return;
    }
    setCatSubmitting(true);
    try {
      const created = await createCategory({
        name: catName.trim(),
        description: catDesc.trim() || null,
      });
      toast.success(`Category "${created.name}" created successfully.`);
      setCatName('');
      setCatDesc('');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not create category.'));
    } finally {
      setCatSubmitting(false);
    }
  };

  if (loading) return <Loading message="Loading Admin Dashboard..." />;

  const donorCount = users.filter((u) => u.role === 'DONOR').length;
  const monthlyRequests = buildLast6MonthsSeries(requests, (r) => r.createdAt);

  const reqStatusSegments = [
    { label: 'Pending', value: requests.filter((r) => r.status === 'PENDING').length, color: '#d97706' },
    { label: 'Accepted', value: requests.filter((r) => r.status === 'ACCEPTED').length, color: '#0f2942' },
    { label: 'Picked Up', value: requests.filter((r) => r.status === 'PICKED_UP').length, color: '#0284c7' },
    { label: 'Delivered', value: requests.filter((r) => r.status === 'DELIVERED').length, color: '#0d9488' },
    {
      label: 'Rejected / Cancelled',
      value: requests.filter((r) => r.status === 'REJECTED' || r.status === 'CANCELLED').length,
      color: '#94a3b8',
    },
  ];

  // Real category counts computed from loaded books
  const catCountsMap = new Map();
  books.forEach((b) => {
    const key = b.categoryName || 'Uncategorized';
    catCountsMap.set(key, (catCountsMap.get(key) || 0) + 1);
  });
  const topCategories = Array.from(catCountsMap.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  const handleExportSummary = () => {
    if (!stats) return;
    downloadCsv(
      'gyansetu-impact-summary.csv',
      ['Metric', 'Value'],
      [
        ['Total Users', stats.totalUsers],
        ['Total Donors', donorCount],
        ['Total NGOs', stats.totalNgos],
        ['Verified NGOs', stats.verifiedNgos],
        ['Pending NGOs', stats.pendingNgos],
        ['Total Books', stats.totalBooks],
        ['Available Books', stats.availableBooks],
        ['Total Requests', stats.totalRequests],
        ['Pending Requests', stats.pendingRequests],
        ['Delivered Donations', stats.deliveredRequests],
        ['Exported At', new Date().toISOString()],
      ]
    );
    toast.success('Impact summary CSV downloaded.');
  };

  const handleExportBooks = () => {
    downloadCsv(
      'gyansetu-books-report.csv',
      ['ID', 'Title', 'Author', 'ISBN', 'Category', 'Condition', 'Quantity', 'Status', 'City', 'State'],
      books.map((b) => [
        b.id,
        b.title,
        b.author,
        b.isbn,
        b.categoryName,
        b.bookCondition,
        b.quantity,
        b.status,
        b.pickupCity,
        b.pickupState,
      ])
    );
    toast.success('Books report CSV downloaded.');
  };

  const handleExportRequests = () => {
    downloadCsv(
      'gyansetu-requests-report.csv',
      ['ID', 'Book Title', 'NGO', 'Donor', 'Status', 'Created At'],
      requests.map((r) => [
        r.id,
        r.bookTitle,
        r.ngoOrganizationName,
        r.donorName,
        r.status,
        r.createdAt,
      ])
    );
    toast.success('Donation requests CSV downloaded.');
  };

  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
  const swaggerUrl = `${apiBase.replace(/\/api\/v1\/?$/, '')}/swagger-ui.html`;

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="fw-bold gs-text-primary mb-1">Admin Dashboard</h2>
          <p className="text-muted small mb-0">
            Platform analytics, NGO verification queue, user moderation, and full audit control.
          </p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <button
            type="button"
            className="btn gs-btn-outline-navy btn-sm px-3"
            onClick={handleExportSummary}
          >
            <FaDownload className="me-1" />
            Summary CSV
          </button>
          <button
            type="button"
            className="btn gs-btn-outline-navy btn-sm px-3"
            onClick={handleExportBooks}
          >
            <FaDownload className="me-1" />
            Books CSV
          </button>
          <button
            type="button"
            className="btn gs-btn-outline-navy btn-sm px-3"
            onClick={handleExportRequests}
          >
            <FaDownload className="me-1" />
            Requests CSV
          </button>
          <a
            href={swaggerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn gs-btn-outline-navy btn-sm px-3"
          >
            <FaExternalLinkAlt className="me-1" />
            API Docs
          </a>
          <Link to="/admin/ngos" className="btn gs-btn-accent btn-sm px-3">
            <FaCheckCircle className="me-1" />
            Verify NGOs ({stats?.pendingNgos ?? 0})
          </Link>
          <Link to="/admin/users" className="btn gs-btn-outline-navy btn-sm px-3">
            <FaUsers className="me-1" />
            Users
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-danger small">{error}</div>}

      {/* Full 8 KPI Grid */}
      {stats && (
        <div className="row g-3 mb-4">
          <div className="col-6 col-xl-3">
            <StatKpiCard label="Total Users" value={stats.totalUsers} icon={FaUsers} tone="navy" />
          </div>
          <div className="col-6 col-xl-3">
            <StatKpiCard label="Total Donors" value={donorCount} icon={FaHandHoldingHeart} tone="teal" />
          </div>
          <div className="col-6 col-xl-3">
            <StatKpiCard
              label="Total NGOs"
              value={stats.totalNgos}
              subtext={`${stats.verifiedNgos} verified`}
              icon={FaBuilding}
              tone="navy"
            />
          </div>
          <div className="col-6 col-xl-3">
            <StatKpiCard
              label="Pending Applications"
              value={stats.pendingNgos}
              subtext="Needs admin review"
              icon={FaClock}
              tone="amber"
            />
          </div>
          <div className="col-6 col-xl-3">
            <StatKpiCard
              label="Total Books"
              value={stats.totalBooks}
              subtext={`${stats.availableBooks} open`}
              icon={FaBook}
              tone="teal"
            />
          </div>
          <div className="col-6 col-xl-3">
            <StatKpiCard
              label="Verified NGOs"
              value={stats.verifiedNgos}
              subtext="Can request books"
              icon={FaCheckCircle}
              tone="emerald"
            />
          </div>
          <div className="col-6 col-xl-3">
            <StatKpiCard
              label="Total Requests"
              value={stats.totalRequests}
              subtext={`${stats.pendingRequests} pending`}
              icon={FaClipboardList}
              tone="navy"
            />
          </div>
          <div className="col-6 col-xl-3">
            <StatKpiCard
              label="Completed Donations"
              value={stats.deliveredRequests}
              subtext="Delivery confirmed"
              icon={FaCheckCircle}
              tone="emerald"
            />
          </div>
        </div>
      )}

      {/* Analytics Charts */}
      <div className="row g-4 mb-4">
        <div className="col-lg-6">
          <MonthlyColumnChart
            title="Monthly Donation Requests (Last 6 Months)"
            subtitle="Calculated from live donation_requests timestamps."
            data={monthlyRequests}
            emptyMessage="No donation requests recorded in the last 6 months."
          />
        </div>
        <div className="col-lg-6">
          <DonutChartCard
            title="Request Lifecycle Distribution"
            subtitle="Live breakdown across every donation request status."
            segments={reqStatusSegments}
            emptyMessage="No donation requests recorded yet."
          />
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="gs-card p-4 mb-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold gs-text-primary fs-6 mb-0">Pending NGO Applications</h5>
              <Link to="/admin/ngos" className="small gs-text-teal text-decoration-none fw-semibold">
                Review All
              </Link>
            </div>
            {pendingNgos.length === 0 ? (
              <p className="text-muted small mb-0">No NGO applications waiting for review.</p>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover table-sm align-middle mb-0">
                  <thead>
                    <tr className="small text-muted">
                      <th>Organization</th>
                      <th>Type</th>
                      <th>City</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingNgos.slice(0, 5).map((ngo) => (
                      <tr key={ngo.id}>
                        <td className="fw-semibold">{ngo.organizationName}</td>
                        <td className="small">{ngo.organizationType}</td>
                        <td className="small">{ngo.city || '—'}</td>
                        <td>
                          <StatusBadge status={ngo.verificationStatus} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <BarChartCard
            title="Books by Category"
            subtitle="Top categories based on actual donated books."
            data={topCategories}
            emptyMessage="No books listed yet."
          />
        </div>

        <div className="col-lg-5">
          <div className="gs-card p-4 mb-4">
            <h5 className="fw-bold gs-text-primary fs-6 mb-3 d-flex align-items-center gap-2">
              <FaPlusCircle className="gs-text-teal" />
              Quick Add Book Category
            </h5>
            <form onSubmit={handleCreateCategory}>
              <div className="mb-2">
                <label htmlFor="catName" className="form-label small fw-semibold mb-1">
                  Category Name *
                </label>
                <input
                  id="catName"
                  type="text"
                  className="form-control form-control-sm"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g., Engineering Textbooks"
                />
              </div>
              <div className="mb-3">
                <label htmlFor="catDesc" className="form-label small fw-semibold mb-1">
                  Description
                </label>
                <input
                  id="catDesc"
                  type="text"
                  className="form-control form-control-sm"
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Optional short description"
                />
              </div>
              <button
                type="submit"
                className="btn gs-btn-primary btn-sm w-100"
                disabled={catSubmitting}
              >
                {catSubmitting ? 'Creating...' : 'Create Category'}
              </button>
            </form>
          </div>

          <div className="gs-card p-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold gs-text-primary fs-6 mb-0">Recent Requests</h5>
              <Link to="/admin/requests" className="small gs-text-teal text-decoration-none fw-semibold">
                View All
              </Link>
            </div>
            {requests.length === 0 ? (
              <p className="text-muted small mb-0">No donation requests recorded yet.</p>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover table-sm align-middle mb-0">
                  <thead>
                    <tr className="small text-muted">
                      <th>Book</th>
                      <th>NGO</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.slice(0, 5).map((req) => (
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
      </div>
    </div>
  );
}
