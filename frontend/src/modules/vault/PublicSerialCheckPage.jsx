import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  Award,
  CheckCircle2,
  Link2,
  Search,
  ShieldAlert,
  ShieldCheck,
  Clock,
  AlertOctagon,
} from 'lucide-react';
import api from '../../api/client';
import StatusBadge from '../../components/StatusBadge';
import CopyHashChip from '../../components/CopyHashChip';
import { ProToolsHubBar } from '../../components/HubSubNav';

const SAMPLE_SERIALS = [
  { serial: 'PS5-EG-2026-50110', label: 'PS5 Slim (Player Demo)' },
  { serial: 'PS5-EG-2025-88412', label: 'PS5 Slim (Clean)' },
  { serial: 'PS5-EG-2024-99104', label: 'PS5 Digital (Stolen Alert)' },
  { serial: 'DS5-EG-2025-77301', label: 'DualSense Edge (With Gamepad Cert)' },
];

export default function PublicSerialCheckPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSerial = searchParams.get('serial') || 'PS5-EG-2024-99104';

  const [serialInput, setSerialInput] = useState(initialSerial);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const checkSerial = async (serial) => {
    const clean = serial.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/vault/public/check/${encodeURIComponent(clean)}`);
      setResult(data);
    } catch {
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const target = searchParams.get('serial') || 'PS5-EG-2024-99104';
    setSerialInput(target);
    checkSerial(target);
  }, [searchParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!serialInput.trim()) return;
    setSearchParams({ serial: serialInput.trim().toUpperCase() });
  };

  const isStolen = result?.status === 'FLAGGED_STOLEN';
  const shareUrl = result?.found
    ? `${window.location.origin}/vault/check?serial=${encodeURIComponent(result.serial_number)}`
    : window.location.href;

  return (
    <div className="max-w-5xl mx-auto px-3.5 sm:px-6 py-5 sm:py-8 space-y-5">
      <ProToolsHubBar />
      {/* Header & Search */}
      <div className="p-6 sm:p-8 rounded-2xl bg-[#111827] border border-slate-800 shadow-xl space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-mono uppercase tracking-wider text-cyan-400">
            PlayGrid EG Anti-Theft Hardware Passport
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Public Console Serial Checker
          </h1>
          <p className="text-sm text-slate-400">
            Verify ownership provenance, theft alerts, warranty status, and linked controller health before buying secondhand hardware.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={serialInput}
              onChange={(e) => setSerialInput(e.target.value)}
              placeholder="Enter Console/Controller Serial (e.g. PS5-EG-2025-88412)"
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#090d16] border border-slate-700 text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white font-semibold text-sm shadow-lg"
          >
            Verify Serial
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 mr-1">Demo Quick-Check:</span>
          {SAMPLE_SERIALS.map((s) => (
            <button
              key={s.serial}
              type="button"
              onClick={() => setSearchParams({ serial: s.serial })}
              className="px-3 py-1.5 rounded-lg bg-[#090d16] border border-slate-700 hover:border-cyan-500/60 text-xs font-mono text-cyan-300 transition-colors"
            >
              {s.serial} <span className="text-slate-400 font-sans">· {s.label}</span>
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="p-10 rounded-2xl bg-[#111827] border border-slate-800 text-center text-slate-400 text-sm">
          Verifying cryptographic SHA-256 ledger…
        </div>
      )}

      {!loading && result && !result.found && (
        <div className="p-8 rounded-2xl bg-[#111827] border border-slate-800 text-center space-y-2">
          <p className="text-lg font-bold text-white">Serial Not Found in Vault</p>
          <p className="text-sm text-slate-400">
            No PlayGrid EG passport is registered for <span className="font-mono text-cyan-300">{result.serial_number}</span>.
          </p>
        </div>
      )}

      {!loading && result && result.found && (
        <div className="space-y-6">
          {/* Passport Status Banner */}
          <div
            className={`p-6 sm:p-8 rounded-2xl border shadow-2xl ${
              isStolen
                ? 'bg-gradient-to-br from-rose-950/70 to-[#111827] border-rose-500/60'
                : 'bg-gradient-to-br from-emerald-950/40 to-[#111827] border-emerald-500/40'
            }`}
          >
            <div className="grid md:grid-cols-4 gap-6 items-center">
              <div className="md:col-span-3 space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  {isStolen ? (
                    <ShieldAlert className="w-8 h-8 text-rose-400 animate-pulse" />
                  ) : (
                    <ShieldCheck className="w-8 h-8 text-emerald-400" />
                  )}
                  <div>
                    <p className="text-xs font-mono text-slate-400">{result.serial_number}</p>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                      {result.model_name}
                    </h2>
                  </div>
                  <StatusBadge status={result.status} />
                </div>

                {isStolen && (
                  <div className="p-4 rounded-xl bg-rose-950/80 border border-rose-500/50 text-xs text-rose-100 space-y-1">
                    <p className="font-bold flex items-center gap-1.5 text-rose-300 uppercase">
                      <AlertOctagon className="w-4 h-4" />
                      Active Theft Alert — Do Not Purchase
                    </p>
                    <p>{result.incident_notes}</p>
                    {result.police_report_ref && (
                      <p className="font-mono text-rose-300">Police Ref: {result.police_report_ref}</p>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#090d16]/80 border border-slate-800">
                    <span className="text-slate-400 block">Device Type</span>
                    <span className="font-semibold text-white mt-0.5 block">{result.device_type}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#090d16]/80 border border-slate-800">
                    <span className="text-slate-400 block">Verified Owner</span>
                    <span className="font-mono text-cyan-300 mt-0.5 block">{result.owner_masked}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#090d16]/80 border border-slate-800">
                    <span className="text-slate-400 block">Warranty</span>
                    <span className={`font-semibold mt-0.5 block ${result.warranty_active ? 'text-emerald-300' : 'text-slate-400'}`}>
                      {result.warranty_active ? `Active (${result.warranty_expiry})` : 'Expired / N/A'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#090d16]/80 border border-slate-800">
                    <span className="text-slate-400 block">Ledger Integrity</span>
                    <span className={`font-semibold mt-0.5 flex items-center gap-1 ${result.chain_verified ? 'text-emerald-300' : 'text-rose-400'}`}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {result.chain_verified ? 'SHA-256 Valid' : 'Tamper Alert'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-white text-slate-900 justify-self-center md:justify-self-end">
                <QRCodeSVG value={shareUrl} size={116} />
                <span className="text-[10px] font-mono font-bold mt-2 uppercase">Passport QR</span>
              </div>
            </div>
          </div>

          {/* Linked Gamepad Diagnostic Certificates */}
          {result.linked_certificates?.length > 0 && (
            <div className="p-6 rounded-2xl bg-[#111827] border border-cyan-500/30 space-y-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-cyan-400" />
                Linked Gamepad Diagnostic Certificates
              </h3>
              <div className="grid sm:grid-cols-2 gap-3">
                {result.linked_certificates.map((cert) => (
                  <Link
                    key={cert.cert_code}
                    to={`/verify-cert/${cert.cert_code}`}
                    className="p-4 rounded-xl bg-[#090d16] border border-slate-800 hover:border-cyan-500/50 transition-colors flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-mono text-xs text-cyan-300 font-bold">{cert.cert_code}</p>
                      <p className="text-sm font-semibold text-white mt-0.5">{cert.controller_name}</p>
                      <p className="text-xs text-slate-400 mt-1">
                        Score: {cert.health_score}/100 · Max Drift: {Math.max(cert.left_drift_pct, cert.right_drift_pct)}%
                      </p>
                    </div>
                    <StatusBadge status={cert.health_grade} />
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Cryptographic Hash-Chain Timeline */}
          <div className="p-6 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Link2 className="w-5 h-5 text-violet-400" />
              Cryptographic Hash-Chained Event History ({result.events.length} Blocks)
            </h3>
            <div className="space-y-3">
              {result.events.map((ev) => (
                <div
                  key={ev.id}
                  className="p-4 rounded-xl bg-[#090d16] border border-slate-800 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-violet-500/20 border border-violet-500/30 font-mono text-[11px] font-bold text-violet-300">
                        BLOCK #{ev.id}
                      </span>
                      <span className="text-sm font-bold text-white">{ev.event_type}</span>
                    </div>
                    <span className="text-xs font-mono text-slate-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {ev.event_timestamp_iso}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-slate-300 bg-slate-900/70 p-2.5 rounded-lg border border-slate-800/80 break-all">
                    {ev.payload_json}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <CopyHashChip label="Prev" hash={ev.prev_hash} length={10} />
                    <CopyHashChip label="SHA-256" hash={ev.current_hash} length={14} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
