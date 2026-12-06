import React, { useCallback, useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Flame, Radar, RefreshCw, Search } from 'lucide-react';
import { apiErrorMessage, getSearchGaps } from './adminBiApi';
import { BUTTON_CLASS, CHART, ChartTooltip, EmptyState, ErrorState, INPUT_CLASS, KpiCard, LoadingState, Panel, formatDate } from './ui';

const LIMITS = [10, 20, 50];
const truncateLabel = (s) => (s.length > 18 ? `${s.slice(0, 17)}…` : s);

export default function RadarTab() {
  const [limit, setLimit] = useState(20);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await getSearchGaps(limit));
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to load search-gap radar.'));
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <LoadingState label="Scanning missing-game demand…" />;

  const items = data.items;
  const top = items[0];
  const chartData = items.slice(0, 10).map((g) => ({ name: g.query_text, searches: g.search_count }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <KpiCard icon={Search} label="Unique missing queries" value={data.total_queries} tone="violet" />
        <KpiCard icon={Radar} label="Zero-result searches" value={data.total_searches} hint="customers who found nothing" tone="amber" />
        <KpiCard icon={Flame} label="Most wanted" value={top ? top.query_text : '—'} hint={top ? `${top.search_count} searches` : ''} tone="rose" />
      </div>

      {items.length === 0 ? (
        <Panel title="Missing-games search-gap radar" icon={Radar}>
          <EmptyState>No zero-result searches yet — the catalog is covering demand.</EmptyState>
        </Panel>
      ) : (
        <div className="grid lg:grid-cols-5 gap-6">
          <Panel
            className="lg:col-span-3"
            title="Top 10 games customers want"
            subtitle="Searches that returned zero products — restock / sourcing candidates"
            icon={Flame}
          >
            <ResponsiveContainer width="100%" height={Math.max(220, chartData.length * 34)}>
              <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 8 }} barCategoryGap={6}>
                <CartesianGrid horizontal={false} stroke={CHART.grid} />
                <XAxis type="number" allowDecimals={false} stroke={CHART.axis} fontSize={11} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={130}
                  stroke={CHART.axis}
                  fontSize={11}
                  tickLine={false}
                  tickFormatter={truncateLabel}
                />
                <Tooltip cursor={{ fill: 'rgba(148,163,184,0.08)' }} content={<ChartTooltip />} />
                <Bar dataKey="searches" name="Searches" fill={CHART.primary} radius={[0, 4, 4, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </Panel>

          <Panel
            className="lg:col-span-2"
            title="All gaps"
            subtitle="Ranked by demand"
            icon={Search}
            actions={
              <>
                <select
                  value={limit}
                  onChange={(e) => setLimit(Number(e.target.value))}
                  aria-label="Number of gaps"
                  className={INPUT_CLASS}
                >
                  {LIMITS.map((n) => (
                    <option key={n} value={n}>
                      Top {n}
                    </option>
                  ))}
                </select>
                <button type="button" onClick={load} disabled={loading} className={BUTTON_CLASS} aria-label="Refresh">
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </>
            }
          >
            <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="text-left text-slate-400 border-b border-slate-800 sticky top-0 bg-[#111827]">
                  <tr>
                    <th className="py-2 pr-3 font-semibold">#</th>
                    <th className="py-2 pr-3 font-semibold">Query</th>
                    <th className="py-2 pr-3 font-semibold text-right">Searches</th>
                    <th className="py-2 pr-3 font-semibold text-right">Share</th>
                    <th className="py-2 font-semibold">Last</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((g, i) => (
                    <tr key={g.id} className="border-b border-slate-800/60 last:border-0">
                      <td className="py-2 pr-3 font-mono text-slate-500">{i + 1}</td>
                      <td className="py-2 pr-3 text-slate-100" dir="auto">
                        {g.query_text}
                      </td>
                      <td className="py-2 pr-3 text-right font-mono text-cyan-300">{g.search_count}</td>
                      <td className="py-2 pr-3 text-right font-mono text-slate-400">
                        {data.total_searches ? `${((g.search_count / data.total_searches) * 100).toFixed(1)}%` : '—'}
                      </td>
                      <td className="py-2 text-slate-500 whitespace-nowrap">{formatDate(g.last_searched_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}
