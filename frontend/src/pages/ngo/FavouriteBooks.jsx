import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaHeart, FaSearch, FaTrash } from 'react-icons/fa';
import { extractErrorMessage } from '../../api/axiosInstance';
import { getBrowseableBooks } from '../../api/bookApi';
import BookCard from '../../components/BookCard';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function getFavouriteStorageKey(userId) {
  return `gyansetu_fav_books_${userId || 'anon'}`;
}

export function readFavouriteIds(userId) {
  try {
    const raw = localStorage.getItem(getFavouriteStorageKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleFavouriteId(userId, bookId) {
  const existing = readFavouriteIds(userId);
  const next = existing.includes(bookId)
    ? existing.filter((id) => id !== bookId)
    : [...existing, bookId];
  localStorage.setItem(getFavouriteStorageKey(userId), JSON.stringify(next));
  return next;
}

export default function FavouriteBooks() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [books, setBooks] = useState([]);
  const [favIds, setFavIds] = useState(() => readFavouriteIds(user?.id));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError('');
      try {
        const all = await getBrowseableBooks();
        setBooks(all || []);
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load books catalog.'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleRemove = (bookId, title) => {
    const next = toggleFavouriteId(user?.id, bookId);
    setFavIds(next);
    toast.info(`Removed "${title}" from saved books.`);
  };

  if (loading) return <Loading message="Loading saved books..." />;

  const favBooks = books.filter((b) => favIds.includes(b.id));

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 className="fw-bold gs-text-primary mb-1 d-flex align-items-center gap-2">
            <FaHeart className="gs-text-teal" size={18} />
            <span>Favourite Books</span>
          </h3>
          <p className="text-muted small mb-0">
            Books your organization bookmarked while browsing (saved locally in this browser
            until synced backend bookmarks are added in Phase 3).
          </p>
        </div>
        <Link to="/ngo/browse-books" className="btn gs-btn-primary btn-sm px-3">
          <FaSearch className="me-1" />
          Browse More
        </Link>
      </div>

      {error && <div className="alert alert-danger small">{error}</div>}

      {favBooks.length === 0 ? (
        <EmptyState
          icon={FaHeart}
          title="No favourite books saved yet"
          description="Tap the heart icon on any book in Browse Books to keep a shortlist for your organization."
          action={
            <Link to="/ngo/browse-books" className="btn gs-btn-accent btn-sm px-4">
              Browse Books
            </Link>
          }
        />
      ) : (
        <div className="row g-3">
          {favBooks.map((book) => (
            <div className="col-md-6 col-xl-4" key={book.id}>
              <BookCard
                book={book}
                footer={
                  <div className="d-flex gap-2">
                    <Link
                      to="/ngo/browse-books"
                      className="btn gs-btn-primary btn-sm flex-grow-1"
                    >
                      Open in Browse
                    </Link>
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      onClick={() => handleRemove(book.id, book.title)}
                      title="Remove from favourites"
                    >
                      <FaTrash size={12} />
                    </button>
                  </div>
                }
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
