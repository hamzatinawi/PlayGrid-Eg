import React from 'react';
import { ShieldCheck, ShieldAlert, AlertTriangle, Clock } from 'lucide-react';

export default function StatusBadge({ status }) {
  const styles = {
    CLEAN: {
      cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
      icon: <ShieldCheck className="w-3.5 h-3.5" />,
      label: 'VERIFIED CLEAN',
    },
    FLAGGED_STOLEN: {
      cls: 'bg-rose-500/20 text-rose-300 border-rose-500/60 animate-pulse',
      icon: <ShieldAlert className="w-3.5 h-3.5" />,
      label: 'FLAGGED STOLEN',
    },
    A: {
      cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
      icon: <ShieldCheck className="w-3.5 h-3.5" />,
      label: 'GRADE A',
    },
    B: {
      cls: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
      icon: <ShieldCheck className="w-3.5 h-3.5" />,
      label: 'GRADE B',
    },
    C: {
      cls: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
      icon: <AlertTriangle className="w-3.5 h-3.5" />,
      label: 'GRADE C',
    },
    FAIL: {
      cls: 'bg-rose-500/20 text-rose-300 border-rose-500/50',
      icon: <ShieldAlert className="w-3.5 h-3.5" />,
      label: 'GRADE FAIL',
    },
  };

  const config = styles[status] || {
    cls: 'bg-slate-700/40 text-slate-300 border-slate-600/60',
    icon: <Clock className="w-3.5 h-3.5" />,
    label: status || 'UNKNOWN',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${config.cls}`}>
      {config.icon}
      {config.label}
    </span>
  );
}
