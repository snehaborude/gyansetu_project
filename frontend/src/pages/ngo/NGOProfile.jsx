import { useEffect, useState } from 'react';
import { FaBuilding, FaCheckCircle, FaClock, FaExclamationTriangle } from 'react-icons/fa';
import { extractErrorMessage } from '../../api/axiosInstance';
import { createNgoProfile, getMyNgoProfile, updateMyNgoProfile } from '../../api/ngoApi';
import Loading from '../../components/Loading';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { validateNgoProfileForm } from '../../utils/validation';

export default function NGOProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [isNewProfile, setIsNewProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    organizationName: '',
    organizationType: 'NGO',
    registrationNumber: '',
    contactNumber: user?.phone || '',
    address: user?.address || '',
    city: user?.city || '',
    state: user?.state || '',
    description: '',
    websiteUrl: '',
    verificationDocUrl: '',
  });

  useEffect(() => {
    (async () => {
      setLoading(true);
      setApiError('');
      try {
        const data = await getMyNgoProfile();
        setProfile(data);
        setIsNewProfile(false);
        setForm({
          organizationName: data.organizationName || '',
          organizationType: data.organizationType || 'NGO',
          registrationNumber: data.registrationNumber || '',
          contactNumber: data.contactNumber || '',
          address: data.address || '',
          city: data.city || '',
          state: data.state || '',
          description: data.description || '',
          websiteUrl: data.websiteUrl || '',
          verificationDocUrl: data.verificationDocUrl || '',
        });
      } catch (err) {
        if (err?.response?.status === 404) {
          setIsNewProfile(true);
        } else {
          setApiError(extractErrorMessage(err, 'Failed to load NGO profile.'));
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setApiError('');
    setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateNgoProfileForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const payload = {
      organizationName: form.organizationName.trim(),
      organizationType: form.organizationType,
      registrationNumber: form.registrationNumber.trim(),
      contactNumber: form.contactNumber.trim() || null,
      address: form.address.trim() || null,
      city: form.city.trim() || null,
      state: form.state.trim() || null,
      description: form.description.trim() || null,
      websiteUrl: form.websiteUrl.trim() || null,
      verificationDocUrl: form.verificationDocUrl.trim() || null,
    };

    setSubmitting(true);
    setApiError('');
    setSuccess('');
    try {
      const saved = isNewProfile
        ? await createNgoProfile(payload)
        : await updateMyNgoProfile(payload);
      setProfile(saved);
      setIsNewProfile(false);
      setSuccess(
        isNewProfile
          ? 'NGO profile submitted! Your application is now PENDING admin verification.'
          : 'NGO profile updated successfully.'
      );
    } catch (err) {
      setApiError(extractErrorMessage(err, 'Could not save NGO profile.'));
      if (err?.fieldErrors) {
        setErrors((prev) => ({ ...prev, ...err.fieldErrors }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loading message="Loading NGO profile..." />;

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 className="fw-bold gs-text-primary mb-1 d-flex align-items-center gap-2">
            <FaBuilding size={22} />
            NGO Organization Profile
          </h3>
          <p className="text-muted small mb-0">
            Submit accurate registration details so administrators can verify your organization.
          </p>
        </div>
        {profile && (
          <div className="d-flex align-items-center gap-2">
            <span className="small text-muted fw-semibold">Verification Status:</span>
            <StatusBadge status={profile.verificationStatus} />
          </div>
        )}
      </div>

      {profile?.verificationStatus === 'VERIFIED' && (
        <div className="alert alert-success d-flex align-items-center gap-2 small">
          <FaCheckCircle />
          <span>
            Verified
            {profile.verifiedAt
              ? ` on ${new Date(profile.verifiedAt).toLocaleDateString()}`
              : ''}
            . You can browse and request available books.
          </span>
        </div>
      )}

      {profile?.verificationStatus === 'PENDING' && (
        <div className="alert alert-info d-flex align-items-center gap-2 small">
          <FaClock />
          <span>
            Your application is pending administrator review. Verification status cannot be
            modified directly by NGO accounts.
          </span>
        </div>
      )}

      {profile?.verificationStatus === 'REJECTED' && (
        <div className="alert alert-danger d-flex align-items-start gap-2 small">
          <FaExclamationTriangle className="mt-1 flex-shrink-0" />
          <div>
            <strong>Application Rejected.</strong>
            {profile.rejectionReason && (
              <div className="mt-1">Reason: {profile.rejectionReason}</div>
            )}
          </div>
        </div>
      )}

      {success && <div className="alert alert-success small">{success}</div>}
      {apiError && <div className="alert alert-danger small">{apiError}</div>}

      <div className="gs-card p-4">
        <form onSubmit={handleSubmit} noValidate>
          <div className="row g-3">
            <div className="col-md-6">
              <label htmlFor="organizationName" className="form-label fw-semibold">
                Organization Name *
              </label>
              <input
                id="organizationName"
                name="organizationName"
                type="text"
                className={`form-control ${errors.organizationName ? 'is-invalid' : ''}`}
                value={form.organizationName}
                onChange={handleChange}
                placeholder="e.g., Vidya Setu Foundation"
              />
              {errors.organizationName && (
                <div className="invalid-feedback">{errors.organizationName}</div>
              )}
            </div>

            <div className="col-md-3">
              <label htmlFor="organizationType" className="form-label fw-semibold">
                Organization Type *
              </label>
              <select
                id="organizationType"
                name="organizationType"
                className={`form-select ${errors.organizationType ? 'is-invalid' : ''}`}
                value={form.organizationType}
                onChange={handleChange}
              >
                <option value="NGO">NGO</option>
                <option value="SCHOOL">School</option>
                <option value="LIBRARY">Library</option>
                <option value="TRUST">Trust</option>
              </select>
              {errors.organizationType && (
                <div className="invalid-feedback">{errors.organizationType}</div>
              )}
            </div>

            <div className="col-md-3">
              <label htmlFor="registrationNumber" className="form-label fw-semibold">
                Registration Number *
              </label>
              <input
                id="registrationNumber"
                name="registrationNumber"
                type="text"
                className={`form-control ${errors.registrationNumber ? 'is-invalid' : ''}`}
                value={form.registrationNumber}
                onChange={handleChange}
                placeholder="REG/MH/2025/001"
              />
              {errors.registrationNumber && (
                <div className="invalid-feedback">{errors.registrationNumber}</div>
              )}
            </div>

            <div className="col-md-4">
              <label htmlFor="contactNumber" className="form-label fw-semibold">
                Contact Number
              </label>
              <input
                id="contactNumber"
                name="contactNumber"
                type="text"
                className={`form-control ${errors.contactNumber ? 'is-invalid' : ''}`}
                value={form.contactNumber}
                onChange={handleChange}
                placeholder="+91 9876543210"
              />
              {errors.contactNumber && (
                <div className="invalid-feedback">{errors.contactNumber}</div>
              )}
            </div>

            <div className="col-md-4">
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

            <div className="col-md-4">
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
                placeholder="Full street address"
              />
            </div>

            <div className="col-md-6">
              <label htmlFor="websiteUrl" className="form-label fw-semibold">
                Website URL
              </label>
              <input
                id="websiteUrl"
                name="websiteUrl"
                type="url"
                className={`form-control ${errors.websiteUrl ? 'is-invalid' : ''}`}
                value={form.websiteUrl}
                onChange={handleChange}
                placeholder="https://example.org"
              />
              {errors.websiteUrl && (
                <div className="invalid-feedback">{errors.websiteUrl}</div>
              )}
            </div>

            <div className="col-md-6">
              <label htmlFor="verificationDocUrl" className="form-label fw-semibold">
                Verification Document URL
              </label>
              <input
                id="verificationDocUrl"
                name="verificationDocUrl"
                type="url"
                className={`form-control ${errors.verificationDocUrl ? 'is-invalid' : ''}`}
                value={form.verificationDocUrl}
                onChange={handleChange}
                placeholder="https://drive.google.com/..."
              />
              {errors.verificationDocUrl && (
                <div className="invalid-feedback">{errors.verificationDocUrl}</div>
              )}
            </div>

            <div className="col-12">
              <label htmlFor="description" className="form-label fw-semibold">
                About Organization
              </label>
              <textarea
                id="description"
                name="description"
                rows="3"
                className="form-control"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe your mission, beneficiaries, and book requirements..."
              />
            </div>
          </div>

          <div className="mt-4 d-flex gap-2">
            <button
              type="submit"
              className="btn gs-btn-primary fw-semibold px-4"
              disabled={submitting}
            >
              {submitting
                ? 'Saving...'
                : isNewProfile
                  ? 'Submit Profile for Verification'
                  : 'Update Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
