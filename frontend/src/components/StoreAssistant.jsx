import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Check,
  ChevronRight,
  Compass,
  Cpu,
  Loader2,
  MapPin,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Store,
  Users,
  X,
} from 'lucide-react';
import api from '../api/client';
import { useCart } from '../context/CartContext';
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
    { label: 'Football under 2000', query: 'football game for PS5 under 2000' },
    { label: 'Co-op for 2 players', query: 'co-op multiplayer game under 2500' },
    { label: 'Tour: Buy used safely', tour: 'buy_used' },
  ],
  ar: [
    { label: 'اشرحلي أنا فين دلوقتي', action: 'where' },
    { label: 'عايز لعبة كورة تحت ٢٠٠٠', query: 'عايز لعبة كورة اتنين تحت ٢٠٠٠ جنيه' },
    { label: 'جولة: شراء مستعمل بأمان', tour: 'buy_used' },
  ],
};

const BUDGET_PRESETS = [4000, 8500, 18000, 36000];

const PLAY_STYLES = [
  { id: 'competitive_sports', label: 'Sports & Racing (FC 25 / GT7)' },
  { id: 'story_rpg', label: 'Story & Open-World RPG' },
  { id: 'couch_coop', label: 'Couch Co-Op & Family' },
  { id: 'shooter_fighting', label: 'Shooter & Fighting' },
];

const OWNED_GEAR_OPTIONS = [
  { id: 'ps5', label: 'Own PS5 Console' },
  { id: 'extra_controller', label: 'Own 2nd Controller' },
  { id: 'headset', label: 'Own 3D Headset' },
];

