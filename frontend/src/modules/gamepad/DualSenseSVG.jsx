import React from 'react';

/**
 * Custom interactive DualSense / DualShock dark-mode SVG visualizer.
 * Reflects live face buttons, D-pad, shoulder/trigger buttons, PS/Options/Create,
 * and real-time analog thumbstick displacement.
 */
export default function DualSenseSVG({
  buttons = [],
  axes = [0, 0, 0, 0],
  rumbling = false,
}) {
  const isPressed = (idx) => {
    const b = buttons[idx];
    if (!b) return false;
    return typeof b === 'object' ? Boolean(b.pressed || b.value > 0.15) : Boolean(b);
  };

  const triggerVal = (idx) => {
    const b = buttons[idx];
    if (!b) return 0;
    return typeof b === 'object' ? Number(b.value || 0) : b ? 1 : 0;
  };

  const lx = Number(axes[0] || 0) * 16;
  const ly = Number(axes[1] || 0) * 16;
  const rx = Number(axes[2] || 0) * 16;
  const ry = Number(axes[3] || 0) * 16;

  const l2 = triggerVal(6);
  const r2 = triggerVal(7);

  const glow = (active, color = '#06b6d4') =>
    active ? { fill: color, filter: `drop-shadow(0 0 8px ${color})` } : {};

  return (
    <div className={`relative w-full max-w-xl mx-auto select-none transition-transform duration-75 ${rumbling ? 'animate-[wiggle_0.12s_ease-in-out_infinite]' : ''}`}>
      <svg
        viewBox="0 0 640 400"
        className="w-full h-auto drop-shadow-[0_18px_40px_rgba(6,182,212,0.16)]"
        role="img"
        aria-label="Live DualSense Controller Telemetry Visualizer"
      >
        <defs>
          <linearGradient id="bodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="50%" stopColor="#111827" />
            <stop offset="100%" stopColor="#090d16" />
          </linearGradient>
          <linearGradient id="gripGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#151e2e" />
            <stop offset="100%" stopColor="#0a0f1a" />
          </linearGradient>
        </defs>

        {/* L2 & R2 Triggers */}
        <path
          d="M120,66 Q160,36 208,60 L204,84 L120,84 Z"
          fill={l2 > 0.08 ? '#06b6d4' : '#1f2937'}
          fillOpacity={l2 > 0.08 ? 0.35 + l2 * 0.65 : 1}
          stroke={l2 > 0.08 ? '#22d3ee' : '#334155'}
          strokeWidth="2"
        />
        <text x="162" y="64" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontFamily="monospace">
          L2 {Math.round(l2 * 100)}%
        </text>

        <path
          d="M520,66 Q480,36 432,60 L436,84 L520,84 Z"
          fill={r2 > 0.08 ? '#8b5cf6' : '#1f2937'}
          fillOpacity={r2 > 0.08 ? 0.35 + r2 * 0.65 : 1}
          stroke={r2 > 0.08 ? '#a78bfa' : '#334155'}
          strokeWidth="2"
        />
        <text x="478" y="64" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontFamily="monospace">
          R2 {Math.round(r2 * 100)}%
        </text>

        {/* L1 & R1 Bumpers */}
        <rect
          x="114"
          y="78"
          width="96"
          height="20"
          rx="10"
          fill={isPressed(4) ? '#06b6d4' : '#1e293b'}
          stroke={isPressed(4) ? '#67e8f9' : '#475569'}
          strokeWidth="2"
        />
        <text x="162" y="92" textAnchor="middle" fill={isPressed(4) ? '#090d16' : '#94a3b8'} fontSize="11" fontWeight="700">
          L1
        </text>

        <rect
          x="430"
          y="78"
          width="96"
          height="20"
          rx="10"
          fill={isPressed(5) ? '#8b5cf6' : '#1e293b'}
          stroke={isPressed(5) ? '#c4b5fd' : '#475569'}
          strokeWidth="2"
        />
        <text x="478" y="92" textAnchor="middle" fill={isPressed(5) ? '#090d16' : '#94a3b8'} fontSize="11" fontWeight="700">
          R1
        </text>

        {/* Left & Right Grips + Main Chassis */}
        <path
          d="M115,105 C78,122 52,225 60,315 C64,352 94,370 120,352 C148,332 168,266 205,256 L435,256 C472,266 492,332 520,352 C546,370 576,352 580,315 C588,225 562,122 525,105 C490,90 422,94 385,96 L255,96 C218,94 150,90 115,105 Z"
          fill="url(#bodyGrad)"
          stroke="#334155"
          strokeWidth="2.5"
        />
        {/* Inner Grip Accent */}
        <path
          d="M210,235 L430,235 C456,245 478,298 498,336 C470,308 448,262 426,256 L214,256 C192,262 170,308 142,336 C162,298 184,245 210,235 Z"
          fill="url(#gripGrad)"
          opacity="0.9"
        />

        {/* Touchpad with DualSense Cyan/Violet Light Bar */}
        <path
          d="M226,98 L414,98 L404,174 Q320,180 236,174 Z"
          fill={isPressed(17) ? '#164e63' : '#0f172a'}
          stroke={isPressed(17) ? '#22d3ee' : '#334155'}
          strokeWidth="2"
        />
        <line x1="234" y1="100" x2="244" y2="172" stroke="#06b6d4" strokeWidth="2.5" strokeOpacity="0.75" />
        <line x1="406" y1="100" x2="396" y2="172" stroke="#8b5cf6" strokeWidth="2.5" strokeOpacity="0.75" />
        <text x="320" y="140" textAnchor="middle" fill="#475569" fontSize="10" fontFamily="monospace" letterSpacing="2">
          TOUCHPAD
        </text>

        {/* Create (8) & Options (9) */}
        <rect
          x="198"
          y="108"
          width="14"
          height="24"
          rx="7"
          fill={isPressed(8) ? '#06b6d4' : '#1e293b'}
          stroke="#475569"
          strokeWidth="1.5"
          style={glow(isPressed(8))}
        />
        <rect
          x="428"
          y="108"
          width="14"
          height="24"
          rx="7"
          fill={isPressed(9) ? '#8b5cf6' : '#1e293b'}
          stroke="#475569"
          strokeWidth="1.5"
          style={glow(isPressed(9), '#8b5cf6')}
        />

        {/* PS / Home Button (16) */}
        <circle
          cx="320"
          cy="214"
          r="15"
          fill={isPressed(16) ? '#06b6d4' : '#1e293b'}
          stroke={isPressed(16) ? '#67e8f9' : '#475569'}
          strokeWidth="2"
          style={glow(isPressed(16))}
        />
        <text x="320" y="218" textAnchor="middle" fill={isPressed(16) ? '#090d16' : '#94a3b8'} fontSize="10" fontWeight="800">
          PG
        </text>

        {/* D-Pad (12=Up, 13=Down, 14=Left, 15=Right) */}
        <g transform="translate(155, 165)">
          <circle cx="0" cy="0" r="44" fill="#0b1120" stroke="#1e293b" strokeWidth="1.5" />
          {/* Up */}
          <path
            d="M-11,-34 L11,-34 L11,-12 L0,-4 L-11,-12 Z"
            fill={isPressed(12) ? '#06b6d4' : '#1e293b'}
            stroke="#475569"
            strokeWidth="1.5"
            style={glow(isPressed(12))}
          />
          {/* Down */}
          <path
            d="M-11,34 L11,34 L11,12 L0,4 L-11,12 Z"
            fill={isPressed(13) ? '#06b6d4' : '#1e293b'}
            stroke="#475569"
            strokeWidth="1.5"
            style={glow(isPressed(13))}
          />
          {/* Left */}
          <path
            d="M-34,-11 L-34,11 L-12,11 L-4,0 L-12,-11 Z"
            fill={isPressed(14) ? '#06b6d4' : '#1e293b'}
            stroke="#475569"
            strokeWidth="1.5"
            style={glow(isPressed(14))}
          />
          {/* Right */}
          <path
            d="M34,-11 L34,11 L12,11 L4,0 L12,-11 Z"
            fill={isPressed(15) ? '#06b6d4' : '#1e293b'}
            stroke="#475569"
            strokeWidth="1.5"
            style={glow(isPressed(15))}
          />
        </g>

        {/* Face Buttons (3=Triangle, 1=Circle, 0=Cross, 2=Square) */}
        <g transform="translate(485, 165)">
          <circle cx="0" cy="0" r="46" fill="#0b1120" stroke="#1e293b" strokeWidth="1.5" />
          {/* Triangle (3) */}
          <circle
            cx="0"
            cy="-27"
            r="14"
            fill={isPressed(3) ? '#10b981' : '#1e293b'}
            stroke={isPressed(3) ? '#6ee7b7' : '#475569'}
            strokeWidth="2"
            style={glow(isPressed(3), '#10b981')}
          />
          <polygon points="0,-34 -6,-22 6,-22" fill="none" stroke={isPressed(3) ? '#090d16' : '#34d399'} strokeWidth="2" />

          {/* Circle (1) */}
          <circle
            cx="27"
            cy="0"
            r="14"
            fill={isPressed(1) ? '#f43f5e' : '#1e293b'}
            stroke={isPressed(1) ? '#fda4af' : '#475569'}
            strokeWidth="2"
            style={glow(isPressed(1), '#f43f5e')}
          />
          <circle cx="27" cy="0" r="6" fill="none" stroke={isPressed(1) ? '#090d16' : '#fb7185'} strokeWidth="2" />

          {/* Cross (0) */}
          <circle
            cx="0"
            cy="27"
            r="14"
            fill={isPressed(0) ? '#06b6d4' : '#1e293b'}
            stroke={isPressed(0) ? '#67e8f9' : '#475569'}
            strokeWidth="2"
            style={glow(isPressed(0), '#06b6d4')}
          />
          <path d="M-5,22 L5,32 M5,22 L-5,32" stroke={isPressed(0) ? '#090d16' : '#38bdf8'} strokeWidth="2.2" />

          {/* Square (2) */}
          <circle
            cx="-27"
            cy="0"
            r="14"
            fill={isPressed(2) ? '#d946ef' : '#1e293b'}
            stroke={isPressed(2) ? '#f0abfc' : '#475569'}
            strokeWidth="2"
            style={glow(isPressed(2), '#d946ef')}
          />
          <rect x="-32" y="-5" width="10" height="10" fill="none" stroke={isPressed(2) ? '#090d16' : '#e879f9'} strokeWidth="2" />
        </g>

        {/* Left Analog Stick (axes 0, 1 + L3 button 10) */}
        <g transform="translate(244, 224)">
          <circle cx="0" cy="0" r="32" fill="#090d16" stroke={isPressed(10) ? '#06b6d4' : '#334155'} strokeWidth="2.5" />
          <circle cx="0" cy="0" r="24" fill="none" stroke="#1e293b" strokeDasharray="3 3" />
          <circle
            cx={lx}
            cy={ly}
            r="18"
            fill={isPressed(10) ? '#06b6d4' : '#1f2937'}
            stroke={isPressed(10) ? '#a5f3fc' : '#64748b'}
            strokeWidth="2.5"
          />
          <circle cx={lx} cy={ly} r="6" fill={isPressed(10) ? '#090d16' : '#06b6d4'} />
          <text x="0" y="46" textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="monospace">
            L3 ({Number(axes[0] || 0).toFixed(2)}, {Number(axes[1] || 0).toFixed(2)})
          </text>
        </g>

        {/* Right Analog Stick (axes 2, 3 + R3 button 11) */}
        <g transform="translate(396, 224)">
          <circle cx="0" cy="0" r="32" fill="#090d16" stroke={isPressed(11) ? '#8b5cf6' : '#334155'} strokeWidth="2.5" />
          <circle cx="0" cy="0" r="24" fill="none" stroke="#1e293b" strokeDasharray="3 3" />
          <circle
            cx={rx}
            cy={ry}
            r="18"
            fill={isPressed(11) ? '#8b5cf6' : '#1f2937'}
            stroke={isPressed(11) ? '#ddd6fe' : '#64748b'}
            strokeWidth="2.5"
          />
          <circle cx={rx} cy={ry} r="6" fill={isPressed(11) ? '#090d16' : '#8b5cf6'} />
          <text x="0" y="46" textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="monospace">
            R3 ({Number(axes[2] || 0).toFixed(2)}, {Number(axes[3] || 0).toFixed(2)})
          </text>
        </g>
      </svg>
    </div>
  );
}
