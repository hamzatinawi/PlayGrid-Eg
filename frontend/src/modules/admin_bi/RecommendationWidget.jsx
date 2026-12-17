import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, SearchX, Sparkles } from 'lucide-react';
import { apiErrorMessage, postRecommendations } from './adminBiApi';
import { formatEGP } from './ui';
import { useSettings } from '../../context/SettingsContext';

/**
 * Role 4 — customer-facing "Help me choose" recommendation widget (PG-404).
 *
 * Self-contained: calls the public POST /api/recommendations (works for guests and
 * logged-in customers; the user id is logged when a token is present).
 *
 * Usage (e.g. in Role 2's StorefrontPage.jsx):
 *   import RecommendationWidget from '../admin_bi/RecommendationWidget';
 *   <RecommendationWidget />
 *
 * Props:
 *   limit   — number of products to show (default 4)
 *   title   — heading text
 */

const QUICK_PROMPTS = [
  'لعبة كورة اتنين تحت ٢٠٠٠',
  'open world RPG under 2500',
  'family co-op for kids',
  'racing game 3k',
];

export default function RecommendationWidget({ limit = 4, title }) {
  const { language } = useSettings();
  const isAr = language === 'ar';
  const heading =
    title || (isAr ? 'محتار تشتري إيه؟ احكيلنا بتحب إيه' : 'Not sure what to buy? Tell us what you like');
  const [query, setQuery] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const ask = async (text) => {
    const q = (text ?? query).trim();
    if (!q) return;
    setQuery(q);
    setBusy(true);
    setError('');
    try {
      setResult(await postRecommendations({ query: q, limit }));
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not get recommendations right now.'));
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    ask();
  };

  return (
    <section
      aria-labelledby="rec-widget-title"
      className="p-5 rounded-2xl bg-gradient-to-r from-violet-950/40 via-[#111827] to-cyan-950/40 border border-violet-500/30 space-y-4 shadow-xl"
    >
      <header className="flex items-center gap-3">
        <div className="w-10 h-10 shrink-0 rounded-xl bg-violet-500/15 border border-violet-500/40 flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-violet-300" />
        </div>
        <div>
          <h2 id="rec-widget-title" className="text-base font-extrabold text-white">
            {heading}
          </h2>
          <p className="text-xs text-slate-400">
            {isAr
              ? 'اوصف اللعبة اللي عايزها وميزانيتك بالجنيه وجهازك (PS5 أو PS4) بالعربي أو الإنجليزي.'
              : 'Describe the game, your budget in EGP and your console, in English or Arabic.'}
          </p>
        </div>
      </header>

      <form onSubmit={onSubmit} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          maxLength={500}
          dir="auto"
          placeholder="عايز لعبة عربيات للبلايستيشن 5 تحت ٣٠٠٠ جنيه"
          aria-label="Describe the game you want"
          className="flex-1 px-4 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-violet-500/60"
        />
        <button
          type="submit"
          disabled={busy || !query.trim()}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {busy ? (isAr ? 'جاري البحث…' : 'Finding…') : isAr ? 'رشّحلي ألعاب' : 'Recommend'}
        </button>
      </form>

      <div className="flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => ask(p)}
            disabled={busy}
            dir="auto"
            className="px-2.5 py-1 rounded-lg bg-[#090d16] border border-slate-800 text-[11px] text-slate-300 hover:border-violet-500/50 hover:text-white"
          >
            {p}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="text-xs text-rose-300">
          {error}
        </p>
      )}

      {result && result.results.length === 0 && (
        <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/30 text-sm text-amber-100 flex items-start gap-2">
          <SearchX className="w-4 h-4 mt-0.5 shrink-0 text-amber-300" />
          <p>
            We don&apos;t have a match in stock right now. We&apos;ve noted your request so our team can bring it in.
          </p>
        </div>
      )}

      {result && result.results.length > 0 && (
        <div aria-live="polite" className="space-y-2">
          <p className="text-xs text-slate-400">
            {result.results.length} pick{result.results.length === 1 ? '' : 's'} for you
            {result.extracted_budget_egp ? ` · up to ${formatEGP(result.extracted_budget_egp)}` : ''}
            {result.detected_platform ? ` · ${result.detected_platform}` : ''}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {result.results.map((p) => (
              <Link
                key={p.product_id}
                to={`/store/${p.product_id}`}
                className="group rounded-xl bg-[#090d16] border border-slate-800 hover:border-cyan-500/50 overflow-hidden flex flex-col transition-all"
              >
                <div className="aspect-[4/3] bg-slate-950 flex items-center justify-center p-2 border-b border-slate-800/70">
                  {p.image_url ? (
                    <img
                      src={p.image_url}
                      alt={p.title}
                      loading="lazy"
                      className="max-h-full max-w-full object-contain rounded-md group-hover:scale-[1.04] transition-transform"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : (
                    <Sparkles className="w-6 h-6 text-slate-700" />
                  )}
                </div>
                <div className="p-3 flex-1 flex flex-col gap-1">
                  <p className="text-sm font-semibold text-white leading-snug line-clamp-2">{p.title}</p>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-cyan-300">{formatEGP(p.price_egp)}</span>
                    <span className="px-1.5 py-0.5 rounded border border-slate-700 text-[10px] font-mono text-slate-300">
                      {p.platform}
                    </span>
                  </div>
                  {p.reasons[0] && <p className="text-[11px] text-slate-500 mt-auto">{p.reasons[0]}</p>}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
