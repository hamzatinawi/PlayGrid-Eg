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
import { useSettings } from '../context/SettingsContext';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import { postRecommendations } from '../modules/admin_bi/adminBiApi';
import { formatEGP } from '../modules/admin_bi/ui';
import {
  ASSISTANT_UI_TEXT,
  GUIDED_TOURS,
  detectMessageLanguage,
  getPageContext,
  matchAssistantFaq,
} from './assistantBrain';

const QUICK_ACTIONS = {
  en: [
    { label: 'Explain this page', action: 'where' },
    { label: 'Tour: Buy a game', tour: 'buy_new' },
    { label: 'Tour: Buy used safely', tour: 'buy_used' },
    { label: 'Tour: Protect gear', tour: 'owner_tools' },
    { label: 'Football under 2000', query: 'football game for PS5 under 2000' },
  ],
  ar: [
    { label: 'اشرحلي أنا فين دلوقتي', action: 'where' },
    { label: 'جولة: شراء لعبة أو جهاز', tour: 'buy_new' },
    { label: 'جولة: شراء مستعمل بأمان', tour: 'buy_used' },
    { label: 'جولة: حماية أجهزتي', tour: 'owner_tools' },
    { label: 'عايز لعبة كورة تحت ٢٠٠٠', query: 'عايز لعبة كورة اتنين تحت ٢٠٠٠ جنيه' },
  ],
  tr: [
    { label: 'Bu sayfayı anlat', action: 'where' },
    { label: 'Tur: Oyun veya konsol al', tour: 'buy_new' },
    { label: 'Tur: İkinci eli güvenle al', tour: 'buy_used' },
    { label: 'Tur: Cihazını koru', tour: 'owner_tools' },
    { label: '2000 EGP altı futbol oyunu', query: 'football game for PS5 under 2000' },
  ],
  fr: [
    { label: 'Expliquer cette page', action: 'where' },
    { label: 'Parcours : Acheter', tour: 'buy_new' },
    { label: 'Parcours : Occasion sûre', tour: 'buy_used' },
    { label: 'Parcours : Protéger', tour: 'owner_tools' },
    { label: 'Jeu de foot < 2000', query: 'football game for PS5 under 2000' },
  ],
  de: [
    { label: 'Diese Seite erklären', action: 'where' },
    { label: 'Tour: Spiel kaufen', tour: 'buy_new' },
    { label: 'Tour: Sicher gebraucht', tour: 'buy_used' },
    { label: 'Tour: Gerät schützen', tour: 'owner_tools' },
    { label: 'Fußballspiel unter 2000', query: 'football game for PS5 under 2000' },
  ],
  es: [
    { label: 'Explicar esta página', action: 'where' },
    { label: 'Tour: Comprar juego', tour: 'buy_new' },
    { label: 'Tour: Usado seguro', tour: 'buy_used' },
    { label: 'Tour: Proteger equipo', tour: 'owner_tools' },
    { label: 'Juego de fútbol < 2000', query: 'football game for PS5 under 2000' },
  ],
};

