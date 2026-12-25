import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  FaBook,
  FaBookOpen,
  FaHandHoldingHeart,
  FaInfoCircle,
  FaMapMarkerAlt,
  FaSearch,
  FaSortAmountDown,
  FaTimes,
  FaUser,
} from 'react-icons/fa';
import { extractErrorMessage } from '../api/axiosInstance';
import { getMyNgoProfile } from '../api/ngoApi';
import { getPublicBookById, getPublicBooks, getPublicCategories } from '../api/publicApi';
import { createDonationRequest } from '../api/requestApi';
import BookCard from '../components/BookCard';
import EmptyState from '../components/EmptyState';
import PageBanner from '../components/PageBanner';
import { SkeletonGrid } from '../components/SkeletonCard';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const PAGE_SIZE = 9;

export default function ExploreBooks() {
  const { isAuthenticated, user } = useAuth();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [ngoProfile, setNgoProfile] = useState(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    categoryId: searchParams.get('categoryId') || '',
    city: searchParams.get('city') || '',
    sort: searchParams.get('sort') || 'recent',
  });

  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');

  const [selectedBook, setSelectedBook] = useState(null);
  const [requestBook, setRequestBook] = useState(null);
  const [requestMessage, setRequestMessage] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);

  const isVerifiedNgo =
    isAuthenticated &&
    user?.role === 'NGO' &&
    ngoProfile?.verificationStatus === 'VERIFIED';

  const fetchBooks = useCallback(async (activeFilters, isInitial = false) => {
    if (isInitial) {
      setLoading(true);
    } else {
      setSearching(true);
    }
    setError('');
    try {
      const data = await getPublicBooks(activeFilters);
      setBooks(data || []);
      setVisibleCount(PAGE_SIZE);
    } catch (err) {
      setError(
        extractErrorMessage(
          err,
          'Could not load books from the backend. Ensure Spring Boot is running.'
        )
      );
      setBooks([]);
    } finally {
      setLoading(false);
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const cats = await getPublicCategories();
        setCategories(cats || []);
      } catch {
        setCategories([]);
      }
    })();
  }, []);

  useEffect(() => {
    fetchBooks(filters, true);
    // Initial load based on URL query parameters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const highlightId = searchParams.get('highlight');
    if (highlightId) {
      getPublicBookById(highlightId)
        .then((detail) => setSelectedBook(detail))
        .catch(() => {});
    }
  }, [searchParams]);

  useEffect(() => {
    if (isAuthenticated && user?.role === 'NGO') {
      getMyNgoProfile()
        .then((data) => setNgoProfile(data))
        .catch(() => setNgoProfile(null));
    } else {
      setNgoProfile(null);
    }
  }, [isAuthenticated, user?.role]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    const next = { ...filters, [name]: value };
    setFilters(next);
    if (name === 'categoryId' || name === 'sort') {
      fetchBooks(next);
      syncParams(next);
    }
  };

  const syncParams = (active) => {
    const next = new URLSearchParams();
    if (active.search?.trim()) next.set('search', active.search.trim());
    if (active.categoryId) next.set('categoryId', active.categoryId);
    if (active.city?.trim()) next.set('city', active.city.trim());
    if (active.sort && active.sort !== 'recent') next.set('sort', active.sort);
    setSearchParams(next, { replace: true });
  };

  const handleSearch = (e) => {
    e.preventDefault();
    syncParams(filters);
    fetchBooks(filters);
  };

  const handleReset = () => {
    const cleared = { search: '', categoryId: '', city: '', sort: 'recent' };
    setFilters(cleared);
    setSearchParams({}, { replace: true });
    fetchBooks(cleared);
  };

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    if (!requestBook || !isVerifiedNgo) return;
    setSubmittingRequest(true);
    try {
      await createDonationRequest({
        bookId: requestBook.id,
        requestMessage: requestMessage.trim() || null,
      });
      toast.success(`Request submitted for "${requestBook.title}"!`);
      setRequestBook(null);
      setRequestMessage('');
      setSelectedBook(null);
      await fetchBooks(filters);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not submit donation request.'));
    } finally {
      setSubmittingRequest(false);
    }
  };

  const visibleBooks = books.slice(0, visibleCount);
  const hasMore = books.length > visibleCount;

  return (
    <div>
      <PageBanner
        badge="Public Book Catalog"
        title="Explore Available Books"
        subtitle="Discover real donated textbooks, reference guides, and storybooks across cities. Verified NGOs can request books directly."
      />

      <div className="container py-5">
        {/* Filters Bar */}
        <form onSubmit={handleSearch} className="gs-card p-3 p-md-4 mb-4">
          <div className="row g-3 align-items-end">
            <div className="col-lg-4 col-md-6">
              <label htmlFor="exploreSearch" className="form-label small fw-semibold mb-1">
                Search Title or Author
              </label>
              <div className="input-group input-group-sm">
                <span className="input-group-text bg-light">
                  <FaSearch size={12} className="text-muted" />
                </span>
                <input
                  id="exploreSearch"
                  name="search"
                  type="text"
                  className="form-control"
                  placeholder="e.g., Physics, NCERT, Algorithms..."
                  value={filters.search}
                  onChange={handleFilterChange}
                />
              </div>
            </div>

            <div className="col-lg-3 col-md-6">
              <label htmlFor="exploreCategory" className="form-label small fw-semibold mb-1">
                Category
              </label>
              <select
                id="exploreCategory"
                name="categoryId"
                className="form-select form-select-sm"
                value={filters.categoryId}
                onChange={handleFilterChange}
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-lg-2 col-md-4">
              <label htmlFor="exploreCity" className="form-label small fw-semibold mb-1">
                City
              </label>
              <input
                id="exploreCity"
                name="city"
                type="text"
                className="form-control form-control-sm"
                placeholder="e.g., Pune"
                value={filters.city}
                onChange={handleFilterChange}
              />
            </div>

            <div className="col-lg-2 col-md-4">
              <label htmlFor="exploreSort" className="form-label small fw-semibold mb-1">
                <FaSortAmountDown className="me-1" size={11} />
                Sort By
              </label>
              <select
                id="exploreSort"
                name="sort"
                className="form-select form-select-sm"
                value={filters.sort}
                onChange={handleFilterChange}
              >
                <option value="recent">Recently Added</option>
                <option value="title">Title (A–Z)</option>
                <option value="quantity">Highest Quantity</option>
              </select>
            </div>

            <div className="col-lg-1 col-md-4 d-flex gap-1">
              <button
                type="submit"
                className="btn gs-btn-primary btn-sm flex-grow-1"
                disabled={searching}
                title="Apply filters"
              >
                {searching ? '...' : 'Go'}
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={handleReset}
                title="Reset filters"
              >
                <FaTimes size={12} />
              </button>
            </div>
          </div>
        </form>

        {/* Results Meta */}
        {!loading && !error && (
          <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
            <span className="small text-muted">
              Showing <strong>{visibleBooks.length}</strong> of <strong>{books.length}</strong>{' '}
              available book listing{books.length === 1 ? '' : 's'}
            </span>
            {!isAuthenticated && (
              <span className="small text-muted">
                Verified NGO?{' '}
                <Link to="/login" className="fw-semibold gs-text-teal text-decoration-none">
                  Sign in to request books
                </Link>
              </span>
            )}
          </div>
        )}

        {error && <div className="alert alert-danger small">{error}</div>}

        {loading ? (
          <SkeletonGrid count={6} colClass="col-md-6 col-lg-4" />
        ) : visibleBooks.length === 0 ? (
          <EmptyState
            icon={FaBookOpen}
            title="No matching books found"
            description="Try broadening your search terms, clearing city filters, or selecting a different category."
            action={
              <button type="button" className="btn gs-btn-primary btn-sm px-4" onClick={handleReset}>
                Clear All Filters
              </button>
            }
          />
        ) : (
          <>
            <div className="row g-4">
              {visibleBooks.map((book) => (
                <div className="col-md-6 col-lg-4" key={book.id}>
                  <BookCard
                    book={book}
                    footer={
                      <div className="d-flex gap-2">
                        <button
                          type="button"
                          className="btn gs-btn-outline-navy btn-sm flex-grow-1"
                          onClick={() => setSelectedBook(book)}
                        >
                          <FaInfoCircle className="me-1" />
                          Details
                        </button>
                        {isVerifiedNgo ? (
                          <button
                            type="button"
                            className="btn gs-btn-accent btn-sm flex-grow-1"
                            onClick={() => {
                              setRequestBook(book);
                              setRequestMessage('');
                            }}
                          >
                            <FaHandHoldingHeart className="me-1" />
                            Request
                          </button>
                        ) : (
                          <Link
                            to={
                              !isAuthenticated
                                ? '/login'
                                : user?.role === 'NGO'
                                  ? '/ngo/profile'
                                  : '/donor/add-book'
                            }
                            className="btn gs-btn-accent btn-sm flex-grow-1"
                          >
                            {!isAuthenticated
                              ? 'Login to Request'
                              : user?.role === 'NGO'
                                ? 'Verify NGO'
                                : 'Donate Similar'}
                          </Link>
                        )}
                      </div>
                    }
                  />
                </div>
              ))}
            </div>

            {hasMore && (
              <div className="text-center mt-5">
                <button
                  type="button"
                  className="btn gs-btn-outline-navy px-5"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                >
                  Load More Books ({books.length - visibleCount} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Book Details Modal */}
      {selectedBook && (
        <div
          className="gs-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedBook(null)}
        >
          <div className="gs-modal-dialog p-4" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
              <div>
                <div className="d-flex align-items-center gap-2 mb-2">
                  <span className="badge gs-bg-teal-soft gs-text-teal">
                    {selectedBook.categoryName || 'General'}
                  </span>
                  <StatusBadge status={selectedBook.status} />
                </div>
                <h4 className="fw-bold gs-text-primary mb-1 d-flex align-items-center gap-2">
                  <FaBook size={18} className="gs-text-teal" />
                  <span>{selectedBook.title}</span>
                </h4>
                <div className="small text-muted">
                  {selectedBook.author ? `by ${selectedBook.author}` : 'Author not specified'}
                  {selectedBook.edition ? ` • ${selectedBook.edition}` : ''}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-light rounded-circle"
                aria-label="Close modal"
                onClick={() => setSelectedBook(null)}
              >
                <FaTimes />
              </button>
            </div>

            <div className="row g-3 small bg-light rounded-3 p-3 mb-3">
              <div className="col-sm-6">
                <strong>Condition:</strong>{' '}
                {String(selectedBook.bookCondition || '').replace(/_/g, ' ')}
              </div>
              <div className="col-sm-6">
                <strong>Quantity Available:</strong> {selectedBook.quantity}
              </div>
              <div className="col-sm-6">
                <strong>Language:</strong> {selectedBook.language || 'English'}
              </div>
              <div className="col-sm-6">
                <FaUser className="me-1 text-secondary" />
                <strong>Donor:</strong> {selectedBook.donorName || 'Community Donor'}
              </div>
              <div className="col-12">
                <FaMapMarkerAlt className="me-1 gs-text-teal" />
                <strong>Approximate Pickup Area:</strong>{' '}
                {[selectedBook.pickupCity, selectedBook.pickupState].filter(Boolean).join(', ')}
                {selectedBook.pickupPincode ? ` (${selectedBook.pickupPincode})` : ''}
                <div className="text-muted mt-1" style={{ fontSize: '0.78rem' }}>
                  Exact street address is kept private and shared only after a donor accepts a
                  verified NGO&apos;s request.
                </div>
              </div>
            </div>

            {selectedBook.description && (
              <div className="mb-4">
                <h6 className="fw-bold gs-text-primary small text-uppercase">Description</h6>
                <p className="text-secondary small mb-0">{selectedBook.description}</p>
              </div>
            )}

            <div className="d-flex flex-wrap gap-2 justify-content-end">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm px-3"
                onClick={() => setSelectedBook(null)}
              >
                Close
              </button>
              {isVerifiedNgo ? (
                <button
                  type="button"
                  className="btn gs-btn-accent btn-sm px-4"
                  onClick={() => {
                    setRequestBook(selectedBook);
                    setRequestMessage('');
                    setSelectedBook(null);
                  }}
                >
                  <FaHandHoldingHeart className="me-1" />
                  Request This Book
                </button>
              ) : (
                <Link
                  to={isAuthenticated && user?.role === 'NGO' ? '/ngo/profile' : '/register'}
                  className="btn gs-btn-accent btn-sm px-4"
                >
                  {isAuthenticated && user?.role === 'NGO'
                    ? 'Complete NGO Verification to Request'
                    : 'Register as Verified NGO to Request'}
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Request Book Modal (Verified NGO only) */}
      {requestBook && (
        <div
          className="gs-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setRequestBook(null)}
        >
          <div className="gs-modal-dialog p-4" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold gs-text-primary mb-0">
                Request Book: {requestBook.title}
              </h5>
              <button
                type="button"
                className="btn btn-sm btn-light rounded-circle"
                onClick={() => setRequestBook(null)}
              >
                <FaTimes />
              </button>
            </div>
            <p className="small text-muted mb-3">
              Add a short note explaining how your organization will use this book for students
              or readers.
            </p>
            <form onSubmit={handleRequestSubmit}>
              <textarea
                rows="3"
                className="form-control mb-3"
                maxLength={1000}
                placeholder="e.g., Needed for our Grade 10 community study center..."
                value={requestMessage}
                onChange={(e) => setRequestMessage(e.target.value)}
              />
              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm px-3"
                  onClick={() => setRequestBook(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn gs-btn-accent btn-sm px-4"
                  disabled={submittingRequest}
                >
                  {submittingRequest ? 'Submitting...' : 'Confirm Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
