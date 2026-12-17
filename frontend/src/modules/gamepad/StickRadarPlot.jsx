import React from 'react';

/**
 * Dual-Mode Radial Circularity Heatmap & Resting Stick Drift Radar Plot (Gamepad Tester style).
 * Renders the 36-sector outer radial envelope polygon, scatter heatmap trail, 5%/10% drift zones,
 * live X/Y vector, and both Drift % and Circularity Avg Error %.
 */
export default function StickRadarPlot({
  label,
  x = 0,
  y = 0,
  measuredDriftPct = null,
  radialBins = null,
  circularityErrorPct = null,
  trailPoints = [],
}) {
  const radius = 58;
  const center = 74;
  const clampedX = Math.max(-1.25, Math.min(1.25, x));
  const clampedY = Math.max(-1.25, Math.min(1.25, y));

  const liveRadialPct = Math.min(125, Math.sqrt(clampedX * clampedX + clampedY * clampedY) * 100);
  const displayPct = measuredDriftPct !== null ? measuredDriftPct : liveRadialPct;

  const dotX = center + Math.max(-1.15, Math.min(1.15, clampedX)) * radius;
  const dotY = center + Math.max(-1.15, Math.min(1.15, clampedY)) * radius;

  const isHealthyDrift = measuredDriftPct !== null ? measuredDriftPct <= 5 : liveRadialPct <= 105;
  const dotFill =
    measuredDriftPct !== null
      ? measuredDriftPct <= 5
        ? '#10b981'
        : measuredDriftPct <= 10
          ? '#f59e0b'
          : '#f43f5e'
      : '#06b6d4';

  // Build 36-sector radial heatmap polygon when outer rotation samples exist
  let polygonPoints = '';
  let coveredSectors = 0;
  if (Array.isArray(radialBins) && radialBins.length > 0) {
    const pts = radialBins.map((mag, idx) => {
      if (mag > 0.35) coveredSectors += 1;
      const eff = mag > 0.05 ? Math.min(1.22, mag) : 0;
      const angle = (idx / radialBins.length) * Math.PI * 2 - Math.PI;
      const px = center + Math.cos(angle) * eff * radius;
      const py = center + Math.sin(angle) * eff * radius;
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    });
    if (coveredSectors >= 4) {
      polygonPoints = pts.join(' ');
    }
  }

  const circColor =
    circularityErrorPct === null
      ? 'text-slate-400'
      : circularityErrorPct <= 11
        ? 'text-emerald-300'
        : circularityErrorPct <= 16
          ? 'text-amber-300'
          : 'text-rose-400';

  const polygonStroke =
    circularityErrorPct !== null && circularityErrorPct > 15 ? '#f43f5e' : '#06b6d4';
  const polygonFill =
    circularityErrorPct !== null && circularityErrorPct > 15
      ? 'rgba(244, 63, 94, 0.16)'
      : 'rgba(6, 182, 212, 0.16)';

  return (
    <div className="p-3.5 rounded-2xl bg-[#0b1120] border border-slate-800 flex flex-col items-center">
      <div className="w-full flex items-center justify-between gap-1 mb-1.5">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-200">{label}</span>
        <span
          className={`text-[11px] font-mono font-bold ${
            measuredDriftPct !== null
              ? isHealthyDrift
                ? 'text-emerald-400'
                : 'text-rose-400'
              : 'text-cyan-300'
          }`}
        >
          {measuredDriftPct !== null ? `Drift ${measuredDriftPct.toFixed(1)}%` : `R ${liveRadialPct.toFixed(0)}%`}
        </span>
      </div>

      <svg viewBox="0 0 148 148" className="w-36 h-36 max-w-full overflow-visible">
        {/* Ideal 100% Circularity Ring */}
        <circle cx={center} cy={center} r={radius} fill="#090d16" stroke="#334155" strokeWidth="1.5" />
        {/* 110% Overshoot Reference Ring */}
        <circle
          cx={center}
          cy={center}
          r={radius * 1.1}
          fill="none"
          stroke="#1e293b"
          strokeDasharray="2 3"
          strokeWidth="1"
        />

        {/* Circularity Radial Heatmap Envelope */}
        {polygonPoints && (
          <polygon
            points={polygonPoints}
            fill={polygonFill}
            stroke={polygonStroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        )}

        {/* 10% Amber Warning Ring */}
        <circle
          cx={center}
          cy={center}
          r="19"
          fill="rgba(245, 158, 11, 0.05)"
          stroke="#f59e0b"
          strokeOpacity="0.4"
          strokeDasharray="3 3"
        />
        {/* 5% Emerald Resting Safe Ring */}
        <circle
          cx={center}
          cy={center}
          r="9.5"
          fill="rgba(16, 185, 129, 0.08)"
          stroke="#10b981"
          strokeOpacity="0.6"
        />

        {/* Crosshair Axes */}
        <line x1={center - radius} y1={center} x2={center + radius} y2={center} stroke="#1e293b" strokeWidth="1" />
        <line x1={center} y1={center - radius} x2={center} y2={center + radius} stroke="#1e293b" strokeWidth="1" />

        {/* Recent Scatter Heatmap Trail */}
        {trailPoints.map((pt, idx) => (
          <circle
            key={idx}
            cx={center + Math.max(-1.15, Math.min(1.15, pt.x)) * radius}
            cy={center + Math.max(-1.15, Math.min(1.15, pt.y)) * radius}
            r="1.8"
            fill="#22d3ee"
            fillOpacity={0.18 + (idx / Math.max(1, trailPoints.length)) * 0.45}
          />
        ))}

        {/* Live Vector Line & Dot */}
        <line x1={center} y1={center} x2={dotX} y2={dotY} stroke={dotFill} strokeWidth="2" strokeOpacity="0.85" />
        <circle cx={dotX} cy={dotY} r="5" fill={dotFill} stroke="#ffffff" strokeWidth="1.5" />
      </svg>

      <div className="w-full mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono">
        <span className="text-slate-400">
          {clampedX.toFixed(2)}, {clampedY.toFixed(2)}
        </span>
        <span className={`font-bold ${circColor}`}>
          {circularityErrorPct !== null ? `Err ${circularityErrorPct.toFixed(1)}%` : 'Rotate 360°'}
        </span>
      </div>
    </div>
  );
}
