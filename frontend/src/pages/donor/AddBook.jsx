import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaMagic, FaSearch } from 'react-icons/fa';
import { extractErrorMessage } from '../../api/axiosInstance';
import { donateBook, getCategories, updateBook } from '../../api/bookApi';
import Loading from '../../components/Loading';
import { useAuth } from '../../context/AuthContext';
import { validateBookForm } from '../../utils/validation';

export default function AddBook() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const editingBook = location.state?.editBook || null;

  const [categories, setCategories] = useState([]);
  const [loadingCats, setLoadingCats] = useState(true);
  const [form, setForm] = useState({
    categoryId: editingBook?.categoryId || '',
    title: editingBook?.title || '',
    author: editingBook?.author || '',
    isbn: editingBook?.isbn || '',
    language: editingBook?.language || 'English',
    edition: editingBook?.edition || '',
    description: editingBook?.description || '',
    quantity: editingBook?.quantity || 1,
    bookCondition: editingBook?.bookCondition || 'GOOD',
    pickupAddress: editingBook?.pickupAddress || user?.address || '',
    pickupCity: editingBook?.pickupCity || user?.city || '',
    pickupState: editingBook?.pickupState || user?.state || '',
    pickupPincode: editingBook?.pickupPincode || '',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [isbnLoading, setIsbnLoading] = useState(false);
  const [isbnFeedback, setIsbnFeedback] = useState({ type: '', text: '' });
  const [coverPreview, setCoverPreview] = useState('');

  useEffect(() => {
    setForm({
      categoryId: editingBook?.categoryId ? String(editingBook.categoryId) : '',
      title: editingBook?.title || '',
      author: editingBook?.author || '',
      isbn: editingBook?.isbn || '',
      language: editingBook?.language || 'English',
      edition: editingBook?.edition || '',
      description: editingBook?.description || '',
      quantity: editingBook?.quantity || 1,
      bookCondition: editingBook?.bookCondition || 'GOOD',
      pickupAddress: editingBook?.pickupAddress || user?.address || '',
      pickupCity: editingBook?.pickupCity || user?.city || '',
      pickupState: editingBook?.pickupState || user?.state || '',
      pickupPincode: editingBook?.pickupPincode || '',
    });
    setErrors({});
    setApiError('');
  }, [editingBook, user?.address, user?.city, user?.state]);

  useEffect(() => {
    (async () => {
      try {
        const list = await getCategories();
        setCategories(list);
        if (!editingBook && list.length > 0) {
          setForm((prev) => ({
            ...prev,
            categoryId: prev.categoryId || String(list[0].id),
          }));
        }
      } catch (err) {
        setApiError(extractErrorMessage(err, 'Failed to load book categories.'));
      } finally {
        setLoadingCats(false);
      }
    })();
  }, [editingBook]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setApiError('');
  };

  const handleIsbnLookup = async () => {
    const rawIsbn = form.isbn.replace(/[-\s]/g, '').trim();
    if (!rawIsbn || rawIsbn.length < 10) {
      setIsbnFeedback({
        type: 'warning',
        text: 'Enter a valid 10- or 13-digit ISBN (e.g., 9780132350884).',
      });
      return;
    }

    setIsbnLoading(true);
    setIsbnFeedback({ type: '', text: '' });
    try {
      const response = await fetch(
        `https://openlibrary.org/api/books?bibkeys=ISBN:${encodeURIComponent(rawIsbn)}&format=json&jscmd=data`
      );
      if (!response.ok) {
        throw new Error('Open Library lookup failed.');
      }
      const data = await response.json();
      const entry = data[`ISBN:${rawIsbn}`];
      if (!entry) {
        setCoverPreview('');
        setIsbnFeedback({
          type: 'warning',
          text: `No book found for ISBN ${rawIsbn}. You can enter details manually.`,
        });
        return;
      }

      const authors = Array.isArray(entry.authors)
        ? entry.authors.map((a) => a.name).filter(Boolean).join(', ')
        : '';
      const publishers = Array.isArray(entry.publishers)
        ? entry.publishers.map((p) => p.name).filter(Boolean).join(', ')
        : '';
      const editionParts = [entry.publish_date, publishers].filter(Boolean).join(' • ');
      const coverUrl = entry.cover?.medium || entry.cover?.small || '';

      setForm((prev) => ({
        ...prev,
        title: entry.title || prev.title,
        author: authors || prev.author,
        edition: editionParts || prev.edition,
        description:
          prev.description ||
          (entry.subtitle
            ? `${entry.title}: ${entry.subtitle}`
            : entry.number_of_pages
              ? `Published ${entry.publish_date || ''}${publishers ? ` by ${publishers}` : ''} (${entry.number_of_pages} pages).`.trim()
              : ''),
      }));
      setErrors((prev) => ({ ...prev, title: '' }));
      setCoverPreview(coverUrl);
      setIsbnFeedback({
        type: 'success',
        text: `Auto-filled details for "${entry.title}" via Open Library.`,
      });
    } catch {
      setIsbnFeedback({
        type: 'danger',
        text: 'Could not reach Open Library right now. Please enter details manually.',
      });
    } finally {
      setIsbnLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateBookForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setApiError('');
    const payload = {
      categoryId: Number(form.categoryId),
      title: form.title.trim(),
      author: form.author.trim() || null,
      isbn: form.isbn.trim() || null,
      language: form.language.trim() || 'English',
      edition: form.edition.trim() || null,
      description: form.description.trim() || null,
      quantity: Number(form.quantity),
      bookCondition: form.bookCondition,
      pickupAddress: form.pickupAddress.trim(),
      pickupCity: form.pickupCity.trim(),
      pickupState: form.pickupState.trim(),
      pickupPincode: form.pickupPincode.trim(),
    };

    try {
      if (editingBook) {
        await updateBook(editingBook.id, payload);
      } else {
        await donateBook(payload);
      }
      navigate('/donor/my-books', {
        state: {
          message: editingBook
            ? 'Book details updated successfully.'
            : 'Book listed for donation successfully!',
        },
      });
    } catch (err) {
      setApiError(extractErrorMessage(err, 'Could not save book details.'));
      if (err?.fieldErrors) setErrors((prev) => ({ ...prev, ...err.fieldErrors }));
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingCats) return <Loading message="Loading categories..." />;

  return (
    <div className="gs-card p-4">
      <h3 className="fw-bold gs-text-primary mb-1">
        {editingBook ? 'Edit Donated Book' : 'Donate a Book'}
      </h3>
      <p className="text-muted small mb-4">
        Provide accurate condition and pickup details so verified NGOs can request this book.
      </p>

      {categories.length === 0 && (
        <div className="alert alert-warning small">
          No active categories are available yet. Ask an Admin to create a category first.
        </div>
      )}
      {apiError && <div className="alert alert-danger small">{apiError}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <div className="p-3 rounded-3 border bg-light mb-4">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
            <span className="small fw-semibold gs-text-primary d-flex align-items-center gap-2">
              <FaMagic className="gs-text-teal" />
              Smart ISBN Auto-Fill
            </span>
            <span className="text-muted small">
              Try sample: <button type="button" className="btn btn-link btn-sm p-0 align-baseline" onClick={() => setForm((prev) => ({ ...prev, isbn: '9780132350884' }))}>9780132350884</button>
            </span>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <input
              id="isbn"
              name="isbn"
              type="text"
              className="form-control form-control-sm flex-grow-1"
              style={{ maxWidth: '280px' }}
              value={form.isbn}
              onChange={handleChange}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleIsbnLookup();
                }
              }}
              placeholder="Enter 10- or 13-digit ISBN"
            />
            <button
              type="button"
              className="btn gs-btn-primary btn-sm px-3"
              onClick={handleIsbnLookup}
              disabled={isbnLoading}
            >
              <FaSearch className="me-1" />
              {isbnLoading ? 'Looking up...' : 'Auto-Fill Details'}
            </button>
            {coverPreview && (
              <img
                src={coverPreview}
                alt="Fetched book cover preview"
                className="rounded border ms-auto"
                style={{ height: '56px', width: 'auto', objectFit: 'cover' }}
              />
            )}
          </div>
          {isbnFeedback.text && (
            <div className={`small mt-2 text-${isbnFeedback.type}`}>
              {isbnFeedback.text}
            </div>
          )}
        </div>

        <div className="row g-3">
          <div className="col-md-6">
            <label htmlFor="title" className="form-label fw-semibold">
              Book Title *
            </label>
            <input
              id="title"
              name="title"
              type="text"
              className={`form-control ${errors.title ? 'is-invalid' : ''}`}
              value={form.title}
              onChange={handleChange}
              placeholder="e.g., Clean Code / NCERT Class 12 Physics"
            />
            {errors.title && <div className="invalid-feedback">{errors.title}</div>}
          </div>

          <div className="col-md-6">
            <label htmlFor="categoryId" className="form-label fw-semibold">
              Category *
            </label>
            <select
              id="categoryId"
              name="categoryId"
              className={`form-select ${errors.categoryId ? 'is-invalid' : ''}`}
              value={form.categoryId}
              onChange={handleChange}
            >
              <option value="">Select category...</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
            {errors.categoryId && (
              <div className="invalid-feedback">{errors.categoryId}</div>
            )}
          </div>

          <div className="col-md-4">
            <label htmlFor="author" className="form-label fw-semibold">
              Author
            </label>
            <input
              id="author"
              name="author"
              type="text"
              className="form-control"
              value={form.author}
              onChange={handleChange}
            />
          </div>

          <div className="col-md-4">
            <label htmlFor="bookCondition" className="form-label fw-semibold">
              Condition *
            </label>
            <select
              id="bookCondition"
              name="bookCondition"
              className={`form-select ${errors.bookCondition ? 'is-invalid' : ''}`}
              value={form.bookCondition}
              onChange={handleChange}
            >
              <option value="NEW">New</option>
              <option value="LIKE_NEW">Like New</option>
              <option value="GOOD">Good</option>
              <option value="FAIR">Fair</option>
            </select>
            {errors.bookCondition && (
              <div className="invalid-feedback">{errors.bookCondition}</div>
            )}
          </div>

          <div className="col-md-4">
            <label htmlFor="quantity" className="form-label fw-semibold">
              Quantity *
            </label>
            <input
              id="quantity"
              name="quantity"
              type="number"
              min="1"
              className={`form-control ${errors.quantity ? 'is-invalid' : ''}`}
              value={form.quantity}
              onChange={handleChange}
            />
            {errors.quantity && (
              <div className="invalid-feedback">{errors.quantity}</div>
            )}
          </div>

          <div className="col-md-6">
            <label htmlFor="language" className="form-label fw-semibold">
              Language
            </label>
            <input
              id="language"
              name="language"
              type="text"
              className="form-control"
              value={form.language}
              onChange={handleChange}
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="edition" className="form-label fw-semibold">
              Edition / Publisher
            </label>
            <input
              id="edition"
              name="edition"
              type="text"
              className="form-control"
              value={form.edition}
              onChange={handleChange}
            />
          </div>

          <div className="col-12">
            <label htmlFor="description" className="form-label fw-semibold">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              rows="2"
              className="form-control"
              value={form.description}
              onChange={handleChange}
            />
          </div>

          <div className="col-12">
            <label htmlFor="pickupAddress" className="form-label fw-semibold">
              Pickup Address *
            </label>
            <input
              id="pickupAddress"
              name="pickupAddress"
              type="text"
              className={`form-control ${errors.pickupAddress ? 'is-invalid' : ''}`}
              value={form.pickupAddress}
              onChange={handleChange}
            />
            {errors.pickupAddress && (
              <div className="invalid-feedback">{errors.pickupAddress}</div>
            )}
          </div>

          <div className="col-md-4">
            <label htmlFor="pickupCity" className="form-label fw-semibold">
              Pickup City *
            </label>
            <input
              id="pickupCity"
              name="pickupCity"
              type="text"
              className={`form-control ${errors.pickupCity ? 'is-invalid' : ''}`}
              value={form.pickupCity}
              onChange={handleChange}
            />
            {errors.pickupCity && (
              <div className="invalid-feedback">{errors.pickupCity}</div>
            )}
          </div>

          <div className="col-md-4">
            <label htmlFor="pickupState" className="form-label fw-semibold">
              Pickup State *
            </label>
            <input
              id="pickupState"
              name="pickupState"
              type="text"
              className={`form-control ${errors.pickupState ? 'is-invalid' : ''}`}
              value={form.pickupState}
              onChange={handleChange}
            />
            {errors.pickupState && (
              <div className="invalid-feedback">{errors.pickupState}</div>
            )}
          </div>

          <div className="col-md-4">
            <label htmlFor="pickupPincode" className="form-label fw-semibold">
              Pincode *
            </label>
            <input
              id="pickupPincode"
              name="pickupPincode"
              type="text"
              className={`form-control ${errors.pickupPincode ? 'is-invalid' : ''}`}
              value={form.pickupPincode}
              onChange={handleChange}
            />
            {errors.pickupPincode && (
              <div className="invalid-feedback">{errors.pickupPincode}</div>
            )}
          </div>
        </div>

        <div className="d-flex gap-2 mt-4">
          <button
            type="submit"
            className="btn gs-btn-primary fw-semibold px-4"
            disabled={submitting || categories.length === 0}
          >
            {submitting
              ? 'Saving...'
              : editingBook
                ? 'Update Book'
                : 'List Book for Donation'}
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => navigate('/donor/my-books')}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
