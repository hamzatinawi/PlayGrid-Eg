import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  ArrowRightLeft,
  BarChart3,
  CheckCircle2,
  Cpu,
  Lock,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Users,
} from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function HomePage() {
  const { user } = useAuth();
  const [health, setHealth] = useState(null);

  useEffect(() => {
    api
      .get('/health')
      .then((res) => setHealth(res.data))
      .catch(() => setHealth({ status: 'offline' }));
  }, []);

  const journeySteps = [
    {
      step: '01',
      title: 'Shop & Compare',
      desc: 'Browse games, consoles, and accessories in EGP with bilingual search, 3D inspection, and side-by-side compare.',
      to: '/store',
      cta: 'Browse Storefront',
      icon: <Store className="w-5 h-5 text-cyan-400" />,
    },
    {
      step: '02',
      title: 'Save with Squads & Trade-In',
      desc: 'Team up with friends for 8%–15% Squad Bundle discounts or estimate instant EGP credit for old hardware.',
      to: '/squad-bundles',
      cta: 'Explore Deals',
      icon: <Users className="w-5 h-5 text-violet-400" />,
    },
    {
      step: '03',
      title: 'Verify Before Buying Used',
      desc: 'Check any PS5/PS4 serial against our anti-theft SHA-256 ledger and test DualSense stick drift live.',
      to: '/vault/check',
      cta: 'Check a Serial',
      icon: <ShieldCheck className="w-5 h-5 text-emerald-400" />,
    },
    {
      step: '04',
      title: 'Protect & Transfer Gear',
      desc: 'Register your devices in My Vault, log authorized repairs, and safely transfer ownership via 6-digit OTP.',
      to: '/vault/my-devices',
      cta: 'Open My Vault',
      icon: <Shield className="w-5 h-5 text-sky-400" />,
    },
  ];

  const shoppingModules = [
    {
      title: 'Storefront Catalog',
      desc: 'Bilingual Arabic/English catalog search, PEGI/platform/condition filters, 3D viewer, wishlist & verified reviews.',
      to: '/store',
      badge: 'LIVE · EGP CATALOG',
      icon: <Store className="w-6 h-6 text-cyan-400" />,
      accent: 'hover:border-cyan-500/50',
    },
    {
      title: 'Squad Split Bundles',
      desc: 'Create or join 2–4 player group bundles with automatic 8% / 12% / 15% tiered discounts and shareable invite codes.',
      to: '/squad-bundles',
      badge: 'GROUP SAVINGS',
      icon: <Users className="w-6 h-6 text-violet-400" />,
      accent: 'hover:border-violet-500/50',
    },
    {
      title: 'Instant EGP Trade-In',
      desc: 'Get an instant EGP valuation with Gamepad Lab condition bonuses (+15% Grade A) and stolen-serial protection.',
      to: '/trade-in',
      badge: 'INSTANT CREDIT',
      icon: <ArrowRightLeft className="w-6 h-6 text-emerald-400" />,
      accent: 'hover:border-emerald-500/50',
    },
    {
      title: 'Cart & Checkout',
      desc: 'Review your cart and trade-in credit. Full COD, InstaPay, Vodafone Cash & QR PDF invoice flow (Role 3 handoff).',
      to: '/checkout',
      badge: 'CHECKOUT FLOW',
      icon: <ShoppingBag className="w-6 h-6 text-slate-300" />,
      accent: 'hover:border-slate-600',
    },
  ];

  const safetyModules = [
    {
      title: 'Public Serial Checker',
      desc: 'Instant anti-theft passport verification for PS5, PS4 & DualSense hardware before buying secondhand in Egypt.',
      to: '/vault/check',
      badge: 'PUBLIC · SHA-256 VERIFIED',
      icon: <ShieldCheck className="w-6 h-6 text-emerald-400" />,
      accent: 'hover:border-emerald-500/50',
    },
    {
      title: 'Live Gamepad Lab',
      desc: 'Web Gamepad API telemetry, interactive DualSense SVG, 3-second stick drift radar & verifiable QR certificates.',
      to: '/gamepad-lab',
      badge: 'HARDWARE DIAGNOSTICS',
      icon: <Cpu className="w-6 h-6 text-violet-400" />,
      accent: 'hover:border-violet-500/50',
    },
    {
      title: 'My Console Vault',
      desc: 'Register serials, log authorized maintenance, report theft, and execute 6-digit OTP ownership transfers.',
      to: '/vault/my-devices',
      badge: 'CRYPTOGRAPHIC LEDGER',
      icon: <Shield className="w-6 h-6 text-cyan-400" />,
      accent: 'hover:border-cyan-500/50',
    },
  ];

  const staffModules = [
    {
      title: 'Admin BI & Analytics',
      desc: 'Executive GMV & revenue charts, low-stock alerts, orders/returns workflow, CSV export, Arabic/English recommender & search-gap radar.',
      to: '/admin/bi',
      badge: 'LIVE · SUPER ADMIN & INVENTORY',
      icon: <BarChart3 className="w-5 h-5 text-amber-400" />,
    },
    {
      title: 'Admin Security & Audit',
      desc: 'Super Admin ledger integrity verifier with live raw-SQL tamper simulation & searchable CSV audit trail.',
      to: '/admin/security',
      badge: 'LIVE · SUPER ADMIN ONLY',
      icon: <Lock className="w-5 h-5 text-amber-400" />,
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
              PlayGrid EG · Verified Gaming Marketplace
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
            Egypt’s Trusted Storefront for{' '}
            <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
              Verified Games &amp; Hardware
            </span>
            .
          </h1>

          <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
            Shop PS5 &amp; PS4 gear in EGP, split bundles with friends, trade in old hardware, check console serials against theft, and run live DualSense drift diagnostics — all in one place.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/store"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white font-semibold text-sm shadow-lg transition-all"
            >
              Browse Storefront
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/vault/check"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-sm transition-colors"
            >
              Verify a Console Serial
            </Link>
            <Link
              to="/gamepad-lab"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-sm transition-colors"
            >
              Launch Gamepad Lab
            </Link>
            <Link
              to={user ? '/vault/my-devices' : '/login'}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-transparent hover:bg-slate-800/60 border border-slate-700 text-cyan-300 font-semibold text-sm transition-colors"
            >
              {user ? 'My Console Vault' : 'Sign In / Demo Accounts'}
            </Link>
          </div>
        </div>
      </section>

      {/* Customer Journey Guide */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-cyan-400" />
            New Here? Start in 4 Simple Steps
          </h2>
          <span className="text-xs font-mono text-slate-400">CUSTOMER GUIDE</span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {journeySteps.map((item) => (
            <Link
              key={item.step}
              to={item.to}
              className="group p-5 rounded-2xl bg-[#111827]/80 border border-slate-800 hover:border-cyan-500/40 transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-[#090d16] border border-slate-800 flex items-center justify-center">
                    {item.icon}
                  </div>
                  <span className="text-xs font-mono font-bold text-slate-500">STEP {item.step}</span>
                </div>
                <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400">
                {item.cta} <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Shopping & Deals */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-white">Shop, Split &amp; Trade-In</h2>
          <span className="text-xs font-mono text-cyan-400">STOREFRONT &amp; DEALS</span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {shoppingModules.map((mod) => (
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
                Open <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Hardware Safety & Labs */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-white">Hardware Verification &amp; Anti-Theft Vault</h2>
          <span className="text-xs font-mono text-emerald-400">TRUST &amp; DIAGNOSTICS</span>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {safetyModules.map((mod) => (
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
                Open Tool <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Staff & Operations Strip */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-white">Staff &amp; Operations Dashboards</h2>
          <span className="text-xs font-mono text-amber-400">SUPER ADMIN &amp; INVENTORY ROLES</span>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          {staffModules.map((tm) => (
            <Link
              key={tm.to}
              to={tm.to}
              className="p-5 rounded-2xl bg-[#111827]/70 border border-slate-800/90 hover:border-amber-500/40 transition-colors flex items-start gap-4"
            >
              <div className="w-10 h-10 rounded-xl bg-[#090d16] border border-slate-800 flex items-center justify-center shrink-0">
                {tm.icon}
              </div>
              <div className="space-y-1">
                <p className="text-[11px] font-mono text-amber-300 uppercase">{tm.badge}</p>
                <h3 className="text-sm font-bold text-white">{tm.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{tm.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
