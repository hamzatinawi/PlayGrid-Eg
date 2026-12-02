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
import { useSettings } from '../../context/SettingsContext';
import RecommendationWidget from '../admin_bi/RecommendationWidget';

export default function HomePage() {
  const { user } = useAuth();
  const { t, langMeta } = useSettings();
  const [health, setHealth] = useState(null);
  const [featured, setFeatured] = useState([]);

  const h = t.home;
  const n = t.nav;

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

  const pillarIcons = [
    { icon: Store, tone: 'text-cyan-400' },
    { icon: ShieldCheck, tone: 'text-emerald-400' },
    { icon: Cpu, tone: 'text-violet-400' },
    { icon: Users, tone: 'text-amber-400' },
  ];

  const stepMeta = [
    { step: '01', to: '/store', icon: <Store className="w-5 h-5 text-cyan-400" /> },
    { step: '02', to: '/squad-bundles', icon: <Users className="w-5 h-5 text-violet-400" /> },
    { step: '03', to: '/vault/check', icon: <ShieldCheck className="w-5 h-5 text-emerald-400" /> },
    { step: '04', to: '/vault/my-devices', icon: <Shield className="w-5 h-5 text-sky-400" /> },
  ];

  const shoppingModules = [
    {
      title: n.storefront,
      desc: h.steps[0].desc,
      to: '/store',
      badge: 'LIVE · EGP CATALOG',
      icon: <Store className="w-6 h-6 text-cyan-400" />,
      accent: 'hover:border-cyan-500/50',
    },
    {
      title: n.squadTitle,
      desc: n.squadDesc,
      to: '/squad-bundles',
      badge: 'GROUP SAVINGS',
      icon: <Users className="w-6 h-6 text-violet-400" />,
      accent: 'hover:border-violet-500/50',
    },
    {
      title: n.tradeTitle,
      desc: n.tradeDesc,
      to: '/trade-in',
      badge: 'INSTANT CREDIT',
      icon: <ArrowRightLeft className="w-6 h-6 text-emerald-400" />,
      accent: 'hover:border-emerald-500/50',
    },
    {
      title: n.checkout,
      desc: 'COD, InstaPay, Vodafone Cash & QR PDF invoice flow (Role 3 handoff).',
      to: '/checkout',
      badge: 'CHECKOUT FLOW',
      icon: <ShoppingBag className="w-6 h-6 text-slate-300" />,
      accent: 'hover:border-slate-600',
    },
  ];

  const safetyModules = [
    {
      title: n.serialTitle,
      desc: n.serialDesc,
      to: '/vault/check',
      badge: 'PUBLIC · SHA-256 VERIFIED',
      icon: <ShieldCheck className="w-6 h-6 text-emerald-400" />,
      accent: 'hover:border-emerald-500/50',
    },
    {
      title: n.gamepadTitle,
      desc: n.gamepadDesc,
      to: '/gamepad-lab',
      badge: 'HARDWARE DIAGNOSTICS',
      icon: <Cpu className="w-6 h-6 text-violet-400" />,
      accent: 'hover:border-violet-500/50',
    },
    {
      title: n.vaultTitle,
      desc: n.vaultDesc,
      to: '/vault/my-devices',
      badge: 'CRYPTOGRAPHIC LEDGER',
      icon: <Shield className="w-6 h-6 text-cyan-400" />,
      accent: 'hover:border-cyan-500/50',
    },
  ];

  const staffModules = [
    {
      title: n.adminBi,
      desc: 'GMV & revenue charts, low-stock alerts, orders/returns workflow, CSV export, Arabic/English recommender & search-gap radar.',
      to: '/admin/bi',
      badge: 'LIVE · SUPER ADMIN & INVENTORY',
      icon: <BarChart3 className="w-5 h-5 text-amber-400" />,
    },
    {
      title: n.securityCenter,
      desc: 'Super Admin ledger integrity verifier with live raw-SQL tamper simulation & searchable CSV audit trail.',
      to: '/admin/security',
      badge: 'LIVE · SUPER ADMIN ONLY',
      icon: <Lock className="w-5 h-5 text-amber-400" />,
    },
  ];

  return (
    <div dir={langMeta.dir} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-12">
      {/* Split Flagship Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#111827] via-[#0e1525] to-[#090d16] border border-slate-800 p-7 sm:p-11 shadow-2xl">
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-violet-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold">
                <Activity className="w-3.5 h-3.5" />
                {h.pill}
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
                  Live · {health.vault_ledger_blocks ?? 0} {h.liveBlocks}
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.12]">
              {h.heroTitlePrefix}{' '}
              <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                {h.heroTitleAccent}
              </span>
              .
            </h1>

            <p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-2xl">{h.heroDesc}</p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/store"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white font-semibold text-sm shadow-lg shadow-cyan-500/15 transition-all"
              >
                {h.ctaStore}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#smart-finder"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/40 text-violet-200 font-semibold text-sm transition-colors"
              >
                <Sparkles className="w-4 h-4 text-violet-300" />
                {h.ctaFinder}
              </a>
              <Link
                to="/vault/check"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-sm transition-colors"
              >
                {h.ctaSerial}
              </Link>
              <Link
                to="/gamepad-lab"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-sm transition-colors"
              >
                {h.ctaGamepad}
              </Link>
              <Link
                to={user ? '/vault/my-devices' : '/login'}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-transparent hover:bg-slate-800/60 border border-slate-700 text-cyan-300 font-semibold text-sm transition-colors"
              >
                {user ? h.ctaVault : h.ctaLogin}
              </Link>
            </div>
          </div>

          {/* Guarantee Bento Grid */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {h.pillars.map((p, idx) => {
              const Icon = pillarIcons[idx]?.icon || Store;
              const tone = pillarIcons[idx]?.tone || 'text-cyan-400';
              return (
                <div
                  key={p.title}
                  className="p-4 rounded-2xl bg-[#090d16]/85 border border-slate-800/90 space-y-2 backdrop-blur-sm"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#111827] border border-slate-800 flex items-center justify-center">
                    <Icon className={`w-4 h-4 ${tone}`} />
                  </div>
                  <h2 className="text-sm font-bold text-white">{p.title}</h2>
                  <p className="text-xs text-slate-400 leading-relaxed">{p.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Smart Game Finder */}
      <div id="smart-finder" className="scroll-mt-20">
        <RecommendationWidget />
      </div>

      {/* Featured Catalog Strip */}
      {featured.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-white">{h.featuredTitle}</h2>
              <p className="text-xs text-slate-400">{h.featuredSub}</p>
            </div>
            <Link
              to="/store"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300"
            >
              {h.viewAll} <ArrowRight className="w-3.5 h-3.5" />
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
                      {h.inspect} <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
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
            {h.guideTitle}
          </h2>
          <span className="text-xs font-mono text-slate-400">{h.guideTag}</span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {h.steps.map((item, idx) => {
            const meta = stepMeta[idx];
            return (
              <Link
                key={meta.step}
                to={meta.to}
                className="group p-5 rounded-2xl bg-[#111827]/80 border border-slate-800 hover:border-cyan-500/40 transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-xl bg-[#090d16] border border-slate-800 flex items-center justify-center">
                      {meta.icon}
                    </div>
                    <span className="text-xs font-mono font-bold text-slate-500">STEP {meta.step}</span>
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
            );
          })}
        </div>
      </section>

      {/* Shopping & Deals */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-white">{h.shopSection}</h2>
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
                {h.inspect} <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Hardware Safety & Labs */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-white">{h.safetySection}</h2>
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
                {h.inspect} <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Staff & Operations Strip */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-white">{h.staffSection}</h2>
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
