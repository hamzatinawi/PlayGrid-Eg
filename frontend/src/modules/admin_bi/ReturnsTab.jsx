import React, { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, Ban, Banknote, RefreshCw, Undo2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { apiErrorMessage, listReturns, updateReturn } from './adminBiApi';
import { BUTTON_CLASS, EmptyState, ErrorState, INPUT_CLASS, LoadingState, Panel, Pill, formatDate, formatEGP } from './ui';

const ACTIONS = [
  { status: 'APPROVED', label: 'Approve', icon: BadgeCheck, cls: 'text-cyan-300' },
  { status: 'REJECTED', label: 'Reject', icon: Ban, cls: 'text-rose-300' },
  { status: 'REFUNDED', label: 'Mark refunded', icon: Banknote, cls: 'text-fuchsia-300' },
];

function ReturnCard({ item, onUpdated }) {
  const { showToast } = useToast();
  const [notes, setNotes] = useState(item.admin_notes || '');
  const [busy, setBusy] = useState('');

  const act = async (status) => {
    if (status === 'REFUNDED' && !window.confirm(`Mark ${item.order_number} as refunded? It will be removed from revenue.`)) {
      return;
    }
    setBusy(status);
    try {
      const updated = await updateReturn(item.id, { status, admin_notes: notes.trim() });
      onUpdated(updated);
      showToast(`Return #${item.id} → ${status}`, 'success');
    } catch (err) {
      showToast(apiErrorMessage(err, 'Return update failed.'), 'error');
    } finally {
      setBusy('');
    }
  };

  const closed = item.status === 'REFUNDED' || item.status === 'REJECTED';

  return (
    <article className="p-4 rounded-xl bg-[#090d16] border border-slate-800 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-mono text-cyan-300">
            Return #{item.id} · {item.order_number}
          </p>
          <p className="text-sm text-slate-100 font-semibold mt-0.5">{item.customer_name || item.customer_email}</p>
          <p className="text-[11px] text-slate-500">
            {item.customer_email} · {formatDate(item.created_at)} · Order {formatEGP(item.order_total_egp)}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Pill value={item.status} />
          {item.order_status && <Pill value={item.order_status} />}
        </div>
      </div>

      <p className="text-xs text-slate-300 leading-relaxed" dir="auto">
        <span className="text-slate-500">Reason: </span>
        {item.reason}
      </p>

      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        rows={2}
        maxLength={2000}
        disabled={closed}
        placeholder="Admin notes (sent with the decision)…"
        aria-label={`Admin notes for return ${item.id}`}
        className={`${INPUT_CLASS} w-full resize-y disabled:opacity-60`}
        dir="auto"
      />

      <div className="flex flex-wrap gap-2">
        {ACTIONS.map(({ status, label, icon: Icon, cls }) => (
          <button
            key={status}
            type="button"
            onClick={() => act(status)}
            disabled={Boolean(busy) || item.status === status || closed}
            className={`${BUTTON_CLASS} ${cls}`}
          >
            <Icon className="w-3.5 h-3.5" />
            {busy === status ? 'Saving…' : label}
          </button>
        ))}
      </div>
    </article>
  );
}

export default function ReturnsTab() {
  const [status, setStatus] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await listReturns(status ? { status, limit: 100 } : { limit: 100 }));
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to load returns.'));
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  // Re-fetch after a decision so counts and filtered lists stay correct.
  const onUpdated = () => load();

  const counts = data?.counts || {};
  const allCount = Object.values(counts).reduce((a, b) => a + b, 0);
  const filters = [{ id: '', label: 'All', count: allCount }, ...(data?.statuses || []).map((s) => ({ id: s, label: s, count: counts[s] || 0 }))];

  return (
    <Panel
      title="Returns & refunds"
      subtitle="Approve, reject or refund customer return requests"
      icon={Undo2}
      actions={
        <>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Filter returns by status">
            {filters.map((f) => (
              <button
                key={f.id || 'all'}
                type="button"
                onClick={() => setStatus(f.id)}
                aria-pressed={status === f.id}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  status === f.id
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    : 'text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                {f.label.charAt(0) + f.label.slice(1).toLowerCase()} ({f.count})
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
      {!error && data && data.items.length === 0 && <EmptyState>No return requests here.</EmptyState>}
      {!error && data && data.items.length > 0 && (
        <div className="grid lg:grid-cols-2 gap-4">
          {data.items.map((item) => (
            <ReturnCard key={`${item.id}-${item.status}`} item={item} onUpdated={onUpdated} />
          ))}
        </div>
      )}
    </Panel>
  );
}
