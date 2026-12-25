import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { FaUserPlus } from 'react-icons/fa';
import { extractErrorMessage } from '../api/axiosInstance';
import { registerUser } from '../api/userApi';
import { getDashboardPathByRole, useAuth } from '../context/AuthContext';
import { validateRegistrationForm } from '../utils/validation';

export default function Register() {
  const { isAuthenticated, user, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    role: 'DONOR',
    city: '',
    state: '',
    address: '',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && isAuthenticated && user) {
    return <Navigate to={getDashboardPathByRole(user.role)} replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setApiError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateRegistrationForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setApiError('');
    try {
      await registerUser({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim() || null,
        role: form.role,
        city: form.city.trim() || null,
        state: form.state.trim() || null,
        address: form.address.trim() || null,
      });
      navigate('/login', {
        replace: true,
        state: { message: 'Registration successful! Please sign in with your credentials.' },
      });
    } catch (err) {
      setApiError(extractErrorMessage(err, 'Registration failed. Please check your details.'));
      if (err?.fieldErrors) {
        setErrors((prev) => ({ ...prev, ...err.fieldErrors }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-7">
          <div className="gs-card p-4 p-md-5">
            <div className="text-center mb-4">
              <div className="gs-step-icon mx-auto mb-3">
                <FaUserPlus size={22} />
              </div>
              <h2 className="fw-bold gs-text-primary mb-1">Create GyanSetu Account</h2>
              <p className="text-muted small mb-0">
                Register as a Book Donor or an NGO / School / Library
              </p>
            </div>

            {apiError && <div className="alert alert-danger small">{apiError}</div>}

            <form onSubmit={handleSubmit} noValidate>
              <div className="row g-3">
                <div className="col-md-6">
                  <label htmlFor="fullName" className="form-label fw-semibold">
                    Full Name *
                  </label>
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    className={`form-control ${errors.fullName ? 'is-invalid' : ''}`}
                    value={form.fullName}
                    onChange={handleChange}
                    placeholder="Aarav Kulkarni"
                  />
                  {errors.fullName && (
                    <div className="invalid-feedback">{errors.fullName}</div>
                  )}
                </div>

                <div className="col-md-6">
                  <label htmlFor="role" className="form-label fw-semibold">
                    Account Type *
                  </label>
                  <select
                    id="role"
                    name="role"
                    className={`form-select ${errors.role ? 'is-invalid' : ''}`}
                    value={form.role}
                    onChange={handleChange}
                  >
                    <option value="DONOR">Book Donor</option>
                    <option value="NGO">NGO / School / Library</option>
                  </select>
                  {errors.role && <div className="invalid-feedback">{errors.role}</div>}
                </div>

                <div className="col-md-6">
                  <label htmlFor="email" className="form-label fw-semibold">
                    Email Address *
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                    value={form.email}
                    onChange={handleChange}
                    placeholder="name@example.com"
                  />
                  {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                </div>

                <div className="col-md-6">
                  <label htmlFor="phone" className="form-label fw-semibold">
                    Phone Number
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="text"
                    className={`form-control ${errors.phone ? 'is-invalid' : ''}`}
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+91 9876543210"
                  />
                  {errors.phone && <div className="invalid-feedback">{errors.phone}</div>}
                </div>

                <div className="col-12">
                  <label htmlFor="password" className="form-label fw-semibold">
                    Password *
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Min 8 chars, upper, lower, digit, symbol"
                  />
                  {errors.password && (
                    <div className="invalid-feedback">{errors.password}</div>
                  )}
                </div>

                <div className="col-md-6">
                  <label htmlFor="city" className="form-label fw-semibold">
                    City
                  </label>
                  <input
                    id="city"
                    name="city"
                    type="text"
                    className="form-control"
                    value={form.city}
                    onChange={handleChange}
                    placeholder="Pune"
                  />
                </div>

                <div className="col-md-6">
                  <label htmlFor="state" className="form-label fw-semibold">
                    State
                  </label>
                  <input
                    id="state"
                    name="state"
                    type="text"
                    className="form-control"
                    value={form.state}
                    onChange={handleChange}
                    placeholder="Maharashtra"
                  />
                </div>

                <div className="col-12">
                  <label htmlFor="address" className="form-label fw-semibold">
                    Address
                  </label>
                  <input
                    id="address"
                    name="address"
                    type="text"
                    className="form-control"
                    value={form.address}
                    onChange={handleChange}
                    placeholder="Street / Locality"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn gs-btn-primary w-100 fw-semibold py-2 mt-4"
                disabled={submitting}
              >
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>

            <p className="text-center small text-muted mt-4 mb-0">
              Already registered?{' '}
              <Link to="/login" className="fw-semibold text-decoration-none">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
