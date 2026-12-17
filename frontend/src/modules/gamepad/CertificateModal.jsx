import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowRightLeft,
  Award,
  CheckCircle2,
  Copy,
  Link as LinkIcon,
  Printer,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import api from '../../api/client';
import StatusBadge from '../../components/StatusBadge';
import CopyHashChip from '../../components/CopyHashChip';
import { useToast } from '../../context/ToastContext';
import { applyTradeInCredit } from '../storefront/storefrontState';

export default function CertificateModal({ certificate, onClose }) {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [claiming, setClaiming] = useState(false);

  if (!certificate) return null;

  const verifyUrl = `${window.location.origin}/verify-cert/${certificate.cert_code}`;
  const boost = certificate.boosted_trade_in;
  const adv = certificate.advanced_metrics || {};

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      showToast('Public verification URL copied to clipboard.', 'success');
    } catch {
      showToast('Could not copy automatically; please copy from the address bar.', 'warning');
    }
  };

  const handleClaimBoostedTradeIn = async () => {
    setClaiming(true);
    try {
      const { data: quote } = await api.post(
        `/gamepad/certificates/${encodeURIComponent(certificate.cert_code)}/claim-trade-in`
      );
      applyTradeInCredit(quote);
      showToast(
        `Boosted Trade-In Credit ${quote.quote_code} (${Number(quote.trade_in_value_egp).toLocaleString()} EGP) applied to Cart!`,
        'success'
      );
      onClose?.();
      navigate('/store');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Could not claim trade-in quote.', 'error');
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto print:bg-white print:p-0">
      <div className="relative w-full max-w-2xl rounded-2xl bg-[#0d1424] border border-cyan-500/40 shadow-[0_0_60px_rgba(6,182,212,0.2)] p-5 sm:p-7 text-slate-100 my-auto print:border-slate-300 print:bg-white print:text-slate-900">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 min-w-[40px] min-h-[40px] rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center print:hidden"
          aria-label="Close certificate"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Certificate Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4 mb-4 pr-10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 border border-cyan-500/40 flex items-center justify-center shrink-0">
              <Award className="w-6 h-6 text-cyan-400" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-widest text-cyan-400 font-semibold">
                PlayGrid EG Verified Hardware Certificate
              </p>
              <h2 className="text-base sm:text-xl font-bold tracking-tight truncate">
                {certificate.controller_name}
              </h2>
            </div>
          </div>
          <div className="flex items-center sm:flex-col sm:items-end gap-2">
            <StatusBadge status={certificate.health_grade} />
            <span className="font-mono text-xs sm:text-sm font-bold text-slate-200 print:text-slate-800">
              {certificate.cert_code}
            </span>
          </div>
        </div>

        {/* Score + Advanced Telemetry + QR Grid */}
        <div className="grid sm:grid-cols-3 gap-4 items-center mb-4">
          <div className="sm:col-span-2 grid grid-cols-2 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              <p className="text-[11px] text-slate-400">Overall Health Score</p>
              <p className="text-xl font-extrabold font-mono text-cyan-300 mt-0.5">
                {certificate.health_score} <span className="text-xs text-slate-400">/ 100</span>
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              <p className="text-[11px] text-slate-400">Polling &amp; Latency</p>
              <p className="text-sm font-extrabold font-mono text-emerald-300 mt-1">
                {certificate.polling_rate_hz} Hz
                {adv.avg_input_latency_ms ? ` · ${adv.avg_input_latency_ms} ms` : ''}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              <p className="text-[11px] text-slate-400">Resting Stick Drift</p>
              <p className="text-xs sm:text-sm font-bold font-mono mt-1">
                <span className={certificate.left_drift_pct > 10 ? 'text-rose-400' : 'text-emerald-300'}>
                  L: {certificate.left_drift_pct}%
                </span>{' '}
                ·{' '}
                <span className={certificate.right_drift_pct > 10 ? 'text-rose-400' : 'text-emerald-300'}>
                  R: {certificate.right_drift_pct}%
                </span>
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              <p className="text-[11px] text-slate-400">Circularity / Triggers</p>
              <p className="text-xs sm:text-sm font-bold font-mono text-violet-300 mt-1">
                {adv.left_circularity_error_pct != null
                  ? `Err ${adv.left_circularity_error_pct}%`
                  : `L2 ${certificate.l2_max_pressure}%`}{' '}
                · R2 {certificate.r2_max_pressure}%
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center p-3.5 rounded-xl bg-white text-slate-900">
            <QRCodeSVG value={verifyUrl} size={112} level="M" />
            <span className="mt-1.5 text-[10px] font-mono font-bold tracking-wider uppercase text-slate-700">
              Scan to Verify
            </span>
          </div>
        </div>

        {/* Instant Boosted Trade-In Value Banner */}
        {boost && (
          <div
            className={`mb-4 p-4 rounded-2xl border print:hidden ${
              boost.eligible
                ? 'bg-gradient-to-r from-emerald-950/60 via-[#090d16] to-cyan-950/50 border-emerald-500/45'
                : 'bg-rose-950/30 border-rose-500/35'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase text-emerald-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  {boost.eligible ? 'Instant Boosted Trade-In Unlocked' : 'Diagnostic Repair Valuation'}
                </span>
                <p className="text-lg font-extrabold font-mono text-white">
                  {Number(boost.boosted_value_egp).toLocaleString()} EGP{' '}
                  {boost.boost_egp > 0 && (
                    <span className="text-xs text-emerald-300 font-semibold">
                      (+{Number(boost.boost_egp).toLocaleString()} EGP vs {Number(boost.standard_value_egp).toLocaleString()} EGP unverified)
                    </span>
                  )}
                </p>
                <p className="text-[11px] text-slate-300">{boost.label}</p>
              </div>
              {boost.eligible && (
                <button
                  type="button"
                  disabled={claiming}
                  onClick={handleClaimBoostedTradeIn}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 shadow-lg"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                  {claiming ? 'Applying…' : 'Apply Credit to Cart'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Linked Vault Serial + Hash */}
        <div className="space-y-2.5 p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              SHA-256 Digest
            </span>
            <CopyHashChip hash={certificate.verification_hash} length={16} />
          </div>
          {certificate.linked_serial_number && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
              <span className="text-slate-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                Saved in My Vault
              </span>
              <span className="font-mono font-semibold text-cyan-300">
                {certificate.linked_serial_number} ({certificate.linked_device_status || 'CLEAN'})
              </span>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-slate-400">
            <span>Issued By: {certificate.issuer_masked}</span>
            <span className="font-mono text-[11px]">{certificate.issued_at_iso}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 print:hidden">
          <button
            type="button"
            onClick={copyLink}
            className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold transition-colors"
          >
            <Copy className="w-4 h-4 text-cyan-400" />
            Copy Verify Link
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white text-xs font-bold shadow-lg transition-all"
          >
            <Printer className="w-4 h-4" />
            Print Certificate
          </button>
        </div>
      </div>
    </div>
  );
}
