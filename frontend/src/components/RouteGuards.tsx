import { ShieldAlert } from 'lucide-react';
import { Link, Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { LoadingState } from './ui';

/** Layout route: only logged-in users see the nested pages. */
export function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <LoadingState label="Loading your session…" />;
  if (status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}

/** Layout route: only admins see the nested pages; others get a clear 403 message. */
export function AdminRoute() {
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <LoadingState label="Loading your session…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-amber-50 text-amber-600">
          <ShieldAlert />
        </div>
        <h1 className="text-xl font-bold">Admins only</h1>
        <p className="mt-2 text-slate-500">You need an admin account to manage events.</p>
        <Link to="/" className="btn-primary mt-6">
          Back to events
        </Link>
      </div>
    );
  }
  return <Outlet />;
}
