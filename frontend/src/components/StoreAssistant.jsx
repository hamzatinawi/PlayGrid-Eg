import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  ChevronRight,
  Compass,
  Loader2,
  MapPin,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { postRecommendations } from '../modules/admin_bi/adminBiApi';
import { formatEGP } from '../modules/admin_bi/ui';
import { GUIDED_TOURS, detectArabic, getPageContext, matchAssistantFaq } from './assistantBrain';

const QUICK_QUESTIONS = {
  ar: [
    { label: 'اشرحلي أنا فين دلوقتي', action: 'where' },
    { label: 'جولة: شراء لعبة أو جهاز', tour: 'buy_new' },
    { label: 'جولة: شراء مستعمل بأمان', tour: 'buy_used' },
    { label: 'جولة: حماية أجهزتي (Vault)', tour: 'owner_tools' },
    { label: 'عايز لعبة كورة تحت ٢٠٠٠', query: 'عايز لعبة كورة اتنين تحت ٢٠٠٠ جنيه' },
  ],
  en: [
    { label: 'Explain this page', action: 'where' },
    { label: 'Tour: Buy a game or console', tour: 'buy_new' },
    { label: 'Tour: Buy used safely', tour: 'buy_used' },
    { label: 'Tour: Protect & certify gear', tour: 'owner_tools' },
    { label: 'Football game under 2000', query: 'football game for PS5 under 2000' },
  ],
};

