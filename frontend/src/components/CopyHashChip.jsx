import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export default function CopyHashChip({ hash, label, length = 14 }) {
  const [copied, setCopied] = useState(false);

  if (!hash) return null;
  const display =
    hash === 'GENESIS'
      ? 'GENESIS'
      : hash.length > length
        ? `${hash.slice(0, length)}…${hash.slice(-6)}`
        : hash;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(hash);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked in non-HTTPS context
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Click to copy full value: ${hash}`}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-700/80 hover:border-cyan-500/60 text-xs font-mono text-cyan-300 transition-colors"
    >
      {label && <span className="text-slate-400 font-sans font-medium">{label}:</span>}
      <span>{display}</span>
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
    </button>
  );
}
