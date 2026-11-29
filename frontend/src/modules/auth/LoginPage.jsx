import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp, KeyRound, LogIn, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const DEMO_ACCOUNTS = [
  { label: 'Super Admin', email: 'admin@playgrid.eg', pass: 'Admin@123', role: 'super_admin' },
  { label: 'Inventory Mgr', email: 'inventory@playgrid.eg', pass: 'Inv@123', role: 'inventory_manager' },
  { label: 'Customer (Ahmed)', email: 'ahmed@playgrid.eg', pass: 'Gamer@123', role: 'customer' },
  { label: 'Customer (Omar)', email: 'omar@playgrid.eg', pass: 'Gamer@123', role: 'customer' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(true);

  const getAuthErrorMessage = (err) => {
    if (!err.response || err.response.status >= 500) {
      return 'Cannot reach the Backend API (port 8000). Make sure uvicorn is running.';
    }
    const detail = err.response?.data?.detail;
    return typeof detail === 'string' ? detail : 'Invalid email or password.';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.full_name}!`, 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      showToast(getAuthErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = async (acct) => {
    setEmail(acct.email);
    setPassword(acct.pass);
    setSubmitting(true);
    try {
      const user = await login(acct.email, acct.pass);
      showToast(`Signed in as ${user.full_name} (${user.role})`, 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      showToast(getAuthErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-12 space-y-6">
      <div className="p-8 rounded-2xl bg-[#111827] border border-slate-800 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-xl bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center">
            <LogIn className="w-6 h-6 text-cyan-400" />
          </div>
          <h1 className="text-2xl font-extrabold text-white">Sign In to PlayGrid EG</h1>
          <p className="text-xs text-slate-400">
            Access your Console Serial Vault, Gamepad Certificates, and RBAC Security Tools.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ahmed@playgrid.eg"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white font-bold text-sm shadow-lg transition-all disabled:opacity-60"
          >
            {submitting ? 'Authenticating…' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-xs text-slate-400">
          New to PlayGrid EG?{' '}
          <Link to="/register" className="text-cyan-400 hover:underline font-semibold">
            Create an account
          </Link>
        </p>
      </div>

      {/* Collapsible Evaluator Quick-Fill Demo Credentials Drawer */}
      <div className="rounded-2xl bg-[#111827]/90 border border-violet-500/30 overflow-hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(!drawerOpen)}
          className="w-full px-5 py-3.5 flex items-center justify-between text-xs font-semibold text-violet-200 hover:bg-slate-800/40 transition-colors"
        >
          <span className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-violet-400" />
            Evaluator Quick-Fill Demo Accounts (1-Click Sign In)
          </span>
          {drawerOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {drawerOpen && (
          <div className="px-5 pb-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 border-t border-slate-800 pt-4">
            {DEMO_ACCOUNTS.map((acct) => (
              <button
                key={acct.email}
                type="button"
                onClick={() => quickLogin(acct)}
                disabled={submitting}
                className="p-3 rounded-xl bg-[#090d16] border border-slate-800 hover:border-cyan-500/50 text-left transition-all group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white group-hover:text-cyan-300">
                    {acct.label}
                  </span>
                  <Shield className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400" />
                </div>
                <p className="text-[11px] font-mono text-slate-400 mt-1">{acct.email}</p>
                <p className="text-[10px] font-mono text-violet-400 mt-0.5">Role: {acct.role}</p>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
