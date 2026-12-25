import { FaBook, FaLayerGroup, FaMapMarkerAlt, FaUser } from 'react-icons/fa';
import StatusBadge from './StatusBadge';

const COVER_TONES = ['', 'tone-teal', 'tone-slate', 'tone-indigo'];

function pickTone(book) {
  const key = Number(book?.categoryId || book?.id || 0);
  return COVER_TONES[Math.abs(key) % COVER_TONES.length];
}

export default function BookCard({ book, footer, showVisualCover = true }) {
  const toneClass = pickTone(book);
  const locationText = [book.pickupCity, book.pickupState].filter(Boolean).join(', ');

  return (
    <div className="gs-card gs-card-hover h-100 p-3 d-flex flex-column justify-content-between">
      <div>
        {showVisualCover && (
          <div className={`gs-book-cover ${toneClass} mb-3`}>
            <div className="d-flex justify-content-between align-items-start gap-2 position-relative">
              <span className="badge bg-white bg-opacity-25 text-white border border-white border-opacity-25 fw-semibold">
                {book.categoryName || 'General'}
              </span>
              <StatusBadge status={book.status} />
            </div>
            <div className="position-relative">
              <div className="d-flex align-items-center gap-2 small opacity-75 mb-1">
                <FaBook size={12} />
                <span>{book.language || 'English'}</span>
                {book.edition && <span>• {book.edition}</span>}
              </div>
              <div className="fw-bold text-truncate" style={{ fontSize: '1.05rem' }}>
                {book.title}
              </div>
            </div>
          </div>
        )}

        {!showVisualCover && (
          <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
            <span className="badge gs-bg-teal-soft gs-text-teal border-0 fw-semibold">
              {book.categoryName || 'General'}
            </span>
            <StatusBadge status={book.status} />
          </div>
        )}

        <h5 className="fw-bold mb-1 gs-text-primary fs-6">
          {book.title}
        </h5>
        <p className="text-muted small mb-2">
          {book.author ? `by ${book.author}` : 'Author not specified'}
        </p>

        {book.description && (
          <p className="small text-secondary mb-3">
            {book.description.length > 95
              ? `${book.description.slice(0, 95)}...`
              : book.description}
          </p>
        )}
      </div>

      <div>
        <div className="small text-muted border-top pt-2 mb-3 d-flex flex-column gap-1">
          <div className="d-flex justify-content-between align-items-center gap-2">
            <span>
              <FaLayerGroup className="me-1 gs-text-teal" size={12} />
              {String(book.bookCondition || 'GOOD').replace(/_/g, ' ')}
            </span>
            <span className="badge bg-light text-dark border fw-medium">
              Qty: {book.quantity}
            </span>
          </div>
          {locationText && (
            <span>
              <FaMapMarkerAlt className="me-1 gs-text-teal" size={12} />
              {locationText}
              {book.pickupPincode ? ` (${book.pickupPincode})` : ''}
            </span>
          )}
          {book.donorName && (
            <span>
              <FaUser className="me-1 text-secondary" size={11} />
              Donor: {book.donorName}
            </span>
          )}
        </div>
        {footer && <div>{footer}</div>}
      </div>
    </div>
  );
}
