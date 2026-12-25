import { useCallback, useEffect, useState } from 'react';
import { FaBuilding, FaCheck, FaExternalLinkAlt, FaTimes } from 'react-icons/fa';
import { getAllNgos, rejectNgo, verifyNgo } from '../../api/adminApi';
import { extractErrorMessage } from '../../api/axiosInstance';
import ActionModal from '../../components/ActionModal';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';

export default function ManageNGOs() {
  const { toast } = useToast();
  const [ngos, setNgos] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [verifyTarget, setVerifyTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);

  const loadNgos = useCallback(async (filter) => {
    setLoading(true);
    setError('');
    try {
      setNgos((await getAllNgos(filter || undefined)) || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load NGO applications.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNgos(statusFilter);
  }, [statusFilter, loadNgos]);

  const handleConfirmVerify = async () => {
    if (!verifyTarget) return;
    setBusyId(verifyTarget.id);
    try {
      await verifyNgo(verifyTarget.id);
      toast.success(`"${verifyTarget.organizationName}" has been VERIFIED.`);
      setVerifyTarget(null);
      await loadNgos(statusFilter);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not verify NGO.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReject = async (reason) => {
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    try {
      await rejectNgo(rejectTarget.id, reason);
      toast.info(`"${rejectTarget.organizationName}" has been REJECTED.`);
      setRejectTarget(null);
      await loadNgos(statusFilter);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not reject NGO application.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 className="fw-bold gs-text-primary mb-1">Manage &amp; Verify NGOs</h3>
          <p className="text-muted small mb-0">
            Review registration details before approving organizations to request books.
          </p>
        </div>
        <select
          className="form-select form-select-sm w-auto"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="PENDING">PENDING</option>
          <option value="VERIFIED">VERIFIED</option>
          <option value="REJECTED">REJECTED</option>
        </select>
      </div>

      {error && <div className="alert alert-danger small">{error}</div>}

      {loading ? (
        <Loading message="Loading NGO applications..." />
      ) : ngos.length === 0 ? (
        <EmptyState
          icon={FaBuilding}
          title="No NGO applications found"
          description="No organizations matched the selected verification status filter."
        />
      ) : (
        <div className="gs-card p-3">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr className="small text-muted">
                  <th>Organization</th>
                  <th>Reg. No.</th>
                  <th>Contact / Location</th>
                  <th>Links</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {ngos.map((ngo) => (
                  <tr key={ngo.id}>
                    <td>
                      <div className="fw-semibold gs-text-primary">{ngo.organizationName}</div>
                      <div className="small text-muted">{ngo.organizationType}</div>
                      {ngo.rejectionReason && (
                        <div className="small text-danger mt-1">
                          Reason: {ngo.rejectionReason}
                        </div>
                      )}
                    </td>
                    <td className="small">{ngo.registrationNumber}</td>
                    <td className="small">
                      <div>{ngo.email || '—'}</div>
                      <div className="text-muted">
                        {ngo.contactNumber || '—'}
                        {ngo.city ? ` • ${ngo.city}, ${ngo.state || ''}` : ''}
                      </div>
                    </td>
                    <td className="small">
                      <div className="d-flex flex-column gap-1">
                        {ngo.websiteUrl && (
                          <a
                            href={ngo.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="gs-text-teal text-decoration-none"
                          >
                            Website <FaExternalLinkAlt size={10} />
                          </a>
                        )}
                        {ngo.verificationDocUrl && (
                          <a
                            href={ngo.verificationDocUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="gs-text-teal text-decoration-none"
                          >
                            Document <FaExternalLinkAlt size={10} />
                          </a>
                        )}
                        {!ngo.websiteUrl && !ngo.verificationDocUrl && '—'}
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={ngo.verificationStatus} />
                    </td>
                    <td className="text-end">
                      <div className="d-inline-flex gap-1 flex-wrap justify-content-end">
                        {ngo.verificationStatus !== 'VERIFIED' && (
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            disabled={busyId === ngo.id}
                            onClick={() => setVerifyTarget(ngo)}
                          >
                            <FaCheck className="me-1" />
                            Verify
                          </button>
                        )}
                        {ngo.verificationStatus !== 'REJECTED' && (
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            disabled={busyId === ngo.id}
                            onClick={() => setRejectTarget(ngo)}
                          >
                            <FaTimes className="me-1" />
                            Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ActionModal
        open={Boolean(verifyTarget)}
        title={`Verify "${verifyTarget?.organizationName || ''}"?`}
        description="Once verified, this organization will be publicly listed in Find NGOs and allowed to request donated books."
        confirmLabel="Approve & Verify"
        confirmVariant="success"
        busy={busyId === verifyTarget?.id}
        onConfirm={handleConfirmVerify}
        onClose={() => setVerifyTarget(null)}
      />

      <ActionModal
        open={Boolean(rejectTarget)}
        title={`Reject "${rejectTarget?.organizationName || ''}"`}
        description="Provide a clear reason explaining why this organization application could not be verified."
        confirmLabel="Confirm Rejection"
        confirmVariant="danger"
        showNoteInput
        noteLabel="Rejection Reason"
        notePlaceholder="e.g., Registration number could not be verified..."
        noteRequired
        noteMinLength={5}
        busy={busyId === rejectTarget?.id}
        onConfirm={handleConfirmReject}
        onClose={() => setRejectTarget(null)}
      />
    </div>
  );
}
