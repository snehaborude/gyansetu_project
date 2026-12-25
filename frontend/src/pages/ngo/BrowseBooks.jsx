import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FaBook,
  FaBookOpen,
  FaExclamationTriangle,
  FaHandHoldingHeart,
  FaHeart,
  FaInfoCircle,
  FaRegHeart,
  FaSearch,
  FaTimes,
} from 'react-icons/fa';
import { extractErrorMessage } from '../../api/axiosInstance';
import { getBookById, getBrowseableBooks, getCategories } from '../../api/bookApi';
import { getMyNgoProfile } from '../../api/ngoApi';
import { createDonationRequest } from '../../api/requestApi';
import ActionModal from '../../components/ActionModal';
import BookCard from '../../components/BookCard';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { readFavouriteIds, toggleFavouriteId } from './FavouriteBooks';

export default function BrowseBooks() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [profile, setProfile] = useState(null);
  const [profileMissing, setProfileMissing] = useState(false);
  const [favIds, setFavIds] = useState(() => readFavouriteIds(user?.id));

  const [filters, setFilters] = useState({ search: '', categoryId: '', city: '' });
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');

  const [selectedBook, setSelectedBook] = useState(null);
  const [requestBook, setRequestBook] = useState(null);
  const [submittingRequest, setSubmittingRequest] = useState(false);

  const isVerified = profile?.verificationStatus === 'VERIFIED';

  const fetchBooks = useCallback(async (activeFilters, isInitial = false) => {
    if (isInitial) setLoading(true);
    else setSearching(true);
    setError('');
    try {
      const data = await getBrowseableBooks(activeFilters);
      setBooks(data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load available books.'));
    } finally {
      setLoading(false);
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const profilePromise = getMyNgoProfile()
          .then((data) => ({ ok: true, data }))
          .catch((err) => {
            if (err?.response?.status === 404) return { ok: false };
            throw err;
          });

        const [catData, profileRes, bookData] = await Promise.all([
          getCategories(),
          profilePromise,
          getBrowseableBooks(),
        ]);
        setCategories(catData || []);
        if (profileRes.ok) {
          setProfile(profileRes.data);
          setProfileMissing(false);
        } else {
          setProfile(null);
          setProfileMissing(true);
        }
        setBooks(bookData || []);
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to initialize book catalog.'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchBooks(filters);
  };

  const handleReset = () => {
    const cleared = { search: '', categoryId: '', city: '' };
    setFilters(cleared);
    fetchBooks(cleared);
  };

  const handleToggleFav = (book) => {
    const wasFav = favIds.includes(book.id);
    const next = toggleFavouriteId(user?.id, book.id);
    setFavIds(next);
    toast.info(
      wasFav
        ? `Removed "${book.title}" from favourites.`
        : `Saved "${book.title}" to favourites.`
    );
  };

  const handleViewDetails = async (bookId) => {
    try {
      const detail = await getBookById(bookId);
      setSelectedBook(detail);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not load book details.'));
    }
  };

  const handleConfirmRequest = async (message) => {
    if (!requestBook || !isVerified) return;
    setSubmittingRequest(true);
    try {
      await createDonationRequest({
        bookId: requestBook.id,
        requestMessage: message || null,
      });
      toast.success(`Request submitted for "${requestBook.title}"! Track it in My Requests.`);
      setRequestBook(null);
      setSelectedBook(null);
      await fetchBooks(filters);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not submit donation request.'));
    } finally {
      setSubmittingRequest(false);
    }
  };

  if (loading) return <Loading message="Loading available books..." />;

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 className="fw-bold gs-text-primary mb-1">Browse Available Books</h3>
          <p className="text-muted small mb-0">
            Search donated books by title, author, category, or pickup city.
          </p>
        </div>
        <Link to="/ngo/favourites" className="btn gs-btn-outline-navy btn-sm px-3">
          <FaHeart className="me-1 gs-text-teal" />
          Favourites ({favIds.length})
        </Link>
      </div>

      {!isVerified && (
        <div className="alert alert-warning d-flex align-items-start gap-2 small mb-3">
          <FaExclamationTriangle className="mt-1 flex-shrink-0" />
          <div>
            {profileMissing ? (
              <>
                <strong>Profile Incomplete:</strong> Complete your{' '}
                <Link to="/ngo/profile" className="fw-semibold alert-link">
                  NGO Profile
                </Link>{' '}
                to request verification. Only <strong>VERIFIED</strong> NGOs can request books.
              </>
            ) : profile?.verificationStatus === 'REJECTED' ? (
              <>
                <strong>Verification Rejected:</strong> Your organization cannot request books.
                {profile.rejectionReason ? ` Reason: ${profile.rejectionReason}` : ''}
              </>
            ) : (
              <>
                <strong>Verification Pending:</strong> Your organization is awaiting admin
                approval. Only <strong>VERIFIED</strong> NGOs can submit donation requests.
              </>
            )}
          </div>
        </div>
      )}

      {error && <div className="alert alert-danger small">{error}</div>}

      <form onSubmit={handleSearch} className="gs-card p-3 mb-4">
        <div className="row g-2 align-items-end">
          <div className="col-md-4">
            <label htmlFor="search" className="form-label small fw-semibold mb-1">
              Search Title / Author
            </label>
            <input
              id="search"
              name="search"
              type="text"
              className="form-control form-control-sm"
              placeholder="e.g., Physics, NCERT, Java"
              value={filters.search}
              onChange={handleFilterChange}
            />
          </div>
          <div className="col-md-3">
            <label htmlFor="categoryId" className="form-label small fw-semibold mb-1">
              Category
            </label>
            <select
              id="categoryId"
              name="categoryId"
              className="form-select form-select-sm"
              value={filters.categoryId}
              onChange={handleFilterChange}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label htmlFor="city" className="form-label small fw-semibold mb-1">
              Pickup City
            </label>
            <input
              id="city"
              name="city"
              type="text"
              className="form-control form-control-sm"
              placeholder="e.g., Pune"
              value={filters.city}
              onChange={handleFilterChange}
            />
          </div>
          <div className="col-md-2 d-flex gap-1">
            <button
              type="submit"
              className="btn gs-btn-primary btn-sm flex-grow-1"
              disabled={searching}
            >
              <FaSearch className="me-1" />
              {searching ? '...' : 'Filter'}
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={handleReset}
              title="Reset filters"
            >
              <FaTimes />
            </button>
          </div>
        </div>
      </form>

      {books.length === 0 ? (
        <EmptyState
          icon={FaBookOpen}
          title="No books matched your filters"
          description="Try clearing search keywords or switching categories."
          action={
            <button type="button" className="btn gs-btn-primary btn-sm px-4" onClick={handleReset}>
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="row g-3">
          {books.map((book) => {
            const canRequest =
              isVerified && (book.status === 'AVAILABLE' || book.status === 'REQUESTED');
            const isFav = favIds.includes(book.id);
            return (
              <div className="col-md-6 col-xl-4" key={book.id}>
                <BookCard
                  book={book}
                  footer={
                    <div className="d-flex gap-2">
                      <button
                        type="button"
                        className="btn gs-btn-outline-navy btn-sm flex-grow-1"
                        onClick={() => handleViewDetails(book.id)}
                      >
                        <FaInfoCircle className="me-1" />
                        Details
                      </button>
                      <button
                        type="button"
                        className="btn gs-btn-accent btn-sm flex-grow-1"
                        disabled={!canRequest}
                        title={
                          !isVerified
                            ? 'Only verified NGOs can request books'
                            : !canRequest
                              ? 'Book is not open for requests'
                              : 'Submit a donation request'
                        }
                        onClick={() => setRequestBook(book)}
                      >
                        <FaHandHoldingHeart className="me-1" />
                        Request
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${isFav ? 'btn-danger' : 'btn-outline-secondary'}`}
                        title={isFav ? 'Remove from favourites' : 'Save to favourites'}
                        onClick={() => handleToggleFav(book)}
                      >
                        {isFav ? <FaHeart size={12} /> : <FaRegHeart size={12} />}
                      </button>
                    </div>
                  }
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Book Details Modal */}
      {selectedBook && (
        <div
          className="gs-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedBook(null)}
        >
          <div className="gs-modal-dialog p-4" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
              <div>
                <h5 className="fw-bold gs-text-primary mb-1 d-flex align-items-center gap-2">
                  <FaBook className="gs-text-teal" />
                  <span>{selectedBook.title}</span>
                </h5>
                <div className="small text-muted">
                  {selectedBook.author ? `by ${selectedBook.author}` : 'Author not specified'}
                  {selectedBook.edition ? ` • Edition: ${selectedBook.edition}` : ''}
                  {selectedBook.isbn ? ` • ISBN: ${selectedBook.isbn}` : ''}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-light rounded-circle"
                onClick={() => setSelectedBook(null)}
              >
                <FaTimes />
              </button>
            </div>

            <div className="row g-3 small bg-light rounded-3 p-3 mb-3">
              <div className="col-md-4">
                <strong>Category:</strong> {selectedBook.categoryName || 'General'}
              </div>
              <div className="col-md-4">
                <strong>Condition:</strong>{' '}
                {String(selectedBook.bookCondition || '').replace(/_/g, ' ')}
              </div>
              <div className="col-md-4">
                <strong>Quantity:</strong> {selectedBook.quantity}
              </div>
              <div className="col-md-4">
                <strong>Language:</strong> {selectedBook.language || '—'}
              </div>
              <div className="col-md-4">
                <strong>Status:</strong> <StatusBadge status={selectedBook.status} />
              </div>
              <div className="col-md-4">
                <strong>Donor:</strong> {selectedBook.donorName || '—'}
              </div>
              <div className="col-12">
                <strong>Pickup Location:</strong> {selectedBook.pickupAddress},{' '}
                {selectedBook.pickupCity}, {selectedBook.pickupState} -{' '}
                {selectedBook.pickupPincode}
              </div>
            </div>

            {selectedBook.description && (
              <p className="small text-secondary mb-3">{selectedBook.description}</p>
            )}

            <div className="d-flex justify-content-end gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm px-3"
                onClick={() => setSelectedBook(null)}
              >
                Close
              </button>
              {isVerified &&
                (selectedBook.status === 'AVAILABLE' ||
                  selectedBook.status === 'REQUESTED') && (
                  <button
                    type="button"
                    className="btn gs-btn-accent btn-sm px-4"
                    onClick={() => {
                      setRequestBook(selectedBook);
                      setSelectedBook(null);
                    }}
                  >
                    <FaHandHoldingHeart className="me-1" />
                    Request This Book
                  </button>
                )}
            </div>
          </div>
        </div>
      )}

      {/* Request Book Modal */}
      <ActionModal
        open={Boolean(requestBook)}
        title={`Request "${requestBook?.title || ''}"`}
        description="Add an optional note explaining how your organization will use this book for students or readers."
        confirmLabel="Submit Request"
        confirmVariant="accent"
        showNoteInput
        noteLabel="Request Message (Optional)"
        notePlaceholder="e.g., Needed for our Grade 10 rural learning center..."
        busy={submittingRequest}
        onConfirm={handleConfirmRequest}
        onClose={() => setRequestBook(null)}
      />
    </div>
  );
}
