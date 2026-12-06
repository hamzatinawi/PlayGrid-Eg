import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, allowedRoles = [] }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto py-16 px-4 text-center text-slate-400 text-sm">
        Verifying session credentials…
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <div className="max-w-xl mx-auto my-14 p-8 rounded-2xl bg-[#111827] border border-rose-500/40 text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-full bg-rose-500/15 border border-rose-500/40 flex items-center justify-center">
          <ShieldAlert className="w-6 h-6 text-rose-400" />
        </div>
        <h1 className="text-xl font-bold text-white">403 — Access Denied (RBAC Guard)</h1>
        <p className="text-sm text-slate-400">
          Your account role (<span className="font-mono text-cyan-300">{user.role}</span>) does not have permission to access this security perimeter. Required:{' '}
          <span className="font-mono text-amber-300">{allowedRoles.join(', ')}</span>.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/store"
            className="inline-block px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-sm font-semibold text-white"
          >
            Browse Storefront
          </Link>
          <Link
            to="/"
            className="inline-block px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-white"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
