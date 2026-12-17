import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowRightLeft,
  BarChart3,
  Bot,
  Cpu,
  Gamepad2,
  Globe,
  LogIn,
  LogOut,
  Package,
  Settings,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Store,
  UserCheck,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { SUPPORTED_LANGUAGES } from '../../i18n/translations';
import { useStorefrontState } from '../storefront/storefrontState';

export default function AccountHubPage() {
  const { user, demoLogin, logout } = useAuth();
  const { itemCount } = useCart();
  const { language, t, setLanguage } = useSettings();
  const a = t.account;
  const { tradeInCreditEgp } = useStorefrontState();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [switching, setSwitching] = useState(false);

  const isStaff = user?.role === 'super_admin' || user?.role === 'inventory_manager';

  const handleQuickPersona = async (persona, dest) => {
    setSwitching(true);
    try {
      const nextUser = await demoLogin(persona);
      showToast(`Switched to ${nextUser.full_name} (${nextUser.role})`, 'success');
      if (dest) navigate(dest);
    } catch {
      showToast('Demo login unavailable right now.', 'error');
    } finally {
      setSwitching(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 sm:py-8 space-y-5">
      {/* User Identity Banner */}
      <div className="p-5 rounded-2xl bg-gradient-to-br from-[#111827] to-[#0d1526] border border-slate-800 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {user ? (
          <>
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center text-white font-extrabold text-lg shrink-0">
                {user.full_name?.charAt(0) || 'P'}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-lg font-extrabold text-white truncate">{user.full_name}</h1>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase font-bold ${
                      isStaff
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                    }`}
                  >
                    {user.role.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-xs font-mono text-slate-400 truncate mt-0.5">{user.email}</p>
                <p className="text-[11px] text-slate-500 truncate">{user.shipping_address || user.city}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                showToast('Signed out of PlayGrid EG.', 'info');
              }}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 shrink-0"
            >
              <LogOut className="w-4 h-4" />
              {a.signOut}
            </button>
          </>
        ) : (
          <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-extrabold text-white">{a.welcome}</h1>
              <p className="text-xs text-slate-400 mt-0.5">{a.welcomeSub}</p>
            </div>
            <div className="flex gap-2">
              <Link
                to="/login"
                className="min-h-[44px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-500 text-slate-950 text-xs font-extrabold"
              >
                <LogIn className="w-4 h-4" />
                Sign In
              </Link>
              <Link
                to="/register"
                className="min-h-[44px] flex-1 sm:flex-initial inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-bold"
              >
                Register
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* 1-Click Evaluator Persona Switcher */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-cyan-950/40 via-[#111827] to-amber-950/30 border border-cyan-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-300">
            <Zap className="w-4 h-4 text-cyan-400" />
            {a.switcherTitle}
          </span>
          <span className="text-[10px] font-mono text-slate-400">Instant JWT</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={switching}
            onClick={() => handleQuickPersona('customer')}
            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#090d16] hover:border-cyan-400 border border-cyan-500/40 flex items-center justify-between text-start transition-all"
          >
            <span className="flex items-center gap-2.5">
              <Gamepad2 className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>
                <span className="block text-xs font-bold text-white">{a.customerMode}</span>
                <span className="block text-[10px] font-mono text-slate-400">player@playgrid.eg</span>
              </span>
            </span>
            {user?.email === 'player@playgrid.eg' ? (
              <UserCheck className="w-4 h-4 text-emerald-400" />
            ) : (
              <ArrowRight className="w-4 h-4 text-cyan-400" />
            )}
          </button>

          <button
            type="button"
            disabled={switching}
            onClick={() => handleQuickPersona('admin', '/admin/bi')}
            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#090d16] hover:border-amber-400 border border-amber-500/40 flex items-center justify-between text-start transition-all"
          >
            <span className="flex items-center gap-2.5">
              <BarChart3 className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <span className="block text-xs font-bold text-white">{a.adminMode}</span>
                <span className="block text-[10px] font-mono text-slate-400">admin@playgrid.eg</span>
              </span>
            </span>
            {user?.email === 'admin@playgrid.eg' ? (
              <UserCheck className="w-4 h-4 text-emerald-400" />
            ) : (
              <ArrowRight className="w-4 h-4 text-amber-400" />
            )}
          </button>
        </div>
      </div>

      {/* Admin Command Center Quick Card when signed in as staff */}
      {isStaff && (
        <Link
          to="/admin/bi"
          className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40 flex items-center justify-between gap-3 hover:bg-amber-500/15 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-300">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-amber-200">{a.openAdmin}</p>
              <p className="text-xs text-amber-300/80">{a.openAdminSub}</p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-amber-300 shrink-0" />
        </Link>
      )}

      {/* Amazon-Style Customer Hub Shortcuts */}
      <div className="grid grid-cols-2 gap-3">
        <Link
          to="/orders"
          className="min-h-[84px] p-4 rounded-2xl bg-[#111827] border border-slate-800 hover:border-cyan-500/40 flex flex-col justify-between"
        >
          <Package className="w-5 h-5 text-cyan-400" />
          <div>
            <p className="text-sm font-bold text-white mt-2">{a.myOrders}</p>
            <p className="text-[11px] text-slate-400">{a.myOrdersSub}</p>
          </div>
        </Link>

        <Link
          to="/vault/my-devices"
          className="min-h-[84px] p-4 rounded-2xl bg-[#111827] border border-slate-800 hover:border-cyan-500/40 flex flex-col justify-between"
        >
          <Shield className="w-5 h-5 text-emerald-400" />
          <div>
            <p className="text-sm font-bold text-white mt-2">{a.myVault}</p>
            <p className="text-[11px] text-slate-400">{a.myVaultSub}</p>
          </div>
        </Link>

        <Link
          to="/gamepad-lab"
          className="min-h-[84px] p-4 rounded-2xl bg-[#111827] border border-slate-800 hover:border-violet-500/40 flex flex-col justify-between"
        >
          <Cpu className="w-5 h-5 text-violet-400" />
          <div>
            <p className="text-sm font-bold text-white mt-2">{a.proLab}</p>
            <p className="text-[11px] text-slate-400">{a.proLabSub}</p>
          </div>
        </Link>

        <Link
          to="/trade-in"
          className="min-h-[84px] p-4 rounded-2xl bg-[#111827] border border-slate-800 hover:border-emerald-500/40 flex flex-col justify-between"
        >
          <ArrowRightLeft className="w-5 h-5 text-emerald-400" />
          <div>
            <p className="text-sm font-bold text-white mt-2">{a.tradeIn}</p>
            <p className="text-[11px] text-emerald-300 font-mono">
              {tradeInCreditEgp > 0 ? `${tradeInCreditEgp.toLocaleString()} EGP` : a.tradeInSub}
            </p>
          </div>
        </Link>

        <Link
          to="/checkout"
          className="min-h-[84px] p-4 rounded-2xl bg-[#111827] border border-slate-800 hover:border-cyan-500/40 flex flex-col justify-between"
        >
          <ShoppingBag className="w-5 h-5 text-cyan-400" />
          <div>
            <p className="text-sm font-bold text-white mt-2">{a.cart}</p>
            <p className="text-[11px] text-slate-400">{itemCount} items</p>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('playgrid:open-copilot'))}
          className="min-h-[84px] p-4 rounded-2xl bg-[#111827] border border-slate-800 hover:border-violet-500/40 flex flex-col justify-between text-start"
        >
          <Bot className="w-5 h-5 text-violet-400" />
          <div>
            <p className="text-sm font-bold text-white mt-2">{a.copilot}</p>
            <p className="text-[11px] text-slate-400">{a.copilotSub}</p>
          </div>
        </button>
      </div>

      {/* Language & Preferences */}
      <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Globe className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-bold text-white">{a.langLabel}</span>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            aria-label="Language"
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#090d16] border border-slate-700 text-xs font-semibold text-white"
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.nativeName} ({l.short})
              </option>
            ))}
          </select>
          <Link
            to="/settings"
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 text-xs font-semibold text-slate-200"
          >
            <Settings className="w-3.5 h-3.5" />
            {a.settingsBtn}
          </Link>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <Link to="/store" className="inline-flex items-center gap-1 text-cyan-400 font-semibold">
          <Store className="w-3.5 h-3.5" />
          Browse Store
        </Link>
        <Link to="/vault/check" className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
          <ShieldCheck className="w-3.5 h-3.5" />
          Public Serial Lookup
        </Link>
      </div>
    </div>
  );
}
