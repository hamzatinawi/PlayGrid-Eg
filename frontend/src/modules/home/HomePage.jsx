import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  ArrowRightLeft,
  BarChart3,
  CheckCircle2,
  Cpu,
  Gamepad2,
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
import RecommendationWidget from '../admin_bi/RecommendationWidget';

export default function HomePage() {
  const { user } = useAuth();
  const [health, setHealth] = useState(null);
  const [featured, setFeatured] = useState([]);

  useEffect(() => {
    api
      .get('/health')
      .then((res) => setHealth(res.data))
      .catch(() => setHealth({ status: 'offline' }));

    api
      .get('/products', { params: { sort: 'featured' } })
      .then((res) => setFeatured((res.data || []).slice(0, 4)))
      .catch(() => setFeatured([]));
  }, []);

  const pillars = [
    {
      title: 'Local EGP Pricing',
      desc: 'New & verified pre-owned games, consoles & DualSense gear.',
      icon: Store,
      tone: 'text-cyan-400',
    },
    {
      title: 'Anti-Theft Serial Vault',
      desc: 'SHA-256 ledger check & 6-digit OTP ownership transfer.',
      icon: ShieldCheck,
      tone: 'text-emerald-400',
    },
    {
      title: 'Live 3s Gamepad Lab',
      desc: 'Browser stick-drift diagnostics & verifiable QR certificates.',
      icon: Cpu,
      tone: 'text-violet-400',
    },
    {
      title: 'Squads & Trade-In',
      desc: 'Save 8%–15% with friends or trade in gear for instant credit.',
      icon: Users,
      tone: 'text-amber-400',
    },
  ];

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-12">
      {/* Split Flagship Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#111827] via-[#0e1525] to-[#090d16] border border-slate-800 p-7 sm:p-11 shadow-2xl">
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-violet-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex flex-wrap items-center gap-2.5">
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
                  Live · {health.vault_ledger_blocks ?? 0} Vault Blocks
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.12]">
              Shop Verified Games &amp;{' '}
              <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                Trust Every Console
              </span>
              .
            </h1>

            <p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-2xl">
              Buy PS5 &amp; PS4 gear in EGP, split bundles with friends, trade in hardware for instant credit, and verify secondhand serials &amp; controller drift before you pay.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/store"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white font-semibold text-sm shadow-lg shadow-cyan-500/15 transition-all"
              >
                Browse Storefront
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#smart-finder"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/40 text-violet-200 font-semibold text-sm transition-colors"
              >
                <Sparkles className="w-4 h-4 text-violet-300" />
                Smart Game Finder
              </a>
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
                Test Gamepad Drift
              </Link>
              <Link
                to={user ? '/vault/my-devices' : '/login'}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-transparent hover:bg-slate-800/60 border border-slate-700 text-cyan-300 font-semibold text-sm transition-colors"
              >
                {user ? 'My Console Vault' : 'Sign In / Demo'}
              </Link>
            </div>
          </div>

          {/* Guarantee Bento Grid */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {pillars.map(({ title, desc, icon: Icon, tone }) => (
              <div
                key={title}
                className="p-4 rounded-2xl bg-[#090d16]/85 border border-slate-800/90 space-y-2 backdrop-blur-sm"
              >
                <div className="w-9 h-9 rounded-xl bg-[#111827] border border-slate-800 flex items-center justify-center">
                  <Icon className={`w-4 h-4 ${tone}`} />
                </div>
                <h2 className="text-sm font-bold text-white">{title}</h2>
                <p className="text-xs text-slate-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Smart Game Finder (Role 4 PG-404 customer widget — right below hero) */}
      <div id="smart-finder" className="scroll-mt-20">
        <RecommendationWidget />
      </div>

      {/* Featured Catalog Strip */}
      {featured.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-white">Featured in Store</h2>
              <p className="text-xs text-slate-400">Popular games, consoles &amp; verified pre-owned gear ready in EGP</p>
            </div>
            <Link
              to="/store"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300"
            >
              View Full Catalog <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featured.map((p) => {
              const isPreOwned = p.condition === 'VERIFIED_PRE_OWNED';
              return (
                <Link
                  key={p.id}
                  to={`/store/${p.id}`}
                  className="group rounded-2xl bg-[#111827] border border-slate-800 hover:border-cyan-500/45 overflow-hidden flex flex-col justify-between transition-all shadow-lg"
                >
                  <div>
                    <div className="px-3.5 py-2 bg-[#0b1120] border-b border-slate-800/80 flex items-center justify-between gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border ${
                          isPreOwned
                            ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/50'
                            : 'bg-slate-900/90 text-slate-300 border-slate-700'
                        }`}
                      >
                        {isPreOwned ? `PRE-OWNED · ${p.condition_grade}` : 'NEW SEALED'}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-[10px] font-mono text-cyan-300">
                        {p.platform}
                      </span>
                    </div>
                    <div className="aspect-[4/3] bg-slate-950/90 flex items-center justify-center p-3 border-b border-slate-800/60">
                      {p.image_url ? (
                        <img
                          src={p.image_url}
                          alt={p.title}
                          loading="lazy"
                          className="max-h-full max-w-full object-contain rounded-lg group-hover:scale-[1.04] transition-transform duration-300"
                        />
                      ) : (
                        <Gamepad2 className="w-10 h-10 text-slate-700" />
                      )}
                    </div>
                    <div className="p-4 space-y-1.5">
                      <p className="text-[11px] font-mono text-violet-300">{p.category}</p>
                      <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors line-clamp-1">
                        {p.title}
                      </h3>
                    </div>
                  </div>
                  <div className="px-4 pb-4 flex items-center justify-between">
                    <span className="text-sm font-extrabold font-mono text-emerald-300">
                      {p.price_egp.toLocaleString()} EGP
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-400">
                      Inspect <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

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
