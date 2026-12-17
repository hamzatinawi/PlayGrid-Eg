import React from 'react';
import { Link } from 'react-router-dom';
import { Gamepad2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';

export default function Footer() {
  const { user } = useAuth();
  const { t, langMeta } = useSettings();
  const isStaff = user?.role === 'super_admin' || user?.role === 'inventory_manager';
  const f = t.footer;
  const n = t.nav;

  return (
    <footer dir={langMeta.dir} className="border-t border-white/[0.07] bg-[#060910] mt-16 print:hidden">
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
            <p className="text-xs text-slate-400 leading-relaxed">{f.tagline}</p>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              {f.vaultActive}
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">{f.shopHeading}</h3>
            <ul className="space-y-2 text-xs text-slate-300">
              <li><Link to="/store" className="hover:text-cyan-300 transition-colors">{n.storefront}</Link></li>
              <li><Link to="/squad-bundles" className="hover:text-cyan-300 transition-colors">{n.squadTitle}</Link></li>
              <li><Link to="/trade-in" className="hover:text-cyan-300 transition-colors">{n.tradeTitle}</Link></li>
              <li><Link to="/checkout" className="hover:text-cyan-300 transition-colors">{n.checkout}</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">{f.verifyHeading}</h3>
            <ul className="space-y-2 text-xs text-slate-300">
              <li><Link to="/vault/check" className="hover:text-cyan-300 transition-colors">{n.serialTitle}</Link></li>
              <li><Link to="/gamepad-lab" className="hover:text-cyan-300 transition-colors">{n.gamepadTitle}</Link></li>
              <li><Link to="/vault/my-devices" className="hover:text-cyan-300 transition-colors">{n.vaultTitle}</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">
              {isStaff ? f.staffHeading : f.accountHeading}
            </h3>
            <ul className="space-y-2 text-xs text-slate-300">
              <li><Link to="/support" className="hover:text-cyan-300 transition-colors">{langMeta.dir === 'rtl' ? 'المساعدة وعن المنصة' : 'Support, FAQ & About Us'}</Link></li>
              <li><Link to="/settings" className="hover:text-cyan-300 transition-colors">{n.settings}</Link></li>
              {!user ? (
                <>
                  <li><Link to="/login" className="hover:text-cyan-300 transition-colors">{n.signIn}</Link></li>
                  <li><Link to="/register" className="hover:text-cyan-300 transition-colors">{n.createAccount}</Link></li>
                </>
              ) : (
                <>
                  <li><Link to="/vault/my-devices" className="hover:text-cyan-300 transition-colors">{n.vaultTitle} ({user.full_name})</Link></li>
                  {isStaff && (
                    <li><Link to="/admin/bi" className="text-amber-300 hover:text-amber-200 transition-colors">{n.adminBi}</Link></li>
                  )}
                  {user.role === 'super_admin' && (
                    <li><Link to="/admin/security" className="text-amber-300 hover:text-amber-200 transition-colors">{n.securityCenter}</Link></li>
                  )}
                </>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-800/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>{f.copyright}</span>
          <span className="font-mono">{langMeta.nativeName} ({langMeta.short})</span>
        </div>
      </div>
    </footer>
  );
}
