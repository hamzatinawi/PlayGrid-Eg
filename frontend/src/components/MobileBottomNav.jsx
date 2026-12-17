import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Cpu, Home, Shield, Store, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';

const TABS = [
  {
    id: 'home',
    label: 'Home',
    to: '/',
    icon: Home,
    match: (path) => path === '/',
  },
  {
    id: 'store',
    label: 'Store',
    to: '/store',
    icon: Store,
    match: (path) =>
      path.startsWith('/store') || path.startsWith('/squad-bundles') || path.startsWith('/checkout'),
  },
  {
    id: 'pro-tools',
    label: 'Pro Tools',
    to: '/gamepad-lab',
    icon: Cpu,
    match: (path) =>
      path.startsWith('/gamepad-lab') ||
      path === '/vault/check' ||
      path.startsWith('/trade-in') ||
      path.startsWith('/verify-cert') ||
      path.startsWith('/pro-tools'),
  },
  {
    id: 'my-vault',
    label: 'My Vault',
    to: '/vault/my-devices',
    icon: Shield,
    match: (path) => path.startsWith('/vault/my-devices') || path.startsWith('/orders'),
  },
  {
    id: 'account',
    label: 'Account',
    to: '/account',
    icon: User,
    match: (path) =>
      path.startsWith('/account') ||
      path.startsWith('/login') ||
      path.startsWith('/register') ||
      path.startsWith('/settings') ||
      path.startsWith('/admin'),
  },
];

export default function MobileBottomNav() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { itemCount } = useCart();
  const { t } = useSettings();
  const bn = t.bottomNav;
  const tabLabels = {
    home: bn.home,
    store: bn.store,
    'pro-tools': bn.proTools,
    'my-vault': bn.myVault,
    account: bn.account,
  };

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0b101d]/95 backdrop-blur-xl border-t border-slate-800/90 pb-safe print:hidden shadow-[0_-8px_30px_rgba(0,0,0,0.55)]"
    >
      <div className="grid grid-cols-5 max-w-lg mx-auto">
        {TABS.map(({ id, label, to, icon: Icon, match }) => {
          const active = match(pathname);
          const isStaff = user?.role === 'super_admin' || user?.role === 'inventory_manager';
          return (
            <Link
              key={id}
              to={to}
              className={`relative min-h-[56px] min-w-[44px] py-1.5 px-1 flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-cyan-300' : 'text-slate-400 active:text-slate-200'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-gradient-to-r from-cyan-400 to-violet-400"
                />
              )}
              <div className="relative">
                <Icon className={`w-5 h-5 ${active ? 'text-cyan-400' : 'text-slate-400'}`} />
                {id === 'store' && itemCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-cyan-500 text-slate-950 font-mono font-extrabold text-[10px] flex items-center justify-center">
                    {itemCount}
                  </span>
                )}
                {id === 'account' && user && (
                  <span
                    className={`absolute -top-0.5 -right-1 w-2 h-2 rounded-full border border-[#0b101d] ${
                      isStaff ? 'bg-amber-400' : 'bg-emerald-400'
                    }`}
                  />
                )}
              </div>
              <span className={`text-[10px] leading-tight tracking-tight ${active ? 'font-bold' : 'font-medium'}`}>
                {tabLabels[id] || label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
