/**
 * Role 3 — Order Details, Live Timeline & PDF Invoice Page (`/orders/:orderId`, protected).
 *
 * - Fetches full order data & `OrderStatusEvent` history from `GET /api/orders/{id}/timeline`.
 * - Renders the visual stepper (`PLACED -> CONFIRMED -> PACKED -> SHIPPED -> DELIVERED`)
 *   plus `RETURN_REQUESTED` handling if triggered via Role 4 return workflows.
 * - Embeds a `QRCodeSVG` verification code and downloads `GET /api/orders/{id}/invoice.pdf`
 *   using Axios `responseType: 'blob'`.
 */
import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  CreditCard,
  Download,
  Gamepad2,
  Loader2,
  MapPin,
  Package,
  RotateCcw,
  ShieldCheck,
  Tag,
  Truck,
  PackageCheck,
  CheckCircle2,
} from 'lucide-react';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import OrderStatusBadge, {
  PAYMENT_METHOD_LABELS,
  formatOrderDate,
} from './OrderStatusBadge';

const STAGE_ICONS = {
  CONFIRMED: CheckCircle2,
  DIAGNOSTIC_VERIFIED: ShieldCheck,
  OUT_FOR_DELIVERY: Truck,
  DELIVERED: PackageCheck,
};

export default function OrderDetailPage() {
  const { orderId } = useParams();
  const { showToast } = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get(`/orders/${orderId}/timeline`)
      .then(({ data }) => {
        if (active) setOrder(data);
      })
      .catch((err) => {
        if (active) {
          const msg = err.response?.data?.detail || 'Could not load order details.';
          setError(typeof msg === 'string' ? msg : 'Could not load order details.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderId]);

  const handleDownloadInvoice = async () => {
    if (!order) return;
    setDownloadingPdf(true);
    try {
      const response = await api.get(`/orders/${order.id}/invoice.pdf`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `PlayGrid-Invoice-${order.id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showToast(`Downloaded PlayGrid-Invoice-${order.id}.pdf`, 'success');
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to download PDF invoice.';
      showToast(typeof msg === 'string' ? msg : 'Failed to download PDF invoice.', 'error');
    } finally {
      setDownloadingPdf(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-slate-400 text-sm flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
        Loading order timeline &amp; receipt…
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="p-8 rounded-2xl bg-rose-950/25 border border-rose-500/40 text-center space-y-4">
          <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
          <h1 className="text-xl font-bold text-white">Order Unavailable</h1>
          <p className="text-sm text-rose-200">{error || 'Order not found.'}</p>
          <Link
            to="/orders"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to My Orders
          </Link>
        </div>
      </div>
    );
  }

  const timelineEvents = order.timeline || [];
  const eventsByStatus = new Map();
  timelineEvents.forEach((evt) => {
    eventsByStatus.set(evt.status, evt);
  });

  const isReturnRequested =
    order.status === 'RETURN_REQUESTED' || eventsByStatus.has('RETURN_REQUESTED');

  const returnEvent = eventsByStatus.get('RETURN_REQUESTED');

  // Backend-computed 4-stage tracking: Confirmed -> Diagnostic Verified -> Out for Delivery -> Delivered
  const trackingStages = order.tracking && order.tracking.length > 0 ? order.tracking : [];
  const STAGE_STATUS_MAP = {
    CONFIRMED: ['CONFIRMED', 'PLACED'],
    DIAGNOSTIC_VERIFIED: ['DIAGNOSTIC_VERIFIED', 'PACKED'],
    OUT_FOR_DELIVERY: ['OUT_FOR_DELIVERY', 'SHIPPED'],
    DELIVERED: ['DELIVERED'],
  };
  const stageEvent = (key) => {
    for (const s of STAGE_STATUS_MAP[key] || []) {
      if (eventsByStatus.has(s)) return eventsByStatus.get(s);
    }
    return null;
  };
  const trackingUrl = `${window.location.origin}/orders/${order.id}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <Link
            to="/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-cyan-300 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to My Orders
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold font-mono text-white">
              {order.order_number}
            </h1>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="text-xs text-slate-400">
            Order #{order.id} · Placed on {formatOrderDate(order.created_at)}
          </p>
        </div>

        <button
          type="button"
          disabled={downloadingPdf}
          onClick={handleDownloadInvoice}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white text-sm font-bold shadow-lg transition-all disabled:opacity-60 self-start md:self-auto"
        >
          {downloadingPdf ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Generating PDF…
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              Download PDF Invoice
            </>
          )}
        </button>
      </div>

      {/* Step-by-Step Visual Order Timeline */}
      <section className="p-6 rounded-2xl bg-[#111827] border border-slate-800 space-y-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Package className="w-5 h-5 text-cyan-400" />
            Live Order Timeline
          </h2>
          <span className="text-[11px] font-mono text-slate-400">
            {timelineEvents.length} recorded status {timelineEvents.length === 1 ? 'event' : 'events'}
          </span>
        </div>

        {/* Horizontal Stepper (Responsive) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {trackingStages.map((stage, idx) => {
            const step = { key: stage.key, label: stage.label };
            const Icon = STAGE_ICONS[stage.key] || Package;
            const matchedEvent = stageEvent(stage.key);
            const isReached = stage.reached;
            const isCurrent = stage.current && order.status !== 'DELIVERED' && !isReturnRequested;
            const isCompleted = isReached && !isCurrent;

            return (
              <div
                key={step.key}
                className={`relative p-4 rounded-xl border transition-all ${
                  isCurrent
                    ? 'bg-cyan-500/10 border-cyan-500/60 shadow-[0_0_24px_rgba(6,182,212,0.14)]'
                    : isReached
                    ? 'bg-emerald-500/10 border-emerald-500/40'
                    : 'bg-[#090d16] border-slate-800/90 opacity-65'
                }`}
              >
                <div className="flex items-center justify-between mb-2.5">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                      isCurrent
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : isReached
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {isCompleted ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                  </div>
                  <span className="text-[10px] font-mono uppercase text-slate-400">
                    Step {idx + 1}
                  </span>
                </div>
                <p className="text-xs font-bold text-white">{step.label}</p>
                {matchedEvent ? (
                  <div className="mt-1.5 space-y-0.5">
                    <p className="text-[10px] font-mono text-cyan-300">
                      {formatOrderDate(matchedEvent.created_at)}
                    </p>
                    {matchedEvent.note && (
                      <p className="text-[11px] text-slate-300 leading-snug">{matchedEvent.note}</p>
                    )}
                  </div>
                ) : (
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    {isReached ? 'Completed' : 'Pending'}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Return Requested Banner (if applicable) */}
        {isReturnRequested && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/40 flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-rose-500/20 text-rose-300 flex items-center justify-center shrink-0">
              <RotateCcw className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-bold text-rose-200 uppercase font-mono">
                  Return Requested
                </p>
                {returnEvent && (
                  <span className="text-[10px] font-mono text-rose-300">
                    {formatOrderDate(returnEvent.created_at)}
                  </span>
                )}
              </div>
              <p className="text-xs text-rose-100">
                {returnEvent?.note || 'A return request has been logged for this order.'}
              </p>
            </div>
          </div>
        )}

        {/* Detailed Event Log */}
        {timelineEvents.length > 0 && (
          <div className="pt-4 border-t border-slate-800 space-y-2.5">
            <p className="text-xs font-semibold text-slate-400 uppercase font-mono">
              Chronological Event History
            </p>
            <div className="space-y-2">
              {timelineEvents.map((evt) => (
                <div
                  key={evt.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-800/80 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <OrderStatusBadge status={evt.status} />
                    <span className="text-slate-200">{evt.note || 'Status updated.'}</span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1 shrink-0">
                    <Clock className="w-3 h-3" />
                    {formatOrderDate(evt.created_at)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Main Details Grid */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Itemized Products + Totals */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl bg-[#111827] border border-slate-800 overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">
                Order Items ({order.item_count})
              </h2>
              <span className="text-xs font-mono text-slate-400">Currency: EGP</span>
            </div>

            <div className="divide-y divide-slate-800/80">
              {(order.items || []).map((item) => (
                <div key={item.id} className="p-4 sm:p-5 flex items-center gap-4">
                  <div className="w-16 h-16 rounded-xl bg-[#090d16] border border-slate-800 overflow-hidden flex items-center justify-center shrink-0">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.product_title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <Gamepad2 className="w-7 h-7 text-slate-600" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-cyan-300">
                        {item.platform}
                      </span>
                      <span className="text-[11px] font-mono text-violet-300">{item.category}</span>
                    </div>
                    <p className="text-sm font-bold text-white truncate">{item.product_title}</p>
                    <p className="text-xs text-slate-400">
                      {item.quantity} ×{' '}
                      <span className="font-mono text-slate-200">
                        {Number(item.unit_price_egp).toLocaleString()} EGP
                      </span>
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-sm font-extrabold font-mono text-emerald-300">
                      {Number(item.line_total_egp).toLocaleString()} EGP
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-5 bg-[#0d1320] border-t border-slate-800 space-y-2 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>Subtotal</span>
                <span className="font-mono">{Number(order.subtotal_egp).toLocaleString()} EGP</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-cyan-400" />
                  Discount {order.coupon_code ? `(${order.coupon_code})` : ''}
                </span>
                <span
                  className={`font-mono ${
                    order.discount_egp > 0 ? 'text-emerald-400 font-semibold' : 'text-slate-500'
                  }`}
                >
                  -{Number(order.discount_egp).toLocaleString()} EGP
                </span>
              </div>
              {order.trade_in_credit_egp > 0 && (
                <div className="flex justify-between text-slate-300">
                  <span>Trade-In Credit ({order.trade_in_quote_code})</span>
                  <span className="font-mono text-emerald-400 font-semibold">
                    -{Number(order.trade_in_credit_egp).toLocaleString()} EGP
                  </span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-800 flex justify-between items-baseline">
                <span className="font-bold text-white">Final Total</span>
                <span className="text-xl font-extrabold font-mono text-cyan-300">
                  {Number(order.total_egp).toLocaleString()} EGP
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: QR Verification + Shipping + Payment */}
        <div className="lg:col-span-5 space-y-5">
          {/* QR Verification Card */}
          <div className="p-5 rounded-2xl bg-[#111827] border border-cyan-500/30 flex flex-col sm:flex-row items-center gap-5 shadow-xl">
            <div className="p-3 rounded-xl bg-white shrink-0 shadow-md">
              <QRCodeSVG value={trackingUrl} size={112} level="M" />
            </div>
            <div className="space-y-1.5 text-center sm:text-left min-w-0">
              <span className="text-[10px] font-mono uppercase text-cyan-300">
                Order Verification QR
              </span>
              <h3 className="text-sm font-bold text-white font-mono truncate">
                {order.order_number}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Scan to verify order status and timeline, or download the official PDF tax receipt.
              </p>
              <p className="text-[10px] font-mono text-slate-500 truncate">{trackingUrl}</p>
            </div>
          </div>

          {/* Payment Details */}
          <div className="p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-3 shadow-xl">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-violet-400" />
              Payment Details
            </h2>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Method</span>
                <span className="font-semibold text-white">
                  {PAYMENT_METHOD_LABELS[order.payment_method] || order.payment_method}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Reference</span>
                <span className="font-mono text-cyan-300">
                  {order.payment_reference || (order.payment_method === 'COD' ? 'Pay on Delivery' : 'Verified')}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Current Status</span>
                <OrderStatusBadge status={order.status} />
              </div>
            </div>
          </div>

          {/* Shipping Snapshot */}
          <div className="p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-3 shadow-xl">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-400" />
              Shipping Snapshot
            </h2>
            <div className="space-y-1.5 text-xs text-slate-300">
              <p className="font-bold text-white">{order.shipping?.full_name || '—'}</p>
              <p className="font-mono text-slate-300">{order.shipping?.phone || '—'}</p>
              <p>{order.shipping?.city || '—'}</p>
              <p className="text-slate-400 leading-relaxed">
                {order.shipping?.shipping_address || '—'}
              </p>
              {order.shipping?.notes && (
                <p className="pt-1.5 text-[11px] text-amber-300">
                  Note: {order.shipping.notes}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
