import React from 'react';
import { Link } from 'react-router-dom';
import { Gamepad2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Footer() {
  const { user } = useAuth();
  const isStaff = user?.role === 'super_admin' || user?.role === 'inventory_manager';

  return (
    <footer className="border-t border-slate-800/80 bg-[#070b13] mt-16 print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <Link to="/" className="inline-flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center">
                <Gamepad2 className="w-4 h-4 text-white" />
              </div>
              <span className="font-extrabold text-white text-sm">
                PlayGrid <span className="text-cyan-400">EG</span>
              </span>
            </Link>
            <p className="text-xs text-slate-400 leading-relaxed">
              Egypt’s gaming storefront and hardware verification ecosystem — shop in EGP, split squad bundles, trade in gear, and verify consoles before buying secondhand.
            </p>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              SHA-256 Anti-Theft Vault Active
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">Shop &amp; Deals</h3>
            <ul className="space-y-2 text-xs text-slate-300">
              <li><Link to="/store" className="hover:text-cyan-300 transition-colors">Storefront Catalog</Link></li>
              <li><Link to="/squad-bundles" className="hover:text-cyan-300 transition-colors">Squad Split Bundles (8–15% Off)</Link></li>
              <li><Link to="/trade-in" className="hover:text-cyan-300 transition-colors">Instant EGP Trade-In</Link></li>
              <li><Link to="/checkout" className="hover:text-cyan-300 transition-colors">Cart &amp; Checkout</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">Verify &amp; Hardware</h3>
            <ul className="space-y-2 text-xs text-slate-300">
              <li><Link to="/vault/check" className="hover:text-cyan-300 transition-colors">Public Serial Checker</Link></li>
              <li><Link to="/gamepad-lab" className="hover:text-cyan-300 transition-colors">Live Gamepad Lab</Link></li>
              <li><Link to="/vault/my-devices" className="hover:text-cyan-300 transition-colors">My Console Vault</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">
              {isStaff ? 'Staff & Account' : 'Account'}
            </h3>
            <ul className="space-y-2 text-xs text-slate-300">
              {!user ? (
                <>
                  <li><Link to="/login" className="hover:text-cyan-300 transition-colors">Sign In</Link></li>
                  <li><Link to="/register" className="hover:text-cyan-300 transition-colors">Create Account</Link></li>
                </>
              ) : (
                <>
                  <li><Link to="/vault/my-devices" className="hover:text-cyan-300 transition-colors">My Devices ({user.full_name})</Link></li>
                  {isStaff && (
                    <li><Link to="/admin/bi" className="text-amber-300 hover:text-amber-200 transition-colors">Admin BI Dashboard</Link></li>
                  )}
                  {user.role === 'super_admin' && (
                    <li><Link to="/admin/security" className="text-amber-300 hover:text-amber-200 transition-colors">Security &amp; Audit Center</Link></li>
                  )}
                </>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-800/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>© 2026 PlayGrid EG v2 · Built for Egyptian Gamers</span>
          <span className="font-mono">EGP Pricing · Anti-Theft Serial Ledger · Web Gamepad Lab</span>
        </div>
      </div>
    </footer>
  );
}
