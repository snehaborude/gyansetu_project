import { useEffect, useState } from 'react';
import { FaTimes } from 'react-icons/fa';

export default function ActionModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  confirmVariant = 'primary',
  showNoteInput = false,
  noteLabel = 'Note (optional)',
  notePlaceholder = 'Add an optional remark...',
  noteRequired = false,
  noteMinLength = 0,
  initialNote = '',
  busy = false,
  onConfirm,
  onClose,
}) {
  const [note, setNote] = useState(initialNote);
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (open) {
      setNote(initialNote || '');
      setValidationError('');
    }
  }, [open, initialNote]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = note.trim();
    if (showNoteInput && noteRequired && trimmed.length < Math.max(1, noteMinLength)) {
      setValidationError(
        noteMinLength > 1
          ? `Please enter at least ${noteMinLength} characters.`
          : 'This field is required.'
      );
      return;
    }
    onConfirm(trimmed);
  };

  const confirmClass =
    confirmVariant === 'danger'
      ? 'btn-danger'
      : confirmVariant === 'success'
        ? 'btn-success'
        : confirmVariant === 'accent'
          ? 'gs-btn-accent'
          : 'gs-btn-primary';

  return (
    <div className="gs-modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div
        className="gs-modal-dialog p-4"
        style={{ maxWidth: 480 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
          <h5 className="fw-bold gs-text-primary mb-0">{title}</h5>
          <button
            type="button"
            className="btn btn-sm btn-light rounded-circle"
            aria-label="Close modal"
            onClick={onClose}
            disabled={busy}
          >
            <FaTimes />
          </button>
        </div>

        {description && <p className="small text-muted mb-3">{description}</p>}

        <form onSubmit={handleSubmit}>
          {showNoteInput && (
            <div className="mb-3">
              <label htmlFor="actionModalNote" className="form-label small fw-semibold mb-1">
                {noteLabel}
                {noteRequired && <span className="text-danger"> *</span>}
              </label>
              <textarea
                id="actionModalNote"
                rows="3"
                className={`form-control form-control-sm ${validationError ? 'is-invalid' : ''}`}
                placeholder={notePlaceholder}
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  setValidationError('');
                }}
              />
              {validationError && <div className="invalid-feedback">{validationError}</div>}
            </div>
          )}

          <div className="d-flex justify-content-end gap-2 mt-3">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm px-3"
              onClick={onClose}
              disabled={busy}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`btn ${confirmClass} btn-sm px-4 fw-semibold`}
              disabled={busy}
            >
              {busy ? 'Processing...' : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
