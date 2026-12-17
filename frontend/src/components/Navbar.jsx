import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowRightLeft,
  BarChart3,
  Bot,
  Check,
  ChevronDown,
  Cpu,
  Gamepad2,
  Globe,
  HelpCircle,
  Lock,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  ShoppingCart,
  Store,
  User as UserIcon,
  Users,
  X,
  Zap,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import { useStorefrontState } from '../modules/storefront/storefrontState';

const SERIAL_PATTERN = /^(PS[45]|DS[45]|PGV|PG-CERT)-/i;

function InstantSearchBox({ className = '', onNavigateDone, placeholder, goLabel }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [focused, setFocused] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2 || SERIAL_PATTERN.test(trimmed)) {
      setResults([]);
      return undefined;
    }
    let active = true;
    const timer = setTimeout(() => {
      api
        .get('/products', { params: { search: trimmed } })
        .then((res) => {
          if (active) setResults((res.data || []).slice(0, 6));
        })
        .catch(() => {
          if (active) setResults([]);
        });
    }, 160);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    const onDown = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    setFocused(false);
    if (!trimmed) {
      navigate('/store');
      onNavigateDone?.();
      return;
    }
    if (trimmed.toUpperCase().startsWith('PG-CERT-')) {
      navigate(`/verify-cert/${encodeURIComponent(trimmed.toUpperCase())}`);
    } else if (SERIAL_PATTERN.test(trimmed)) {
      navigate(`/vault/check?serial=${encodeURIComponent(trimmed.toUpperCase())}`);
    } else {
      navigate(`/store?q=${encodeURIComponent(trimmed)}`);
    }
    onNavigateDone?.();
  };

  const isSerialHint = SERIAL_PATTERN.test(query.trim());

  return (
    <div ref={boxRef} className={`relative ${className}`}>
      <form onSubmit={handleSubmit} className="relative flex items-center">
        <Search className="w-4 h-4 text-slate-400 absolute start-3.5 pointer-events-none" />
        <input
          type="search"
          value={query}
          onFocus={() => setFocused(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setFocused(true);
          }}
          placeholder={placeholder || 'Search PS5, FC 25, DualSense, or Serial…'}
          aria-label="Search PlayGrid EG products or serial numbers"
          className="w-full h-10 sm:h-10 ps-9 pe-16 rounded-full bg-white/[0.05] border border-white/[0.1] focus:border-blue-500/70 focus:bg-[#0f1522] focus:outline-none text-[15px] sm:text-xs text-white placeholder:text-slate-400 transition-all"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
            }}
            aria-label="Clear search"
            className="absolute end-12 p-1.5 text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="submit"
          aria-label="Run search"
          className="absolute end-1 h-8 px-3 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] flex items-center justify-center transition-colors"
        >
          {goLabel || 'Go'}
        </button>
      </form>

      {focused && query.trim().length >= 2 && (
        <div className="absolute left-0 right-0 mt-1.5 rounded-2xl bg-[#111827] border border-slate-700 shadow-2xl overflow-hidden z-50">
          {isSerialHint ? (
            <button
              type="button"
              onClick={handleSubmit}
              className="w-full p-3.5 flex items-center justify-between text-left hover:bg-slate-800/80 transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-xs text-white font-semibold">
                  Verify Serial / Cert:{' '}
                  <span className="font-mono text-cyan-300">{query.trim().toUpperCase()}</span>
                </span>
              </span>
              <ArrowRight className="w-4 h-4 text-cyan-400" />
            </button>
          ) : results.length > 0 ? (
            <div className="divide-y divide-slate-800/80">
              {results.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setFocused(false);
                    navigate(`/store/${item.id}`);
                    onNavigateDone?.();
                  }}
                  className="w-full px-3 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-800/80 text-left transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt=""
                        className="w-9 h-9 rounded-lg object-cover bg-slate-900 border border-slate-800 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-slate-900 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{item.title}</p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        {item.platform} · {item.category}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-cyan-300 shrink-0">
                    {Number(item.price_egp).toLocaleString()} EGP
                  </span>
                </button>
              ))}
              <button
                type="button"
                onClick={handleSubmit}
                className="w-full px-3.5 py-2.5 bg-[#0b101d] hover:bg-slate-800 text-[11px] font-bold text-cyan-300 flex items-center justify-between"
              >
                <span>View all results for &ldquo;{query.trim()}&rdquo;</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="w-full p-3.5 text-left text-xs text-slate-300 hover:bg-slate-800/80 flex items-center justify-between"
            >
              <span>Search catalog or ask AI Copilot for &ldquo;{query.trim()}&rdquo;</span>
              <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function HubDropdown({ id, label, icon: Icon, items, openMenu, setOpenMenu, isRtl }) {
  const { pathname } = useLocation();
  const isOpen = openMenu === id;
  const hasActive = items.some((item) => pathname === item.to || pathname.startsWith(`${item.to}/`));

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpenMenu(isOpen ? null : id)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
          hasActive || isOpen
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
          className="absolute start-0 mt-2 w-72 rounded-2xl bg-[#111827] border border-slate-700/90 shadow-2xl p-2 space-y-1 z-50"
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
  const { user, demoLogin, logout } = useAuth();
  const { itemCount } = useCart();
  const { language, langMeta, t, setLanguage } = useSettings();
  const n = t.nav;
  const toggleLanguage = () => setLanguage(language === 'ar' ? 'en' : 'ar');
  const { tradeInCreditEgp } = useStorefrontState();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);
  const [switchingDemo, setSwitchingDemo] = useState(false);
  const navRef = useRef(null);

  const isStaff = user?.role === 'super_admin' || user?.role === 'inventory_manager';
  const isRtl = langMeta.dir === 'rtl';

  const storeHubItems = [
    { to: '/store', title: n.storeCatalog, desc: n.storeCatalogDesc, icon: Store, tone: 'text-cyan-400' },
    { to: '/squad-bundles', title: n.squadTitle, desc: n.squadDesc, icon: Users, tone: 'text-violet-400' },
    { to: '/trade-in', title: n.tradeTitle, desc: n.tradeDesc, icon: ArrowRightLeft, tone: 'text-emerald-400' },
  ];

  const proLabItems = [
    { to: '/gamepad-lab', title: n.gamepadTitle, desc: n.gamepadDesc, icon: Cpu, tone: 'text-violet-400' },
    { to: '/vault/check', title: n.serialTitle, desc: n.serialDesc, icon: ShieldCheck, tone: 'text-emerald-400' },
    { to: '/trade-in', title: n.tradeBonusTitle, desc: n.tradeBonusDesc, icon: ArrowRightLeft, tone: 'text-cyan-400' },
  ];

  const vaultOrdersItems = [
    { to: '/vault/my-devices', title: n.vaultTitle, desc: n.vaultDesc, icon: Shield, tone: 'text-cyan-400' },
    { to: '/orders', title: n.ordersTitle, desc: n.ordersDesc, icon: Package, tone: 'text-emerald-400' },
  ];

  useEffect(() => {
    setOpenMenu(null);
    setDrawerOpen(false);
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
        setDrawerOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const openCopilot = () => {
    setDrawerOpen(false);
    setOpenMenu(null);
    window.dispatchEvent(new CustomEvent('playgrid:open-copilot'));
  };

  const handleQuickDemo = async (persona, dest) => {
    setSwitchingDemo(true);
    try {
      const u = await demoLogin(persona);
      showToast(`Signed in as ${u.full_name} (${u.email})`, 'success');
      setDrawerOpen(false);
      setOpenMenu(null);
      if (dest) navigate(dest);
    } catch {
      showToast('Demo login failed. Please try again.', 'error');
    } finally {
      setSwitchingDemo(false);
    }
  };

  const handleLogout = () => {
    logout();
    setDrawerOpen(false);
    setOpenMenu(null);
    navigate('/');
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#070a12]/88 backdrop-blur-2xl print:hidden">
        {/* ================= MOBILE AMAZON-STYLE HEADER (< 768px) ================= */}
        <div className="md:hidden px-3 pt-2 pb-2 space-y-2">
          {/* Row 1: Compact Logo + Copilot Pill + Live Cart Badge + Profile/Menu Drawer Trigger */}
          <div className="flex items-center justify-between gap-2">
            <Link to="/" className="flex items-center gap-2 min-h-[44px] shrink-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center shadow-[0_0_16px_rgba(6,182,212,0.35)]">
                <Gamepad2 className="w-4 h-4 text-white" />
              </div>
              <span className="font-extrabold tracking-tight text-white text-sm">
                PlayGrid <span className="text-cyan-400">EG</span>
              </span>
            </Link>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={toggleLanguage}
                aria-label="Toggle Arabic / English"
                className="min-h-[44px] px-2.5 rounded-xl bg-[#111827] border border-slate-700 text-cyan-300 text-[11px] font-bold inline-flex items-center gap-1"
              >
                <Globe className="w-3.5 h-3.5" />
                {language === 'ar' ? 'EN' : 'عربي'}
              </button>

              <button
                type="button"
                onClick={openCopilot}
                className="min-h-[44px] px-2.5 rounded-xl bg-violet-500/15 border border-violet-500/40 text-violet-200 text-[11px] font-bold inline-flex items-center gap-1"
                aria-label="Open AI Shopping Copilot"
              >
                <Bot className="w-3.5 h-3.5 text-violet-300" />
                {n.copilotShort}
              </button>

              <Link
                to="/checkout"
                aria-label="Shopping Cart"
                className="relative min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-200 hover:bg-slate-800/70"
              >
                <ShoppingCart className="w-5 h-5" />
                <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-cyan-500 text-slate-950 font-mono font-extrabold text-[10px] flex items-center justify-center">
                  {itemCount}
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open Account and Hubs Menu"
                className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-200"
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Row 2: Full-Width Instant Search Bar */}
          <InstantSearchBox className="w-full" placeholder={n.searchPlaceholder} goLabel={n.searchGo} />

          {/* Row 3: Clean Horizontal Logical Hub Pills (No Clutter, Zero Horizontal Page Overflow) */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
            {isStaff && (
              <NavLink
                to="/admin/bi"
                className={({ isActive }) =>
                  `px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 border ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  }`
                }
              >
                {n.hubAdmin}
              </NavLink>
            )}
            <NavLink
              to="/store"
              className={({ isActive }) =>
                `px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 border ${
                  isActive ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/40' : 'bg-[#111827] text-slate-300 border-slate-800'
                }`
              }
            >
              {n.pillStore}
            </NavLink>
            <NavLink
              to="/squad-bundles"
              className={({ isActive }) =>
                `px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 border ${
                  isActive ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/40' : 'bg-[#111827] text-slate-300 border-slate-800'
                }`
              }
            >
              {n.pillSquads}
            </NavLink>
            <NavLink
              to="/gamepad-lab"
              className={({ isActive }) =>
                `px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 border ${
                  isActive ? 'bg-violet-500/20 text-violet-200 border-violet-500/40' : 'bg-[#111827] text-slate-300 border-slate-800'
                }`
              }
            >
              {n.pillLab}
            </NavLink>
            <NavLink
              to="/vault/check"
              className={({ isActive }) =>
                `px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 border ${
                  isActive ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40' : 'bg-[#111827] text-slate-300 border-slate-800'
                }`
              }
            >
              {n.pillSerial}
            </NavLink>
            <NavLink
              to="/trade-in"
              className={({ isActive }) =>
                `px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 border ${
                  isActive ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40' : 'bg-[#111827] text-slate-300 border-slate-800'
                }`
              }
            >
              {n.pillTrade} {tradeInCreditEgp > 0 ? `(${tradeInCreditEgp} EGP)` : ''}
            </NavLink>
            <NavLink
              to="/support"
              className={({ isActive }) =>
                `px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 border ${
                  isActive ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/40' : 'bg-[#111827] text-slate-300 border-slate-800'
                }`
              }
            >
              {language === 'ar' ? 'المساعدة وعن المنصة' : 'Support & About'}
            </NavLink>
          </div>
        </div>

        {/* ================= DESKTOP AMAZON-STYLE 2-ROW HEADER (>= 768px) ================= */}
        <div ref={navRef} className="hidden md:block">
          {/* Row 1: Logo + Wide Search Bar + Language + Cart + Account (Guaranteed Zero Clipping) */}
          <div className="max-w-[1440px] mx-auto px-4 lg:px-6 h-15 py-2.5 flex items-center justify-between gap-4">
            <Link to="/" className="flex items-center gap-2.5 shrink-0 whitespace-nowrap group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shadow-[0_0_24px_rgba(37,99,235,0.4)] group-hover:shadow-[0_0_28px_rgba(6,182,212,0.5)] transition-shadow">
                <Gamepad2 className="w-5 h-5 text-white" />
              </div>
              <span className="font-extrabold tracking-tight text-white text-base">
                PlayGrid <span className="text-blue-400">EG</span>
              </span>
            </Link>

            <InstantSearchBox
              className="flex-1 min-w-0 max-w-xl"
              placeholder={n.searchPlaceholder}
              goLabel={n.searchGo}
            />

            <div className="flex items-center gap-2 shrink-0">
              <NavLink
                to="/checkout"
                title={tradeInCreditEgp > 0 ? `Trade-In credit active: ${tradeInCreditEgp} EGP` : 'Cart & Checkout'}
                className={({ isActive }) =>
                  `relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                    isActive
                      ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/40'
                      : 'bg-[#111827] text-slate-200 border-slate-700/80 hover:border-cyan-500/50'
                  }`
                }
              >
                <ShoppingCart className="w-4 h-4 text-cyan-400" />
                <span className="font-mono">{user ? itemCount : 0}</span>
                {user && itemCount > 0 && tradeInCreditEgp > 0 && (
                  <span className="hidden lg:inline px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono">
                    -{tradeInCreditEgp} EGP
                  </span>
                )}
              </NavLink>

              <button
                type="button"
                onClick={toggleLanguage}
                aria-label="Switch language"
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#111827] hover:bg-slate-800 border border-slate-700/80 text-xs font-bold text-cyan-300 transition-colors"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'EN' : 'عربي'}</span>
              </button>

              {user ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <Link
                    to="/account"
                    title={`${user.full_name} (${user.role})`}
                    className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#111827] hover:bg-slate-800 border border-slate-700/80 max-w-[155px]"
                  >
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-extrabold shrink-0 ${
                        isStaff ? 'bg-amber-500/20 text-amber-300' : 'bg-cyan-500/20 text-cyan-300'
                      }`}
                    >
                      {user.full_name?.charAt(0) || 'P'}
                    </span>
                    <span className="min-w-0 text-start">
                      <span className="block text-xs font-bold text-white leading-tight truncate">
                        {user.full_name?.split(' ')[0]}
                      </span>
                      <span className="block text-[9px] font-mono text-cyan-400 uppercase truncate">
                        {isStaff ? 'Admin' : 'Player'}
                      </span>
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    title={n.signOut}
                    aria-label={n.signOut}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 shrink-0"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500 to-violet-600 text-white shadow-md hover:from-cyan-400 hover:to-violet-500 whitespace-nowrap"
                >
                  <Zap className="w-3.5 h-3.5" />
                  {n.signIn}
                </Link>
              )}
            </div>
          </div>

          {/* Row 2: Centered Balanced Navigation Bar (PlayStation Store / Amazon Style) */}
          <div className="border-t border-white/[0.06] bg-[#0a0e19]/80">
            <nav
              aria-label="Main navigation"
              className="max-w-[1440px] mx-auto px-4 lg:px-6 h-11 flex items-center justify-center gap-2 lg:gap-4"
            >
              <HubDropdown
                id="store-hub"
                label={n.hubStore}
                icon={Store}
                items={storeHubItems}
                openMenu={openMenu}
                setOpenMenu={setOpenMenu}
                isRtl={isRtl}
              />

              <HubDropdown
                id="pro-lab"
                label={n.hubProLab}
                icon={Cpu}
                items={proLabItems}
                openMenu={openMenu}
                setOpenMenu={setOpenMenu}
                isRtl={isRtl}
              />

              <HubDropdown
                id="vault-orders"
                label={n.hubVaultOrders}
                icon={Shield}
                items={vaultOrdersItems}
                openMenu={openMenu}
                setOpenMenu={setOpenMenu}
                isRtl={isRtl}
              />

              <button
                type="button"
                onClick={openCopilot}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-blue-200 hover:text-white bg-blue-600/15 hover:bg-blue-600/25 border border-blue-500/30 transition-all whitespace-nowrap"
              >
                <Bot className="w-3.5 h-3.5 text-blue-400" />
                {n.copilot}
              </button>

              <NavLink
                to="/support"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent'
                  }`
                }
              >
                <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                {language === 'ar' ? 'المساعدة وعن المنصة' : 'Support & About'}
              </NavLink>

              {isStaff && (
                <NavLink
                  to="/admin/bi"
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                      isActive || pathname.startsWith('/admin')
                        ? 'bg-amber-500 text-slate-950 shadow-md'
                        : 'bg-amber-500/15 text-amber-300 border border-amber-500/40 hover:bg-amber-500/25'
                    }`
                  }
                >
                  <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                  {n.hubAdmin}
                </NavLink>
              )}
            </nav>
          </div>
        </div>
      </header>

      {/* ================= SLIDE-OVER PROFILE & HUBS DRAWER ================= */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end print:hidden">
          <button
            type="button"
            aria-label="Close drawer backdrop"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
          />
          <aside
            dir={isRtl ? 'rtl' : 'ltr'}
            className="relative w-[88vw] max-w-sm h-full bg-[#0d1424] border-l border-slate-800 shadow-2xl overflow-y-auto p-4 pb-24 space-y-5 z-10"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center">
                  <Gamepad2 className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-white">{n.drawerTitle}</p>
                  <p className="text-[10px] font-mono text-cyan-400">{n.drawerSub}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 1-Click Demo Quick-Login Box inside Drawer */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-cyan-950/50 to-violet-950/30 border border-cyan-500/30 space-y-2.5">
              <p className="text-[11px] font-mono font-bold uppercase text-cyan-300 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-cyan-400" />
                {n.demoTitle}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={switchingDemo}
                  onClick={() => handleQuickDemo('customer')}
                  className="min-h-[44px] px-2.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold text-center"
                >
                  {n.demoCustomer}
                </button>
                <button
                  type="button"
                  disabled={switchingDemo}
                  onClick={() => handleQuickDemo('admin', '/admin/bi')}
                  className="min-h-[44px] px-2.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold text-center"
                >
                  {n.demoAdmin}
                </button>
              </div>
              {user && (
                <p className="text-[11px] font-mono text-slate-300 truncate">
                  {n.activeUser}: <span className="text-emerald-300">{user.email}</span>
                </p>
              )}
            </div>

            {isStaff && (
              <div className="space-y-1.5">
                <p className="text-[10px] font-mono uppercase tracking-wider text-amber-400 px-1">
                  {n.hubAdmin}
                </p>
                <Link
                  to="/admin/bi"
                  className="min-h-[46px] px-3 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-between text-xs font-bold text-amber-200"
                >
                  <span className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-amber-400" />
                    {n.hubAdmin}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}

            <div className="space-y-1.5">
              <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-1">
                1 · {n.hubStore}
              </p>
              <div className="grid gap-1.5">
                {storeHubItems.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-[#111827] border border-slate-800 flex items-center gap-2.5 text-xs font-semibold text-slate-200"
                  >
                    <item.icon className={`w-4 h-4 shrink-0 ${item.tone}`} />
                    <span>{item.title}</span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-1">
                2 · {n.hubProLab}
              </p>
              <div className="grid gap-1.5">
                <Link
                  to="/gamepad-lab"
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-[#111827] border border-slate-800 flex items-center gap-2.5 text-xs font-semibold text-slate-200"
                >
                  <Cpu className="w-4 h-4 text-violet-400 shrink-0" />
                  <span>{n.gamepadTitle}</span>
                </Link>
                <Link
                  to="/vault/check"
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-[#111827] border border-slate-800 flex items-center gap-2.5 text-xs font-semibold text-slate-200"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{n.serialTitle}</span>
                </Link>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-1">
                3 · {n.hubVaultOrders}
              </p>
              <div className="grid gap-1.5">
                {vaultOrdersItems.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-[#111827] border border-slate-800 flex items-center gap-2.5 text-xs font-semibold text-slate-200"
                  >
                    <item.icon className={`w-4 h-4 shrink-0 ${item.tone}`} />
                    <span>{item.title}</span>
                  </Link>
                ))}
                <button
                  type="button"
                  onClick={openCopilot}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-violet-500/15 border border-violet-500/40 flex items-center gap-2.5 text-xs font-bold text-violet-200 text-start"
                >
                  <Bot className="w-4 h-4 text-violet-300 shrink-0" />
                  <span>{n.copilot}</span>
                </button>
                <Link
                  to="/support"
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-[#111827] border border-slate-800 flex items-center gap-2.5 text-xs font-semibold text-slate-200"
                >
                  <HelpCircle className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>{language === 'ar' ? 'المساعدة وعن المنصة' : 'Support & About'}</span>
                </Link>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  aria-label="Select language"
                  className="min-h-[42px] flex-1 px-3 rounded-xl bg-[#111827] border border-slate-800 text-xs font-semibold text-slate-200"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName} ({l.short})
                    </option>
                  ))}
                </select>
                <Link
                  to="/settings"
                  className="min-h-[42px] px-3 rounded-xl bg-[#111827] border border-slate-800 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200"
                >
                  <Settings className="w-4 h-4" />
                  {n.settings}
                </Link>
              </div>

              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  {n.signOut} ({user.email})
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    className="min-h-[44px] rounded-xl bg-slate-800 text-xs font-bold text-white flex items-center justify-center gap-1.5"
                  >
                    <UserIcon className="w-3.5 h-3.5" />
                    {n.loginBtn}
                  </Link>
                  <Link
                    to="/register"
                    className="min-h-[44px] rounded-xl bg-cyan-500 text-xs font-extrabold text-slate-950 flex items-center justify-center"
                  >
                    {n.register}
                  </Link>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
