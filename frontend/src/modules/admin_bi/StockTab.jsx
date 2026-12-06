import React, { useCallback, useEffect, useState } from 'react';
import { AlertOctagon, AlertTriangle, PackageX, RefreshCw, Warehouse } from 'lucide-react';
import { apiErrorMessage, getLowStock } from './adminBiApi';
import { BUTTON_CLASS, EmptyState, ErrorState, INPUT_CLASS, KpiCard, LoadingState, Panel, Pill, formatEGP } from './ui';

const SEVERITY_ICON = { OUT_OF_STOCK: PackageX, CRITICAL: AlertOctagon, LOW: AlertTriangle };
const METER_COLOR = { OUT_OF_STOCK: 'bg-rose-500', CRITICAL: 'bg-amber-500', LOW: 'bg-yellow-400' };

export default function StockTab() {
  const [threshold, setThreshold] = useState(5);
  const [draft, setDraft] = useState('5');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await getLowStock(threshold));
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to load low-stock alerts.'));
    } finally {
      setLoading(false);
    }
  }, [threshold]);

  useEffect(() => {
    load();
  }, [load]);

  const applyThreshold = (e) => {
    e.preventDefault();
    const n = Math.max(0, Math.min(1000, parseInt(draft, 10) || 0));
    setDraft(String(n));
    setThreshold(n);
  };

  const counts = { OUT_OF_STOCK: 0, CRITICAL: 0, LOW: 0 };
  (data?.items || []).forEach((i) => {
    counts[i.severity] += 1;
  });
  const meterMax = Math.max(threshold, 1);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <KpiCard icon={PackageX} label="Out of stock" value={counts.OUT_OF_STOCK} hint="0 units — not sellable" tone="rose" />
        <KpiCard icon={AlertOctagon} label="Critical" value={counts.CRITICAL} hint="1–2 units left" tone="amber" />
        <KpiCard icon={AlertTriangle} label="Low" value={counts.LOW} hint={`3–${threshold} units left`} tone="violet" />
      </div>

      <Panel
        title="Critical low-stock alerts"
        subtitle={`Products at or below ${threshold} units, most urgent first`}
        icon={Warehouse}
        actions={
          <form onSubmit={applyThreshold} className="flex items-center gap-2">
            <label htmlFor="stock-threshold" className="text-xs text-slate-400">
              Threshold
            </label>
            <input
              id="stock-threshold"
              type="number"
              min={0}
              max={1000}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className={`${INPUT_CLASS} w-20`}
            />
            <button type="submit" className={BUTTON_CLASS}>
              Apply
            </button>
            <button type="button" onClick={load} disabled={loading} className={BUTTON_CLASS} aria-label="Refresh">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </form>
        }
      >
        {error && <ErrorState message={error} onRetry={load} />}
        {!error && !data && <LoadingState />}
        {!error && data && data.items.length === 0 && (
          <EmptyState>All products are above {threshold} units. Nothing to restock. ✅</EmptyState>
        )}
        {!error && data && data.items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-left text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-4 font-semibold">Product</th>
                  <th className="py-2 pr-4 font-semibold">Platform</th>
                  <th className="py-2 pr-4 font-semibold">Category</th>
                  <th className="py-2 pr-4 font-semibold text-right">Price</th>
                  <th className="py-2 pr-4 font-semibold w-48">Stock</th>
                  <th className="py-2 font-semibold">Severity</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((p) => (
                  <tr key={p.product_id} className="border-b border-slate-800/60 last:border-0">
                    <td className="py-2.5 pr-4 text-slate-100 font-medium">{p.title}</td>
                    <td className="py-2.5 pr-4 font-mono text-slate-300">{p.platform}</td>
                    <td className="py-2.5 pr-4 text-slate-300">{p.category}</td>
                    <td className="py-2.5 pr-4 text-right font-mono text-slate-300">{formatEGP(p.price_egp)}</td>
                    <td className="py-2.5 pr-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden" aria-hidden="true">
                          <div
                            className={`h-full rounded-full ${METER_COLOR[p.severity]}`}
                            style={{ width: `${Math.min(100, (p.stock_qty / meterMax) * 100)}%` }}
                          />
                        </div>
                        <span className="font-mono text-slate-100 w-12 text-right">{p.stock_qty} u</span>
                      </div>
                    </td>
                    <td className="py-2.5">
                      <Pill value={p.severity} icon={SEVERITY_ICON[p.severity]} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
