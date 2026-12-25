import { useEffect, useState } from 'react';
import { FaClipboardList, FaHistory } from 'react-icons/fa';
import { getAllRequestsAdmin } from '../../api/adminApi';
import { extractErrorMessage } from '../../api/axiosInstance';
import { getRequestHistory } from '../../api/requestApi';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import StatusBadge from '../../components/StatusBadge';
import TimelineModal from '../../components/TimelineModal';
import TrackingStepper from '../../components/TrackingStepper';

export default function ManageRequests() {
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [historyData, setHistoryData] = useState({ open: false, requestId: null, items: [] });

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError('');
      try {
        setRequests((await getAllRequestsAdmin()) || []);
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load donation requests.'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleViewHistory = async (requestId) => {
    try {
      const items = await getRequestHistory(requestId);
      setHistoryData({ open: true, requestId, items });
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load request history.'));
    }
  };

  const filteredRequests = requests.filter((r) => {
    const matchesStatus = !statusFilter || r.status === statusFilter;
    const term = search.trim().toLowerCase();
    const matchesSearch =
      !term ||
      r.bookTitle?.toLowerCase().includes(term) ||
      r.donorName?.toLowerCase().includes(term) ||
      r.ngoOrganizationName?.toLowerCase().includes(term);
    return matchesStatus && matchesSearch;
  });

  if (loading) return <Loading message="Loading donation requests..." />;

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 className="fw-bold gs-text-primary mb-1">Manage Donation Requests</h3>
          <p className="text-muted small mb-0">
            Audit every donation request lifecycle across all donors and verified NGOs.
          </p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <input
            type="text"
            className="form-control form-control-sm w-auto"
            placeholder="Search book, donor, NGO..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-select form-select-sm w-auto"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="ACCEPTED">ACCEPTED</option>
            <option value="PICKED_UP">PICKED UP</option>
            <option value="DELIVERED">DELIVERED</option>
            <option value="REJECTED">REJECTED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
        </div>
      </div>

      {error && <div className="alert alert-danger small">{error}</div>}

      {filteredRequests.length === 0 ? (
        <EmptyState
          icon={FaClipboardList}
          title="No donation requests matched"
          description="Try clearing search keywords or switching the status filter."
        />
      ) : (
        <div className="d-flex flex-column gap-3">
          {filteredRequests.map((req) => (
            <div className="gs-card p-3 p-md-4" key={req.id}>
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                <div>
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <span className="small text-muted fw-semibold">#{req.id}</span>
                    <StatusBadge status={req.status} />
                  </div>
                  <h5 className="fw-bold gs-text-primary fs-6 mb-1">{req.bookTitle}</h5>
                  <div className="small text-secondary">
                    Donor: <strong>{req.donorName || '—'}</strong> → NGO:{' '}
                    <strong>{req.ngoOrganizationName || '—'}</strong>
                  </div>
                </div>
                <div className="d-flex align-items-center gap-3">
                  <span className="small text-muted">
                    {new Date(req.updatedAt).toLocaleDateString()}
                  </span>
                  <button
                    type="button"
                    className="btn gs-btn-outline-navy btn-sm px-3"
                    onClick={() => handleViewHistory(req.id)}
                  >
                    <FaHistory className="me-1" />
                    Audit Timeline
                  </button>
                </div>
              </div>
              <div className="border-top pt-3">
                <TrackingStepper status={req.status} />
              </div>
            </div>
          ))}
        </div>
      )}

      <TimelineModal
        open={historyData.open}
        requestId={historyData.requestId}
        items={historyData.items}
        onClose={() => setHistoryData({ open: false, requestId: null, items: [] })}
      />
    </div>
  );
}
