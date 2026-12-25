import { useEffect, useState } from 'react';
import { FaAward, FaHistory } from 'react-icons/fa';
import { extractErrorMessage } from '../../api/axiosInstance';
import { getDonorRequests, getRequestHistory } from '../../api/requestApi';
import CertificateModal from '../../components/CertificateModal';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import StatusBadge from '../../components/StatusBadge';
import TimelineModal from '../../components/TimelineModal';

export default function DonationHistory() {
  const [requests, setRequests] = useState([]);
  const [historyData, setHistoryData] = useState({ open: false, requestId: null, items: [] });
  const [certRequest, setCertRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const all = await getDonorRequests();
        setRequests(
          (all || []).filter((r) =>
            ['DELIVERED', 'REJECTED', 'CANCELLED'].includes(r.status)
          )
        );
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load donation history.'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const openTimeline = async (id) => {
    try {
      const items = await getRequestHistory(id);
      setHistoryData({ open: true, requestId: id, items });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load request timeline.'));
    }
  };

  if (loading) return <Loading message="Loading donation history..." />;

  return (
    <div>
      <h3 className="fw-bold gs-text-primary mb-1">Donation History &amp; Certificates</h3>
      <p className="text-muted small mb-4">
        Completed, rejected, and cancelled donation records with audit trails and printable
        certificates for delivered books.
      </p>

      {error && <div className="alert alert-danger small">{error}</div>}

      {requests.length === 0 ? (
        <EmptyState
          icon={FaHistory}
          title="No completed or closed donations yet"
          description="Once requests reach DELIVERED, REJECTED, or CANCELLED status, they are archived here."
        />
      ) : (
        <div className="gs-card p-3">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr className="small text-muted">
                  <th>Request</th>
                  <th>Book</th>
                  <th>NGO</th>
                  <th>Final Status</th>
                  <th>Updated</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td className="text-muted">#{r.id}</td>
                    <td className="fw-semibold gs-text-primary">{r.bookTitle}</td>
                    <td className="small">{r.ngoOrganizationName}</td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="small text-muted">
                      {new Date(r.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="text-end">
                      <div className="d-inline-flex gap-2 flex-wrap justify-content-end">
                        {r.status === 'DELIVERED' && (
                          <button
                            type="button"
                            className="btn gs-btn-accent btn-sm"
                            onClick={() => setCertRequest(r)}
                          >
                            <FaAward className="me-1" />
                            Certificate
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn gs-btn-outline-navy btn-sm"
                          onClick={() => openTimeline(r.id)}
                        >
                          <FaHistory className="me-1" />
                          Timeline
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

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
