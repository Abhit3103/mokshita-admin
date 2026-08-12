import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AdminLogin from './AdminLogin';

/** Spin until auth state resolves, then gate on condition */
export function ProtectedRoute({ children, requireAdmin = false }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-overlay" style={{ minHeight: '100vh' }}>
        <div className="spinner" />
      </div>
    );
  }

  if (!user) {
    return <AdminLogin />;
  }
  if (requireAdmin && user.role !== 'admin') return <Navigate to="/shop" replace />;
  return children;
}

