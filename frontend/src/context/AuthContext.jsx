import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchCurrentUser, loginUser } from '../api/authApi';
import {
  clearAuthStorage,
  getStoredUser,
  getToken,
  isTokenExpired,
  setStoredUser,
  setToken,
} from '../utils/tokenUtils';

const AuthContext = createContext(null);

export function getDashboardPathByRole(role) {
  switch (role) {
    case 'DONOR':
      return '/donor/dashboard';
    case 'NGO':
      return '/ngo/dashboard';
    case 'ADMIN':
      return '/admin/dashboard';
    default:
      return '/';
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const token = getToken();
    if (!token || isTokenExpired(token)) {
      clearAuthStorage();
      return null;
    }
    return getStoredUser();
  });
  const [token, setAuthToken] = useState(() => {
    const stored = getToken();
    return stored && !isTokenExpired(stored) ? stored : null;
  });
  const [loading, setLoading] = useState(() => Boolean(getToken() && !isTokenExpired(getToken())));

  const logout = useCallback(() => {
    clearAuthStorage();
    setAuthToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = getToken();
    if (!activeToken || isTokenExpired(activeToken)) {
      logout();
      setLoading(false);
      return null;
    }
    try {
      const currentUser = await fetchCurrentUser();
      setStoredUser(currentUser);
      setUser(currentUser);
      setAuthToken(activeToken);
      return currentUser;
    } catch {
      logout();
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshUser();
    // Validate any existing stored token once on initial app mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener('gyansetu:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('gyansetu:unauthorized', handleUnauthorized);
  }, [logout]);

  const login = async (credentials) => {
    const data = await loginUser(credentials);
    setToken(data.token);
    setStoredUser(data.user);
    setAuthToken(data.token);
    setUser(data.user);
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
