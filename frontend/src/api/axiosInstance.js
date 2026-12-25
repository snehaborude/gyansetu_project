import axios from 'axios';
import { clearAuthStorage, getToken } from '../utils/tokenUtils';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Attach Bearer JWT automatically when present.
axiosInstance.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Normalize API errors and handle 401/403/5xx consistently.
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const data = error.response?.data;

    let userMessage = 'Unable to connect to the server. Please try again.';
    if (data?.message) {
      userMessage = data.message;
    } else if (status === 401) {
      userMessage = 'Your session is invalid or expired. Please log in again.';
    } else if (status === 403) {
      userMessage = 'You do not have permission to perform this action.';
    } else if (status >= 500) {
      userMessage = 'A server error occurred. Please try again later.';
    }

    const requestUrl = error.config?.url || '';
    const isAuthAttempt =
      requestUrl.includes('/auth/login') || requestUrl.includes('/users/register');

    if (status === 401 && !isAuthAttempt && getToken()) {
      clearAuthStorage();
      window.dispatchEvent(new Event('gyansetu:unauthorized'));
    }

    error.userMessage = userMessage;
    error.fieldErrors = data?.fieldErrors || null;
    return Promise.reject(error);
  }
);

export function extractErrorMessage(error, fallback = 'Something went wrong.') {
  return error?.userMessage || error?.response?.data?.message || fallback;
}

export default axiosInstance;
