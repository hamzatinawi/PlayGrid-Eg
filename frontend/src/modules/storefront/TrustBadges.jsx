import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cpu, ExternalLink, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import api from '../../api/client';

/**
 * Displays Serial Vault & Gamepad Lab verification badges on catalog cards and
 * fetches live verification payloads from Role 1 endpoints when `liveFetch` is enabled.
 */
export default function TrustBadges({ product, liveFetch = false, compact = false }) {
  const [liveVault, setLiveVault] = useState(null);
  const [liveCert, setLiveCert] = useState(null);
  const [verifying, setVerifying] = useState(false);

  const serial = product?.linked_serial_number;
  const certCode = product?.linked_cert_code;

  useEffect(() => {
    if (!liveFetch || (!serial && !certCode)) return;
    let cancelled = false;
    setVerifying(true);

    const tasks = [];
    if (serial) {
      tasks.push(
        api
          .get(`/vault/public/check/${encodeURIComponent(serial)}`)
          .then((res) => {
            if (!cancelled) setLiveVault(res.data);
          })
          .catch(() => {})
      );
    }
    if (certCode) {
      tasks.push(
        api
          .get(`/gamepad/certificates/${encodeURIComponent(certCode)}`)
          .then((res) => {
            if (!cancelled) setLiveCert(res.data);
          })
          .catch(() => {})
      );
    }

    Promise.all(tasks).finally(() => {
      if (!cancelled) setVerifying(false);
    });

    return () => {
      cancelled = true;
    };
  }, [liveFetch, serial, certCode]);

  const rawVault = liveVault || product?.vault_badge;
  const vaultData = rawVault && rawVault.found !== false && rawVault.status ? rawVault : null;
  const rawCert = liveCert || product?.gamepad_badge;
  const certData = rawCert && rawCert.cert_code ? rawCert : null;

  if (!vaultData && !certData) {
    if (compact) return null;
    return (
      <div className="p-3.5 rounded-xl bg-[#090d16] border border-slate-800 flex items-center gap-2.5 text-xs text-slate-300">
        <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
        <span>
          <strong className="text-white">Factory Sealed Retail Stock</strong> · {product?.warranty_months || 12}-Month PlayGrid EG Warranty
        </span>
      </div>
    );
  }

  const maxDrift = certData
    ? Math.max(Number(certData.left_drift_pct || 0), Number(certData.right_drift_pct || 0))
    : null;
  const driftText =
    maxDrift === null ? '' : maxDrift === 0 ? '0% Drift' : `${maxDrift.toFixed(1)}% Drift`;
  const isVaultClean = vaultData?.status === 'CLEAN' && vaultData?.chain_verified !== false;

  if (compact) {
    return (
      <div className="flex flex-wrap gap-1.5">
        {vaultData && (
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold border ${
              isVaultClean
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                : 'bg-rose-500/20 text-rose-300 border-rose-500/50'
            }`}
          >
            {isVaultClean ? <ShieldCheck className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
            {isVaultClean ? 'Serial Vault Clean' : 'Vault Alert'}
          </span>
        )}
        {certData && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-cyan-500/15 text-cyan-300 border border-cyan-500/40">
            <Cpu className="w-3 h-3" />
            Gamepad Lab: {driftText}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-mono uppercase tracking-wider text-cyan-400">
          Live Hardware Verification Badges
        </p>
        {verifying && <span className="text-[11px] font-mono text-slate-400">Syncing live status…</span>}
      </div>

      {vaultData && (
        <div
          className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
            isVaultClean
              ? 'bg-emerald-950/30 border-emerald-500/40'
              : 'bg-rose-950/40 border-rose-500/50'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {isVaultClean ? (
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
            )}
            <div>
              <p className="text-xs font-bold text-white">
                {isVaultClean ? 'Serial Vault Clean · SHA-256 Verified' : `Vault Status: ${vaultData.status}`}
              </p>
              <p className="text-[11px] font-mono text-slate-300">
                Serial: {vaultData.serial_number} · Warranty: {vaultData.warranty_active ? 'Active' : 'Store Coverage'}
              </p>
            </div>
          </div>
          <Link
            to={`/vault/check?serial=${encodeURIComponent(vaultData.serial_number)}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 hover:underline"
          >
            Inspect Passport <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {certData && (
        <div className="p-3.5 rounded-xl bg-cyan-950/30 border border-cyan-500/40 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-cyan-400 shrink-0" />
            <div>
              <p className="text-xs font-bold text-white">
                Gamepad Lab: {driftText} · Grade {certData.health_grade} ({certData.health_score}/100)
              </p>
              <p className="text-[11px] font-mono text-slate-300">
                Cert: {certData.cert_code} · L {certData.left_drift_pct}% / R {certData.right_drift_pct}%
              </p>
            </div>
          </div>
          <Link
            to={`/verify-cert/${encodeURIComponent(certData.cert_code)}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:underline"
          >
            Verify QR Cert <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}
