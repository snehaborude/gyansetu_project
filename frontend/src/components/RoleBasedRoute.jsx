import { Navigate, Outlet } from 'react-router-dom';
import { getDashboardPathByRole, useAuth } from '../context/AuthContext';
import Loading from './Loading';

export default function RoleBasedRoute({ allowedRoles }) {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return <Loading message="Checking permissions..." />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardPathByRole(user.role)} replace />;
  }

  return <Outlet />;
}
