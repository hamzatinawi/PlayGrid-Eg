import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  HelpCircle,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';

const FAQS = [
  {
    enQ: 'How does the SHA-256 Serial Vault protect me when buying secondhand?',
    enA: 'Every registered PS5/PS4 console and DualSense controller gets a tamper-evident SHA-256 hash chain. Before paying any seller, enter the serial in Serial Lookup to verify it is CLEAN (not flagged stolen), check warranty dates, and confirm ownership via a 6-digit OTP transfer.',
    arQ: 'إزاي خزنة السيريال SHA-256 بتحميني لما أشتري جهاز مستعمل؟',
    arA: 'كل جهاز PS5/PS4 أو دراع مسجل بياخد سجل مشفر بـ SHA-256 غير قابل للتلاعب. قبل ما تدفع لأي بائع، ابحث بالسيريال عشان تتأكد إن الجهاز سليم ومش مبلغ عنه مسروق، وتستلم الملكية رسمياً بكود OTP من 6 أرقام.',
  },
  {
    enQ: 'How do I unlock the +15% Boosted Trade-In value?',
    enA: 'Open the Pro Hardware Lab, test your controller stick circularity, drift, and triggers, and click "Generate Verified Hardware Certificate". Passing with Grade A automatically adds +15% EGP bonus to your instant trade-in credit, which you can apply directly at Checkout.',
    arQ: 'إزاي أحصل على زيادة +15% في قيمة الاستبدال (Boosted Trade-In)؟',
    arA: 'ادخل على معمل الهاردوير وافحص الدائرية والدرفت والـ Triggers، وبعدها اضغط إصدار شهادة فحص موثقة. لو الدراع حقق تقييم Grade A هيتضافلك +15% تلقائياً على رصيد الاستبدال وتخصمه مباشرة في السلة.',
  },
  {
    enQ: 'What payment methods and Egyptian governorates do you support?',
    enA: 'We support Cash on Delivery (COD), InstaPay Egypt, and Vodafone Cash across Cairo, Giza, Alexandria, Delta, and Upper Egypt with 4-stage live order tracking and QR-verified PDF invoices.',
    arQ: 'إيه طرق الدفع والمحافظات المتاحة للتوصيل في مصر؟',
    arA: 'بنقبل الدفع عند الاستلام (COD)، و InstaPay مصر، و Vodafone Cash مع توصيل لكل محافظات مصر وتتبع حي من 4 مراحل وفاتورة PDF بـ QR.',
  },
  {
    enQ: 'What is the return & warranty policy?',
    enA: 'Sealed games and consoles carry official Egyptian retail warranty (12 months), and Verified Pre-Owned hardware carries a 6-month PlayGrid QA warranty plus 14-day return eligibility.',
    arQ: 'إيه سياسة الضمان والاسترجاع؟',
    arA: 'الأجهزة الجديدة بضمان 12 شهر، والأجهزة المستعملة المفحوصة بضمان 6 شهور من معمل PlayGrid مع إمكانية الاسترجاع خلال 14 يوم.',
  },
];

