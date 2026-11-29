import React from 'react';

/**
 * Circular X/Y Stick Drift Radar Plot with 5% (safe), 10% (warn), >10% (fail) zones.
 */
export default function StickRadarPlot({ label, x = 0, y = 0, measuredDriftPct = null }) {
  const radius = 64;
  const center = 80;
  const clampedX = Math.max(-1, Math.min(1, x));
  const clampedY = Math.max(-1, Math.min(1, y));

  const liveRadialPct = Math.min(100, Math.sqrt(clampedX * clampedX + clampedY * clampedY) * 100);
  const displayPct = measuredDriftPct !== null ? measuredDriftPct : liveRadialPct;

  const dotX = center + clampedX * radius;
  const dotY = center + clampedY * radius;

  const statusColor =
    displayPct <= 5 ? 'text-emerald-400' : displayPct <= 10 ? 'text-amber-400' : 'text-rose-400';

  const dotFill = displayPct <= 5 ? '#10b981' : displayPct <= 10 ? '#f59e0b' : '#f43f5e';

  return (
    <div className="p-4 rounded-2xl bg-[#0b1120] border border-slate-800 flex flex-col items-center">
      <div className="w-full flex items-center justify-between mb-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">{label}</span>
        <span className={`text-xs font-mono font-bold ${statusColor}`}>
          {displayPct.toFixed(1)}% {measuredDriftPct !== null ? 'AVG DRIFT' : 'LIVE'}
        </span>
      </div>

      <svg width="160" height="160" viewBox="0 0 160 160" className="overflow-visible">
        {/* Outer Circle (100%) */}
        <circle cx={center} cy={center} r={radius} fill="#090d16" stroke="#334155" strokeWidth="1.5" />
        {/* 10% Amber Warning Ring (exaggerated visually at r=22 for readability) */}
        <circle cx={center} cy={center} r="22" fill="rgba(245, 158, 11, 0.06)" stroke="#f59e0b" strokeOpacity="0.45" strokeDasharray="3 3" />
        {/* 5% Emerald Safe Ring */}
        <circle cx={center} cy={center} r="11" fill="rgba(16, 185, 129, 0.08)" stroke="#10b981" strokeOpacity="0.6" />

        {/* Crosshair Axes */}
        <line x1={center - radius} y1={center} x2={center + radius} y2={center} stroke="#1e293b" strokeWidth="1" />
        <line x1={center} y1={center - radius} x2={center} y2={center + radius} stroke="#1e293b" strokeWidth="1" />

        {/* Live Vector Line & Dot */}
        <line x1={center} y1={center} x2={dotX} y2={dotY} stroke={dotFill} strokeWidth="2" strokeOpacity="0.8" />
        <circle cx={dotX} cy={dotY} r="5.5" fill={dotFill} stroke="#ffffff" strokeWidth="1.5" />
      </svg>

      <div className="mt-2 flex items-center gap-3 text-[11px] font-mono text-slate-400">
        <span>X: {clampedX.toFixed(3)}</span>
        <span>Y: {clampedY.toFixed(3)}</span>
      </div>
    </div>
  );
}
