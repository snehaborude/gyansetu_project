import { Link } from 'react-router-dom';
import {
  FaArrowRight,
  FaBook,
  FaCheckDouble,
  FaClipboardCheck,
  FaShieldAlt,
  FaTruck,
  FaUserCheck,
} from 'react-icons/fa';
import PageBanner from '../components/PageBanner';

const STEPS = [
  {
    num: '01',
    icon: FaBook,
    title: 'List Unused Books',
    audience: 'Donors',
    desc: 'Create a donor account and submit book details including title, author, category, condition, quantity, and pickup city. Exact street addresses remain private until a request is accepted.',
  },
  {
    num: '02',
    icon: FaUserCheck,
    title: 'Submit & Verify Organization',
    audience: 'NGOs & Admins',
    desc: 'NGOs, schools, libraries, and trusts submit registration details and verification proof. An admin reviews each application before the organization can request books.',
  },
  {
    num: '03',
    icon: FaClipboardCheck,
    title: 'Browse, Request & Approve',
    audience: 'Verified NGOs & Donors',
    desc: 'Verified NGOs browse available books and send donation requests with a purpose note. Donors review requests, accept one, and the rest are closed automatically.',
  },
  {
    num: '04',
    icon: FaTruck,
    title: 'Pickup & Delivery Confirmation',
    audience: 'Both Parties',
    desc: 'Donors mark accepted books as picked up. Once books arrive, the receiving NGO confirms delivery, updating the permanent audit timeline and Impact Stories feed.',
  },
];

const LIFECYCLE = [
  { label: 'AVAILABLE', desc: 'Open for requests from verified NGOs' },
  { label: 'REQUESTED', desc: 'One or more pending NGO requests received' },
  { label: 'ACCEPTED', desc: 'Donor approved one NGO; competing requests closed' },
  { label: 'PICKED UP', desc: 'Books handed over for transport' },
  { label: 'DELIVERED', desc: 'NGO confirmed receipt; story published' },
];

const FAQS = [
  {
    q: 'Can any user request donated books?',
    a: 'No. Only accounts with role NGO whose organization profile has been marked VERIFIED by a GyanSetu Administrator can submit book donation requests.',
  },
  {
    q: 'Are private donor home addresses visible publicly?',
    a: 'No. Public pages show only city, state, and pincode. Detailed pickup information is restricted to authorized authenticated workflows.',
  },
  {
    q: 'What happens if multiple NGOs request the same book?',
    a: 'Donors can view all pending requests and pick one NGO. When accepted, our backend transactionally locks the book and automatically rejects competing pending requests with notifications.',
  },
  {
    q: 'Can a donor edit or withdraw a book listing?',
    a: 'Yes, while a book is still AVAILABLE or REQUESTED. Once accepted, picked up, or delivered, listings are locked to protect audit integrity.',
  },
];

export default function HowItWorks() {
  return (
    <div>
      <PageBanner
        badge="Step-by-Step Guide"
        title="How GyanSetu Works"
        subtitle="Built around trust, verification, and end-to-end accountability so every donated book reaches genuine learners."
      />

      <div className="container py-5">
        <div className="row g-4 mb-5">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div className="col-md-6" key={step.num}>
                <div className="gs-card gs-card-hover p-4 h-100">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <div className="gs-step-icon">
                      <Icon size={22} />
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <span className="badge gs-bg-teal-soft gs-text-teal">{step.audience}</span>
                      <span className="fw-bold fs-4 text-muted opacity-50">{step.num}</span>
                    </div>
                  </div>
                  <h4 className="fw-bold gs-text-primary fs-5 mb-2">{step.title}</h4>
                  <p className="text-muted small mb-0" style={{ lineHeight: 1.7 }}>
                    {step.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Status Lifecycle */}
        <div className="gs-card p-4 p-md-5 mb-5">
          <div className="text-center mb-4">
            <span className="gs-badge-teal mb-2">
              <FaCheckDouble size={12} />
              Tracked Workflow
            </span>
            <h3 className="fw-bold gs-text-primary mb-1">Donation Lifecycle</h3>
            <p className="text-muted small mb-0">
              Every state transition is logged with timestamps and the user who performed it.
            </p>
          </div>

          <div className="row g-3 justify-content-center">
            {LIFECYCLE.map((stage, idx) => (
              <div className="col-lg col-md-4 col-sm-6" key={stage.label}>
                <div className="border rounded-3 p-3 h-100 text-center bg-light">
                  <div className="gs-step-number mx-auto mb-2">{idx + 1}</div>
                  <div className="fw-bold small gs-text-primary mb-1">{stage.label}</div>
                  <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                    {stage.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ */}
        <div className="row justify-content-center mb-5">
          <div className="col-lg-9">
            <div className="text-center mb-4">
              <h3 className="fw-bold gs-text-primary mb-1">Frequently Asked Questions</h3>
              <p className="text-muted small">Quick answers about verification, privacy, and pickups.</p>
            </div>
            <div className="d-flex flex-column gap-3">
              {FAQS.map((item) => (
                <div className="gs-card p-4" key={item.q}>
                  <h6 className="fw-bold gs-text-primary mb-2 d-flex align-items-center gap-2">
                    <FaShieldAlt className="gs-text-teal flex-shrink-0" size={14} />
                    <span>{item.q}</span>
                  </h6>
                  <p className="small text-muted mb-0">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="text-center">
          <Link to="/register" className="btn gs-btn-accent btn-lg px-4 d-inline-flex align-items-center gap-2">
            <span>Get Started Today</span>
            <FaArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