export default function SupportAboutPage() {
  const { language, langMeta } = useSettings();
  const isAr = language === 'ar';
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div dir={langMeta.dir} className="max-w-5xl mx-auto px-3.5 sm:px-6 py-6 sm:py-10 space-y-8">
      {/* About Hero */}
      <section className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-[#111827] via-[#0e1628] to-[#090d16] border border-slate-800 shadow-2xl space-y-4">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold">
          <HelpCircle className="w-3.5 h-3.5" />
          {isAr ? 'عن PlayGrid EG ومركز المساعدة' : 'About PlayGrid EG & Help Center'}
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
          {isAr
            ? 'أول منصة مصرية تجمع تجارة الألعاب وفحص الهاردوير الموثق'
            : 'Egypt’s Gaming Commerce & Verified Hardware Ecosystem'}
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
          {isAr
            ? 'تم تطوير PlayGrid EG كمشروع تخرج في جامعة النيل لحل أكبر مشكلتين يواجههما اللاعبون في مصر: شراء المستعمل بدون ضمان (سرقة أو درفت مخفي)، وارتفاع تكلفة الألعاب — عبر خزنة سيريال مشفرة بـ SHA-256، ومعمل فحص دراعات فوري، وباقات تقسيم التكلفة للأصحاب.'
            : 'Built as a Nile University Senior Graduation Project, PlayGrid EG solves the two biggest pain points for Egyptian gamers — secondhand hardware fraud/drift and high AAA game prices — by unifying an EGP storefront, SHA-256 Serial Vault, browser-based Pro Hardware Lab, and Squad Split-Cost Bundles.'}
        </p>

        <div className="flex flex-wrap gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('playgrid:open-copilot', { detail: { tab: 'chat' } }))}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white text-xs font-extrabold shadow-lg"
          >
            <Bot className="w-4 h-4" />
            {isAr ? 'تحدث مع المساعد الذكي الآن' : 'Chat with AI Support Copilot'}
          </button>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('playgrid:open-onboarding'))}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold"
          >
            <Sparkles className="w-4 h-4 text-cyan-400" />
            {isAr ? 'افتح الدليل السريع (4 خطوات)' : 'Open 4-Step Quick Guide'}
          </button>
        </div>
      </section>

      {/* 3 Trust Highlights */}
      <section className="grid sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-2">
          <ShieldCheck className="w-6 h-6 text-emerald-400" />
          <h2 className="text-sm font-bold text-white">
            {isAr ? 'حماية SHA-256 ضد السرقة' : 'SHA-256 Anti-Theft Ledger'}
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            {isAr
              ? 'فحص مجاني فوري لأي سيريال قبل الشراء ونقل ملكية موثق بـ OTP.'
              : 'Free public serial lookup before buying used hardware, plus 6-digit OTP ownership transfers.'}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-2">
          <Cpu className="w-6 h-6 text-violet-400" />
          <h2 className="text-sm font-bold text-white">
            {isAr ? 'معمل فحص هاردوير معتمد' : 'Verified Hardware QA Lab'}
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            {isAr
              ? 'فحص دائرية الأنالوج والدرفت والـ Triggers بشهادات QR قابلة للتحقق.'
              : 'Live stick circularity, drift, trigger linearity & latency diagnostics with QR certificates.'}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-2">
          <Truck className="w-6 h-6 text-cyan-400" />
          <h2 className="text-sm font-bold text-white">
            {isAr ? 'شحن وتتبع لكل مصر' : 'Nationwide Egypt Delivery'}
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            {isAr
              ? 'توصيل سريع للقاهرة والجيزة والإسكندرية مع دفع عند الاستلام أو InstaPay.'
              : 'Fast fulfillment across Cairo, Giza & Alexandria with COD, InstaPay, and Vodafone Cash.'}
          </p>
        </div>
      </section>

      {/* Interactive FAQ Accordion */}
      <section className="p-5 sm:p-6 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
        <h2 className="text-lg font-extrabold text-white">
          {isAr ? 'الأسئلة الشائعة (FAQ)' : 'Frequently Asked Questions'}
        </h2>
        <div className="space-y-2.5">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx} className="rounded-xl bg-[#090d16] border border-slate-800 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 text-start text-xs sm:text-sm font-bold text-white hover:bg-slate-800/40"
                >
                  <span>{isAr ? item.arQ : item.enQ}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-cyan-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 text-xs text-slate-300 leading-relaxed border-t border-slate-800/70 pt-3">
                    {isAr ? item.arA : item.enA}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Contact & Cairo Hub Info */}
      <section className="p-5 sm:p-6 rounded-2xl bg-[#111827] border border-slate-800 grid sm:grid-cols-3 gap-4 text-xs">
        <div className="flex items-start gap-3">
          <MapPin className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-white">{isAr ? 'مركز الفحص والشحن' : 'Cairo Fulfillment & QA Hub'}</p>
            <p className="text-slate-400 mt-0.5">
              {isAr ? 'الشيخ زايد / مدينة نصر، القاهرة، مصر' : 'Sheikh Zayed & Nasr City, Cairo, Egypt'}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Mail className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-white">{isAr ? 'البريد والدعم الفني' : 'Support & Warranty Desk'}</p>
            <p className="text-slate-400 font-mono mt-0.5">support@playgrid.eg</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Clock className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-white">{isAr ? 'مواعيد العمل' : 'Support Hours'}</p>
            <p className="text-slate-400 mt-0.5 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-slate-500" />
              {isAr ? 'يومياً 10 ص – 11 م (بتوقيت القاهرة)' : 'Daily 10 AM – 11 PM (Cairo Time)'}
            </p>
          </div>
        </div>
      </section>

      <div className="flex justify-center">
        <Link
          to="/store"
          className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-cyan-300"
        >
          {isAr ? 'العودة إلى المتجر' : 'Back to Store'}
        </Link>
      </div>
    </div>
  );
}
