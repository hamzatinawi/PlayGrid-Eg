import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  Download,
  Lock,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Skull,
  Undo2,
  Link2,
} from 'lucide-react';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import CopyHashChip from '../../components/CopyHashChip';

export default function AdminSecurityPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('integrity'); // 'integrity' | 'audit'

  // Integrity state
  const [chainReport, setChainReport] = useState(null);
  const [verifying, setVerifying] = useState(false);

  // Audit state
  const [auditData, setAuditData] = useState({ total: 0, items: [], stats: {} });
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [expandedRow, setExpandedRow] = useState(null);

  const runIntegrityCheck = useCallback(async () => {
    setVerifying(true);
    try {
      const { data } = await api.get('/vault/admin/verify-integrity');
      setChainReport(data);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Integrity check failed.', 'error');
    } finally {
      setVerifying(false);
    }
  }, [showToast]);

  const fetchAuditLogs = useCallback(async () => {
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (actionFilter.trim()) params.action = actionFilter.trim();
      const { data } = await api.get('/audit-logs', { params });
      setAuditData(data);
    } catch {
      showToast('Failed to fetch audit trail.', 'error');
    }
  }, [search, actionFilter, showToast]);

  useEffect(() => {
    runIntegrityCheck();
    fetchAuditLogs();
  }, [runIntegrityCheck, fetchAuditLogs]);

  const handleSimulateTamper = async () => {
    try {
      const { data } = await api.post('/vault/admin/demo-tamper', {});
      showToast(data.message, 'warning');
      await runIntegrityCheck();
      await fetchAuditLogs();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Tamper simulation failed.', 'error');
    }
  };

  const handleRestoreChain = async () => {
    try {
      const { data } = await api.post('/vault/admin/demo-restore');
      showToast(data.message, 'success');
      await runIntegrityCheck();
      await fetchAuditLogs();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Restore failed.', 'error');
    }
  };

  const handleExportCsv = async () => {
    try {
      const response = await api.get('/audit-logs/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'playgrid_audit_logs.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast('Audit trail CSV exported.', 'success');
    } catch {
      showToast('CSV export failed.', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-[#111827] border border-slate-800">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-amber-400">
            Super Admin Security Perimeter
          </span>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2 mt-0.5">
            <Lock className="w-6 h-6 text-cyan-400" />
            Cryptographic Integrity &amp; Audit Center
          </h1>
        </div>

        <div className="inline-flex rounded-xl bg-[#090d16] p-1 border border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('integrity')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'integrity'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Hash-Chain Integrity Lab
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'audit'
                ? 'bg-violet-500/20 text-violet-300 border border-violet-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Enterprise Audit Trail ({auditData.total})
          </button>
        </div>
      </div>

      {/* TAB 1: Hash-Chain Verifier + Tamper Demo */}
      {activeTab === 'integrity' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-3 gap-6">
            <div
              className={`lg:col-span-2 p-6 rounded-2xl border flex flex-col justify-between gap-4 ${
                chainReport?.is_valid
                  ? 'bg-emerald-950/25 border-emerald-500/40'
                  : 'bg-rose-950/35 border-rose-500/60'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {chainReport?.is_valid ? (
                    <ShieldCheck className="w-9 h-9 text-emerald-400" />
                  ) : (
                    <ShieldAlert className="w-9 h-9 text-rose-400 animate-pulse" />
                  )}
                  <div>
                    <h2 className="text-xl font-extrabold text-white">
                      {chainReport?.is_valid
                        ? 'Ledger 100% Authentic (Zero Tampering)'
                        : `CRYPTOGRAPHIC TAMPER DETECTED (${chainReport?.broken_count || 0} Broken Block)`}
                    </h2>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Checked {chainReport?.total_events_checked ?? 0} sequential SHA-256 blocks ·{' '}
                      {chainReport?.valid_events_count ?? 0} valid
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={runIntegrityCheck}
                  disabled={verifying}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-cyan-300"
                >
                  <RefreshCw className={`w-4 h-4 ${verifying ? 'animate-spin' : ''}`} />
                  Verify Full Ledger Integrity
                </button>
              </div>

              {chainReport?.tampered_events?.length > 0 && (
                <div className="space-y-3">
                  {chainReport.tampered_events.map((t) => (
                    <div
                      key={t.event_id}
                      className="p-4 rounded-xl bg-rose-950/80 border border-rose-500/60 text-xs space-y-2"
                    >
                      <p className="font-bold text-rose-300 flex items-center gap-1.5">
                        <AlertOctagon className="w-4 h-4" />
                        Compromised Block #{t.event_id} ({t.device_serial} · {t.event_type}) — {t.reason}
                      </p>
                      <div className="grid sm:grid-cols-2 gap-2 font-mono">
                        <div className="p-2 rounded bg-black/40 border border-emerald-500/30">
                          <span className="text-emerald-300 block mb-1">Recomputed SHA-256 (Actual Payload):</span>
                          <span className="text-slate-200 break-all">{t.expected_hash}</span>
                        </div>
                        <div className="p-2 rounded bg-black/40 border border-rose-500/40">
                          <span className="text-rose-300 block mb-1">Stored SHA-256 (Ledger Seal):</span>
                          <span className="text-slate-200 break-all">{t.stored_hash}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Live Tamper Detection Lab (Demo Controls) */}
            <div className="p-6 rounded-2xl bg-[#111827] border border-amber-500/40 space-y-4">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400">
                  Live Tamper Detection Lab (Demo)
                </span>
                <h3 className="text-base font-bold text-white mt-0.5">
                  Simulate Direct SQL Attack
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Injects an unauthorized raw-SQL <code className="text-amber-300">UPDATE</code> into <code className="text-cyan-300">vault_events</code> without re-signing the SHA-256 chain.
                </p>
              </div>
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleSimulateTamper}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg"
                >
                  <Skull className="w-4 h-4" />
                  Simulate Raw-SQL Tamper Attack
                </button>
                <button
                  type="button"
                  onClick={handleRestoreChain}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold"
                >
                  <Undo2 className="w-4 h-4" />
                  Restore Authentic Ledger
                </button>
              </div>
            </div>
          </div>

          {/* Visual Hash-Chain Block Explorer */}
          <div className="p-6 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Link2 className="w-5 h-5 text-cyan-400" />
              Global Sequential Vault Ledger ({chainReport?.blocks?.length || 0} Blocks)
            </h3>
            <div className="space-y-3">
              {(chainReport?.blocks || []).map((b) => (
                <div
                  key={b.event_id}
                  className={`p-4 rounded-xl border transition-all ${
                    b.is_valid
                      ? 'bg-[#090d16] border-slate-800'
                      : 'bg-rose-950/40 border-rose-500/70 shadow-[0_0_25px_rgba(244,63,94,0.2)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      {b.is_valid ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <AlertOctagon className="w-4 h-4 text-rose-400" />
                      )}
                      <span className="font-mono text-xs font-bold text-white">
                        BLOCK #{b.event_id}
                      </span>
                      <span className="text-xs font-mono text-cyan-300">{b.device_serial}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-[11px] font-semibold text-slate-200">
                        {b.event_type}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">{b.event_timestamp_iso}</span>
                  </div>
                  <p className="text-xs font-mono text-slate-400 mb-2 break-all">{b.payload_preview}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <CopyHashChip label="Prev" hash={b.prev_hash} length={10} />
                    <span className="text-slate-600">&rarr;</span>
                    <CopyHashChip label="Stored" hash={b.stored_hash} length={12} />
                    {!b.is_valid && (
                      <CopyHashChip label="Recomputed" hash={b.recomputed_hash} length={12} />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Enterprise Audit Trail */}
      {activeTab === 'audit' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-[#111827] border border-slate-800">
              <p className="text-xs text-slate-400">Total Audit Events</p>
              <p className="text-2xl font-mono font-bold text-white mt-1">{auditData.stats?.total_events || 0}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#111827] border border-slate-800">
              <p className="text-xs text-slate-400">Failed Logins</p>
              <p className="text-2xl font-mono font-bold text-amber-300 mt-1">{auditData.stats?.failed_logins || 0}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#111827] border border-slate-800">
              <p className="text-xs text-slate-400">RBAC Access Denials</p>
              <p className="text-2xl font-mono font-bold text-rose-400 mt-1">{auditData.stats?.rbac_denials || 0}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#111827] border border-slate-800">
              <p className="text-xs text-slate-400">Tamper Alerts</p>
              <p className="text-2xl font-mono font-bold text-cyan-300 mt-1">{auditData.stats?.tamper_alerts || 0}</p>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 justify-between">
              <div className="flex flex-1 gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search actor email, action, or entity…"
                    className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#090d16] border border-slate-700 text-xs text-white"
                  />
                </div>
                <input
                  type="text"
                  value={actionFilter}
                  onChange={(e) => setActionFilter(e.target.value)}
                  placeholder="Exact Action (optional)"
                  className="w-48 px-3 py-2 rounded-xl bg-[#090d16] border border-slate-700 text-xs font-mono text-white"
                />
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25 text-xs font-semibold"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400 uppercase font-mono">
                  <tr>
                    <th className="py-3 px-2">ID</th>
                    <th className="py-3 px-2">Actor</th>
                    <th className="py-3 px-2">Role</th>
                    <th className="py-3 px-2">Action</th>
                    <th className="py-3 px-2">Entity</th>
                    <th className="py-3 px-2">IP</th>
                    <th className="py-3 px-2">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {auditData.items.map((row) => (
                    <React.Fragment key={row.id}>
                      <tr
                        onClick={() => setExpandedRow(expandedRow === row.id ? null : row.id)}
                        className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-2 font-mono text-slate-400">#{row.id}</td>
                        <td className="py-3 px-2 text-slate-200">{row.actor_email}</td>
                        <td className="py-3 px-2 font-mono text-violet-300">{row.actor_role}</td>
                        <td className="py-3 px-2 font-mono font-semibold text-cyan-300">{row.action}</td>
                        <td className="py-3 px-2 font-mono text-slate-300">
                          {row.entity_type}:{row.entity_id}
                        </td>
                        <td className="py-3 px-2 font-mono text-slate-400">{row.ip_address}</td>
                        <td className="py-3 px-2 font-mono text-slate-400">
                          {new Date(row.created_at).toLocaleString()}
                        </td>
                      </tr>
                      {expandedRow === row.id && (
                        <tr className="bg-[#090d16]">
                          <td colSpan={7} className="p-3 font-mono text-[11px] text-emerald-300 break-all">
                            Details JSON: {row.details_json}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
