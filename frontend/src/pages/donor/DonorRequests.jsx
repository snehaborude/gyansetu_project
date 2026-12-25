import { useEffect, useState } from 'react';
import { FaCheck, FaHistory, FaTimes, FaTruck } from 'react-icons/fa';
import { extractErrorMessage } from '../../api/axiosInstance';
import {
  acceptDonationRequest,
  getDonorRequests,
  getRequestHistory,
  markRequestPickedUp,
  rejectDonationRequest,
} from '../../api/requestApi';
import ActionModal from '../../components/ActionModal';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import StatusBadge from '../../components/StatusBadge';
import TimelineModal from '../../components/TimelineModal';
import TrackingStepper from '../../components/TrackingStepper';
import { useToast } from '../../context/ToastContext';

export default function DonorRequests() {
  const { toast } = useToast();
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [actionState, setActionState] = useState({ open: false, type: null, req: null });
  const [historyData, setHistoryData] = useState({ open: false, requestId: null, items: [] });

  const loadRequests = async () => {
    setLoading(true);
    setError('');
    try {
      setRequests((await getDonorRequests()) || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load incoming requests.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const handleConfirmAction = async (note) => {
    const { type, req } = actionState;
    if (!req) return;
    setBusyId(req.id);
    try {
      if (type === 'ACCEPT') {
        await acceptDonationRequest(req.id, note);
        toast.success(`Request #${req.id} accepted! Competing pending requests were closed.`);
      } else if (type === 'REJECT') {
        await rejectDonationRequest(req.id, note || 'Request declined by donor.');
        toast.info(`Request #${req.id} rejected.`);
      } else if (type === 'PICKUP') {
        await markRequestPickedUp(req.id, note || 'Handed over for pickup.');
        toast.success(`"${req.bookTitle}" marked as PICKED UP.`);
      }
      setActionState({ open: false, type: null, req: null });
      await loadRequests();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Action could not be completed.'));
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

  if (loading) return <Loading message="Loading incoming requests..." />;

  const filtered = statusFilter
    ? requests.filter((r) => r.status === statusFilter)
    : requests;

  const modalConfig = {
    ACCEPT: {
      title: `Accept Request #${actionState.req?.id}`,
      description: `Approving ${actionState.req?.ngoOrganizationName} for "${actionState.req?.bookTitle}" will atomically reject any other competing pending requests.`,
      confirmLabel: 'Accept Request',
      confirmVariant: 'success',
      noteLabel: 'Pickup Instructions / Note (Optional)',
      notePlaceholder: 'e.g., Available for pickup weekdays after 5 PM',
      initialNote: '',
    },
    REJECT: {
      title: `Reject Request #${actionState.req?.id}`,
      description: `Provide a helpful reason for ${actionState.req?.ngoOrganizationName}. If no other pending requests remain, the book returns to AVAILABLE.`,
      confirmLabel: 'Reject Request',
      confirmVariant: 'danger',
      noteLabel: 'Rejection Reason (Optional)',
      notePlaceholder: 'e.g., Already promised locally',
      initialNote: '',
    },
    PICKUP: {
      title: `Mark Book Picked Up — Request #${actionState.req?.id}`,
      description: `Confirm that "${actionState.req?.bookTitle}" has been handed over to ${actionState.req?.ngoOrganizationName}.`,
      confirmLabel: 'Confirm Pickup',
      confirmVariant: 'accent',
      noteLabel: 'Pickup Remarks (Optional)',
      notePlaceholder: 'Handed over to NGO volunteer',
      initialNote: 'Handed over to NGO volunteer',
    },
  }[actionState.type];

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 className="fw-bold gs-text-primary mb-1">Incoming NGO Requests</h3>
          <p className="text-muted small mb-0">
            Review verified NGO requests, accept the best match, and track pickup handover.
          </p>
        </div>
        <select
          className="form-select form-select-sm w-auto"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses ({requests.length})</option>
          <option value="PENDING">PENDING</option>
          <option value="ACCEPTED">ACCEPTED</option>
          <option value="PICKED_UP">PICKED UP</option>
          <option value="DELIVERED">DELIVERED</option>
          <option value="REJECTED">REJECTED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
      </div>

      {error && <div className="alert alert-danger small">{error}</div>}

      {filtered.length === 0 ? (
        <EmptyState
          title="No requests to show"
          description="Incoming requests from verified NGOs for your donated books will appear here."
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
                    Requested by <strong>{req.ngoOrganizationName}</strong>
                  </div>
                  {req.requestMessage && (
                    <div className="small text-muted mt-1 fst-italic">
                      &ldquo;{req.requestMessage}&rdquo;
                    </div>
                  )}
                </div>

                <div className="d-flex flex-wrap gap-2">
                  {req.status === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-success btn-sm px-3"
                        disabled={busyId === req.id}
                        onClick={() =>
                          setActionState({ open: true, type: 'ACCEPT', req })
                        }
                      >
                        <FaCheck className="me-1" />
                        Accept
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm px-3"
                        disabled={busyId === req.id}
                        onClick={() =>
                          setActionState({ open: true, type: 'REJECT', req })
                        }
                      >
                        <FaTimes className="me-1" />
                        Reject
                      </button>
                    </>
                  )}
                  {req.status === 'ACCEPTED' && (
                    <button
                      type="button"
                      className="btn gs-btn-accent btn-sm px-3"
                      disabled={busyId === req.id}
                      onClick={() =>
                        setActionState({ open: true, type: 'PICKUP', req })
                      }
                    >
                      <FaTruck className="me-1" />
                      Mark Picked Up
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

      {modalConfig && (
        <ActionModal
          open={actionState.open}
          title={modalConfig.title}
          description={modalConfig.description}
          confirmLabel={modalConfig.confirmLabel}
          confirmVariant={modalConfig.confirmVariant}
          showNoteInput
          noteLabel={modalConfig.noteLabel}
          notePlaceholder={modalConfig.notePlaceholder}
          initialNote={modalConfig.initialNote}
          busy={busyId === actionState.req?.id}
          onConfirm={handleConfirmAction}
          onClose={() => setActionState({ open: false, type: null, req: null })}
        />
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