export default function StoreAssistant() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { language: siteLang, assistantAutoLang, compactAssistant, setLanguage: setSiteLanguage } = useSettings();

  const [open, setOpen] = useState(false);
  const [localLang, setLocalLang] = useState(siteLang);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [activeTour, setActiveTour] = useState(null);
  const [messages, setMessages] = useState(() => {
    const initialUi = ASSISTANT_UI_TEXT[siteLang] || ASSISTANT_UI_TEXT.en;
    return [{ id: 'welcome', role: 'assistant', lang: siteLang, text: initialUi.welcome }];
  });

  // Automatically sync assistant language with the site language when enabled.
  useEffect(() => {
    if (assistantAutoLang) {
      setLocalLang(siteLang);
    }
  }, [siteLang, assistantAutoLang]);

  const lang = assistantAutoLang ? siteLang : localLang;
  const ui = ASSISTANT_UI_TEXT[lang] || ASSISTANT_UI_TEXT.en;
  const isRtl = lang === 'ar';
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

  const handleAssistantLangSelect = (nextCode) => {
    setLocalLang(nextCode);
    if (assistantAutoLang) {
      setSiteLanguage(nextCode);
    }
    const nextUi = ASSISTANT_UI_TEXT[nextCode] || ASSISTANT_UI_TEXT.en;
    pushMessage({ role: 'assistant', lang: nextCode, text: nextUi.welcome });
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
      text: `${tour.title[lang] || tour.title.en} — ${step.title[lang] || step.title.en}\n${step.text[lang] || step.text.en}`,
    });
  };

  const advanceTour = (delta) => {
    if (!activeTour) return;
    const tour = GUIDED_TOURS[activeTour.id];
    const nextIndex = activeTour.stepIndex + delta;
    if (nextIndex < 0 || nextIndex >= tour.steps.length) {
      setActiveTour(null);
      pushMessage({ role: 'assistant', lang, text: ui.tourDone });
      return;
    }
    const step = tour.steps[nextIndex];
    setActiveTour({ id: activeTour.id, stepIndex: nextIndex });
    navigate(step.to);
    pushMessage({
      role: 'assistant',
      lang,
      text: `${step.title[lang] || step.title.en}\n${step.text[lang] || step.text.en}`,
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
    const msgLang = detectMessageLanguage(text, lang);
    const msgUi = ASSISTANT_UI_TEXT[msgLang] || ui;
    pushMessage({ role: 'user', lang: msgLang, text });

    const faq = matchAssistantFaq(text, msgLang);
    if (faq) {
      pushMessage({ role: 'assistant', ...faq });
      return;
    }

    setBusy(true);
    try {
      const data = await postRecommendations({ query: text, limit: 4 });
      if (data.results && data.results.length > 0) {
        const budgetStr = data.extracted_budget_egp ? formatEGP(data.extracted_budget_egp) : '';
        pushMessage({
          role: 'assistant',
          lang: msgLang,
          text: msgUi.foundPrefix(data.results.length, budgetStr),
          products: data.results,
        });
      } else {
        pushMessage({
          role: 'assistant',
          lang: msgLang,
          text: msgUi.noMatch,
          links: [{ label: msgUi.browseStore, to: '/store' }],
        });
      }
    } catch {
      pushMessage({
        role: 'assistant',
        lang: msgLang,
        text: msgUi.searchErr,
        links: [{ label: msgUi.browseStore, to: '/store' }],
      });
    } finally {
      setBusy(false);
    }
  };

  const resetChat = () => {
    setActiveTour(null);
    setMessages([{ id: 'reset', role: 'assistant', lang, text: ui.reset }]);
  };

  const currentTourObj = activeTour ? GUIDED_TOURS[activeTour.id] : null;
  const quickList = QUICK_ACTIONS[lang] || QUICK_ACTIONS.en;

  return (
    <div className="fixed bottom-5 right-5 z-50 print:hidden">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open PlayGrid Store Assistant"
          className={`group flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white shadow-[0_12px_35px_rgba(6,182,212,0.35)] border border-white/15 transition-all ${
            compactAssistant ? 'p-3' : 'pl-3.5 pr-4 py-3'
          }`}
        >
          <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
            <Bot className="w-5 h-5" />
          </span>
          {!compactAssistant && (
            <span className={isRtl ? 'text-right' : 'text-left'} dir={isRtl ? 'rtl' : 'ltr'}>
              <span className="block text-xs font-extrabold leading-none">{ui.buttonTitle}</span>
              <span className="block text-[10px] text-cyan-100 mt-1 leading-none">{ui.buttonSub}</span>
            </span>
          )}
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
                <h2 className="text-sm font-extrabold text-white truncate">{ui.headerTitle}</h2>
                <p className="text-[11px] text-emerald-300 flex items-center gap-1 truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                  {pageCtx.title}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <select
                value={lang}
                onChange={(e) => handleAssistantLangSelect(e.target.value)}
                aria-label="Assistant language"
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-mono text-cyan-300 border border-slate-700 focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.short}
                  </option>
                ))}
              </select>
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
              dir={isRtl ? 'rtl' : 'ltr'}
              className="px-4 py-2.5 bg-violet-950/50 border-b border-violet-500/30 flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <p className="font-bold text-violet-200 truncate flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 shrink-0 text-cyan-300" />
                  {currentTourObj.title[lang] || currentTourObj.title.en} ({activeTour.stepIndex + 1}/{currentTourObj.steps.length})
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {activeTour.stepIndex > 0 && (
                  <button
                    type="button"
                    onClick={() => advanceTour(-1)}
                    className="px-2 py-1 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700"
                  >
                    {ui.back}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => advanceTour(1)}
                  className="px-2.5 py-1 rounded-lg bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400"
                >
                  {activeTour.stepIndex + 1 >= currentTourObj.steps.length ? ui.finish : ui.next}
                </button>
              </div>
            </div>
          )}

          {/* Context Strip */}
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            className="px-4 py-2 bg-[#090d16] border-b border-slate-800/80 flex items-center justify-between gap-2 text-[11px]"
          >
            <span className="text-slate-400 flex items-center gap-1.5 truncate">
              <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              {ui.currentPage}: {pageCtx.title}
            </span>
            <button
              type="button"
              onClick={explainCurrentPage}
              className="text-cyan-300 hover:underline font-semibold whitespace-nowrap shrink-0"
            >
              {ui.explainHere}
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
                {ui.searching}
              </div>
            )}
          </div>

          {/* Quick Actions + Guided Tours */}
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            className="px-3 py-2 border-t border-slate-800/80 bg-[#0b1120] flex gap-1.5 overflow-x-auto"
          >
            {quickList.map((q) => (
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
                {q.tour ? (
                  <Compass className="w-3 h-3 text-violet-300" />
                ) : q.query ? (
                  <Sparkles className="w-3 h-3 text-cyan-300" />
                ) : (
                  <ShieldCheck className="w-3 h-3 text-emerald-300" />
                )}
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
              placeholder={ui.placeholder}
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
