import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Award, Search, ShieldCheck, Link as LinkIcon, ArrowLeft } from 'lucide-react';
import api from '../../api/client';
import StatusBadge from '../../components/StatusBadge';
import CopyHashChip from '../../components/CopyHashChip';

export default function VerifyCertPage() {
  const { certCode } = useParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState(certCode || 'PG-CERT-DEMO01');
  const [cert, setCert] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchCertificate = async (code) => {
    if (!code?.trim()) return;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/gamepad/certificates/${encodeURIComponent(code.trim().toUpperCase())}`);
      setCert(data);
    } catch (err) {
      setCert(null);
      setError(err.response?.data?.detail || 'Certificate not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const target = certCode || 'PG-CERT-DEMO01';
    setQuery(target);
    fetchCertificate(target);
  }, [certCode]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/verify-cert/${query.trim().toUpperCase()}`);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/gamepad-lab"
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-cyan-300 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Live Gamepad Lab
        </Link>
        <button
          type="button"
          onClick={() => navigate('/verify-cert/PG-CERT-DEMO01')}
          className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 font-mono"
        >
          Try PG-CERT-DEMO01
        </button>
      </div>

      <form onSubmit={handleSearch} className="flex gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter Certificate Code (e.g. PG-CERT-DEMO01)"
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#111827] border border-slate-700 text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white text-sm font-semibold"
        >
          Verify
        </button>
      </form>

      {loading && (
        <div className="p-10 text-center rounded-2xl bg-[#111827] border border-slate-800 text-slate-400">
          Verifying diagnostic signature…
        </div>
      )}

      {error && !loading && (
        <div className="p-8 text-center rounded-2xl bg-rose-950/30 border border-rose-500/40 text-rose-200">
          {error}
        </div>
      )}

      {cert && !loading && (
        <div className="rounded-2xl bg-[#111827] border border-cyan-500/40 p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center">
                <Award className="w-6 h-6 text-cyan-400" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-emerald-400 font-semibold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  Authentic PlayGrid Diagnostic Seal
                </p>
                <h1 className="text-xl sm:text-2xl font-extrabold text-white mt-0.5">
                  {cert.controller_name}
                </h1>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <StatusBadge status={cert.health_grade} />
              <span className="font-mono text-sm text-cyan-300 font-bold">{cert.cert_code}</span>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-6 items-center">
            <div className="sm:col-span-2 grid grid-cols-2 gap-3.5">
              <div className="p-4 rounded-xl bg-[#090d16] border border-slate-800">
                <p className="text-xs text-slate-400">Health Score</p>
                <p className="text-2xl font-mono font-bold text-cyan-300 mt-1">{cert.health_score}/100</p>
              </div>
              <div className="p-4 rounded-xl bg-[#090d16] border border-slate-800">
                <p className="text-xs text-slate-400">Buttons Verified</p>
                <p className="text-2xl font-mono font-bold text-emerald-300 mt-1">
                  {cert.buttons_tested_count}/{cert.total_buttons_count}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#090d16] border border-slate-800">
                <p className="text-xs text-slate-400">Left / Right Drift</p>
                <p className="text-base font-mono font-bold text-white mt-1">
                  L {cert.left_drift_pct}% · R {cert.right_drift_pct}%
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#090d16] border border-slate-800">
                <p className="text-xs text-slate-400">L2 / R2 Peak Pressure</p>
                <p className="text-base font-mono font-bold text-violet-300 mt-1">
                  {cert.l2_max_pressure}% · {cert.r2_max_pressure}%
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white flex flex-col items-center justify-center text-slate-900">
              <QRCodeSVG value={window.location.href} size={128} />
              <span className="text-[10px] font-mono font-bold mt-2 uppercase">Verified QR</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#090d16] border border-slate-800 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-slate-400">Verification Hash</span>
              <CopyHashChip hash={cert.verification_hash} length={20} />
            </div>
            {cert.linked_serial_number && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <LinkIcon className="w-3.5 h-3.5 text-cyan-400" />
                  Linked Console Vault Passport
                </span>
                <Link
                  to={`/vault/check?serial=${cert.linked_serial_number}`}
                  className="font-mono font-semibold text-cyan-300 hover:underline"
                >
                  {cert.linked_serial_number} ({cert.linked_device_status || 'CLEAN'}) &rarr;
                </Link>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-slate-400">
              <span>Tester: {cert.issuer_masked} · Connection: {cert.connection_type}</span>
              <span className="font-mono">{cert.issued_at_iso}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
