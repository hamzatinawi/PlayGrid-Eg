import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRightLeft,
  BarChart3,
  Check,
  ChevronDown,
  Cpu,
  Gamepad2,
  Globe,
  Lock,
  LogOut,
  Menu,
  Package,
  Settings,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Store,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import { useStorefrontState } from '../modules/storefront/storefrontState';

const LINK_BASE =
  'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all';

function navLinkClass({ isActive }) {
  return `${LINK_BASE} ${
    isActive
      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40'
      : 'text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent'
  }`;
}

function NavDropdown({ id, label, icon: Icon, items, openMenu, setOpenMenu, isRtl }) {
  const { pathname } = useLocation();
  const isOpen = openMenu === id;
  const hasActiveChild = items.some((item) => pathname === item.to || pathname.startsWith(`${item.to}/`));

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpenMenu(isOpen ? null : id)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className={`${LINK_BASE} ${
          hasActiveChild || isOpen
            ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40'
            : 'text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent'
        }`}
      >
        <Icon className="w-3.5 h-3.5 shrink-0" />
        {label}
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div
          role="menu"
          dir={isRtl ? 'rtl' : 'ltr'}
          className="absolute left-0 mt-2 w-72 rounded-2xl bg-[#111827] border border-slate-700/80 shadow-2xl p-2 space-y-1 z-50"
        >
          {items.map(({ to, title, desc, icon: ItemIcon, tone = 'text-cyan-400' }) => (
            <NavLink
              key={to}
              to={to}
              role="menuitem"
              onClick={() => setOpenMenu(null)}
              className={({ isActive }) =>
                `flex items-start gap-3 p-2.5 rounded-xl transition-colors ${
                  isActive ? 'bg-cyan-500/15 border border-cyan-500/30' : 'hover:bg-slate-800/80 border border-transparent'
                }`
              }
            >
              <div className="w-8 h-8 rounded-lg bg-[#090d16] border border-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                <ItemIcon className={`w-4 h-4 ${tone}`} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white leading-tight">{title}</p>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{desc}</p>
              </div>
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const { language, langMeta, t, setLanguage } = useSettings();
  const { tradeInCreditEgp } = useStorefrontState();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);
  const navRef = useRef(null);

  const isStaff = user?.role === 'super_admin' || user?.role === 'inventory_manager';
  const isRtl = langMeta.dir === 'rtl';
  const n = t.nav;

  const dealsItems = [
    { to: '/squad-bundles', title: n.squadTitle, desc: n.squadDesc, icon: Users, tone: 'text-violet-400' },
    { to: '/trade-in', title: n.tradeTitle, desc: n.tradeDesc, icon: ArrowRightLeft, tone: 'text-emerald-400' },
  ];

  const trustItems = [
    { to: '/vault/check', title: n.serialTitle, desc: n.serialDesc, icon: ShieldCheck, tone: 'text-emerald-400' },
    { to: '/gamepad-lab', title: n.gamepadTitle, desc: n.gamepadDesc, icon: Cpu, tone: 'text-violet-400' },
    { to: '/vault/my-devices', title: n.vaultTitle, desc: n.vaultDesc, icon: Shield, tone: 'text-cyan-400' },
  ];

  const staffItems = [
    { to: '/admin/bi', title: n.adminBi, desc: 'GMV, Stock, Orders, Returns & Radar', icon: BarChart3, tone: 'text-amber-400' },
    ...(user?.role === 'super_admin'
      ? [{ to: '/admin/security', title: n.securityCenter, desc: 'SHA-256 Tamper Lab & Audit Logs', icon: Lock, tone: 'text-amber-400' }]
      : []),
  ];

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onPointerDown = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    setOpenMenu(null);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#090d16]/90 backdrop-blur-xl print:hidden">
      <div ref={navRef} className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2.5">
        <Link to="/" className="flex items-center gap-2 shrink-0 whitespace-nowrap">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.35)]">
            <Gamepad2 className="w-5 h-5 text-white" />
          </div>
          <div className="flex items-center">
            <span className="font-extrabold tracking-tight text-white text-base whitespace-nowrap">
              PlayGrid <span className="text-cyan-400">EG</span>
            </span>
            <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-mono bg-violet-500/20 text-violet-300 border border-violet-500/30">
              v2
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Main navigation" className="hidden xl:flex items-center gap-1 shrink-0">
          <NavLink to="/store" className={navLinkClass}>
            <Store className="w-3.5 h-3.5 shrink-0" />
            {n.storefront}
          </NavLink>

          <NavDropdown
            id="deals"
            label={n.deals}
            icon={Users}
            items={dealsItems}
            openMenu={openMenu}
            setOpenMenu={setOpenMenu}
            isRtl={isRtl}
          />

          <NavDropdown
            id="trust"
            label={n.verify}
            icon={ShieldCheck}
            items={trustItems}
            openMenu={openMenu}
            setOpenMenu={setOpenMenu}
            isRtl={isRtl}
          />

          <NavLink
            to="/checkout"
            className={navLinkClass}
            title={tradeInCreditEgp > 0 ? `Trade-in credit active: ${tradeInCreditEgp} EGP` : n.checkout}
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            {n.checkout}
            {itemCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-500 text-slate-950">
                {itemCount}
              </span>
            )}
          </NavLink>

          {user && (
            <NavLink to="/orders" className={navLinkClass}>
              <Package className="w-3.5 h-3.5 shrink-0" />
              My Orders
            </NavLink>
          )}

          {isStaff && (
            <>
              <span className="h-5 w-px bg-slate-800 mx-0.5" aria-hidden="true" />
              <NavDropdown
                id="staff"
                label={n.staffMenu || 'Admin'}
                icon={BarChart3}
                items={staffItems}
                openMenu={openMenu}
                setOpenMenu={setOpenMenu}
                isRtl={isRtl}
              />
            </>
          )}
        </nav>

        {/* Language Picker + Settings + Auth */}
        <div className="hidden xl:flex items-center gap-2 shrink-0 whitespace-nowrap">
          {/* Language Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'lang' ? null : 'lang')}
              aria-expanded={openMenu === 'lang'}
              aria-haspopup="menu"
              aria-label={n.language}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#111827] hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-slate-200 transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-cyan-400" />
              <span className="font-mono">{langMeta.short}</span>
              <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform ${openMenu === 'lang' ? 'rotate-180' : ''}`} />
            </button>

            {openMenu === 'lang' && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-48 rounded-2xl bg-[#111827] border border-slate-700/80 shadow-2xl p-1.5 space-y-0.5 z-50"
              >
                {SUPPORTED_LANGUAGES.map((l) => {
                  const active = language === l.code;
                  return (
                    <button
                      key={l.code}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setLanguage(l.code);
                        setOpenMenu(null);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors ${
                        active ? 'bg-cyan-500/15 text-cyan-300 font-bold' : 'text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <span>{l.nativeName}</span>
                      <span className="flex items-center gap-1.5 font-mono text-[10px] text-slate-400">
                        {l.short}
                        {active && <Check className="w-3.5 h-3.5 text-cyan-400" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Settings Link */}
          <NavLink
            to="/settings"
            aria-label={n.settings}
            title={n.settings}
            className={({ isActive }) =>
              `p-2 rounded-xl border transition-colors ${
                isActive
                  ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                  : 'bg-[#111827] text-slate-300 hover:text-white border-slate-700/80 hover:bg-slate-800'
              }`
            }
          >
            <Settings className="w-4 h-4" />
          </NavLink>

          {user ? (
            <div className="flex items-center gap-2 pl-1">
              <div className="text-right max-w-[140px]">
                <p className="text-xs font-semibold text-white leading-none truncate" title={user.full_name}>
                  {user.full_name}
                </p>
                <p className="text-[10px] font-mono text-cyan-400 uppercase mt-1 truncate">
                  {user.role.replace(/_/g, ' ')}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 whitespace-nowrap transition-colors"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                {n.signOut}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link
                to="/login"
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 whitespace-nowrap transition-colors"
              >
                {n.signIn}
              </Link>
              <Link
                to="/register"
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-500 to-violet-600 text-white shadow-md hover:from-cyan-400 hover:to-violet-500 whitespace-nowrap transition-all"
              >
                {n.createAccount}
              </Link>
            </div>
          )}
        </div>

        {/* Mobile & Tablet Controls */}
        <div className="xl:hidden flex items-center gap-2">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            aria-label={n.language}
            className="px-2 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-cyan-300"
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.short}
              </option>
            ))}
          </select>
          <NavLink
            to="/settings"
            aria-label={n.settings}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300"
          >
            <Settings className="w-4 h-4" />
          </NavLink>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Drawer */}
      {mobileOpen && (
        <div dir={isRtl ? 'rtl' : 'ltr'} className="xl:hidden border-t border-slate-800 bg-[#0d1424] px-4 py-4 space-y-4">
          <div className="space-y-1.5">
            <p className="text-[10px] font-mono uppercase tracking-wider text-slate-500 px-1">{n.shopGroup}</p>
            <div className="grid grid-cols-2 gap-2">
              <NavLink to="/store" className={navLinkClass}>
                <Store className="w-3.5 h-3.5 shrink-0" />
                {n.storefront}
              </NavLink>
              <NavLink to="/squad-bundles" className={navLinkClass}>
                <Users className="w-3.5 h-3.5 shrink-0" />
                {n.squadTitle}
              </NavLink>
              <NavLink to="/trade-in" className={navLinkClass}>
                <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
                {n.tradeTitle}
              </NavLink>
              <NavLink to="/checkout" className={navLinkClass}>
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                {n.checkout} {itemCount > 0 ? `(${itemCount})` : ''}
              </NavLink>
              {user && (
                <NavLink to="/orders" className={navLinkClass}>
                  <Package className="w-3.5 h-3.5 shrink-0" />
                  My Orders
                </NavLink>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-[10px] font-mono uppercase tracking-wider text-slate-500 px-1">{n.verifyGroup}</p>
            <div className="grid grid-cols-2 gap-2">
              <NavLink to="/vault/check" className={navLinkClass}>
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                {n.serialTitle}
              </NavLink>
              <NavLink to="/gamepad-lab" className={navLinkClass}>
                <Cpu className="w-3.5 h-3.5 shrink-0" />
                {n.gamepadTitle}
              </NavLink>
              <NavLink to="/vault/my-devices" className={navLinkClass}>
                <Shield className="w-3.5 h-3.5 shrink-0" />
                {n.vaultTitle}
              </NavLink>
              <NavLink to="/settings" className={navLinkClass}>
                <Settings className="w-3.5 h-3.5 shrink-0" />
                {n.settings}
              </NavLink>
            </div>
          </div>

          {isStaff && (
            <div className="space-y-1.5">
              <p className="text-[10px] font-mono uppercase tracking-wider text-amber-400/90 px-1">{n.staffGroup}</p>
              <div className="grid grid-cols-2 gap-2">
                <NavLink to="/admin/bi" className={navLinkClass}>
                  <BarChart3 className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                  {n.adminBi}
                </NavLink>
                {user?.role === 'super_admin' && (
                  <NavLink to="/admin/security" className={navLinkClass}>
                    <Lock className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                    {n.securityCenter}
                  </NavLink>
                )}
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
            {user ? (
              <>
                <span className="text-xs text-slate-300 flex items-center gap-1.5">
                  <UserIcon className="w-3.5 h-3.5 text-cyan-400" />
                  {user.email} ({user.role})
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-semibold text-white"
                >
                  {n.signOut}
                </button>
              </>
            ) : (
              <div className="flex gap-2 w-full">
                <Link to="/login" className="flex-1 text-center py-2 rounded-lg bg-slate-800 text-xs font-semibold">
                  {n.signIn}
                </Link>
                <Link to="/register" className="flex-1 text-center py-2 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold">
                  {n.createAccount}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