export default function StoreAssistant() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { addBundleToCart } = useCart();
  const { language: siteLang, t, assistantAutoLang, compactAssistant, setLanguage: setSiteLanguage } = useSettings();
  const c = t.copilot;

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState('builder'); // 'builder' | 'chat'
  const [localLang, setLocalLang] = useState(siteLang);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [activeTour, setActiveTour] = useState(null);
  const [messages, setMessages] = useState(() => {
    const initialUi = ASSISTANT_UI_TEXT[siteLang] || ASSISTANT_UI_TEXT.en;
    return [{ id: 'welcome', role: 'assistant', lang: siteLang, text: initialUi.welcome }];
  });

  // Rig & Squad Setup Builder state
  const [budgetEgp, setBudgetEgp] = useState(8500);
  const [playStyle, setPlayStyle] = useState('competitive_sports');
  const [ownedGear, setOwnedGear] = useState(['ps5']);
  const [players, setPlayers] = useState(2);
  const [platform, setPlatform] = useState('PS5');
  const [rigResult, setRigResult] = useState(null);
  const [buildingRig, setBuildingRig] = useState(false);
  const [addingBundle, setAddingBundle] = useState(false);

  useEffect(() => {
    const onOpenEvent = (e) => {
      setOpen(true);
      if (e?.detail?.tab) setMode(e.detail.tab);
    };
    window.addEventListener('playgrid:open-copilot', onOpenEvent);
    return () => window.removeEventListener('playgrid:open-copilot', onOpenEvent);
  }, []);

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
    if (open && mode === 'chat' && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, mode, activeTour]);

  // Auto-build an initial Rig recommendation the first time Copilot opens
  useEffect(() => {
    if (open && mode === 'builder' && !rigResult && !buildingRig) {
      handleBuildRig();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode]);

  const toggleOwnedGear = (gearId) => {
    setOwnedGear((prev) =>
      prev.includes(gearId) ? prev.filter((g) => g !== gearId) : [...prev, gearId]
    );
  };

  const handleBuildRig = async (e) => {
    if (e) e.preventDefault();
    setBuildingRig(true);
    try {
      const { data } = await api.post('/copilot/build-setup', {
        budget_egp: Number(budgetEgp),
        play_style: playStyle,
        owned_gear: ownedGear,
        players: Number(players),
        platform,
      });
      setRigResult(data);
    } catch {
      setRigResult(null);
    } finally {
      setBuildingRig(false);
    }
  };

  const handleOneTapAddBundle = async (payloadItems) => {
    if (!payloadItems?.length) return;
    setAddingBundle(true);
    try {
      const ok = await addBundleToCart(payloadItems, { autoDemoSignIn: true });
      if (ok) {
        setOpen(false);
        navigate('/checkout');
      }
    } finally {
      setAddingBundle(false);
    }
  };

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
    <>
      {/* Copilot opens cleanly from the Navbar "AI Copilot" button on desktop & mobile (zero floating clutter) */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end print:hidden">
          <button
            type="button"
            aria-label="Close Copilot backdrop"
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
          />

          <section
            aria-label="PlayGrid AI Shopping Copilot"
            className="relative z-10 w-full md:w-[430px] h-[86vh] md:h-full rounded-t-3xl md:rounded-none bg-[#0d1424] border-t md:border-t-0 md:border-l border-cyan-500/40 shadow-[0_24px_70px_rgba(0,0,0,0.8)] flex flex-col overflow-hidden"
          >
            {/* Mobile Drag Handle */}
            <div className="md:hidden pt-2 pb-0.5 flex justify-center bg-[#111827]">
              <span className="w-10 h-1 rounded-full bg-slate-700" />
            </div>

            {/* Header */}
            <header className="px-4 py-3 bg-gradient-to-r from-[#111827] via-[#131c31] to-[#111827] border-b border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-extrabold text-white truncate">{c.title}</h2>
                  <p className="text-[11px] text-emerald-300 flex items-center gap-1 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                    {c.context}: {pageCtx.title}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <select
                  value={lang}
                  onChange={(e) => handleAssistantLangSelect(e.target.value)}
                  aria-label="Assistant language"
                  className="px-2 py-1 rounded-lg bg-slate-800 text-[11px] font-mono text-cyan-300 border border-slate-700"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.short}
                    </option>
                  ))}
                </select>
                {mode === 'chat' && (
                  <button
                    type="button"
                    onClick={resetChat}
                    className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                    title="Reset chat"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="min-w-[38px] min-h-[38px] rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center"
                  aria-label="Close Copilot"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </header>

            {/* Mode Switcher: Rig & Bundle Builder vs AI Chat */}
            <div className="p-2 bg-[#090d16] border-b border-slate-800 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setMode('builder')}
                className={`min-h-[38px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  mode === 'builder'
                    ? 'bg-gradient-to-r from-cyan-500/20 to-violet-500/20 text-cyan-200 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" />
                {c.tabBuilder}
              </button>
              <button
                type="button"
                onClick={() => setMode('chat')}
                className={`min-h-[38px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  mode === 'chat'
                    ? 'bg-gradient-to-r from-cyan-500/20 to-violet-500/20 text-cyan-200 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                {c.tabChat}
              </button>
            </div>

            {mode === 'builder' ? (
              /* ================= RIG & SQUAD SETUP BUILDER TAB ================= */
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <form onSubmit={handleBuildRig} className="p-3.5 rounded-2xl bg-[#111827] border border-slate-800 space-y-3.5">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-bold text-slate-200">{c.budgetLabel}</span>
                      <span className="font-mono font-extrabold text-cyan-300">
                        {Number(budgetEgp).toLocaleString()} EGP
                      </span>
                    </div>
                    <input
                      type="range"
                      min="1500"
                      max="42000"
                      step="500"
                      value={budgetEgp}
                      onChange={(e) => setBudgetEgp(Number(e.target.value))}
                      className="w-full accent-cyan-400"
                    />
                    <div className="flex gap-1.5 mt-1.5">
                      {BUDGET_PRESETS.map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setBudgetEgp(b)}
                          className={`flex-1 py-1 rounded-lg text-[10px] font-mono font-bold border ${
                            budgetEgp === b
                              ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-200'
                              : 'bg-[#090d16] border-slate-800 text-slate-400'
                          }`}
                        >
                          {(b / 1000).toFixed(b % 1000 ? 1 : 0)}k EGP
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">{c.playStyle}</label>
                      <select
                        value={playStyle}
                        onChange={(e) => setPlayStyle(e.target.value)}
                        className="w-full min-h-[38px] px-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-xs text-white"
                      >
                        {PLAY_STYLES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">{c.players}</label>
                      <select
                        value={players}
                        onChange={(e) => setPlayers(Number(e.target.value))}
                        className="w-full min-h-[38px] px-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-xs text-white"
                      >
                        <option value={1}>1 Player (Solo)</option>
                        <option value={2}>2 Players (8% Squad)</option>
                        <option value={3}>3 Players (12% Squad)</option>
                        <option value={4}>4 Players (15% Squad)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-semibold text-slate-300">{c.ownedGear}</span>
                      <div className="inline-flex rounded-lg bg-[#090d16] border border-slate-800 p-0.5 text-[10px] font-mono">
                        {['PS5', 'PS4'].map((pl) => (
                          <button
                            key={pl}
                            type="button"
                            onClick={() => setPlatform(pl)}
                            className={`px-2 py-0.5 rounded ${
                              platform === pl ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400'
                            }`}
                          >
                            {pl}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {OWNED_GEAR_OPTIONS.map((g) => {
                        const active = ownedGear.includes(g.id);
                        return (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => toggleOwnedGear(g.id)}
                            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border inline-flex items-center gap-1 transition-all ${
                              active
                                ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-200'
                                : 'bg-[#090d16] border-slate-800 text-slate-400'
                            }`}
                          >
                            {active && <Check className="w-3 h-3 text-emerald-400" />}
                            {g.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={buildingRig}
                    className="w-full min-h-[42px] rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-md"
                  >
                    {buildingRig ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        {c.generating}
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        {c.generateBtn}
                      </>
                    )}
                  </button>
                </form>

                {/* Recommended Rig / Bundle Output */}
                {rigResult && (
                  <div className="p-4 rounded-2xl bg-[#111827] border border-cyan-500/35 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-mono uppercase text-cyan-300 font-bold">
                          Recommended {rigResult.platform} Loadout
                        </p>
                        <p className="text-xs text-slate-300 mt-0.5">{rigResult.summary}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-[10px] font-mono text-emerald-300 shrink-0">
                        {rigResult.items.length} Items
                      </span>
                    </div>

                    <div className="space-y-2">
                      {rigResult.items.map((item) => (
                        <Link
                          key={item.product_id}
                          to={`/store/${item.product_id}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#090d16] border border-slate-800 hover:border-cyan-500/50 transition-colors"
                        >
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt=""
                              className="w-11 h-11 rounded-lg object-contain bg-slate-950 p-1 shrink-0"
                            />
                          ) : (
                            <Store className="w-7 h-7 text-slate-600 shrink-0" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] font-mono text-violet-300">{item.role_in_rig}</p>
                            <p className="text-xs font-bold text-white truncate">{item.title}</p>
                            <p className="text-[11px] font-mono text-emerald-300">
                              {Number(item.price_egp).toLocaleString()} EGP
                            </p>
                          </div>
                          <ArrowRight className="w-4 h-4 text-cyan-400 shrink-0" />
                        </Link>
                      ))}
                    </div>

                    {rigResult.squad_bundle?.eligible && (
                      <div className="p-3 rounded-xl bg-violet-950/35 border border-violet-500/35 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 text-violet-200 font-semibold">
                          <Users className="w-4 h-4 text-violet-400" />
                          {rigResult.squad_bundle.squad_size}P Squad Split (-{rigResult.squad_bundle.discount_pct}%):
                        </span>
                        <span className="font-mono font-extrabold text-emerald-300">
                          {Number(rigResult.squad_bundle.per_player_egp).toLocaleString()} EGP / player
                        </span>
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                      <span className="text-slate-400">{c.bundleTotal}</span>
                      <span className="text-base font-mono font-extrabold text-white">
                        {Number(rigResult.subtotal_egp).toLocaleString()} EGP
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={addingBundle}
                      onClick={() => handleOneTapAddBundle(rigResult.cart_payload)}
                      className="w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg transition-all disabled:opacity-60"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      {addingBundle ? c.addingBundle : c.oneTapAdd}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* ================= AI CHAT & GUIDED TOURS TAB ================= */
              <>
                {currentTourObj && (
                  <div
                    dir={isRtl ? 'rtl' : 'ltr'}
                    className="px-4 py-2 bg-violet-950/50 border-b border-violet-500/30 flex items-center justify-between gap-2 text-xs"
                  >
                    <p className="font-bold text-violet-200 truncate flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5 shrink-0 text-cyan-300" />
                      {currentTourObj.title[lang] || currentTourObj.title.en} ({activeTour.stepIndex + 1}/
                      {currentTourObj.steps.length})
                    </p>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {activeTour.stepIndex > 0 && (
                        <button
                          type="button"
                          onClick={() => advanceTour(-1)}
                          className="px-2 py-1 rounded-lg bg-slate-800 text-slate-200"
                        >
                          {ui.back}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => advanceTour(1)}
                        className="px-2.5 py-1 rounded-lg bg-cyan-500 text-slate-950 font-bold"
                      >
                        {activeTour.stepIndex + 1 >= currentTourObj.steps.length ? ui.finish : ui.next}
                      </button>
                    </div>
                  </div>
                )}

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
                              onClick={() => setOpen(false)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-[11px] font-semibold text-cyan-300"
                            >
                              {l.label}
                              <ChevronRight className="w-3 h-3" />
                            </Link>
                          ))}
                        </div>
                      )}

                      {m.products && m.products.length > 0 && (
                        <div className="w-full space-y-2 mt-2">
                          {m.products.map((p) => (
                            <Link
                              key={p.product_id}
                              to={`/store/${p.product_id}`}
                              onClick={() => setOpen(false)}
                              className="flex items-center gap-3 p-2.5 rounded-xl bg-[#090d16] border border-slate-800 hover:border-cyan-500/50 transition-colors"
                            >
                              {p.image_url ? (
                                <img
                                  src={p.image_url}
                                  alt={p.title}
                                  className="w-10 h-10 rounded-lg object-contain bg-slate-950 p-1 shrink-0"
                                />
                              ) : (
                                <Store className="w-7 h-7 text-slate-600 shrink-0" />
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
                          <button
                            type="button"
                            onClick={() =>
                              handleOneTapAddBundle(
                                m.products.map((p) => ({ product_id: p.product_id, quantity: 1 }))
                              )
                            }
                            className="w-full min-h-[38px] rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            {c.addRecBundle}
                          </button>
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

                <div
                  dir={isRtl ? 'rtl' : 'ltr'}
                  className="px-3 py-2 border-t border-slate-800/80 bg-[#0b1120] flex gap-1.5 overflow-x-auto no-scrollbar"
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
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#111827] border border-slate-700 text-[11px] text-slate-200 whitespace-nowrap shrink-0"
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

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleQuery();
                  }}
                  className="p-3 border-t border-slate-800 bg-[#090d16] flex items-center gap-2 pb-safe"
                >
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    dir="auto"
                    maxLength={400}
                    placeholder={ui.placeholder}
                    className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-[#111827] border border-slate-700 text-[15px] sm:text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    type="submit"
                    disabled={busy || !input.trim()}
                    aria-label="Send message"
                    className="min-w-[42px] min-h-[42px] rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white flex items-center justify-center disabled:opacity-40"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
