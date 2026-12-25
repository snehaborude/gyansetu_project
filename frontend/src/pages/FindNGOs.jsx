import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FaBuilding,
  FaCheckCircle,
  FaExternalLinkAlt,
  FaMapMarkerAlt,
  FaSearch,
  FaTimes,
} from 'react-icons/fa';
import { extractErrorMessage } from '../api/axiosInstance';
import { getPublicBooks, getPublicCategories, getPublicNgos } from '../api/publicApi';
import EmptyState from '../components/EmptyState';
import LocationMap from '../components/LocationMap';
import PageBanner from '../components/PageBanner';
import { SkeletonGrid } from '../components/SkeletonCard';

export default function FindNGOs() {
  const [ngos, setNgos] = useState([]);
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({ search: '', city: '', type: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNgos = useCallback(async (activeFilters) => {
    setLoading(true);
    setError('');
    try {
      const data = await getPublicNgos(activeFilters);
      setNgos(data || []);
    } catch (err) {
      setError(
        extractErrorMessage(
          err,
          'Could not load verified NGOs. Ensure Spring Boot backend is running.'
        )
      );
      setNgos([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNgos(filters);
    Promise.allSettled([getPublicBooks({ sort: 'recent' }), getPublicCategories()]).then(
      ([booksRes, catsRes]) => {
        if (booksRes.status === 'fulfilled') setBooks(booksRes.value || []);
        if (catsRes.status === 'fulfilled') setCategories(catsRes.value || []);
      }
    );
    // Initial fetch only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const next = { ...filters, [name]: value };
    setFilters(next);
    if (name === 'type') {
      loadNgos(next);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    loadNgos(filters);
  };

  const handleReset = () => {
    const cleared = { search: '', city: '', type: '' };
    setFilters(cleared);
    loadNgos(cleared);
  };

  return (
    <div>
      <PageBanner
        badge="Verified Directory"
        title="Find Verified NGOs, Schools & Libraries"
        subtitle="Browse organizations reviewed and approved by GyanSetu administrators to receive donated books safely."
      />

      <div className="container py-5">
        {/* Filter Bar */}
        <form onSubmit={handleSearch} className="gs-card p-3 p-md-4 mb-4">
          <div className="row g-3 align-items-end">
            <div className="col-md-5">
              <label htmlFor="ngoSearch" className="form-label small fw-semibold mb-1">
                Search Organization
              </label>
              <div className="input-group input-group-sm">
                <span className="input-group-text bg-light">
                  <FaSearch size={12} className="text-muted" />
                </span>
                <input
                  id="ngoSearch"
                  name="search"
                  type="text"
                  className="form-control"
                  placeholder="Name, mission, or city..."
                  value={filters.search}
                  onChange={handleChange}
                />
              </div>
            </div>
            <div className="col-md-3">
              <label htmlFor="ngoCity" className="form-label small fw-semibold mb-1">
                City
              </label>
              <input
                id="ngoCity"
                name="city"
                type="text"
                className="form-control form-control-sm"
                placeholder="e.g., Pune, Mumbai"
                value={filters.city}
                onChange={handleChange}
              />
            </div>
            <div className="col-md-2">
              <label htmlFor="ngoType" className="form-label small fw-semibold mb-1">
                Type
              </label>
              <select
                id="ngoType"
                name="type"
                className="form-select form-select-sm"
                value={filters.type}
                onChange={handleChange}
              >
                <option value="">All Types</option>
                <option value="NGO">NGO</option>
                <option value="SCHOOL">School</option>
                <option value="LIBRARY">Library</option>
                <option value="TRUST">Trust</option>
              </select>
            </div>
            <div className="col-md-2 d-flex gap-1">
              <button type="submit" className="btn gs-btn-primary btn-sm flex-grow-1">
                Filter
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

        {/* Interactive OpenStreetMap View */}
        <LocationMap ngos={ngos} books={books} categories={categories} />

        {error && <div className="alert alert-danger small">{error}</div>}

        {loading ? (
          <SkeletonGrid count={6} colClass="col-md-6 col-lg-4" />
        ) : ngos.length === 0 ? (
          <EmptyState
            icon={FaBuilding}
            title="No verified organizations matched"
            description="Only admin-verified NGOs, schools, libraries, and trusts are listed publicly here. Register your organization to submit verification documents."
            action={
              <Link to="/register" className="btn gs-btn-accent btn-sm px-4">
                Register Organization
              </Link>
            }
          />
        ) : (
          <div className="row g-4">
            {ngos.map((ngo) => (
              <div className="col-md-6 col-lg-4" key={ngo.id}>
                <div className="gs-card gs-card-hover p-4 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div className="d-flex justify-content-between align-items-center mb-3 gap-2">
                      <span className="badge bg-light text-dark border">
                        {ngo.organizationType}
                      </span>
                      <span className="badge gs-bg-teal-soft gs-text-teal d-inline-flex align-items-center gap-1">
                        <FaCheckCircle size={11} />
                        Verified
                      </span>
                    </div>

                    <h5 className="fw-bold gs-text-primary fs-6 mb-2">
                      {ngo.organizationName}
                    </h5>
                    <p className="small text-muted mb-3">
                      {ngo.description ||
                        'Verified educational partner organization accepting donated books through GyanSetu.'}
                    </p>
                  </div>

                  <div className="border-top pt-3 small d-flex justify-content-between align-items-center gap-2">
                    <span className="text-muted">
                      <FaMapMarkerAlt className="me-1 gs-text-teal" size={12} />
                      {[ngo.city, ngo.state].filter(Boolean).join(', ') || 'Location listed privately'}
                    </span>
                    {ngo.websiteUrl && (
                      <a
                        href={ngo.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="fw-semibold gs-text-teal text-decoration-none d-inline-flex align-items-center gap-1"
                      >
                        <span>Website</span>
                        <FaExternalLinkAlt size={10} />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
