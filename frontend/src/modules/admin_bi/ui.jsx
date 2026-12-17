import React from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';

// Shared building blocks for the Admin BI tabs (dark PlayGrid theme).

export const CHART = {
  primary: '#06b6d4', // cyanAccent — single-series magnitude
  secondary: '#8b5cf6', // violetAccent — second, separate chart
  grid: '#1f2937',
  axis: '#64748b',
  surface: '#111827',
};

const egp = new Intl.NumberFormat('en-EG', { maximumFractionDigits: 0 });
export const formatEGP = (value) => `${egp.format(Math.round(value || 0))} EGP`;
export const formatCompactEGP = (value) => {
  const v = value || 0;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(v >= 10_000 ? 0 : 1)}k`;
  return `${Math.round(v)}`;
};
export const formatPct = (value) => `${((value || 0) * 100).toFixed(1)}%`;
export const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';

export function Panel({ title, subtitle, icon: Icon, actions, children, className = '' }) {
  return (
    <section className={`p-5 rounded-2xl bg-[#111827] border border-slate-800 ${className}`}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              {Icon && <Icon className="w-4 h-4 text-cyan-400" />}
              {title}
            </h3>
            {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

export function KpiCard({ label, value, hint, icon: Icon, tone = 'cyan' }) {
  const tones = {
    cyan: 'text-cyan-300 bg-cyan-500/10 border-cyan-500/30',
    violet: 'text-violet-300 bg-violet-500/10 border-violet-500/30',
    amber: 'text-amber-300 bg-amber-500/10 border-amber-500/30',
    rose: 'text-rose-300 bg-rose-500/10 border-rose-500/30',
    emerald: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
  };
  return (
    <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800 flex items-start gap-3 min-w-0">
      {Icon && (
        <div className={`w-9 h-9 shrink-0 rounded-xl border flex items-center justify-center ${tones[tone]}`}>
          <Icon className="w-4 h-4" />
        </div>
      )}
      <div className="min-w-0">
        <p className="text-[10px] sm:text-[11px] font-mono uppercase tracking-wider text-slate-400 truncate">{label}</p>
        <p className="text-base sm:text-xl font-extrabold text-white mt-0.5 truncate" title={String(value)}>{value}</p>
        {hint && <p className="text-[11px] text-slate-500 mt-0.5 truncate" title={String(hint)}>{hint}</p>}
      </div>
    </div>
  );
}

const PILL_STYLES = {
  // order lifecycle
  PLACED: 'bg-slate-700/40 text-slate-200 border-slate-600/60',
  CONFIRMED: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
  PACKED: 'bg-violet-500/15 text-violet-300 border-violet-500/40',
  SHIPPED: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  DIAGNOSTIC_VERIFIED: 'bg-violet-500/15 text-violet-300 border-violet-500/40',
  OUT_FOR_DELIVERY: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  PENDING_INSPECTION: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  QUOTED: 'bg-slate-700/40 text-slate-200 border-slate-600/60',
  DELIVERED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  RETURN_REQUESTED: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  CANCELLED: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  REFUNDED: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/40',
  // returns
  PENDING: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  APPROVED: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
  REJECTED: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  // stock severity
  OUT_OF_STOCK: 'bg-rose-500/20 text-rose-300 border-rose-500/60',
  CRITICAL: 'bg-amber-500/20 text-amber-300 border-amber-500/60',
  LOW: 'bg-yellow-500/10 text-yellow-200 border-yellow-500/40',
};

export function Pill({ value, icon: Icon }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${
        PILL_STYLES[value] || 'bg-slate-700/40 text-slate-300 border-slate-600/60'
      }`}
    >
      {Icon && <Icon className="w-3 h-3" />}
      {String(value || '').replace(/_/g, ' ')}
    </span>
  );
}

export function LoadingState({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-400">
      <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
      {label}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="p-5 rounded-2xl bg-rose-950/30 border border-rose-500/40 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-rose-200 flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-rose-400" />
        {message}
      </p>
      {onRetry && (
        <button type="button" onClick={onRetry} className={BUTTON_CLASS}>
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ children }) {
  return <p className="py-10 text-center text-sm text-slate-500">{children}</p>;
}

export const BUTTON_CLASS =
  'inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-cyan-300 disabled:opacity-50 disabled:cursor-not-allowed';

export const INPUT_CLASS =
  'px-3 py-2 rounded-xl bg-[#090d16] border border-slate-700 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500/60';

export function ChartTooltip({ active, payload, label, valueFormatter = (v) => v, labelFormatter = (l) => l }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="px-3 py-2 rounded-lg bg-[#090d16] border border-slate-700 shadow-xl text-xs">
      <p className="text-slate-400 mb-1">{labelFormatter(label)}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="text-slate-100 font-semibold flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color || p.fill }} />
          {p.name}: {valueFormatter(p.value)}
        </p>
      ))}
    </div>
  );
}
