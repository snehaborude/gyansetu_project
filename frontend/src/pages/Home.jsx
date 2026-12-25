import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FaArrowRight,
  FaBook,
  FaBookOpen,
  FaBuilding,
  FaCheckCircle,
  FaClipboardCheck,
  FaHandHoldingHeart,
  FaHandsHelping,
  FaHeart,
  FaMapMarkerAlt,
  FaSearch,
  FaShieldAlt,
  FaTruck,
  FaUserCheck,
  FaUsers,
} from 'react-icons/fa';
import {
  getPublicBooks,
  getPublicCategories,
  getPublicStats,
  getPublicStories,
} from '../api/publicApi';
import heroLibraryImg from '../assets/hero-library.jpg';
import studentsSharingImg from '../assets/students-sharing.jpg';
import booksDeskImg from '../assets/books-desk.jpg';
import BookCard from '../components/BookCard';
import EmptyState from '../components/EmptyState';
import { SkeletonGrid } from '../components/SkeletonCard';
import { getDashboardPathByRole, useAuth } from '../context/AuthContext';

const HOW_IT_WORKS_STEPS = [
  {
    icon: FaBook,
    title: 'Donors List Books',
    desc: 'Add academic textbooks, competitive exam guides, or storybooks with condition, quantity, and pickup city.',
  },
  {
    icon: FaUserCheck,
    title: 'Admin Verifies NGOs',
    desc: 'Schools, libraries, and trusts submit registration proof. Only verified organizations can request books.',
  },
  {
    icon: FaClipboardCheck,
    title: 'Request & Approval',
    desc: 'Verified NGOs request needed books. Donors review incoming requests, pick a match, and coordinate pickup.',
  },
  {
    icon: FaTruck,
    title: 'Track & Confirm Delivery',
    desc: 'Every donation moves transparently from Pending to Accepted, Picked Up, and Delivered with full audit history.',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'GyanSetu gave our community school a trustworthy way to request science and math textbooks without chasing scattered contacts.',
    name: 'Meera Deshmukh',
    role: 'Program Coordinator, Partner Trust',
  },
  {
    quote:
      'Instead of letting my engineering reference books collect dust, I could watch them go straight to a verified college library.',
    name: 'Rohan Joshi',
    role: 'Book Donor, Pune',
  },
  {
    quote:
      'Admin verification and step-by-step delivery confirmation bring genuine accountability to every single book donation.',
    name: 'Anjali Patil',
    role: 'Volunteer Librarian, Satara',
  },
];

