import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Award, Copy, Printer, ShieldCheck, X, Link as LinkIcon } from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import CopyHashChip from '../../components/CopyHashChip';
import { useToast } from '../../context/ToastContext';

export default function CertificateModal({ certificate, onClose }) {
  const { showToast } = useToast();
  if (!certificate) return null;

  const verifyUrl = `${window.location.origin}/verify-cert/${certificate.cert_code}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      showToast('Public verification URL copied to clipboard.', 'success');
    } catch {
      showToast('Could not copy automatically; please copy from the address bar.', 'warning');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto print:bg-white print:p-0">
      <div className="relative w-full max-w-2xl rounded-2xl bg-[#0d1424] border border-cyan-500/40 shadow-[0_0_60px_rgba(6,182,212,0.2)] p-6 sm:p-8 text-slate-100 print:border-slate-300 print:bg-white print:text-slate-900">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 print:hidden"
          aria-label="Close certificate"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Certificate Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 border border-cyan-500/40 flex items-center justify-center">
              <Award className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
                PlayGrid EG Certified Hardware Report
              </p>
              <h2 className="text-xl font-bold tracking-tight">{certificate.controller_name}</h2>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <StatusBadge status={certificate.health_grade} />
            <span className="font-mono text-sm font-bold text-slate-200 print:text-slate-800">
              {certificate.cert_code}
            </span>
          </div>
        </div>

        {/* Score + QR Grid */}
        <div className="grid sm:grid-cols-3 gap-6 items-center mb-6">
          <div className="sm:col-span-2 grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
              <p className="text-xs text-slate-400">Overall Health Score</p>
              <p className="text-2xl font-extrabold font-mono text-cyan-300 mt-1">
                {certificate.health_score} <span className="text-sm text-slate-400">/ 100</span>
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
              <p className="text-xs text-slate-400">Buttons Verified</p>
              <p className="text-2xl font-extrabold font-mono text-emerald-300 mt-1">
                {certificate.buttons_tested_count} / {certificate.total_buttons_count}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
              <p className="text-xs text-slate-400">Left / Right Stick Drift</p>
              <p className="text-base font-bold font-mono mt-1">
                <span className={certificate.left_drift_pct > 10 ? 'text-rose-400' : 'text-emerald-300'}>
                  L: {certificate.left_drift_pct}%
                </span>{' '}
                ·{' '}
                <span className={certificate.right_drift_pct > 10 ? 'text-rose-400' : 'text-emerald-300'}>
                  R: {certificate.right_drift_pct}%
                </span>
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
              <p className="text-xs text-slate-400">L2 / R2 Peak Pressure</p>
              <p className="text-base font-bold font-mono text-violet-300 mt-1">
                {certificate.l2_max_pressure}% · {certificate.r2_max_pressure}%
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-white text-slate-900">
            <QRCodeSVG value={verifyUrl} size={120} level="M" />
            <span className="mt-2 text-[10px] font-mono font-bold tracking-wider uppercase text-slate-700">
              Scan to Verify
            </span>
          </div>
        </div>

        {/* Linked Vault Serial + Hash */}
        <div className="space-y-3 p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              SHA-256 Digest
            </span>
            <CopyHashChip hash={certificate.verification_hash} length={18} />
          </div>
          {certificate.linked_serial_number && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
              <span className="text-slate-400 flex items-center gap-1.5">
                <LinkIcon className="w-4 h-4 text-cyan-400" />
                Linked Vault Serial
              </span>
              <span className="font-mono font-semibold text-cyan-300">
                {certificate.linked_serial_number} ({certificate.linked_device_status || 'CLEAN'})
              </span>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-slate-400">
            <span>Issued By: {certificate.issuer_masked}</span>
            <span className="font-mono">{certificate.issued_at_iso}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-end gap-3 print:hidden">
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-medium transition-colors"
          >
            <Copy className="w-4 h-4 text-cyan-400" />
            Copy Verification Link
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white text-sm font-semibold shadow-lg transition-all"
          >
            <Printer className="w-4 h-4" />
            Print Certificate
          </button>
        </div>
      </div>
    </div>
  );
}
