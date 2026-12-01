import React, { Fragment, useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, Download, RefreshCw, Save, Search, ShoppingBag } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { apiErrorMessage, downloadOrdersCsv, listOrders, updateOrder } from './adminBiApi';
import {
  BUTTON_CLASS,
  EmptyState,
  ErrorState,
  INPUT_CLASS,
  LoadingState,
  Panel,
  Pill,
  formatDate,
  formatEGP,
} from './ui';

const PAGE_SIZE = 15;
const PAYMENT_LABEL = { COD: 'COD', INSTAPAY: 'InstaPay', VODAFONE_CASH: 'Vodafone Cash' };

function OrderDetails({ order }) {
  return (
    <div className="grid md:grid-cols-2 gap-4 p-4 rounded-xl bg-[#090d16] border border-slate-800">
      <div>
        <p className="text-[11px] font-mono uppercase text-slate-500 mb-2">Items</p>
        <ul className="space-y-1.5">
          {order.items.map((it) => (
            <li key={`${it.product_id}-${it.unit_price_egp}`} className="flex justify-between gap-3 text-xs">
              <span className="text-slate-200">
                {it.quantity} × {it.title}
              </span>
              <span className="font-mono text-slate-400">{formatEGP(it.quantity * it.unit_price_egp)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 pt-2 border-t border-slate-800 text-xs space-y-1">
          <p className="flex justify-between text-slate-400">
            <span>Subtotal</span>
            <span className="font-mono">{formatEGP(order.subtotal_egp)}</span>
          </p>
          {order.discount_egp > 0 && (
            <p className="flex justify-between text-emerald-300">
              <span>Discount</span>
              <span className="font-mono">−{formatEGP(order.discount_egp)}</span>
            </p>
          )}
          <p className="flex justify-between text-white font-semibold">
            <span>Total</span>
            <span className="font-mono">{formatEGP(order.total_egp)}</span>
          </p>
          {order.payment_reference && (
            <p className="text-slate-500 font-mono pt-1">Ref: {order.payment_reference}</p>
          )}
        </div>
      </div>
      <div>
        <p className="text-[11px] font-mono uppercase text-slate-500 mb-2">Timeline</p>
        <ol className="space-y-2 border-l border-slate-700 pl-3">
          {order.timeline.map((ev, i) => (
            <li key={`${ev.status}-${i}`} className="text-xs">
              <div className="flex items-center gap-2">
                <Pill value={ev.status} />
                <span className="text-slate-500">{formatDate(ev.created_at)}</span>
              </div>
              {ev.note && <p className="text-slate-400 mt-0.5">{ev.note}</p>}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export default function OrdersTab() {
  const { showToast } = useToast();
  const [status, setStatus] = useState('');
  const [searchDraft, setSearchDraft] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [pending, setPending] = useState({}); // orderId -> new status
  const [saving, setSaving] = useState(null);
  const [exporting, setExporting] = useState(false);

  // Debounce the search box so we don't hit the API on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchDraft.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(t);
  }, [searchDraft]);

  const filters = useCallback(() => {
    const params = {};
    if (status) params.status = status;
    if (search) params.search = search;
    return params;
  }, [status, search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await listOrders({ ...filters(), limit: PAGE_SIZE, offset: page * PAGE_SIZE }));
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to load orders.'));
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    load();
  }, [load]);

  const saveStatus = async (order) => {
    const next = pending[order.id];
    if (!next || next === order.status) return;
    setSaving(order.id);
    try {
      const updated = await updateOrder(order.id, { status: next, note: `Status changed to ${next} from Admin BI` });
      setData((d) => ({ ...d, items: d.items.map((o) => (o.id === order.id ? updated : o)) }));
      setPending(({ [order.id]: _, ...rest }) => rest);
      showToast(`${order.order_number} → ${next}`, 'success');
    } catch (err) {
      showToast(apiErrorMessage(err, 'Status update failed.'), 'error');
    } finally {
      setSaving(null);
    }
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      await downloadOrdersCsv(filters());
      showToast('Orders CSV exported.', 'success');
    } catch (err) {
      showToast(apiErrorMessage(err, 'CSV export failed.'), 'error');
    } finally {
      setExporting(false);
    }
  };

  const total = data?.total || 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const statuses = data?.statuses || [];

  return (
    <Panel
      title="Orders management"
      subtitle={`${total} order${total === 1 ? '' : 's'}${status ? ` · ${status.replace(/_/g, ' ')}` : ''}${search ? ` · “${search}”` : ''}`}
      icon={ShoppingBag}
      actions={
        <>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              placeholder="Order #, customer, email, ref…"
              aria-label="Search orders"
              className={`${INPUT_CLASS} pl-8 w-56`}
            />
          </div>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(0);
            }}
            aria-label="Filter by status"
            className={INPUT_CLASS}
          >
            <option value="">All statuses</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
          <button type="button" onClick={load} disabled={loading} className={BUTTON_CLASS} aria-label="Refresh">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button type="button" onClick={exportCsv} disabled={exporting || total === 0} className={BUTTON_CLASS}>
            <Download className="w-3.5 h-3.5" />
            {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
        </>
      }
    >
      {error && <ErrorState message={error} onRetry={load} />}
      {!error && !data && <LoadingState />}
      {!error && data && data.items.length === 0 && <EmptyState>No orders match these filters.</EmptyState>}
      {!error && data && data.items.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-left text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-2 w-6" aria-label="Expand" />
                  <th className="py-2 pr-4 font-semibold">Order</th>
                  <th className="py-2 pr-4 font-semibold">Date</th>
                  <th className="py-2 pr-4 font-semibold">Customer</th>
                  <th className="py-2 pr-4 font-semibold">Payment</th>
                  <th className="py-2 pr-4 font-semibold text-right">Total</th>
                  <th className="py-2 pr-4 font-semibold">Status</th>
                  <th className="py-2 font-semibold">Change status</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((o) => {
                  const isOpen = expanded === o.id;
                  const next = pending[o.id] ?? o.status;
                  return (
                    <Fragment key={o.id}>
                      <tr className="border-b border-slate-800/60">
                        <td className="py-2 pr-2">
                          <button
                            type="button"
                            onClick={() => setExpanded(isOpen ? null : o.id)}
                            aria-expanded={isOpen}
                            aria-label={`Toggle details for ${o.order_number}`}
                            className="text-slate-400 hover:text-white"
                          >
                            {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                          </button>
                        </td>
                        <td className="py-2 pr-4 font-mono text-cyan-300 whitespace-nowrap">{o.order_number}</td>
                        <td className="py-2 pr-4 text-slate-400 whitespace-nowrap">{formatDate(o.created_at)}</td>
                        <td className="py-2 pr-4">
                          <p className="text-slate-100">{o.customer_name || '—'}</p>
                          <p className="text-slate-500">
                            {o.customer_email}
                            {o.customer_city ? ` · ${o.customer_city}` : ''}
                          </p>
                        </td>
                        <td className="py-2 pr-4 text-slate-300 whitespace-nowrap">
                          {PAYMENT_LABEL[o.payment_method] || o.payment_method}
                        </td>
                        <td className="py-2 pr-4 text-right font-mono text-slate-100 whitespace-nowrap">
                          {formatEGP(o.total_egp)}
                        </td>
                        <td className="py-2 pr-4">
                          <Pill value={o.status} />
                        </td>
                        <td className="py-2">
                          <div className="flex items-center gap-1.5">
                            <select
                              value={next}
                              onChange={(e) => setPending((p) => ({ ...p, [o.id]: e.target.value }))}
                              aria-label={`New status for ${o.order_number}`}
                              className={`${INPUT_CLASS} py-1.5`}
                            >
                              {statuses.map((s) => (
                                <option key={s} value={s}>
                                  {s.replace(/_/g, ' ')}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => saveStatus(o)}
                              disabled={next === o.status || saving === o.id}
                              className={`${BUTTON_CLASS} py-1.5`}
                              aria-label={`Save status for ${o.order_number}`}
                            >
                              <Save className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="border-b border-slate-800/60">
                          <td />
                          <td colSpan={7} className="py-3">
                            <OrderDetails order={o} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between gap-3 mt-4 text-xs text-slate-400">
            <span>
              Page {page + 1} of {pages}
            </span>
            <div className="flex gap-2">
              <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className={BUTTON_CLASS}>
                Previous
              </button>
              <button
                type="button"
                disabled={page + 1 >= pages}
                onClick={() => setPage((p) => p + 1)}
                className={BUTTON_CLASS}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </Panel>
  );
}