export default function Home() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiUnavailable, setApiUnavailable] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setApiUnavailable(false);
      try {
        const [statsRes, booksRes, catsRes, storiesRes] = await Promise.allSettled([
          getPublicStats(),
          getPublicBooks({ sort: 'recent' }),
          getPublicCategories(),
          getPublicStories(3),
        ]);

        if (!active) return;

        if (statsRes.status === 'fulfilled') setStats(statsRes.value);
        if (booksRes.status === 'fulfilled') setBooks(booksRes.value || []);
        if (catsRes.status === 'fulfilled') setCategories(catsRes.value || []);
        if (storiesRes.status === 'fulfilled') setStories(storiesRes.value || []);

        const allFailed = [statsRes, booksRes, catsRes, storiesRes].every(
          (r) => r.status === 'rejected'
        );
        if (allFailed) setApiUnavailable(true);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('search', searchQuery.trim());
    if (selectedCategory) params.set('categoryId', selectedCategory);
    const qs = params.toString();
    navigate(qs ? `/explore-books?${qs}` : '/explore-books');
  };

  const featuredBooks = books.slice(0, 3);
  const recentBooks = books.slice(0, 6);

  const donateTarget =
    isAuthenticated && user?.role === 'DONOR'
      ? '/donor/add-book'
      : isAuthenticated
        ? getDashboardPathByRole(user?.role)
        : '/register';

  const statItems = [
    {
      label: 'Books Listed',
      value: stats ? stats.totalBooks : '—',
      icon: FaBookOpen,
      tone: 'navy',
    },
    {
      label: 'Available Now',
      value: stats ? stats.availableBooks : '—',
      icon: FaBook,
      tone: 'teal',
    },
    {
      label: 'Verified NGOs',
      value: stats ? stats.verifiedNgos : '—',
      icon: FaBuilding,
      tone: 'navy',
    },
    {
      label: 'Completed Donations',
      value: stats ? stats.completedDonations : '—',
      icon: FaCheckCircle,
      tone: 'teal',
    },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="gs-hero">
        <img
          src={heroLibraryImg}
          alt="Sunlit modern community library filled with wooden bookshelves"
          className="gs-hero-bg"
        />
        <div className="gs-hero-overlay" />

        <div className="container py-5 gs-hero-content">
          <div className="row align-items-center gy-4">
            <div className="col-lg-8 gs-fade-up">
              <span className="gs-badge-glass mb-3">
                <FaShieldAlt className="text-info" />
                Connecting Donors &amp; Verified Educational NGOs
              </span>
              <h1 className="gs-hero-title mb-3">
                Give Books, Share Knowledge, Build Futures.
              </h1>
              <p className="lead text-light opacity-75 mb-4" style={{ maxWidth: 620 }}>
                Pass on your unused textbooks, reference guides, and storybooks to verified
                schools, NGOs, and community libraries, tracked from listing through delivery.
              </p>

              <div className="d-flex flex-wrap gap-3 mb-4">
                <Link
                  to="/explore-books"
                  className="btn gs-btn-accent btn-lg px-4 d-inline-flex align-items-center gap-2"
                >
                  <FaSearch size={16} />
                  <span>Explore Books</span>
                </Link>
                <Link
                  to={donateTarget}
                  className="btn btn-outline-light btn-lg px-4 fw-semibold d-inline-flex align-items-center gap-2"
                >
                  <FaHandHoldingHeart size={18} />
                  <span>
                    {isAuthenticated && user?.role === 'DONOR'
                      ? 'Donate a Book'
                      : 'Donate Books'}
                  </span>
                </Link>
              </div>

              {/* Quick Book Search Bar */}
              <form onSubmit={handleHeroSearch} className="gs-hero-search">
                <div className="row g-2 align-items-center">
                  <div className="col-md-5">
                    <div className="input-group">
                      <span className="input-group-text bg-transparent border-0 text-muted">
                        <FaSearch size={14} />
                      </span>
                      <input
                        type="text"
                        className="form-control border-0 shadow-none"
                        placeholder="Search by book title or author..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="col-md-4 border-start">
                    <select
                      className="form-select border-0 shadow-none text-dark"
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                    >
                      <option value="">All Categories</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-3">
                    <button type="submit" className="btn gs-btn-primary w-100 py-2">
                      Find Books
                    </button>
                  </div>
                </div>
              </form>
            </div>

            <div className="col-lg-4 d-none d-lg-block">
              <div className="gs-photo-frame" style={{ height: 340 }}>
                <img
                  src={booksDeskImg}
                  alt="Neatly stacked academic hardcover textbooks ready for donation"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Platform stats */}
      <section className="py-4" style={{ marginTop: '-2.25rem', position: 'relative', zIndex: 3 }}>
        <div className="container">
          <div className="row g-3">
            {statItems.map((item) => {
              const Icon = item.icon;
              return (
                <div className="col-6 col-lg-3" key={item.label}>
                  <div className="gs-stat-tile">
                    <div
                      className="mx-auto mb-2 d-inline-flex align-items-center justify-content-center rounded-circle"
                      style={{
                        width: 44,
                        height: 44,
                        backgroundColor:
                          item.tone === 'teal'
                            ? 'rgba(13, 148, 136, 0.12)'
                            : 'rgba(15, 41, 66, 0.08)',
                        color: item.tone === 'teal' ? '#0d9488' : '#0f2942',
                      }}
                    >
                      <Icon size={18} />
                    </div>
                    <div className="gs-stat-value">{item.value}</div>
                    <div className="small text-muted fw-medium mt-1">{item.label}</div>
                  </div>
                </div>
              );
            })}
          </div>
          {apiUnavailable && (
            <div className="alert alert-warning small mt-3 mb-0">
              Live statistics could not be fetched because the backend server is currently
              unreachable at the configured API URL. Start Spring Boot on port 8081 to see
              live platform data.
            </div>
          )}
        </div>
      </section>

      {/* Featured books */}
      <section className="gs-section">
        <div className="container">
          <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4">
            <div>
              <span className="gs-badge-teal mb-2">Live Catalog</span>
              <h2 className="fw-bold gs-text-primary mb-1">Featured &amp; Recently Added Books</h2>
              <p className="text-muted mb-0">
                Real listings donated by our community and open for verified NGO requests.
              </p>
            </div>
            <Link
              to="/explore-books"
              className="btn gs-btn-outline-navy btn-sm px-3 d-inline-flex align-items-center gap-2"
            >
              <span>View All Books</span>
              <FaArrowRight size={12} />
            </Link>
          </div>

          {loading ? (
            <SkeletonGrid count={3} colClass="col-md-6 col-lg-4" />
          ) : featuredBooks.length === 0 ? (
            <EmptyState
              icon={FaBookOpen}
              title={
                apiUnavailable
                  ? 'Backend API not connected'
                  : 'No books listed yet'
              }
              description={
                apiUnavailable
                  ? 'Start the Spring Boot backend server so live donated book listings appear here automatically.'
                  : 'Be the first donor to share textbooks, reference guides, or storybooks with verified NGOs and schools.'
              }
              action={
                <Link to={donateTarget} className="btn gs-btn-accent btn-sm px-4">
                  Donate the First Book
                </Link>
              }
            />
          ) : (
            <>
              <div className="row g-4">
                {featuredBooks.map((book) => (
                  <div className="col-md-6 col-lg-4" key={book.id}>
                    <BookCard
                      book={book}
                      footer={
                        <Link
                          to={`/explore-books?highlight=${book.id}`}
                          className="btn gs-btn-primary btn-sm w-100 d-inline-flex align-items-center justify-content-center gap-2"
                        >
                          <span>View Details</span>
                          <FaArrowRight size={11} />
                        </Link>
                      }
                    />
                  </div>
                ))}
              </div>

              {recentBooks.length > 3 && (
                <div className="mt-5">
                  <h4 className="fw-bold gs-text-primary mb-3">Recently Added</h4>
                  <div className="row g-3">
                    {recentBooks.slice(3, 6).map((book) => (
                      <div className="col-md-6 col-lg-4" key={book.id}>
                        <BookCard
                          book={book}
                          showVisualCover={false}
                          footer={
                            <Link
                              to={`/explore-books?highlight=${book.id}`}
                              className="btn btn-outline-secondary btn-sm w-100"
                            >
                              Inspect Book
                            </Link>
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* How it works */}
      <section className="gs-section gs-section-alt">
        <div className="container">
          <div className="text-center mb-5">
            <span className="gs-badge-teal mb-2">Simple &amp; Transparent</span>
            <h2 className="fw-bold gs-text-primary mb-2">How GyanSetu Works</h2>
            <p className="text-muted mx-auto mb-0" style={{ maxWidth: 620 }}>
              A structured four-step workflow keeps every book donation accountable,
              secure, and measurable from listing to final delivery.
            </p>
          </div>
          <div className="row g-4">
            {HOW_IT_WORKS_STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <div className="col-md-6 col-lg-3" key={step.title}>
                  <div className="gs-card gs-card-hover p-4 h-100">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <div className="gs-step-icon">
                        <Icon size={22} />
                      </div>
                      <span className="gs-step-number">{index + 1}</span>
                    </div>
                    <h5 className="fw-bold gs-text-primary fs-6 mb-2">{step.title}</h5>
                    <p className="small text-muted mb-0">{step.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="text-center mt-4">
            <Link to="/how-it-works" className="btn gs-btn-outline-navy px-4">
              Learn More About the Process
            </Link>
          </div>
        </div>
      </section>

      {/* Donors & NGOs */}
      <section className="gs-section">
        <div className="container">
          <div className="row align-items-center gy-4">
            <div className="col-lg-6">
              <div className="gs-photo-frame" style={{ height: 390 }}>
                <img
                  src={studentsSharingImg}
                  alt="Students sorting and sharing donated textbooks in a bright learning center"
                />
              </div>
            </div>
            <div className="col-lg-6 ps-lg-5">
              <span className="gs-badge-teal mb-2">For Everyone</span>
              <h2 className="fw-bold gs-text-primary mb-3">
                Separate Dashboards for Donors &amp; NGOs
              </h2>
              <p className="text-muted mb-4">
                Whether you are an individual donor clearing a bookshelf or an NGO managing
                rural study centers, GyanSetu gives each stakeholder a dedicated workspace.
              </p>

              <div className="d-flex flex-column gap-3 mb-4">
                <div className="gs-card p-3 d-flex gap-3 align-items-start">
                  <div className="gs-step-icon flex-shrink-0" style={{ width: 46, height: 46 }}>
                    <FaHandHoldingHeart size={20} />
                  </div>
                  <div>
                    <h6 className="fw-bold gs-text-primary mb-1">For Book Donors</h6>
                    <p className="small text-muted mb-0">
                      List books in seconds, evaluate verified NGO requests, approve the
                      right organization, and follow pickup through delivery confirmation.
                    </p>
                  </div>
                </div>

                <div className="gs-card p-3 d-flex gap-3 align-items-start">
                  <div className="gs-step-icon flex-shrink-0" style={{ width: 46, height: 46 }}>
                    <FaHandsHelping size={20} />
                  </div>
                  <div>
                    <h6 className="fw-bold gs-text-primary mb-1">For NGOs, Schools &amp; Libraries</h6>
                    <p className="small text-muted mb-0">
                      Get verified once by admins, browse books by category and city,
                      submit targeted requests, and keep permanent donation records.
                    </p>
                  </div>
                </div>
              </div>

              <div className="d-flex flex-wrap gap-2">
                <Link to="/register" className="btn gs-btn-primary px-4">
                  Register as Donor
                </Link>
                <Link to="/find-ngos" className="btn gs-btn-outline-navy px-4">
                  Find Verified NGOs
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Donation stories */}
      <section className="gs-section gs-section-alt">
        <div className="container">
          <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4">
            <div>
              <span className="gs-badge-teal mb-2">Verified Deliveries</span>
              <h2 className="fw-bold gs-text-primary mb-1">Successful Donation Stories</h2>
              <p className="text-muted mb-0">
                Real completed donations confirmed directly by receiving NGOs.
              </p>
            </div>
            <Link to="/impact-stories" className="btn gs-btn-outline-navy btn-sm px-3">
              All Impact Stories
            </Link>
          </div>

          {stories.length === 0 ? (
            <EmptyState
              icon={FaHeart}
              title="Donation stories will appear here as deliveries complete"
              description="Once an NGO confirms receipt of a donated book, the verified handover automatically appears in our Impact Stories feed."
            />
          ) : (
            <div className="row g-4">
              {stories.map((story) => (
                <div className="col-md-6 col-lg-4" key={story.requestId}>
                  <div className="gs-card gs-card-hover p-4 h-100 d-flex flex-column justify-content-between">
                    <div>
                      <div className="d-flex justify-content-between align-items-center mb-3">
                        <span className="badge gs-bg-teal-soft gs-text-teal">
                          {story.categoryName || 'Donation'}
                        </span>
                        <span className="small text-muted">
                          {story.deliveredAt
                            ? new Date(story.deliveredAt).toLocaleDateString()
                            : ''}
                        </span>
                      </div>
                      <h5 className="fw-bold gs-text-primary fs-6 mb-2">
                        {story.bookTitle}
                      </h5>
                      <p className="small text-muted mb-3">
                        {story.note ||
                          `${story.quantity || 1} copy(ies) successfully delivered from ${story.donorName || 'a generous donor'} to ${story.ngoOrganizationName}.`}
                      </p>
                    </div>
                    <div className="border-top pt-3 small">
                      <div className="fw-semibold gs-text-primary">
                        {story.ngoOrganizationName}
                      </div>
                      <div className="text-muted d-flex justify-content-between">
                        <span>
                          <FaMapMarkerAlt className="me-1 gs-text-teal" size={11} />
                          {[story.city, story.state].filter(Boolean).join(', ') || 'India'}
                        </span>
                        <span>Qty: {story.quantity || 1}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Testimonials */}
      <section className="gs-section">
        <div className="container">
          <div className="text-center mb-5">
            <span className="gs-badge-teal mb-2">Community Voices</span>
            <h2 className="fw-bold gs-text-primary mb-2">What People Say</h2>
            <p className="text-muted mb-0">
              Notes from donors, teachers, and volunteers using GyanSetu.
            </p>
          </div>
          <div className="row g-4">
            {TESTIMONIALS.map((t) => (
              <div className="col-md-4" key={t.name}>
                <div className="gs-card p-4 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div className="gs-quote-mark mb-2">&ldquo;</div>
                    <p className="text-secondary small mb-4" style={{ lineHeight: 1.7 }}>
                      {t.quote}
                    </p>
                  </div>
                  <div className="d-flex align-items-center gap-3 border-top pt-3">
                    <div
                      className="rounded-circle d-inline-flex align-items-center justify-content-center fw-bold text-white flex-shrink-0"
                      style={{
                        width: 40,
                        height: 40,
                        background: 'linear-gradient(135deg, #0f2942, #0d9488)',
                      }}
                    >
                      {t.name.charAt(0)}
                    </div>
                    <div>
                      <div className="fw-bold small gs-text-primary">{t.name}</div>
                      <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                        {t.role}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-5" style={{ background: 'linear-gradient(135deg, #091b2e 0%, #0f2942 58%, #0f766e 100%)' }}>
        <div className="container text-center text-white py-3">
          <FaUsers size={30} className="text-info mb-3" />
          <h2 className="fw-bold mb-2">Ready to Turn Idle Books into Opportunity?</h2>
          <p className="text-light opacity-75 mx-auto mb-4" style={{ maxWidth: 560 }}>
            Create your free GyanSetu account as a Book Donor or register your NGO,
            school, or community library to start making a measurable impact.
          </p>
          <div className="d-flex flex-wrap justify-content-center gap-3">
            <Link to="/register" className="btn gs-btn-accent btn-lg px-4">
              Create Free Account
            </Link>
            <Link to="/explore-books" className="btn btn-outline-light btn-lg px-4">
              Browse Available Books
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
