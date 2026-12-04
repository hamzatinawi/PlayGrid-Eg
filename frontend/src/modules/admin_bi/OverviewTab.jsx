import React, { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  BarChart3,
  Banknote,
  Gamepad2,
  Package,
  Radar,
  RefreshCw,
  Repeat,
  ShoppingBag,
  Undo2,
  Users,
} from 'lucide-react';
import { apiErrorMessage, getOverview, getRevenueSeries } from './adminBiApi';
import {
  BUTTON_CLASS,
  CHART,
  ChartTooltip,
  EmptyState,
  ErrorState,
  INPUT_CLASS,
  KpiCard,
  LoadingState,
  Panel,
  formatCompactEGP,
  formatEGP,
  formatPct,
} from './ui';

const WINDOWS = [7, 30, 90];
const shortDate = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });

const prettyLabel = (v) =>
  v === 'COD' ? v : String(v).toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

function HorizontalBars({ data, dataKey, name, color, formatter }) {
  if (!data?.length) return <EmptyState>No sales in this window yet.</EmptyState>;
  return (
    <ResponsiveContainer width="100%" height={Math.max(140, data.length * 44)}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 8 }} barCategoryGap={8}>
        <CartesianGrid horizontal={false} stroke={CHART.grid} />
        <XAxis type="number" tickFormatter={formatCompactEGP} stroke={CHART.axis} fontSize={11} tickLine={false} />
        <YAxis type="category" dataKey="name" width={110} stroke={CHART.axis} fontSize={11} tickLine={false} tickFormatter={prettyLabel} />
        <Tooltip cursor={{ fill: 'rgba(148,163,184,0.08)' }} content={<ChartTooltip valueFormatter={formatter} labelFormatter={prettyLabel} />} />
        <Bar dataKey={dataKey} name={name} fill={color} radius={[0, 4, 4, 0]} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export default function OverviewTab() {
  const [days, setDays] = useState(30);
  const [overview, setOverview] = useState(null);
  const [series, setSeries] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, rs] = await Promise.all([getOverview(days), getRevenueSeries(days)]);
      setOverview(ov);
      setSeries(rs);
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to load BI overview.'));
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    load();
  }, [load]);

  const controls = (
    <div className="flex items-center gap-2">
      <label htmlFor="bi-window" className="text-xs text-slate-400">
        Window
      </label>
      <select id="bi-window" value={days} onChange={(e) => setDays(Number(e.target.value))} className={INPUT_CLASS}>
        {WINDOWS.map((d) => (
          <option key={d} value={d}>
            Last {d} days
          </option>
        ))}
      </select>
      <button type="button" onClick={load} disabled={loading} className={BUTTON_CLASS}>
        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        Refresh
      </button>
    </div>
  );

  if (error) return <div className="space-y-4">{controls}<ErrorState message={error} onRetry={load} /></div>;
  if (!overview || !series) return <LoadingState label="Crunching sales data…" />;

  const points = series.points;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-400">
          Revenue excludes cancelled &amp; refunded orders. All amounts in Egyptian Pounds.
        </p>
        {controls}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
        <KpiCard icon={Banknote} label="GMV" value={formatEGP(overview.gmv_egp)} hint={`${formatEGP(overview.discounts_egp)} discounts`} />
        <KpiCard icon={ShoppingBag} label="Orders" value={overview.order_count} hint={`${overview.units_sold} units sold`} tone="violet" />
        <KpiCard icon={BarChart3} label="Avg order value" value={formatEGP(overview.avg_order_value_egp)} />
        <KpiCard icon={Users} label="Customers" value={overview.unique_customers} hint={`${formatPct(overview.repeat_customer_rate)} repeat`} tone="violet" />
        <KpiCard icon={Repeat} label="Return rate" value={formatPct(overview.return_rate)} hint="returns ÷ orders" tone="amber" />
        <KpiCard icon={Undo2} label="Pending returns" value={overview.pending_returns} tone="amber" />
        <KpiCard icon={AlertTriangle} label="Low-stock SKUs" value={overview.low_stock_count} hint="≤ 5 units" tone="rose" />
        <KpiCard icon={Radar} label="Search gaps" value={overview.open_search_gaps} hint="zero-result queries" tone="emerald" />
        <KpiCard icon={Gamepad2} label="Top platform" value={overview.platform_breakdown[0]?.name || '—'} hint={overview.platform_breakdown[0] ? formatEGP(overview.platform_breakdown[0].revenue_egp) : ''} />
        <KpiCard icon={Package} label="Top product" value={overview.top_products[0]?.title || '—'} hint={overview.top_products[0] ? `${overview.top_products[0].units} units` : ''} tone="violet" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Panel
          className="lg:col-span-2"
          title="Daily revenue"
          subtitle={`${formatEGP(series.total_revenue_egp)} over ${series.window_days} days`}
          icon={Banknote}
        >
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHART.primary} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={CHART.primary} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke={CHART.grid} />
              <XAxis dataKey="date" tickFormatter={shortDate} stroke={CHART.axis} fontSize={11} tickLine={false} minTickGap={24} />
              <YAxis tickFormatter={formatCompactEGP} stroke={CHART.axis} fontSize={11} tickLine={false} axisLine={false} width={44} />
              <Tooltip
                cursor={{ stroke: CHART.axis, strokeDasharray: '3 3' }}
                content={<ChartTooltip valueFormatter={formatEGP} labelFormatter={shortDate} />}
              />
              <Area
                type="monotone"
                dataKey="revenue_egp"
                name="Revenue"
                stroke={CHART.primary}
                strokeWidth={2}
                fill="url(#revFill)"
                activeDot={{ r: 5, stroke: CHART.surface, strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title="Daily orders" subtitle={`${series.total_orders} orders`} icon={ShoppingBag}>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barCategoryGap={2}>
              <CartesianGrid vertical={false} stroke={CHART.grid} />
              <XAxis dataKey="date" tickFormatter={shortDate} stroke={CHART.axis} fontSize={11} tickLine={false} minTickGap={24} />
              <YAxis allowDecimals={false} stroke={CHART.axis} fontSize={11} tickLine={false} axisLine={false} width={28} />
              <Tooltip cursor={{ fill: 'rgba(148,163,184,0.08)' }} content={<ChartTooltip labelFormatter={shortDate} />} />
              <Bar dataKey="orders" name="Orders" fill={CHART.secondary} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Panel title="Revenue by platform" icon={Gamepad2}>
          <HorizontalBars data={overview.platform_breakdown} dataKey="revenue_egp" name="Revenue" color={CHART.primary} formatter={formatEGP} />
        </Panel>
        <Panel title="Revenue by category" icon={Package}>
          <HorizontalBars data={overview.category_breakdown} dataKey="revenue_egp" name="Revenue" color={CHART.primary} formatter={formatEGP} />
        </Panel>
        <Panel title="Payment methods" subtitle="COD · InstaPay · Vodafone Cash" icon={Banknote}>
          <HorizontalBars data={overview.payment_method_breakdown} dataKey="revenue_egp" name="Revenue" color={CHART.secondary} formatter={formatEGP} />
        </Panel>
      </div>

      <Panel title="Top products" subtitle="By revenue in the selected window" icon={BarChart3}>
        {overview.top_products.length === 0 ? (
          <EmptyState>No sales in this window yet.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-left text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-4 font-semibold">#</th>
                  <th className="py-2 pr-4 font-semibold">Product</th>
                  <th className="py-2 pr-4 font-semibold text-right">Units</th>
                  <th className="py-2 font-semibold text-right">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {overview.top_products.map((p, i) => (
                  <tr key={p.product_id} className="border-b border-slate-800/60 last:border-0">
                    <td className="py-2 pr-4 font-mono text-slate-500">{i + 1}</td>
                    <td className="py-2 pr-4 text-slate-100">{p.title}</td>
                    <td className="py-2 pr-4 text-right font-mono text-slate-300">{p.units}</td>
                    <td className="py-2 text-right font-mono text-cyan-300">{formatEGP(p.revenue_egp)}</td>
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
