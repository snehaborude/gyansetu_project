import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaAward, FaCheckDouble, FaClipboardList, FaHistory } from 'react-icons/fa';
import { extractErrorMessage } from '../../api/axiosInstance';
import {
  confirmRequestDelivery,
  getMyRequests,
  getRequestHistory,
} from '../../api/requestApi';
import ActionModal from '../../components/ActionModal';
import CertificateModal from '../../components/CertificateModal';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import StatusBadge from '../../components/StatusBadge';
import TimelineModal from '../../components/TimelineModal';
import TrackingStepper from '../../components/TrackingStepper';
import { useToast } from '../../context/ToastContext';

export default function MyRequests() {
  const { toast } = useToast();
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [profileMissing, setProfileMissing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [deliveryTarget, setDeliveryTarget] = useState(null);
  const [historyData, setHistoryData] = useState({ open: false, requestId: null, items: [] });
  const [certRequest, setCertRequest] = useState(null);

  const loadRequests = async () => {
    setLoading(true);
    setError('');
    try {
      setRequests((await getMyRequests()) || []);
      setProfileMissing(false);
    } catch (err) {
      if (err?.response?.status === 404) {
        setRequests([]);
        setProfileMissing(true);
      } else {
        setError(extractErrorMessage(err, 'Failed to load your donation requests.'));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const handleConfirmDelivery = async (note) => {
    if (!deliveryTarget) return;
    setBusyId(deliveryTarget.id);
    try {
      await confirmRequestDelivery(deliveryTarget.id, note || 'Books received in good condition.');
      toast.success(`Delivery confirmed for "${deliveryTarget.bookTitle}"!`);
      setDeliveryTarget(null);
      await loadRequests();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not confirm delivery.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleViewHistory = async (requestId) => {
    try {
      const items = await getRequestHistory(requestId);
      setHistoryData({ open: true, requestId, items });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not load request history.'));
    }
  };

  if (loading) return <Loading message="Loading your requests..." />;

  const filtered = statusFilter
    ? requests.filter((r) => r.status === statusFilter)
    : requests;

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 className="fw-bold gs-text-primary mb-1">My Donation Requests</h3>
          <p className="text-muted small mb-0">
            Track request progress from PENDING to DELIVERED and confirm receipt after pickup.
          </p>
        </div>
        <div className="d-flex gap-2">
          <select
            className="form-select form-select-sm w-auto"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All ({requests.length})</option>
            <option value="PENDING">PENDING</option>
            <option value="ACCEPTED">ACCEPTED</option>
            <option value="PICKED_UP">PICKED UP</option>
            <option value="DELIVERED">DELIVERED</option>
            <option value="REJECTED">REJECTED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
          <Link to="/ngo/browse-books" className="btn gs-btn-accent btn-sm px-3">
            Browse Books
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-danger small">{error}</div>}
      {profileMissing && (
        <div className="alert alert-warning small">
          Please complete your{' '}
          <Link to="/ngo/profile" className="fw-semibold alert-link">
            NGO Profile
          </Link>{' '}
          first to submit and track donation requests.
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={FaClipboardList}
          title="No donation requests yet"
          description="Browse available donated books to send a request once your NGO profile is verified."
          action={
            <Link to="/ngo/browse-books" className="btn gs-btn-accent btn-sm px-4">
              Browse Books
            </Link>
          }
        />
      ) : (
        <div className="d-flex flex-column gap-3">
          {filtered.map((req) => (
            <div className="gs-card p-3 p-md-4" key={req.id}>
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
                <div>
                  <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                    <span className="text-muted small fw-semibold">#{req.id}</span>
                    <StatusBadge status={req.status} />
                  </div>
                  <h5 className="fw-bold gs-text-primary fs-6 mb-1">{req.bookTitle}</h5>
                  <div className="small text-secondary">
                    Donor: <strong>{req.donorName || '—'}</strong>
                  </div>
                  {req.donorResponseNote && (
                    <div className="small text-muted mt-1">
                      <strong>Donor note:</strong> {req.donorResponseNote}
                    </div>
                  )}
                  {req.rejectionReason && (
                    <div className="small text-danger mt-1">
                      <strong>Reason:</strong> {req.rejectionReason}
                    </div>
                  )}
                </div>

                <div className="d-flex flex-wrap gap-2">
                  {req.status === 'PICKED_UP' && (
                    <button
                      type="button"
                      className="btn btn-success btn-sm px-3"
                      disabled={busyId === req.id}
                      onClick={() => setDeliveryTarget(req)}
                    >
                      <FaCheckDouble className="me-1" />
                      Confirm Delivery
                    </button>
                  )}
                  {req.status === 'DELIVERED' && (
                    <button
                      type="button"
                      className="btn gs-btn-accent btn-sm px-3"
                      onClick={() => setCertRequest(req)}
                    >
                      <FaAward className="me-1" />
                      Certificate
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm px-3"
                    onClick={() => handleViewHistory(req.id)}
                  >
                    <FaHistory className="me-1" />
                    Timeline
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

      <ActionModal
        open={Boolean(deliveryTarget)}
        title={`Confirm Delivery — "${deliveryTarget?.bookTitle || ''}"`}
        description="Confirm that your organization has physically received this book donation. This permanently marks the donation as DELIVERED."
        confirmLabel="Confirm Received"
        confirmVariant="success"
        showNoteInput
        noteLabel="Delivery Confirmation Note (Optional)"
        notePlaceholder="Books received in good condition"
        initialNote="Books received in good condition"
        busy={busyId === deliveryTarget?.id}
        onConfirm={handleConfirmDelivery}
        onClose={() => setDeliveryTarget(null)}
      />

      <TimelineModal
        open={historyData.open}
        requestId={historyData.requestId}
        items={historyData.items}
        onClose={() => setHistoryData({ open: false, requestId: null, items: [] })}
      />

      <CertificateModal
        open={Boolean(certRequest)}
        request={certRequest}
        onClose={() => setCertRequest(null)}
      />
    </div>
  );
}
