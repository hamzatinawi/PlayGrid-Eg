/**
 * Role 3 — My Orders History Page (`/orders`, protected).
 *
 * Fetches authenticated user orders from `GET /api/orders/my` (sorted newest first),
 * displays status badges (`PLACED` .. `DELIVERED` / `RETURN_REQUESTED`), payment method,
 * EGP totals, and links each order to its live timeline & PDF invoice page (`/orders/:orderId`).
 */
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CreditCard,
  Loader2,
  Package,
  ShoppingBag,
  Store,
} from 'lucide-react';
import api from '../../api/client';
import { VaultOrdersHubBar } from '../../components/HubSubNav';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import OrderStatusBadge, {
  PAYMENT_METHOD_LABELS,
  formatOrderDate,
} from './OrderStatusBadge';

export default function MyOrdersPage() {
  const { showToast } = useToast();
  const { t } = useSettings();
  const o = t.orders;
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/orders/my')
      .then(({ data }) => {
        if (active) setOrders(data || []);
      })
      .catch((err) => {
        if (active) {
          const msg = err.response?.data?.detail || 'Failed to load your orders.';
          showToast(typeof msg === 'string' ? msg : 'Failed to load your orders.', 'error');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-slate-400 text-sm flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
        Loading your PlayGrid EG orders…
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5">
      <VaultOrdersHubBar />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-mono uppercase text-cyan-300">{o.badge}</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5 mt-0.5">
            <Package className="w-7 h-7 text-cyan-400" />
            {o.title} ({orders.length})
          </h1>
        </div>
        <Link
          to="/store"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white transition-colors self-start sm:self-auto"
        >
          <Store className="w-4 h-4 text-cyan-400" />
          {o.browseStore}
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[#111827] border border-slate-800 text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center">
            <ShoppingBag className="w-7 h-7 text-cyan-400" />
          </div>
          <div className="space-y-2 max-w-md mx-auto">
            <h2 className="text-xl font-extrabold text-white">No Orders Placed Yet</h2>
            <p className="text-sm text-slate-400">
              Explore our Egyptian PS5/PS4 catalog, apply promo codes like{' '}
              <span className="font-mono text-cyan-300">PLAY10</span>, and track your delivery step-by-step.
            </p>
          </div>
          <Link
            to="/store"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white text-sm font-bold shadow-lg transition-all"
          >
            Go to Storefront
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="p-5 sm:p-6 rounded-2xl bg-[#111827] border border-slate-800 hover:border-cyan-500/40 transition-all shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-5"
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-sm font-mono font-extrabold text-white">
                    #{order.id} · {order.order_number}
                  </span>
                  <OrderStatusBadge status={order.status} />
                  {order.coupon_code && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      {order.coupon_code} (-{Number(order.discount_egp).toLocaleString()} EGP)
                    </span>
                  )}
                  {order.trade_in_credit_egp > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-violet-500/15 text-violet-300 border border-violet-500/30">
                      Trade-In -{Number(order.trade_in_credit_egp).toLocaleString()} EGP
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    {formatOrderDate(order.created_at)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-slate-500" />
                    {PAYMENT_METHOD_LABELS[order.payment_method] || order.payment_method}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ShoppingBag className="w-3.5 h-3.5 text-slate-500" />
                    {order.item_count} {order.item_count === 1 ? 'item' : 'items'}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between md:justify-end gap-5 pt-3 md:pt-0 border-t md:border-t-0 border-slate-800">
                <div className="text-left md:text-right">
                  <p className="text-[11px] text-slate-400 uppercase font-mono">Total</p>
                  <p className="text-lg font-extrabold font-mono text-emerald-300">
                    {Number(order.total_egp).toLocaleString()} EGP
                  </p>
                </div>
                <Link
                  to={`/orders/${order.id}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white text-xs font-bold shadow-md transition-all"
                >
                  {o.viewTimeline}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
