import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Gamepad2,
  KeyRound,
  Shield,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';

const MOSAIC_COVERS = Array.from({ length: 18 }, (_, i) => `/images/products/item_${i + 1}.jpg`);

const EXTRA_DEMO_ACCOUNTS = [
  { label: 'Inventory Manager', email: 'inventory@playgrid.eg', pass: 'Inv@123', persona: 'inventory', role: 'inventory_manager' },
  { label: 'Customer (Ahmed)', email: 'ahmed@playgrid.eg', pass: 'Gamer@123', persona: null, role: 'customer' },
  { label: 'Customer (Omar)', email: 'omar@playgrid.eg', pass: 'Gamer@123', persona: null, role: 'customer' },
];

export default function LoginPage() {
  const { login, demoLogin } = useAuth();
  const { t, langMeta } = useSettings();
  const l = t.login;
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const getAuthErrorMessage = (err) => {
    if (!err.response || err.response.status >= 500) {
      return 'Cannot reach the PlayGrid API server. Check connection and try again.';
    }
    const detail = err.response?.data?.detail;
    return typeof detail === 'string' ? detail : 'Invalid email or password.';
  };

  const handleOneClickDemo = async (persona, targetRoute) => {
    setSubmitting(true);
    try {
      const user = await demoLogin(persona);
      showToast(`1-Click Demo Active: ${user.full_name} (${user.email})`, 'success');
      navigate(targetRoute || (persona === 'admin' ? '/admin/bi' : redirectTo), { replace: true });
    } catch (err) {
      showToast(getAuthErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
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

  const quickLoginExtra = async (acct) => {
    if (acct.persona) {
      return handleOneClickDemo(acct.persona);
    }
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
    <div dir={langMeta.dir} className="relative min-h-[calc(100vh-7rem)] flex items-center justify-center px-4 py-8 overflow-hidden">
      {/* AAA Blurred Game-Art Mosaic Backdrop */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden opacity-35">
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 scale-110 -rotate-6 blur-md">
          {MOSAIC_COVERS.map((src, idx) => (
            <div key={idx} className="aspect-square rounded-2xl overflow-hidden bg-slate-900">
              <img src={src} alt="" className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#090d16]/75 via-[#090d16]/85 to-[#090d16]" />
      </div>

      <div className="relative z-10 w-full max-w-md space-y-4">
        {/* 1-Click Graduation Defense Quick-Login Card */}
        <div className="p-4 sm:p-5 rounded-3xl bg-[#111827]/90 backdrop-blur-xl border border-cyan-500/40 shadow-[0_16px_50px_rgba(0,0,0,0.65)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-[10px] font-mono font-bold text-cyan-300">
              <Zap className="w-3.5 h-3.5 text-cyan-400" />
              {l.demoBadge}
            </span>
            <span className="text-[10px] font-mono text-emerald-300">{l.demoZero}</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">{l.demoDesc}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleOneClickDemo('customer')}
              className="min-h-[52px] px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-400 hover:to-sky-400 text-slate-950 font-extrabold text-xs flex items-center justify-between gap-2 shadow-lg transition-all disabled:opacity-60"
            >
              <span className="flex items-center gap-2 text-start">
                <Gamepad2 className="w-4 h-4 shrink-0" />
                <span>
                  <span className="block leading-tight">{l.demoCustTitle}</span>
                  <span className="block text-[10px] font-mono opacity-80">player@playgrid.eg</span>
                </span>
              </span>
              <span className="px-1.5 py-0.5 rounded bg-slate-950/20 text-[9px] font-mono whitespace-nowrap shrink-0">1-TAP</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleOneClickDemo('admin', '/admin/bi')}
              className="min-h-[52px] px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-extrabold text-xs flex items-center justify-between gap-2 shadow-lg transition-all disabled:opacity-60"
            >
              <span className="flex items-center gap-2 text-start">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  <span className="block leading-tight">{l.demoAdminTitle}</span>
                  <span className="block text-[10px] font-mono opacity-80">admin@playgrid.eg</span>
                </span>
              </span>
              <span className="px-1.5 py-0.5 rounded bg-slate-950/20 text-[9px] font-mono whitespace-nowrap shrink-0">1-TAP</span>
            </button>
          </div>
        </div>

        {/* Sleek Dark Glass Sign-In Card */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#111520]/95 backdrop-blur-xl border border-slate-700/70 shadow-[0_24px_70px_rgba(0,0,0,0.75)] space-y-5">
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold text-white tracking-tight">{l.title}</h1>
            <p className="text-xs text-slate-400">{l.subtitle}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">{l.emailLabel}</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="player@playgrid.eg"
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#1c2130] border border-slate-700/80 text-base sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">{l.passwordLabel}</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[46px] ps-4 pe-11 py-2.5 rounded-xl bg-[#1c2130] border border-slate-700/80 text-base sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute end-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-white"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] py-3 rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 text-white font-extrabold text-sm shadow-lg shadow-violet-600/25 transition-all disabled:opacity-60"
            >
              {submitting ? l.submitting : l.submit}
            </button>
          </form>

          <p className="text-center text-xs text-slate-400">
            {l.newHere}{' '}
            <Link to="/register" className="text-cyan-400 hover:underline font-bold">
              {l.createAccount}
            </Link>
          </p>
        </div>

        {/* Collapsible Extra RBAC Personas */}
        <div className="rounded-2xl bg-[#111520]/90 backdrop-blur-xl border border-slate-800 overflow-hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(!drawerOpen)}
            className="w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-300 hover:bg-slate-800/40 transition-colors"
          >
            <span className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-violet-400" />
              {l.morePersonas}
            </span>
            {drawerOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {drawerOpen && (
            <div className="px-4 pb-4 grid grid-cols-1 sm:grid-cols-3 gap-2 border-t border-slate-800 pt-3">
              {EXTRA_DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.email}
                  type="button"
                  onClick={() => quickLoginExtra(acct)}
                  disabled={submitting}
                  className="p-2.5 rounded-xl bg-[#090d16] border border-slate-800 hover:border-cyan-500/50 text-start transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-white group-hover:text-cyan-300">
                      {acct.label}
                    </span>
                    <Shield className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400" />
                  </div>
                  <p className="text-[10px] font-mono text-slate-400 mt-1 truncate">{acct.email}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
