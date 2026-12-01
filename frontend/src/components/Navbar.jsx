import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowRightLeft,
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
  BarChart3,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const linkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
      isActive
        ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40'
        : 'text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent'
    }`;

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#090d16]/85 backdrop-blur-xl print:hidden">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2 xl:gap-4">
        <Link to="/" className="flex items-center gap-2 shrink-0 whitespace-nowrap">
          <div className="w-8 h-8 xl:w-9 xl:h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.35)]">
            <Gamepad2 className="w-4 h-4 xl:w-5 xl:h-5 text-white" />
          </div>
          <div className="flex items-center">
            <span className="font-extrabold tracking-tight text-white text-sm xl:text-base whitespace-nowrap">
              PlayGrid <span className="text-cyan-400">EG</span>
            </span>
            <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-mono bg-violet-500/20 text-violet-300 border border-violet-500/30">
              v2
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 min-w-0">
          <NavLink to="/store" className={linkClass}>
            <Store className="w-3.5 h-3.5 shrink-0" />
            Storefront
          </NavLink>
          <NavLink to="/squad-bundles" className={linkClass}>
            <Users className="w-3.5 h-3.5 shrink-0" />
            Squads
          </NavLink>
          <NavLink to="/trade-in" className={linkClass}>
            <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
            Trade-In
          </NavLink>
          <NavLink to="/vault/check" className={linkClass}>
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            Serial Checker
          </NavLink>
          <NavLink to="/vault/my-devices" className={linkClass}>
            <Shield className="w-3.5 h-3.5 shrink-0" />
            My Vault
          </NavLink>
          <NavLink to="/gamepad-lab" className={linkClass}>
            <Cpu className="w-3.5 h-3.5 shrink-0" />
            Gamepad Lab
          </NavLink>
          <NavLink to="/checkout" className={linkClass}>
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            Checkout
          </NavLink>
          <NavLink to="/admin/bi" className={linkClass}>
            <BarChart3 className="w-3.5 h-3.5 shrink-0" />
            BI
          </NavLink>
          {user?.role === 'super_admin' && (
            <NavLink to="/admin/security" className={linkClass}>
              <Lock className="w-3.5 h-3.5 shrink-0 text-amber-400" />
              Security Center
            </NavLink>
          )}
        </nav>

        {/* Auth Actions */}
        <div className="hidden lg:flex items-center gap-2 shrink-0 whitespace-nowrap">
          {user ? (
            <div className="flex items-center gap-2">
              <div className="text-right">
                <p className="text-xs font-semibold text-white leading-none whitespace-nowrap">{user.full_name}</p>
                <p className="text-[10px] font-mono text-cyan-400 uppercase mt-1 whitespace-nowrap">{user.role}</p>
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
          onClick={() => setOpen(!open)}
          className="lg:hidden p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300"
          aria-label="Toggle Menu"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="lg:hidden border-t border-slate-800 bg-[#0d1424] px-4 py-4 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <NavLink to="/store" onClick={() => setOpen(false)} className={linkClass}>Storefront</NavLink>
            <NavLink to="/squad-bundles" onClick={() => setOpen(false)} className={linkClass}>Squads</NavLink>
            <NavLink to="/trade-in" onClick={() => setOpen(false)} className={linkClass}>Trade-In</NavLink>
            <NavLink to="/vault/check" onClick={() => setOpen(false)} className={linkClass}>Serial Checker</NavLink>
            <NavLink to="/vault/my-devices" onClick={() => setOpen(false)} className={linkClass}>My Vault</NavLink>
            <NavLink to="/gamepad-lab" onClick={() => setOpen(false)} className={linkClass}>Gamepad Lab</NavLink>
            <NavLink to="/checkout" onClick={() => setOpen(false)} className={linkClass}>Checkout</NavLink>
            <NavLink to="/admin/bi" onClick={() => setOpen(false)} className={linkClass}>BI</NavLink>
            {user?.role === 'super_admin' && (
              <NavLink to="/admin/security" onClick={() => setOpen(false)} className={linkClass}>
                Security Center
              </NavLink>
            )}
          </div>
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
                <Link to="/login" onClick={() => setOpen(false)} className="flex-1 text-center py-2 rounded-lg bg-slate-800 text-xs font-semibold">
                  Sign In
                </Link>
                <Link to="/register" onClick={() => setOpen(false)} className="flex-1 text-center py-2 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold">
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
