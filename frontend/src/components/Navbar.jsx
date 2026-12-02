import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRightLeft,
  BarChart3,
  ChevronDown,
  Cpu,
  Gamepad2,
  Lock,
  LogOut,
  Menu,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Store,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStorefrontState } from '../modules/storefront/storefrontState';

const LINK_BASE =
  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all';

function navLinkClass({ isActive }) {
  return `${LINK_BASE} ${
    isActive
      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40'
      : 'text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent'
  }`;
}

function NavDropdown({ id, label, icon: Icon, items, openMenu, setOpenMenu }) {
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

const DEALS_ITEMS = [
  {
    to: '/squad-bundles',
    title: 'Squad Split Bundles',
    desc: 'Split multi-copy packs with friends & save 8%–15%',
    icon: Users,
    tone: 'text-violet-400',
  },
  {
    to: '/trade-in',
    title: 'Instant EGP Trade-In',
    desc: 'Estimate trade-in value & apply credit to your order',
    icon: ArrowRightLeft,
    tone: 'text-emerald-400',
  },
];

const TRUST_ITEMS = [
  {
    to: '/vault/check',
    title: 'Public Serial Checker',
    desc: 'Verify console anti-theft passport before buying used',
    icon: ShieldCheck,
    tone: 'text-emerald-400',
  },
  {
    to: '/gamepad-lab',
    title: 'Live Gamepad Lab',
    desc: 'Test stick drift in 3s & generate QR health certificates',
    icon: Cpu,
    tone: 'text-violet-400',
  },
  {
    to: '/vault/my-devices',
    title: 'My Console Vault',
    desc: 'Register your gear, log repairs & OTP-transfer ownership',
    icon: Shield,
    tone: 'text-cyan-400',
  },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cartCount, tradeInCreditEgp } = useStorefrontState();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);
  const navRef = useRef(null);

  const isStaff = user?.role === 'super_admin' || user?.role === 'inventory_manager';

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
      <div ref={navRef} className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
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

        {/* Desktop Nav — clean customer-first grouping */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1 min-w-0">
          <NavLink to="/store" className={navLinkClass}>
            <Store className="w-3.5 h-3.5 shrink-0" />
            Storefront
          </NavLink>

          <NavDropdown
            id="deals"
            label="Deals & Trade-In"
            icon={Users}
            items={DEALS_ITEMS}
            openMenu={openMenu}
            setOpenMenu={setOpenMenu}
          />

          <NavDropdown
            id="trust"
            label="Verify & Safety"
            icon={ShieldCheck}
            items={TRUST_ITEMS}
            openMenu={openMenu}
            setOpenMenu={setOpenMenu}
          />

          <NavLink
            to="/checkout"
            className={navLinkClass}
            title={tradeInCreditEgp > 0 ? `Trade-in credit active: ${tradeInCreditEgp} EGP` : 'Cart & Checkout'}
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            Checkout
            {cartCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-500 text-slate-950">
                {cartCount}
              </span>
            )}
          </NavLink>

          {isStaff && (
            <>
              <span className="h-5 w-px bg-slate-800 mx-1" aria-hidden="true" />
              <NavLink to="/admin/bi" className={navLinkClass}>
                <BarChart3 className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                Admin BI
              </NavLink>
              {user?.role === 'super_admin' && (
                <NavLink to="/admin/security" className={navLinkClass}>
                  <Lock className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                  Security Center
                </NavLink>
              )}
            </>
          )}
        </nav>

        {/* Auth Actions */}
        <div className="hidden lg:flex items-center gap-2 shrink-0 whitespace-nowrap">
          {user ? (
            <div className="flex items-center gap-2.5">
              <div className="text-right">
                <p className="text-xs font-semibold text-white leading-none whitespace-nowrap">{user.full_name}</p>
                <p className="text-[10px] font-mono text-cyan-400 uppercase mt-1 whitespace-nowrap">
                  {user.role.replace(/_/g, ' ')}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 whitespace-nowrap transition-colors"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                Sign Out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link
                to="/login"
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 whitespace-nowrap transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-500 to-violet-600 text-white shadow-md hover:from-cyan-400 hover:to-violet-500 whitespace-nowrap transition-all"
              >
                Create Account
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="lg:hidden p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer — categorized for easy scanning */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-[#0d1424] px-4 py-4 space-y-4">
          <div className="space-y-1.5">
            <p className="text-[10px] font-mono uppercase tracking-wider text-slate-500 px-1">Shop &amp; Deals</p>
            <div className="grid grid-cols-2 gap-2">
              <NavLink to="/store" className={navLinkClass}>
                <Store className="w-3.5 h-3.5 shrink-0" />
                Storefront
              </NavLink>
              <NavLink to="/squad-bundles" className={navLinkClass}>
                <Users className="w-3.5 h-3.5 shrink-0" />
                Squads
              </NavLink>
              <NavLink to="/trade-in" className={navLinkClass}>
                <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
                Trade-In
              </NavLink>
              <NavLink to="/checkout" className={navLinkClass}>
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                Checkout {cartCount > 0 ? `(${cartCount})` : ''}
              </NavLink>
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-[10px] font-mono uppercase tracking-wider text-slate-500 px-1">Verify &amp; Safety</p>
            <div className="grid grid-cols-2 gap-2">
              <NavLink to="/vault/check" className={navLinkClass}>
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                Serial Checker
              </NavLink>
              <NavLink to="/gamepad-lab" className={navLinkClass}>
                <Cpu className="w-3.5 h-3.5 shrink-0" />
                Gamepad Lab
              </NavLink>
              <NavLink to="/vault/my-devices" className={navLinkClass}>
                <Shield className="w-3.5 h-3.5 shrink-0" />
                My Vault
              </NavLink>
            </div>
          </div>

          {isStaff && (
            <div className="space-y-1.5">
              <p className="text-[10px] font-mono uppercase tracking-wider text-amber-400/90 px-1">Staff Tools</p>
              <div className="grid grid-cols-2 gap-2">
                <NavLink to="/admin/bi" className={navLinkClass}>
                  <BarChart3 className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                  Admin BI
                </NavLink>
                {user?.role === 'super_admin' && (
                  <NavLink to="/admin/security" className={navLinkClass}>
                    <Lock className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                    Security Center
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
                  Sign Out
                </button>
              </>
            ) : (
              <div className="flex gap-2 w-full">
                <Link to="/login" className="flex-1 text-center py-2 rounded-lg bg-slate-800 text-xs font-semibold">
                  Sign In
                </Link>
                <Link to="/register" className="flex-1 text-center py-2 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold">
                  Create Account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
