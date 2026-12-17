import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRightLeft, Check, RefreshCw, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { apiErrorMessage, listTradeIns, reviewTradeIn } from './adminBiApi';
import { BUTTON_CLASS, EmptyState, ErrorState, LoadingState, Panel, Pill, formatDate, formatEGP } from './ui';

const FILTERS = ['PENDING_INSPECTION', 'QUOTED', 'APPROVED', 'REJECTED'];

export default function TradeInsTab() {
  const { showToast } = useToast();
  const [status, setStatus] = useState('PENDING_INSPECTION');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await listTradeIns({ status }));
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to load trade-in queue.'));
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const decide = async (item, nextStatus) => {
    setBusyId(item.id);
    try {
      await reviewTradeIn(item.id, {
        status: nextStatus,
        admin_notes: nextStatus === 'APPROVED' ? 'Inspected & accepted by PlayGrid QA.' : 'Failed physical inspection.',
      });
      showToast(`${item.quote_code} ${nextStatus.toLowerCase()}`, nextStatus === 'APPROVED' ? 'success' : 'warning');
      load();
    } catch (err) {
      showToast(apiErrorMessage(err, 'Review failed.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Panel
      title="Trade-In Approval Queue"
      subtitle="Customer quotes redeemed at checkout await physical inspection"
      icon={ArrowRightLeft}
      actions={
        <>
          <div className="flex flex-wrap gap-1 rounded-xl bg-[#090d16] p-1 border border-slate-800">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setStatus(f)}
                className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold ${
                  status === f ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400'
                }`}
              >
                {f.replace(/_/g, ' ')}
                {data?.counts?.[f] != null ? ` (${data.counts[f]})` : ''}
              </button>
            ))}
          </div>
          <button type="button" onClick={load} disabled={loading} className={BUTTON_CLASS} aria-label="Refresh">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </>
      }
    >
      {error && <ErrorState message={error} onRetry={load} />}
      {!error && !data && <LoadingState />}
      {!error && data && data.items.length === 0 && <EmptyState>No trade-ins in this state.</EmptyState>}
      {!error && data && data.items.length > 0 && (
        <div className="space-y-2.5">
          {data.items.map((q) => (
            <div
              key={q.id}
              className="p-3.5 rounded-xl bg-[#090d16] border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-mono font-bold text-cyan-300">{q.quote_code}</p>
                <p className="text-xs text-white font-semibold truncate">
                  {q.device_model} · {q.condition_grade}
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {q.customer_name} {q.customer_email && `· ${q.customer_email}`} · {formatDate(q.created_at)}
                </p>
                {q.cert_code && (
                  <p className="text-[11px] font-mono text-emerald-300">
                    Cert {q.cert_code} · Grade {q.cert_health_grade} · drift {q.cert_max_drift_pct}%
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between md:justify-end gap-3">
                <div className="text-right">
                  <p className="text-sm font-mono font-extrabold text-emerald-300">{formatEGP(q.trade_in_value_egp)}</p>
                  <Pill value={q.status} />
                </div>
                {q.status === 'PENDING_INSPECTION' && (
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={busyId === q.id}
                      onClick={() => decide(q, 'APPROVED')}
                      className="min-w-[44px] min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center"
                      aria-label={`Approve ${q.quote_code}`}
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === q.id}
                      onClick={() => decide(q, 'REJECTED')}
                      className="min-w-[44px] min-h-[44px] rounded-xl bg-rose-500/20 border border-rose-500/50 text-rose-300 flex items-center justify-center"
                      aria-label={`Reject ${q.quote_code}`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}
