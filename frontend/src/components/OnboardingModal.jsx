import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Bot, Cpu, ShieldCheck, Store, X } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

const STORAGE_KEY = 'playgrid_onboarding_dismissed_v1';

const STEPS = [
  {
    id: 'store',
    to: '/store',
    icon: Store,
    enTitle: 'Browse Verified EGP Store & Squad Bundles',
    enDesc: 'Shop 40+ PS5/PS4 games, consoles, and accessories in EGP with bilingual search and up to 15% Squad Split savings.',
    arTitle: 'تصفح المتجر الموثق وباقات الأصحاب',
    arDesc: 'تسوق أكثر من 40 لعبة وجهاز PS5/PS4 بالجنيه مع بحث عربي/إنجليزي وخصم حتى 15% لباقات الأصحاب.',
    enCta: 'Explore Store',
    arCta: 'تصفح المتجر',
  },
  {
    id: 'lab',
    to: '/gamepad-lab',
    icon: Cpu,
    enTitle: 'Test Controllers in Pro Hardware Lab',
    enDesc: 'Check analog stick circularity, drift, trigger linearity, and mint a SHA-256 certificate with +15% Boosted Trade-In value.',
    arTitle: 'افحص دراعك في معمل الهاردوير الاحترافي',
    arDesc: 'قس دائرية الأنالوج والدرفت والـ Triggers وأصدر شهادة SHA-256 ترفع قيمة الاستبدال +15%.',
    enCta: 'Open Hardware Lab',
    arCta: 'افتح معمل الهاردوير',
  },
  {
    id: 'vault',
    to: '/vault/check',
    icon: ShieldCheck,
    enTitle: 'Verify Used Consoles in SHA-256 Serial Vault',
    enDesc: 'Check any PS5/PS4 serial number for theft flags, warranty status, and chain-of-custody before buying secondhand.',
    arTitle: 'افحص سيريال المستعمل قبل الشراء',
    arDesc: 'تحقق من سيريال أي جهاز ضد السرقة والضمان وسجل الملكية المشفر بـ SHA-256.',
    enCta: 'Check a Serial',
    arCta: 'افحص سيريال الآن',
  },
  {
    id: 'copilot',
    to: null,
    icon: Bot,
    enTitle: 'Build Your Setup with AI Shopping Copilot',
    enDesc: 'Pick your EGP budget, play style, and owned gear — Copilot builds your optimal bundle with 1-tap Add to Cart.',
    arTitle: 'جمّع السيت أب المناسب لميزانيتك بـ AI Copilot',
    arDesc: 'حدد ميزانيتك بالجنيه وأسلوب لعبك وسيقترح لك المساعد الذكي أفضل تجميعة وتضيفها للسلة بضغطة.',
    enCta: 'Launch AI Copilot',
    arCta: 'تشغيل المساعد الذكي',
  },
];

export default function OnboardingModal() {
  const navigate = useNavigate();
  const { language, langMeta } = useSettings();
  const isAr = language === 'ar';

  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const onOpen = () => {
      setActiveIdx(0);
      setOpen(true);
    };
    window.addEventListener('playgrid:open-onboarding', onOpen);

    // Show gently once for brand-new visitors (never interrupts automated login or deep routes)
    try {
      if (!localStorage.getItem(STORAGE_KEY) && window.location.pathname === '/') {
        const timer = setTimeout(() => setOpen(true), 700);
        return () => {
          clearTimeout(timer);
          window.removeEventListener('playgrid:open-onboarding', onOpen);
        };
      }
    } catch {
      // ignore storage access issues
    }
    return () => window.removeEventListener('playgrid:open-onboarding', onOpen);
  }, []);

  const dismiss = () => {
    setOpen(false);
    try {
      localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // ignore
    }
  };

  if (!open) return null;

  const current = STEPS[activeIdx];

  const handleGo = () => {
    dismiss();
    if (current.to) {
      navigate(current.to);
    } else {
      window.dispatchEvent(new CustomEvent('playgrid:open-copilot'));
    }
  };

  return (
    <div
      dir={langMeta.dir}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 print:hidden"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-[#111520] border border-slate-700/80 shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden">
        <div className="p-6 pb-4 border-b border-slate-800/80 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-white">
              {isAr ? 'ابدأ رحلتك في PlayGrid EG' : 'Get started'}
            </h2>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              {isAr
                ? 'في دقيقة واحدة: اكتشف المتجر، افحص الهاردوير، تحقق من السيريال، أو جمّع باقتك بالذكاء الاصطناعي.'
                : 'In just a minute: explore the EGP store, test controller health, verify serials, or build your rig with Copilot.'}
            </p>
          </div>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close guide"
            className="w-9 h-9 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="space-y-1">
            <p className="text-[11px] font-mono font-bold text-cyan-400">
              {isAr ? `الخطوة ${activeIdx + 1}/4` : `Step ${activeIdx + 1}/4`}
            </p>
            <h3 className="text-base font-extrabold text-white">
              {isAr ? current.arTitle : current.enTitle}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {isAr ? current.arDesc : current.enDesc}
            </p>
          </div>

          <div className="space-y-2">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const active = idx === activeIdx;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-2xl flex items-center gap-3 text-start transition-all border ${
                    active
                      ? 'bg-cyan-500/10 border-cyan-500/50 text-white'
                      : 'bg-[#090d16]/70 border-slate-800/80 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                      active
                        ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-bold leading-snug">
                    {isAr ? step.arTitle : step.enTitle}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={dismiss}
              className="min-h-[44px] rounded-xl bg-slate-800/90 hover:bg-slate-700 text-xs font-bold text-slate-200 transition-colors"
            >
              {isAr ? 'تخطي الآن' : 'Skip for now'}
            </button>
            <button
              type="button"
              onClick={handleGo}
              className="min-h-[44px] rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-xs font-extrabold text-white inline-flex items-center justify-center gap-1.5 shadow-lg transition-all"
            >
              {isAr ? current.arCta : current.enCta}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
