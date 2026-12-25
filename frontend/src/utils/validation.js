const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d\s])\S{8,72}$/;
const PHONE_REGEX = /^[0-9+\-()\s]{7,20}$/;
const URL_REGEX = /^https?:\/\/.+$/;

export function validateLoginForm({ email, password }) {
  const errors = {};
  if (!email || !email.trim()) {
    errors.email = 'Email is required.';
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!password) {
    errors.password = 'Password is required.';
  }
  return errors;
}

export function validateRegistrationForm(form) {
  const errors = {};
  if (!form.fullName || form.fullName.trim().length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  }
  if (!form.email || !EMAIL_REGEX.test(form.email.trim())) {
    errors.email = 'Please provide a valid email address.';
  }
  if (!form.password || !PASSWORD_REGEX.test(form.password)) {
    errors.password =
      'Password must be 8-72 chars with uppercase, lowercase, digit, special character, and no spaces.';
  }
  if (form.phone && form.phone.trim() && !PHONE_REGEX.test(form.phone.trim())) {
    errors.phone = 'Please enter a valid phone number (7-20 digits/symbols).';
  }
  if (form.role !== 'DONOR' && form.role !== 'NGO') {
    errors.role = 'Please select DONOR or NGO.';
  }
  return errors;
}

export function validateBookForm(form) {
  const errors = {};
  if (!form.categoryId) errors.categoryId = 'Please select a category.';
  if (!form.title || form.title.trim().length < 2) errors.title = 'Book title must be at least 2 characters.';
  if (!form.bookCondition) errors.bookCondition = 'Please select book condition.';
  if (!form.quantity || Number(form.quantity) < 1) errors.quantity = 'Quantity must be at least 1.';
  if (!form.pickupAddress || !form.pickupAddress.trim()) errors.pickupAddress = 'Pickup address is required.';
  if (!form.pickupCity || !form.pickupCity.trim()) errors.pickupCity = 'Pickup city is required.';
  if (!form.pickupState || !form.pickupState.trim()) errors.pickupState = 'Pickup state is required.';
  if (!form.pickupPincode || !form.pickupPincode.trim()) errors.pickupPincode = 'Pickup pincode is required.';
  return errors;
}

export function validateNgoProfileForm(form) {
  const errors = {};
  if (!form.organizationName || form.organizationName.trim().length < 2) {
    errors.organizationName = 'Organization name must be at least 2 characters.';
  }
  if (!form.organizationType) {
    errors.organizationType = 'Organization type is required.';
  }
  if (!form.registrationNumber || form.registrationNumber.trim().length < 2) {
    errors.registrationNumber = 'Registration number is required.';
  }
  if (form.contactNumber && form.contactNumber.trim() && !PHONE_REGEX.test(form.contactNumber.trim())) {
    errors.contactNumber = 'Please enter a valid contact number.';
  }
  if (form.websiteUrl && form.websiteUrl.trim() && !URL_REGEX.test(form.websiteUrl.trim())) {
    errors.websiteUrl = 'Website URL must start with http:// or https://.';
  }
  if (form.verificationDocUrl && form.verificationDocUrl.trim() && !URL_REGEX.test(form.verificationDocUrl.trim())) {
    errors.verificationDocUrl = 'Document URL must start with http:// or https://.';
  }
  return errors;
}
