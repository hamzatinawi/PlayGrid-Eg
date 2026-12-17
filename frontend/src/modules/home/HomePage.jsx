import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Cpu,
  Gamepad2,
  Sparkles,
  Zap,
} from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import RecommendationWidget from '../admin_bi/RecommendationWidget';

export default function HomePage() {
  const { user, demoLogin } = useAuth();
  const { showToast } = useToast();
  const { t, language, langMeta } = useSettings();
  const [featured, setFeatured] = useState([]);
  const [demoBusy, setDemoBusy] = useState(false);

  const isAr = language === 'ar';
  const h = t.home;

  const quickDemo = async (persona) => {
    setDemoBusy(true);
    try {
      const u = await demoLogin(persona);
      showToast(
        isAr ? `تم الدخول السريع: ${u.full_name}` : `1-Click Demo Active: ${u.full_name} (${u.email})`,
        'success'
      );
    } catch {
      showToast(isAr ? 'تعذر تفعيل الدخول التجريبي.' : 'Could not activate demo persona.', 'error');
    } finally {
      setDemoBusy(false);
    }
  };

  useEffect(() => {
    api
      .get('/products', { params: { sort: 'featured' } })
      .then((res) => setFeatured((res.data || []).slice(0, 8)))
      .catch(() => setFeatured([]));
  }, []);

  const heroArt = featured.slice(0, 3);

  return (
    <div dir={langMeta.dir} className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-8">
      {/* Guest 1-Tap Defense Login Strip (slim, disappears once logged in) */}
      {!user && (
        <div className="px-4 py-2.5 rounded-2xl bg-[#111827]/95 border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-xs text-slate-300 flex items-center gap-2">
            <Zap className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>
              <strong className="text-white">{h.demoStripTitle}</strong> {h.demoStripSub}
            </span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={demoBusy}
              onClick={() => quickDemo('customer')}
              className="min-h-[36px] flex-1 sm:flex-initial px-3.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold"
            >
              {h.demoTapCustomer}
            </button>
            <Link
              to="/login"
              className="min-h-[36px] flex-1 sm:flex-initial px-3.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-bold inline-flex items-center justify-center"
            >
              {h.demoTapAdmin}
            </Link>
          </div>
        </div>
      )}

      {/* 1. Sleek PlayStation-Style Visual Hero (Zero Redundant Text Boxes) */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f1628] via-[#0b101d] to-[#070a12] border border-white/[0.08] p-6 sm:p-9 shadow-2xl">
        <div className="absolute -top-28 -end-24 w-80 h-80 rounded-full bg-blue-600/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -start-24 w-72 h-72 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 grid lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-3.5">
            <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-white leading-[1.14]">
              {h.heroTitlePrefix}{' '}
              <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                {h.heroTitleAccent}
              </span>
              .
            </h1>

            <p className="text-slate-300 text-sm sm:text-[15px] leading-relaxed max-w-xl">{h.heroDesc}</p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                to="/store"
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-600/25 transition-all"
              >
                {h.ctaStore}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/gamepad-lab"
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.1] text-slate-100 font-semibold text-sm transition-colors"
              >
                <Cpu className="w-4 h-4 text-blue-400" />
                {h.ctaGamepad}
              </Link>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('playgrid:open-onboarding'))}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-cyan-300 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                {isAr ? 'دليل سريع (4 خطوات)' : 'Quick Guide'}
              </button>
            </div>
          </div>

          {/* Real Game Artwork Showcase (Clean Visual Anchor Instead of Cluttered Text Boxes) */}
          {heroArt.length > 0 && (
            <div className="hidden lg:grid lg:col-span-5 grid-cols-3 gap-3 items-center">
              {heroArt.map((p, idx) => (
                <Link
                  key={p.id}
                  to={`/store/${p.id}`}
                  className={`group relative aspect-[3/4] rounded-2xl overflow-hidden border border-slate-700/80 hover:border-cyan-400 shadow-xl transition-all ${
                    idx === 1 ? '-translate-y-2 scale-[1.03]' : 'opacity-90 hover:opacity-100'
                  }`}
                >
                  <img
                    src={p.image_url}
                    alt={p.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/90 via-black/40 to-transparent">
                    <p className="text-[10px] font-bold text-white truncate">{p.title}</p>
                    <p className="text-[10px] font-mono font-bold text-cyan-300">
                      {p.price_egp.toLocaleString()} EGP
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 2. PlayStation Store-Style Promotional Campaign Banners */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/squad-bundles"
          className="group relative overflow-hidden rounded-2xl p-5 min-h-[144px] bg-gradient-to-br from-blue-600 via-indigo-700 to-slate-950 border border-blue-400/30 flex flex-col justify-between shadow-xl hover:scale-[1.01] transition-transform"
        >
          <span className="inline-flex w-fit px-2.5 py-0.5 rounded-md bg-white/15 text-[10px] font-mono font-bold uppercase tracking-wider text-white">
            {isAr ? 'عرض الأصحاب' : 'SQUAD SPLIT OFFERS'}
          </span>
          <div className="mt-3 flex items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-white leading-tight">
                {isAr ? 'خصومات باقات الأصحاب' : 'SQUAD SPLIT DISCOUNTS'}
              </h2>
              <p className="text-[11px] text-blue-100/90 mt-0.5">
                {isAr ? 'قسّم مع 2–4 لاعبين بالجنيه' : 'Split 2–4 player packs in EGP'}
              </p>
            </div>
            <div className="px-2.5 py-1.5 rounded-xl bg-white text-blue-900 font-extrabold text-center shrink-0 leading-none">
              <span className="block text-[9px] uppercase">{isAr ? 'حتى' : 'UP TO'}</span>
              <span className="text-lg font-mono">15%</span>
            </div>
          </div>
        </Link>

        <Link
          to="/gamepad-lab"
          className="group relative overflow-hidden rounded-2xl p-5 min-h-[144px] bg-gradient-to-br from-violet-700 via-purple-800 to-slate-950 border border-violet-400/30 flex flex-col justify-between shadow-xl hover:scale-[1.01] transition-transform"
        >
          <span className="inline-flex w-fit px-2.5 py-0.5 rounded-md bg-white/15 text-[10px] font-mono font-bold uppercase tracking-wider text-white">
            {isAr ? 'معمل الهاردوير الموثق' : 'PRO HARDWARE LAB'}
          </span>
          <div className="mt-3 flex items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-white leading-tight">
                {isAr ? 'شهادة فحص + زيادة استبدال' : 'VERIFIED TRADE-IN BOOST'}
              </h2>
              <p className="text-[11px] text-violet-100/90 mt-0.5">
                {isAr ? 'افحص دراعك واحصل على رصيد أعلى' : 'Pass diagnostics for instant EGP bonus'}
              </p>
            </div>
            <div className="px-2.5 py-1.5 rounded-xl bg-white text-violet-900 font-extrabold text-center shrink-0 leading-none">
              <span className="block text-[9px] uppercase">{isAr ? 'بونص' : 'BONUS'}</span>
              <span className="text-lg font-mono">+15%</span>
            </div>
          </div>
        </Link>

        <Link
          to="/store?max_price=1500"
          className="group relative overflow-hidden rounded-2xl p-5 min-h-[144px] bg-gradient-to-br from-cyan-600 via-sky-700 to-slate-950 border border-cyan-400/30 flex flex-col justify-between shadow-xl hover:scale-[1.01] transition-transform"
        >
          <span className="inline-flex w-fit px-2.5 py-0.5 rounded-md bg-white/15 text-[10px] font-mono font-bold uppercase tracking-wider text-white">
            {isAr ? 'توفير مميز' : 'SIGNATURE SAVINGS'}
          </span>
          <div className="mt-3 flex items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-white leading-tight">
                {isAr ? 'ألعاب قوية بسعر أقل' : 'GAMES FOR LESS'}
              </h2>
              <p className="text-[11px] text-cyan-100/90 mt-0.5">
                {isAr ? 'أفضل ألعاب PS5 و PS4 الموثقة' : 'Top-rated PS5 & PS4 hits'}
              </p>
            </div>
            <div className="px-2.5 py-1.5 rounded-xl bg-white text-cyan-900 font-extrabold text-center shrink-0 leading-none">
              <span className="block text-[9px] uppercase">{isAr ? 'أقل من' : 'UNDER'}</span>
              <span className="text-base font-mono">1,500</span>
            </div>
          </div>
        </Link>
      </section>

      {/* 3. PlayStation Store Artwork-First Featured Grid */}
      {featured.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white">{h.featuredTitle}</h2>
              <p className="text-xs text-slate-400">{h.featuredSub}</p>
            </div>
            <Link
              to="/store"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-400 hover:text-cyan-300"
            >
              {h.viewAll} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {featured.map((p) => {
              const isPreOwned = p.condition === 'VERIFIED_PRE_OWNED';
              return (
                <Link key={p.id} to={`/store/${p.id}`} className="group flex flex-col gap-2.5 transition-all">
                  <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-950 border border-white/[0.08] group-hover:border-blue-400/70 shadow-lg transition-all">
                    {p.image_url ? (
                      <img
                        src={p.image_url}
                        alt={p.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Gamepad2 className="w-10 h-10 text-slate-700" />
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 via-black/25 to-transparent pointer-events-none" />
                    <span className="absolute bottom-2.5 start-2.5 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-xs border border-white/15 text-[10px] font-mono font-bold text-white">
                      {p.platform}
                    </span>
                    {isPreOwned && (
                      <span className="absolute top-2.5 end-2.5 px-2 py-0.5 rounded-md bg-emerald-500/90 text-slate-950 text-[9px] font-mono font-extrabold">
                        {isAr ? 'مستعمل مفحوص' : 'PRE-OWNED'}
                      </span>
                    )}
                  </div>
                  <div className="px-0.5 space-y-0.5">
                    <h3 className="text-xs sm:text-sm font-bold text-white group-hover:text-cyan-300 transition-colors line-clamp-1">
                      {p.title}
                    </h3>
                    <p className="text-xs sm:text-sm font-extrabold font-mono text-slate-200">
                      {p.price_egp.toLocaleString()}{' '}
                      <span className="text-[11px] text-cyan-400">{isAr ? 'ج.م' : 'EGP'}</span>
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Smart Bilingual Game Finder */}
      <div id="smart-finder" className="scroll-mt-20">
        <RecommendationWidget />
      </div>
    </div>
  );
}
