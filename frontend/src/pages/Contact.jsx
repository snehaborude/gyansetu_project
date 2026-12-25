import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FaClock,
  FaEnvelope,
  FaMapMarkerAlt,
  FaPaperPlane,
  FaPhoneAlt,
} from 'react-icons/fa';
import PageBanner from '../components/PageBanner';
import { useToast } from '../context/ToastContext';

export default function Contact() {
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: '',
    email: '',
    topic: 'General Inquiry',
    message: '',
  });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setSubmitted(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      nextErrors.name = 'Please enter your full name.';
    }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!form.message.trim() || form.message.trim().length < 10) {
      nextErrors.message = 'Please enter a message of at least 10 characters.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitted(true);
    toast.success('Thanks for reaching out. Your message has been received.');
    setForm({ name: '', email: '', topic: 'General Inquiry', message: '' });
  };

  return (
    <div>
      <PageBanner
        badge="Support & Partnerships"
        title="Contact Us"
        subtitle="Have questions about book donations, NGO verification, or institutional partnerships? Reach out to the GyanSetu team."
      />

      <div className="container py-5">
        <div className="row g-4">
          <div className="col-lg-5">
            <div className="gs-card p-4 h-100">
              <h4 className="fw-bold gs-text-primary mb-3">Get in Touch</h4>
              <p className="small text-muted mb-4">
                We support individual book donors, schools, public libraries, and registered
                NGOs across India.
              </p>

              <div className="d-flex flex-column gap-3 small mb-4">
                <div className="d-flex align-items-start gap-3">
                  <div className="gs-step-icon flex-shrink-0" style={{ width: 42, height: 42 }}>
                    <FaEnvelope size={16} />
                  </div>
                  <div>
                    <div className="fw-bold gs-text-primary">Email</div>
                    <div className="text-muted">support@gyansetu.org</div>
                  </div>
                </div>
                <div className="d-flex align-items-start gap-3">
                  <div className="gs-step-icon flex-shrink-0" style={{ width: 42, height: 42 }}>
                    <FaMapMarkerAlt size={16} />
                  </div>
                  <div>
                    <div className="fw-bold gs-text-primary">Project Hub</div>
                    <div className="text-muted">Pune, Maharashtra, India</div>
                  </div>
                </div>
                <div className="d-flex align-items-start gap-3">
                  <div className="gs-step-icon flex-shrink-0" style={{ width: 42, height: 42 }}>
                    <FaPhoneAlt size={15} />
                  </div>
                  <div>
                    <div className="fw-bold gs-text-primary">Verification Desk</div>
                    <div className="text-muted">Available via NGO Portal support</div>
                  </div>
                </div>
                <div className="d-flex align-items-start gap-3">
                  <div className="gs-step-icon flex-shrink-0" style={{ width: 42, height: 42 }}>
                    <FaClock size={15} />
                  </div>
                  <div>
                    <div className="fw-bold gs-text-primary">Response Window</div>
                    <div className="text-muted">Monday – Saturday, 9:00 AM – 6:00 PM IST</div>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-3 bg-light small">
                <strong className="gs-text-primary">Looking to verify your NGO?</strong>
                <div className="text-muted mt-1">
                  Submit your registration documents directly inside your{' '}
                  <Link to="/register" className="fw-semibold gs-text-teal text-decoration-none">
                    NGO Portal
                  </Link>{' '}
                  for faster admin review.
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-7">
            <div className="gs-card p-4 p-md-5 h-100">
              <h4 className="fw-bold gs-text-primary mb-2">Send a Message</h4>
              <p className="small text-muted mb-4">
                Have a question or feedback? Drop us a note below.
              </p>

              {submitted && (
                <div className="alert alert-success small">
                  Message recorded. Our team will get back to you soon.
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label htmlFor="contactName" className="form-label small fw-semibold">
                      Full Name *
                    </label>
                    <input
                      id="contactName"
                      name="name"
                      type="text"
                      className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                      value={form.name}
                      onChange={handleChange}
                      placeholder="Your name"
                    />
                    {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="contactEmail" className="form-label small fw-semibold">
                      Email Address *
                    </label>
                    <input
                      id="contactEmail"
                      name="email"
                      type="email"
                      className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                      value={form.email}
                      onChange={handleChange}
                      placeholder="you@example.com"
                    />
                    {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                  </div>
                  <div className="col-12">
                    <label htmlFor="contactTopic" className="form-label small fw-semibold">
                      Topic
                    </label>
                    <select
                      id="contactTopic"
                      name="topic"
                      className="form-select"
                      value={form.topic}
                      onChange={handleChange}
                    >
                      <option>General Inquiry</option>
                      <option>Book Donation Support</option>
                      <option>NGO Verification Help</option>
                      <option>School / Library Partnership</option>
                      <option>Report an Issue</option>
                    </select>
                  </div>
                  <div className="col-12">
                    <label htmlFor="contactMessage" className="form-label small fw-semibold">
                      Message *
                    </label>
                    <textarea
                      id="contactMessage"
                      name="message"
                      rows="5"
                      className={`form-control ${errors.message ? 'is-invalid' : ''}`}
                      value={form.message}
                      onChange={handleChange}
                      placeholder="How can we help you?"
                    />
                    {errors.message && (
                      <div className="invalid-feedback">{errors.message}</div>
                    )}
                  </div>
                </div>
                <button
                  type="submit"
                  className="btn gs-btn-primary px-4 mt-4 d-inline-flex align-items-center gap-2"
                >
                  <FaPaperPlane size={13} />
                  <span>Send Message</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
