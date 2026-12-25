import { useEffect, useState } from 'react';
import { FaBook, FaPlusCircle, FaTags } from 'react-icons/fa';
import { createCategory, getAllBooksAdmin } from '../../api/adminApi';
import { extractErrorMessage } from '../../api/axiosInstance';
import { getCategories } from '../../api/bookApi';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';

export default function ManageBooks() {
  const { toast } = useToast();
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tab, setTab] = useState('BOOKS');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catBusy, setCatBusy] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [booksData, catsData] = await Promise.all([
        getAllBooksAdmin(),
        getCategories(),
      ]);
      setBooks(booksData || []);
      setCategories(catsData || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load books catalog.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (catName.trim().length < 2) {
      toast.warning('Category name must be at least 2 characters.');
      return;
    }
    setCatBusy(true);
    try {
      const created = await createCategory({
        name: catName.trim(),
        description: catDesc.trim() || null,
      });
      setCategories((prev) => [...prev, created]);
      setCatName('');
      setCatDesc('');
      toast.success(`Category "${created.name}" created.`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not create category.'));
    } finally {
      setCatBusy(false);
    }
  };

  const filteredBooks = books.filter((b) => {
    const matchesStatus = !statusFilter || b.status === statusFilter;
    const matchesCat = !categoryFilter || String(b.categoryId) === categoryFilter;
    const term = search.trim().toLowerCase();
    const matchesSearch =
      !term ||
      b.title?.toLowerCase().includes(term) ||
      b.author?.toLowerCase().includes(term) ||
      b.donorName?.toLowerCase().includes(term) ||
      b.pickupCity?.toLowerCase().includes(term);
    return matchesStatus && matchesCat && matchesSearch;
  });

  if (loading) return <Loading message="Loading books and categories..." />;

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 className="fw-bold gs-text-primary mb-1">Books &amp; Category Management</h3>
          <p className="text-muted small mb-0">
            Monitor all donated books and organize master book categories.
          </p>
        </div>
        <div className="btn-group btn-group-sm">
          <button
            type="button"
            className={`btn ${tab === 'BOOKS' ? 'gs-btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => setTab('BOOKS')}
          >
            <FaBook className="me-1" />
            Books ({books.length})
          </button>
          <button
            type="button"
            className={`btn ${tab === 'CATEGORIES' ? 'gs-btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => setTab('CATEGORIES')}
          >
            <FaTags className="me-1" />
            Categories ({categories.length})
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger small">{error}</div>}

      {/* Add Category Card */}
      <div className="gs-card p-3 p-md-4 mb-4">
        <form onSubmit={handleAddCategory} className="row g-2 align-items-end">
          <div className="col-md-4">
            <label htmlFor="newCatName" className="form-label small fw-semibold mb-1">
              New Category Name *
            </label>
            <input
              id="newCatName"
              type="text"
              className="form-control form-control-sm"
              placeholder="e.g., Competitive Exams"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
            />
          </div>
          <div className="col-md-5">
            <label htmlFor="newCatDesc" className="form-label small fw-semibold mb-1">
              Description (Optional)
            </label>
            <input
              id="newCatDesc"
              type="text"
              className="form-control form-control-sm"
              placeholder="UPSC, JEE, NEET, GATE guides..."
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
            />
          </div>
          <div className="col-md-3">
            <button
              type="submit"
              className="btn gs-btn-accent btn-sm w-100"
              disabled={catBusy}
            >
              <FaPlusCircle className="me-1" />
              {catBusy ? 'Adding...' : 'Add Category'}
            </button>
          </div>
        </form>
      </div>

      {tab === 'BOOKS' ? (
        <>
          <div className="gs-card p-3 mb-3">
            <div className="row g-2">
              <div className="col-md-5">
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Search title, author, donor, or city..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="col-md-4">
                <select
                  className="form-select form-select-sm"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-3">
                <select
                  className="form-select form-select-sm"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">All Statuses</option>
                  <option value="AVAILABLE">AVAILABLE</option>
                  <option value="REQUESTED">REQUESTED</option>
                  <option value="ACCEPTED">ACCEPTED</option>
                  <option value="PICKED_UP">PICKED UP</option>
                  <option value="DELIVERED">DELIVERED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </div>
            </div>
          </div>

          {filteredBooks.length === 0 ? (
            <EmptyState
              icon={FaBook}
              title="No books matched your filter"
              description="Try clearing search text or status/category filters."
            />
          ) : (
            <div className="gs-card p-3">
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead>
                    <tr className="small text-muted">
                      <th>ID</th>
                      <th>Title / Author</th>
                      <th>Category</th>
                      <th>Donor</th>
                      <th>City</th>
                      <th>Qty</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBooks.map((b) => (
                      <tr key={b.id}>
                        <td className="text-muted">#{b.id}</td>
                        <td>
                          <div className="fw-semibold gs-text-primary">{b.title}</div>
                          <div className="small text-muted">
                            {b.author || 'Author not specified'} •{' '}
                            {String(b.bookCondition || '').replace(/_/g, ' ')}
                          </div>
                        </td>
                        <td className="small">{b.categoryName || '—'}</td>
                        <td className="small">{b.donorName || '—'}</td>
                        <td className="small">
                          {b.pickupCity}, {b.pickupState}
                        </td>
                        <td>{b.quantity}</td>
                        <td>
                          <StatusBadge status={b.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="gs-card p-3">
          {categories.length === 0 ? (
            <EmptyState icon={FaTags} title="No categories yet" description="Add your first book category above." />
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr className="small text-muted">
                    <th>ID</th>
                    <th>Category Name</th>
                    <th>Description</th>
                    <th>Books Count</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => {
                    const count = books.filter((b) => b.categoryId === cat.id).length;
                    return (
                      <tr key={cat.id}>
                        <td className="text-muted">#{cat.id}</td>
                        <td className="fw-semibold gs-text-primary">{cat.name}</td>
                        <td className="small text-muted">{cat.description || '—'}</td>
                        <td>
                          <span className="badge gs-bg-teal-soft gs-text-teal">{count}</span>
                        </td>
                        <td>
                          <StatusBadge status={cat.active !== false ? 'ACTIVE' : 'INACTIVE'} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
