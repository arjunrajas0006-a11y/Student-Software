import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { homePath, isStudent, useAuth } from '../context/AuthContext.jsx';
import Spinner from './Spinner.jsx';

/** The server checks every request too; this only keeps people on the right pages. */
export default function ProtectedRoute({ portal }) {
  const { user, loading, offline, refreshMe } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner fullPage label="Checking your login…" />;
  if (!user && offline) return <div className="spinner-screen"><strong>No connection to the server.</strong><button className="button primary" onClick={refreshMe}>Try again</button></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (isStudent(user) !== (portal === 'student')) return <Navigate to={homePath(user)} replace />;
  return <Outlet />;
}
