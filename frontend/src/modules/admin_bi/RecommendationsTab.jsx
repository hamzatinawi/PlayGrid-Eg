import React, { useCallback, useEffect, useState } from 'react';
import { Banknote, History, RefreshCw, SearchX, Sparkles, Wand2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { apiErrorMessage, getRecommendationLogs, postRecommendations } from './adminBiApi';
import RecommendationWidget from './RecommendationWidget';
import {
  BUTTON_CLASS,
  EmptyState,
  ErrorState,
  INPUT_CLASS,
  KpiCard,
  LoadingState,
  Panel,
  formatDate,
  formatEGP,
} from './ui';

const EXAMPLES = [
  'عايز لعبة كورة اتنين تحت ٢٠٠٠ جنيه',
  'open world rpg around 2500',
  'family co-op game for kids',
  'لعبة قتال للبلايستيشن 5',
  'racing game 3k',
];

function Chip({ children, tone = 'slate' }) {
  const tones = {
    slate: 'bg-slate-700/40 text-slate-200 border-slate-600/60',
    cyan: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
    violet: 'bg-violet-500/15 text-violet-300 border-violet-500/40',
  };
  return <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border ${tones[tone]}`}>{children}</span>;
}

function Playground({ onLogged }) {
  const { showToast } = useToast();
  const [query, setQuery] = useState('');
  const [budget, setBudget] = useState('');
  const [platform, setPlatform] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const run = async (e, override) => {
    e?.preventDefault();
    const text = (override ?? query).trim();
    if (!text) return;
    if (override) setQuery(override);
    setBusy(true);
    try {
      const body = { query: text, limit: 6 };
      if (budget !== '' && !override) body.budget_egp = Number(budget);
      if (platform && !override) body.platform = platform;
      setResult(await postRecommendations(body));
      onLogged();
    } catch (err) {
      showToast(apiErrorMessage(err, 'Recommendation request failed.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel
      title="Recommendation playground"
      subtitle="Same engine customers hit via POST /api/recommendations — understands EGP budgets and genres in English & Egyptian Arabic"
      icon={Wand2}
    >
      <form onSubmit={run} className="space-y-3">
        <textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          rows={2}
          maxLength={500}
          dir="auto"
          placeholder="e.g. PS5 football game under 2000 EGP  /  عايز لعبة عربيات تحت ٣٠٠٠"
          aria-label="Recommendation query"
          className={`${INPUT_CLASS} w-full text-sm resize-y`}
        />
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="number"
            min={0}
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            placeholder="Budget EGP (optional)"
            aria-label="Budget in EGP"
            className={`${INPUT_CLASS} w-44`}
          />
          <select value={platform} onChange={(e) => setPlatform(e.target.value)} aria-label="Platform" className={INPUT_CLASS}>
            <option value="">Any platform</option>
            <option value="PS5">PS5</option>
            <option value="PS4">PS4</option>
          </select>
          <button type="submit" disabled={busy || !query.trim()} className={BUTTON_CLASS}>
            <Sparkles className={`w-3.5 h-3.5 ${busy ? 'animate-pulse' : ''}`} />
            {busy ? 'Thinking…' : 'Recommend'}
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className="text-[11px] text-slate-500 mr-1">Try:</span>
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => run(null, ex)}
              disabled={busy}
              dir="auto"
              className="px-2 py-1 rounded-lg bg-[#090d16] border border-slate-800 text-[11px] text-slate-300 hover:border-cyan-500/50 hover:text-white"
            >
              {ex}
            </button>
          ))}
        </div>
      </form>

      {result && (
        <div className="mt-5 space-y-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-slate-500">Understood:</span>
            <Chip tone="cyan">Budget: {result.extracted_budget_egp ? formatEGP(result.extracted_budget_egp) : 'none'}</Chip>
            <Chip tone="cyan">Platform: {result.detected_platform || 'any'}</Chip>
            {result.detected_genres.length > 0 ? (
              result.detected_genres.map((g) => (
                <Chip key={g} tone="violet">
                  {g}
                </Chip>
              ))
            ) : (
              <Chip>no genre detected</Chip>
            )}
            {result.detected_categories.map((c) => (
              <Chip key={c}>{c}</Chip>
            ))}
          </div>

          {result.results.length === 0 ? (
            <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
              <SearchX className="w-4 h-4 shrink-0" />
              No in-stock match. This query was logged to the Search-Gap Radar so the team can source it.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {result.results.map((p, i) => (
                <article key={p.product_id} className="p-4 rounded-xl bg-[#090d16] border border-slate-800 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-white leading-snug">
                      <span className="text-slate-500 font-mono mr-1">{i + 1}.</span>
                      {p.title}
                    </p>
                    <span className="text-[10px] font-mono text-slate-400 border border-slate-700 rounded px-1.5 py-0.5">
                      {p.platform}
                    </span>
                  </div>
                  <p className="text-xs flex justify-between">
                    <span className="font-mono text-cyan-300">{formatEGP(p.price_egp)}</span>
                    <span className="text-slate-500">{p.stock_qty} in stock · score {p.score}</span>
                  </p>
                  {p.reasons.length > 0 && (
                    <ul className="text-[11px] text-slate-400 space-y-0.5">
                      {p.reasons.map((r) => (
                        <li key={r}>• {r}</li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}

export default function RecommendationsTab() {
  const [logs, setLogs] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setLogs(await getRecommendationLogs(30));
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to load recommendation logs.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-6">
      <Playground onLogged={loadLogs} />

      {logs && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <KpiCard icon={History} label="Recommendation requests" value={logs.total} tone="violet" />
          <KpiCard
            icon={SearchX}
            label="Zero-result requests"
            value={logs.zero_result_count}
            hint={logs.total ? `${((logs.zero_result_count / logs.total) * 100).toFixed(0)}% of requests` : ''}
            tone="amber"
          />
          <KpiCard icon={Banknote} label="Avg stated budget" value={logs.avg_budget_egp ? formatEGP(logs.avg_budget_egp) : '—'} />
        </div>
      )}

      <Panel
        title="Recent recommendation logs"
        subtitle="From recommendation_logs — what customers ask for and what we returned"
        icon={History}
        actions={
          <button type="button" onClick={loadLogs} disabled={loading} className={BUTTON_CLASS} aria-label="Refresh">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        }
      >
        {error && <ErrorState message={error} onRetry={loadLogs} />}
        {!error && !logs && <LoadingState />}
        {!error && logs && logs.items.length === 0 && <EmptyState>No recommendation requests yet.</EmptyState>}
        {!error && logs && logs.items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-left text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-4 font-semibold">When</th>
                  <th className="py-2 pr-4 font-semibold">Query</th>
                  <th className="py-2 pr-4 font-semibold text-right">Budget</th>
                  <th className="py-2 pr-4 font-semibold text-right">Results</th>
                  <th className="py-2 font-semibold">User</th>
                </tr>
              </thead>
              <tbody>
                {logs.items.map((l) => (
                  <tr key={l.id} className="border-b border-slate-800/60 last:border-0">
                    <td className="py-2 pr-4 text-slate-500 whitespace-nowrap">{formatDate(l.created_at)}</td>
                    <td className="py-2 pr-4 text-slate-100" dir="auto">
                      {l.query_text}
                    </td>
                    <td className="py-2 pr-4 text-right font-mono text-slate-300 whitespace-nowrap">
                      {l.extracted_budget_egp ? formatEGP(l.extracted_budget_egp) : '—'}
                    </td>
                    <td
                      className={`py-2 pr-4 text-right font-mono ${
                        l.recommended_product_ids.length ? 'text-cyan-300' : 'text-amber-300'
                      }`}
                    >
                      {l.recommended_product_ids.length || (
                        <span title="No product matched — this query was logged to the Search-Gap Radar">No match → Radar</span>
                      )}
                    </td>
                    <td className="py-2 font-mono text-slate-500">{l.user_id ? `#${l.user_id}` : 'guest'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="space-y-2">
        <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
          Customer widget preview · RecommendationWidget.jsx (ready for the storefront)
        </p>
        <RecommendationWidget />
      </div>
    </div>
  );
}
