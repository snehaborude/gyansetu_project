import { FaHistory, FaTimes } from 'react-icons/fa';
import StatusBadge from './StatusBadge';

export default function TimelineModal({ open, requestId, items = [], onClose }) {
  if (!open) return null;

  return (
    <div className="gs-modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="gs-modal-dialog p-4" onClick={(e) => e.stopPropagation()}>
        <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
          <h5 className="fw-bold gs-text-primary mb-0 d-flex align-items-center gap-2">
            <FaHistory className="gs-text-teal" size={16} />
            <span>Audit Timeline — Request #{requestId}</span>
          </h5>
          <button
            type="button"
            className="btn btn-sm btn-light rounded-circle"
            aria-label="Close timeline"
            onClick={onClose}
          >
            <FaTimes />
          </button>
        </div>

        {items.length === 0 ? (
          <p className="text-muted small text-center py-4 mb-0">
            No status history entries recorded yet.
          </p>
        ) : (
          <div className="gs-timeline">
            {items.map((h) => (
              <div className="gs-timeline-item" key={h.id}>
                <div className="gs-timeline-dot" />
                <div className="gs-card p-3">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <span className="badge bg-light text-dark border small">
                        {h.entityType}
                      </span>
                      {h.previousStatus && (
                        <>
                          <StatusBadge status={h.previousStatus} />
                          <span className="text-muted small">→</span>
                        </>
                      )}
                      <StatusBadge status={h.newStatus} />
                    </div>
                    <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                      {h.changedAt ? new Date(h.changedAt).toLocaleString() : ''}
                    </span>
                  </div>
                  <div className="small text-secondary mt-1">
                    Updated by <strong>{h.changedByName || 'System'}</strong>
                  </div>
                  {h.remarks && (
                    <div className="small text-muted mt-1 fst-italic">&ldquo;{h.remarks}&rdquo;</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="text-end mt-3">
          <button type="button" className="btn gs-btn-primary btn-sm px-4" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
