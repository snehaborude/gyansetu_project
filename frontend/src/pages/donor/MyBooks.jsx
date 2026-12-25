import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FaBan, FaBook, FaBookMedical, FaEdit } from 'react-icons/fa';
import { extractErrorMessage } from '../../api/axiosInstance';
import { deactivateBook, getMyBooks } from '../../api/bookApi';
import ActionModal from '../../components/ActionModal';
import BookCard from '../../components/BookCard';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import { useToast } from '../../context/ToastContext';

export default function MyBooks() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  const [books, setBooks] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadBooks = async () => {
    setLoading(true);
    setError('');
    try {
      setBooks((await getMyBooks()) || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load your donated books.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBooks();
    if (location.state?.message) {
      toast.success(location.state.message);
      window.history.replaceState({}, document.title);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleConfirmDeactivate = async () => {
    if (!deactivateTarget) return;
    setBusyId(deactivateTarget.id);
    try {
      const updated = await deactivateBook(deactivateTarget.id);
      setBooks((prev) =>
        prev.map((b) => (b.id === deactivateTarget.id ? updated : b))
      );
      toast.success(`"${deactivateTarget.title}" has been withdrawn (CANCELLED).`);
      setDeactivateTarget(null);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not deactivate book.'));
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <Loading message="Loading your books..." />;

  const filtered = statusFilter
    ? books.filter((b) => b.status === statusFilter)
    : books;

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 className="fw-bold gs-text-primary mb-1">My Donated Books</h3>
          <p className="text-muted small mb-0">
            Books can be edited or withdrawn while AVAILABLE or REQUESTED.
          </p>
        </div>
        <div className="d-flex gap-2">
          <select
            className="form-select form-select-sm w-auto"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses ({books.length})</option>
            <option value="AVAILABLE">AVAILABLE</option>
            <option value="REQUESTED">REQUESTED</option>
            <option value="ACCEPTED">ACCEPTED</option>
            <option value="PICKED_UP">PICKED UP</option>
            <option value="DELIVERED">DELIVERED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
          <Link to="/donor/add-book" className="btn gs-btn-accent btn-sm px-3">
            <FaBookMedical className="me-1" />
            Add Book
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-danger small">{error}</div>}

      {filtered.length === 0 ? (
        <EmptyState
          icon={FaBook}
          title={books.length === 0 ? 'No donated books yet' : 'No books match this status'}
          description={
            books.length === 0
              ? 'List your first academic textbook, exam guide, or storybook to reach verified NGOs.'
              : 'Select a different status filter to view your other listings.'
          }
          action={
            books.length === 0 && (
              <Link to="/donor/add-book" className="btn gs-btn-accent btn-sm px-4">
                Donate Your First Book
              </Link>
            )
          }
        />
      ) : (
        <div className="row g-3">
          {filtered.map((book) => {
            const canModify =
              book.status === 'AVAILABLE' || book.status === 'REQUESTED';
            return (
              <div className="col-md-6 col-xl-4" key={book.id}>
                <BookCard
                  book={book}
                  footer={
                    canModify ? (
                      <div className="d-flex gap-2">
                        <button
                          type="button"
                          className="btn gs-btn-outline-navy btn-sm flex-grow-1"
                          onClick={() =>
                            navigate('/donor/add-book', { state: { editBook: book } })
                          }
                        >
                          <FaEdit className="me-1" />
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm flex-grow-1"
                          disabled={busyId === book.id}
                          onClick={() => setDeactivateTarget(book)}
                        >
                          <FaBan className="me-1" />
                          Withdraw
                        </button>
                      </div>
                    ) : (
                      <div className="small text-muted text-center bg-light rounded py-1">
                        Locked ({String(book.status).replace(/_/g, ' ')})
                      </div>
                    )
                  }
                />
              </div>
            );
          })}
        </div>
      )}

      <ActionModal
        open={Boolean(deactivateTarget)}
        title={`Withdraw "${deactivateTarget?.title || ''}"?`}
        description="Withdrawing marks this book listing as CANCELLED and automatically closes any pending NGO requests."
        confirmLabel="Yes, Withdraw Book"
        confirmVariant="danger"
        busy={busyId === deactivateTarget?.id}
        onConfirm={handleConfirmDeactivate}
        onClose={() => setDeactivateTarget(null)}
      />
    </div>
  );
}
