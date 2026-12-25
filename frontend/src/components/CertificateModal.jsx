import { FaAward, FaBookOpen, FaPrint, FaTimes } from 'react-icons/fa';
import { QRCodeSVG } from 'qrcode.react';

export default function CertificateModal({ open, request, onClose }) {
  if (!open || !request) return null;

  const certCode = `GS-CERT-${String(request.id).padStart(5, '0')}`;
  const deliveredDate = request.deliveredAt || request.updatedAt;
  const qrPayload = JSON.stringify({
    code: certCode,
    book: request.bookTitle,
    donor: request.donorName || 'Valued Donor',
    ngo: request.ngoOrganizationName,
    status: request.status || 'DELIVERED',
    deliveredAt: deliveredDate || null,
  });

  return (
    <div className="gs-modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div
        className="gs-modal-dialog p-3 p-md-4"
        style={{ maxWidth: 680 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="d-flex justify-content-between align-items-center mb-3 gs-no-print">
          <h5 className="fw-bold gs-text-primary mb-0">Donation Certificate Preview</h5>
          <div className="d-flex gap-2">
            <button
              type="button"
              className="btn gs-btn-accent btn-sm px-3 d-inline-flex align-items-center gap-1"
              onClick={() => window.print()}
            >
              <FaPrint size={12} />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              className="btn btn-sm btn-light rounded-circle"
              aria-label="Close"
              onClick={onClose}
            >
              <FaTimes />
            </button>
          </div>
        </div>

        <div
          className="gs-printable-certificate p-4 p-md-5 text-center rounded-4 bg-white"
          style={{
            border: '6px double #0f2942',
            background: 'linear-gradient(180deg, #ffffff 0%, #f4faf9 100%)',
          }}
        >
          <div className="d-inline-flex align-items-center gap-2 mb-2">
            <span className="gs-brand-mark" style={{ width: 34, height: 34 }}>
              <FaBookOpen size={15} />
            </span>
            <span className="fw-bold fs-4 gs-text-primary">GyanSetu</span>
          </div>

          <div className="small text-uppercase fw-semibold gs-text-teal mb-2" style={{ letterSpacing: '0.14em' }}>
            Certificate of Appreciation
          </div>

          <FaAward size={44} className="gs-text-teal mb-2" />

          <h2 className="fw-bold gs-text-primary mb-3" style={{ fontSize: '1.85rem' }}>
            Book Donation Impact Award
          </h2>

          <p className="text-muted small mb-1">This certificate is proudly presented to</p>
          <div
            className="fw-bold fs-3 gs-text-primary pb-2 mx-auto mb-3"
            style={{ maxWidth: 420, borderBottom: '2px solid #0d9488' }}
          >
            {request.donorName || 'Valued Donor'}
          </div>

          <p className="text-secondary small mx-auto mb-4" style={{ maxWidth: 500, lineHeight: 1.7 }}>
            In grateful recognition of donating{' '}
            <strong className="gs-text-primary">&ldquo;{request.bookTitle}&rdquo;</strong> to{' '}
            <strong className="gs-text-primary">{request.ngoOrganizationName}</strong>. Your
            generosity expands access to learning and strengthens communities through GyanSetu.
          </p>

          <div className="row g-3 border-top pt-3 small text-muted align-items-center">
            <div className="col-sm-3">
              <div className="fw-semibold gs-text-primary">Reference ID</div>
              <div>{certCode}</div>
            </div>
            <div className="col-sm-3">
              <div className="fw-semibold gs-text-primary">Delivery Confirmed</div>
              <div>
                {deliveredDate ? new Date(deliveredDate).toLocaleDateString() : '—'}
              </div>
            </div>
            <div className="col-sm-3">
              <div className="fw-semibold gs-text-primary">Status</div>
              <div className="gs-text-teal fw-semibold">VERIFIED DELIVERY</div>
            </div>
            <div className="col-sm-3 d-flex flex-column align-items-center">
              <div className="p-1 bg-white rounded border">
                <QRCodeSVG value={qrPayload} size={64} level="M" />
              </div>
              <span className="mt-1" style={{ fontSize: '0.68rem' }}>
                Scan to Verify
              </span>
            </div>
          </div>
        </div>

        <p className="small text-muted text-center mt-3 mb-0 gs-no-print">
          Use &ldquo;Print / Save PDF&rdquo; to download this certificate with its embedded QR verification code.
        </p>
      </div>
    </div>
  );
}