export default function StoreAssistant() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState('ar');
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [activeTour, setActiveTour] = useState(null); // { id, stepIndex }
  const [messages, setMessages] = useState(() => [
    {
      id: 'welcome',
      role: 'assistant',
      lang: 'ar',
      text: 'أهلاً بك! أنا موظف خدمة العملاء ومُرشدك جوه PlayGrid EG. أقدر أشرحلك كل صفحة، أمشي معاك خطوة بخطوة، أو أرشحلك ألعاب بميزانيتك بالجنيه.',
    },
  ]);

  const scrollRef = useRef(null);
  const pageCtx = getPageContext(pathname, lang);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, activeTour]);

  const pushMessage = (msg) => {
    setMessages((prev) => [...prev, { id: `${Date.now()}-${Math.random()}`, ...msg }]);
  };

  const toggleLang = () => {
    const next = lang === 'ar' ? 'en' : 'ar';
    setLang(next);
    pushMessage({
      role: 'assistant',
      lang: next,
      text:
        next === 'ar'
          ? 'تم التحويل للعربية! اسألني أي سؤال أو اختار جولة إرشادية من تحت.'
          : 'Switched to English! Ask me anything about PlayGrid EG or pick a guided tour below.',
    });
  };

  const startTour = (tourId) => {
    const tour = GUIDED_TOURS[tourId];
    if (!tour) return;
    const step = tour.steps[0];
    setActiveTour({ id: tourId, stepIndex: 0 });
    navigate(step.to);
    pushMessage({
      role: 'assistant',
      lang,
      text: `${tour.title[lang]} — ${step.title[lang]}\n${step.text[lang]}`,
    });
  };

  const advanceTour = (delta) => {
    if (!activeTour) return;
    const tour = GUIDED_TOURS[activeTour.id];
    const nextIndex = activeTour.stepIndex + delta;
    if (nextIndex < 0 || nextIndex >= tour.steps.length) {
      setActiveTour(null);
      pushMessage({
        role: 'assistant',
        lang,
        text:
          lang === 'ar'
            ? 'مبروك! خلصنا الجولة دي مع بعض. لو محتاج مساعدة تانية في الشراء أو الفحص أنا موجود هنا دايماً.'
            : 'All done with this tour! Let me know anytime if you want help finding a game or verifying hardware.',
      });
      return;
    }
    const step = tour.steps[nextIndex];
    setActiveTour({ id: activeTour.id, stepIndex: nextIndex });
    navigate(step.to);
    pushMessage({
      role: 'assistant',
      lang,
      text: `${step.title[lang]}\n${step.text[lang]}`,
    });
  };

  const explainCurrentPage = () => {
    const ctx = getPageContext(pathname, lang);
    pushMessage({
      role: 'assistant',
      lang,
      text: `${ctx.title}: ${ctx.summary}`,
      links: ctx.actions,
    });
  };

  const handleQuery = async (rawText) => {
    const text = (rawText ?? input).trim();
    if (!text || busy) return;
    setInput('');
    const msgLang = detectArabic(text) ? 'ar' : lang;
    pushMessage({ role: 'user', lang: msgLang, text });

    const faq = matchAssistantFaq(text, msgLang);
    if (faq) {
      pushMessage({ role: 'assistant', ...faq });
      return;
    }

    // Otherwise query the live Role 4 recommendation engine (PG-404)
    setBusy(true);
    try {
      const data = await postRecommendations({ query: text, limit: 4 });
      if (data.results && data.results.length > 0) {
        pushMessage({
          role: 'assistant',
          lang: msgLang,
          text:
            msgLang === 'ar'
              ? `لقيت لك ${data.results.length} ترشيحات مناسبة${data.extracted_budget_egp ? ` في حدود ${formatEGP(data.extracted_budget_egp)}` : ''}:`
              : `Found ${data.results.length} matching picks${data.extracted_budget_egp ? ` within ${formatEGP(data.extracted_budget_egp)}` : ''}:`,
          products: data.results,
        });
      } else {
        pushMessage({
          role: 'assistant',
          lang: msgLang,
          text:
            msgLang === 'ar'
              ? 'ما لقيناش نفس الطلب في المخزون حالياً، وسجّلنا طلبك للإدارة عشان نوفره. تحب تتصفح المتجر أو أشرحلك أي ميزة في الموقع؟'
              : "No exact match in stock right now — we logged your request for our team. Want to browse the storefront or take a guided tour?",
          links: [
            { label: msgLang === 'ar' ? 'تصفح كل المنتجات' : 'Browse Storefront', to: '/store' },
          ],
        });
      }
    } catch {
      pushMessage({
        role: 'assistant',
        lang: msgLang,
        text:
          msgLang === 'ar'
            ? 'حصلت مشكلة مؤقتة في البحث، بس تقدر تتصفح المتجر مباشرة أو تختار جولة إرشادية من الأزرار تحت.'
            : 'Search is temporarily unavailable, but you can browse the Storefront directly or pick a guided tour below.',
        links: [{ label: msgLang === 'ar' ? 'افتح المتجر' : 'Open Storefront', to: '/store' }],
      });
    } finally {
      setBusy(false);
    }
  };

  const resetChat = () => {
    setActiveTour(null);
    setMessages([
      {
        id: 'reset',
        role: 'assistant',
        lang,
        text:
          lang === 'ar'
            ? 'تم تجديد المحادثة! قولي محتاج مساعدة في إيه أو اختار جولة أمشي فيها معاك.'
            : 'Fresh start! Tell me what you need or pick a guided tour below.',
      },
    ]);
  };

  const currentTourObj = activeTour ? GUIDED_TOURS[activeTour.id] : null;

  return (
    <div className="fixed bottom-5 right-5 z-50 print:hidden">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open PlayGrid Store Assistant"
          className="group flex items-center gap-2.5 pl-3.5 pr-4 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white shadow-[0_12px_35px_rgba(6,182,212,0.35)] border border-white/15 transition-all"
        >
          <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
            <Bot className="w-5 h-5" />
          </span>
          <span className="text-left">
            <span className="block text-xs font-extrabold leading-none">
              {lang === 'ar' ? 'مساعد المتجر' : 'Store Specialist'}
            </span>
            <span className="block text-[10px] text-cyan-100 mt-1 leading-none">
              {lang === 'ar' ? 'امشي معي خطوة بخطوة' : 'Guided help & game finder'}
            </span>
          </span>
        </button>
      ) : (
        <section
          aria-label="PlayGrid Store Specialist"
          className="w-[calc(100vw-2rem)] sm:w-[400px] h-[min(600px,calc(100vh-3rem))] rounded-3xl bg-[#0d1424] border border-cyan-500/40 shadow-[0_24px_70px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden"
        >
          {/* Header */}
          <header className="px-4 py-3.5 bg-gradient-to-r from-[#111827] via-[#131c31] to-[#111827] border-b border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-white truncate">
                  {lang === 'ar' ? 'مساعد PlayGrid الشخصي' : 'PlayGrid Store Specialist'}
                </h2>
                <p className="text-[11px] text-emerald-300 flex items-center gap-1 truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                  {pageCtx.title}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={toggleLang}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-mono text-cyan-300 border border-slate-700"
                title="Switch Arabic / English"
              >
                {lang === 'ar' ? 'EN' : 'عربي'}
              </button>
              <button
                type="button"
                onClick={resetChat}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                aria-label="Reset conversation"
                title="Reset"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                aria-label="Close assistant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Active Step-by-Step Tour Banner */}
          {currentTourObj && (
            <div
              dir={lang === 'ar' ? 'rtl' : 'ltr'}
              className="px-4 py-2.5 bg-violet-950/50 border-b border-violet-500/30 flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <p className="font-bold text-violet-200 truncate flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 shrink-0 text-cyan-300" />
                  {currentTourObj.title[lang]} ({activeTour.stepIndex + 1}/{currentTourObj.steps.length})
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {activeTour.stepIndex > 0 && (
                  <button
                    type="button"
                    onClick={() => advanceTour(-1)}
                    className="px-2 py-1 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700"
                  >
                    {lang === 'ar' ? 'السابق' : 'Back'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => advanceTour(1)}
                  className="px-2.5 py-1 rounded-lg bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400"
                >
                  {activeTour.stepIndex + 1 >= currentTourObj.steps.length
                    ? lang === 'ar'
                      ? 'إنهاء'
                      : 'Finish'
                    : lang === 'ar'
                      ? 'الخطوة التالية'
                      : 'Next Step'}
                </button>
              </div>
            </div>
          )}

          {/* Context Strip */}
          <div
            dir={lang === 'ar' ? 'rtl' : 'ltr'}
            className="px-4 py-2 bg-[#090d16] border-b border-slate-800/80 flex items-center justify-between gap-2 text-[11px]"
          >
            <span className="text-slate-400 flex items-center gap-1.5 truncate">
              <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              {lang === 'ar' ? `مكانك الحالي: ${pageCtx.title}` : `Current page: ${pageCtx.title}`}
            </span>
            <button
              type="button"
              onClick={explainCurrentPage}
              className="text-cyan-300 hover:underline font-semibold whitespace-nowrap shrink-0"
            >
              {lang === 'ar' ? 'اشرحلي هنا؟' : 'Explain here'}
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((m) => (
              <div
                key={m.id}
                dir={m.lang === 'ar' ? 'rtl' : 'ltr'}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-cyan-500/25 to-violet-500/25 border border-cyan-500/40 text-white'
                      : 'bg-[#111827] border border-slate-800 text-slate-200'
                  }`}
                >
                  {m.text}
                </div>

                {m.links && m.links.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {m.links.map((l) => (
                      <Link
                        key={l.to}
                        to={l.to}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/25"
                      >
                        {l.label}
                        <ChevronRight className="w-3 h-3" />
                      </Link>
                    ))}
                  </div>
                )}

                {m.products && m.products.length > 0 && (
                  <div className="w-full grid grid-cols-1 gap-2 mt-2">
                    {m.products.map((p) => (
                      <Link
                        key={p.product_id}
                        to={`/store/${p.product_id}`}
                        className="flex items-center gap-3 p-2.5 rounded-xl bg-[#090d16] border border-slate-800 hover:border-cyan-500/50 transition-colors"
                      >
                        {p.image_url ? (
                          <img
                            src={p.image_url}
                            alt={p.title}
                            className="w-11 h-11 rounded-lg object-contain bg-slate-950 p-1 shrink-0"
                          />
                        ) : (
                          <Store className="w-8 h-8 text-slate-600 shrink-0" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-white truncate">{p.title}</p>
                          <p className="text-[11px] font-mono text-emerald-300">
                            {formatEGP(p.price_egp)} · {p.platform}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-cyan-400 shrink-0" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {busy && (
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                {lang === 'ar' ? 'بدورلك في المتجر…' : 'Searching catalog…'}
              </div>
            )}
          </div>

          {/* Quick Actions + Guided Tours */}
          <div
            dir={lang === 'ar' ? 'rtl' : 'ltr'}
            className="px-3 py-2 border-t border-slate-800/80 bg-[#0b1120] flex gap-1.5 overflow-x-auto"
          >
            {QUICK_QUESTIONS[lang].map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => {
                  if (q.action === 'where') explainCurrentPage();
                  else if (q.tour) startTour(q.tour);
                  else if (q.query) handleQuery(q.query);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#111827] border border-slate-700 hover:border-cyan-500/50 text-[11px] text-slate-200 whitespace-nowrap shrink-0"
              >
                {q.tour ? <Compass className="w-3 h-3 text-violet-300" /> : q.query ? <Sparkles className="w-3 h-3 text-cyan-300" /> : <ShieldCheck className="w-3 h-3 text-emerald-300" />}
                {q.label}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleQuery();
            }}
            className="p-3 border-t border-slate-800 bg-[#090d16] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              dir="auto"
              maxLength={400}
              placeholder={lang === 'ar' ? 'اسألني عن أي ميزة أو اطلب لعبة بميزانيتك…' : 'Ask how a feature works or request a game…'}
              className="flex-1 px-3.5 py-2 rounded-xl bg-[#111827] border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send message"
              className="p-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
