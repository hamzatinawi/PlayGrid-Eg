import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Cpu,
  Lock,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Store,
  CheckCircle2,
} from 'lucide-react';
import api from '../../api/client';

export default function HomePage() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    api
      .get('/health')
      .then((res) => setHealth(res.data))
      .catch(() => setHealth({ status: 'offline' }));
  }, []);

  const flagshipModules = [
    {
      title: 'Public Serial Checker',
      desc: 'Instant anti-theft passport verification for PS5, PS4 & DualSense hardware before buying secondhand in Egypt.',
      to: '/vault/check',
      icon: <ShieldCheck className="w-6 h-6 text-emerald-400" />,
      badge: 'PUBLIC · SHA-256 VERIFIED',
      accent: 'hover:border-emerald-500/50',
    },
    {
      title: 'My Console Vault',
      desc: 'Register serials, log authorized maintenance, report theft, and execute 6-digit OTP ownership transfers.',
      to: '/vault/my-devices',
      icon: <Shield className="w-6 h-6 text-cyan-400" />,
      badge: 'CRYPTOGRAPHIC LEDGER',
      accent: 'hover:border-cyan-500/50',
    },
    {
      title: 'Live Gamepad Lab',
      desc: 'Web Gamepad API telemetry, interactive DualSense SVG, 3-second stick drift radar & QR certificates.',
      to: '/gamepad-lab',
      icon: <Cpu className="w-6 h-6 text-violet-400" />,
      badge: 'HARDWARE DIAGNOSTICS',
      accent: 'hover:border-violet-500/50',
    },
    {
      title: 'Admin Security & Audit',
      desc: 'Super Admin ledger integrity verifier with live raw-SQL tamper simulation & searchable CSV audit trail.',
      to: '/admin/security',
      icon: <Lock className="w-6 h-6 text-amber-400" />,
      badge: 'SUPER ADMIN RBAC',
      accent: 'hover:border-amber-500/50',
    },
  ];

  const teamModules = [
    {
      owner: 'Role 2 · Storefront & Discovery',
      name: 'Catalog Filters, 2-Item Compare, Wishlist & Reviews',
      status: 'Preview Live (24 EGP Items Seeded)',
      to: '/store',
      icon: <Store className="w-5 h-5 text-cyan-400" />,
    },
    {
      owner: 'Role 3 · Checkout & Orders',
      name: 'Cart, COD/InstaPay/Vodafone Cash, Timeline & QR PDF',
      status: 'Schema & API Contract Ready',
      to: '/checkout',
      icon: <ShoppingBag className="w-5 h-5 text-violet-400" />,
    },
    {
      owner: 'Role 4 · Admin BI & Analytics',
      name: 'BI Charts, Low-Stock, Returns, CSV, Recommendations & Radar',
      status: 'Schema & API Contract Ready',
      to: '/admin/bi',
      icon: <BarChart3 className="w-5 h-5 text-amber-400" />,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#111827] via-[#0e1525] to-[#090d16] border border-slate-800 p-8 sm:p-12 shadow-2xl">
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-violet-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-5">
          <div className="inline-flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold">
              <Activity className="w-3.5 h-3.5" />
              PlayGrid EG (v2) · Command Center
            </span>
            {health && (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono border ${
                  health.status === 'healthy'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                API: {health.status?.toUpperCase()} · {health.vault_ledger_blocks ?? 0} Vault Blocks
              </span>
            )}
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Egypt’s Gaming Commerce &amp;{' '}
            <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
              Hardware Verification
            </span>{' '}
            Ecosystem.
          </h1>

          <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
            Built for zero-trust secondhand hardware safety, real-time Web Gamepad diagnostics, cryptographic SHA-256 anti-theft passports, and modular 4-engineer scalability.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/vault/check"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white font-semibold text-sm shadow-lg transition-all"
            >
              Verify a Console Serial
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/gamepad-lab"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-sm transition-colors"
            >
              Launch Gamepad Lab
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-transparent hover:bg-slate-800/60 border border-slate-700 text-cyan-300 font-semibold text-sm transition-colors"
            >
              Demo Credentials
            </Link>
          </div>
        </div>
      </section>

      {/* Flagship Role 1 Modules */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">Security, Vault &amp; Hardware Verification Modules</h2>
          <span className="text-xs font-mono text-emerald-400">ROLE 1 (INTEGRATION, SECURITY &amp; HARDWARE) · LIVE</span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {flagshipModules.map((mod) => (
            <Link
              key={mod.to}
              to={mod.to}
              className={`group p-6 rounded-2xl bg-[#111827]/95 border border-slate-800 ${mod.accent} transition-all flex flex-col justify-between gap-4 shadow-lg`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-[#090d16] border border-slate-800 flex items-center justify-center">
                    {mod.icon}
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">{mod.badge}</span>
                </div>
                <h3 className="text-lg font-bold text-white group-hover:text-cyan-300 transition-colors">
                  {mod.title}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">{mod.desc}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400">
                Open Module <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Teammate Modules Strip */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Team Modules in Active Development</h2>
          <span className="text-xs font-mono text-slate-400">ZERO-CONFLICT EXTENSION SLOTS</span>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          {teamModules.map((tm) => (
            <Link
              key={tm.to}
              to={tm.to}
              className="p-5 rounded-2xl bg-[#111827]/70 border border-slate-800/90 hover:border-slate-700 transition-colors flex items-start gap-4"
            >
              <div className="w-10 h-10 rounded-xl bg-[#090d16] border border-slate-800 flex items-center justify-center shrink-0">
                {tm.icon}
              </div>
              <div className="space-y-1">
                <p className="text-[11px] font-mono text-slate-400 uppercase">{tm.owner}</p>
                <h3 className="text-sm font-bold text-white">{tm.name}</h3>
                <p className="text-xs text-cyan-300">{tm.status}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
