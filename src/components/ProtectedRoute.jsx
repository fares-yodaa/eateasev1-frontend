import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth, homeFor } from '../context/AuthContext.jsx';
import { Spinner } from './ui.jsx';

// gate private routes — needs login + optional role check
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Spinner label="Checking your session…" />;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (roles && roles.indexOf(user.role) === -1) {
    return <Navigate to={homeFor(user.role)} replace />;
  }

  return <Outlet />;
}