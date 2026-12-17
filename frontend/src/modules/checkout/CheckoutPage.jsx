/**
 * Role 3 — Checkout Page (`/checkout`, protected).
 *
 * - Cart summary with stock-capped `+`/`-` controls (`PATCH /api/cart/{item_id}`) & item removal.
 * - Promo coupon validation (`POST /api/coupons/validate`, seeded: `PLAY10`, `CAIRO250`).
 * - Shipping address pre-filled from `AuthContext` and Egyptian payment selector:
 *     - `COD`: Cash on Delivery (no payment_reference required).
 *     - `INSTAPAY`: Requires `payment_reference` (IPA handle or transfer reference).
 *     - `VODAFONE_CASH`: Requires `payment_reference` (sender wallet or txn ref).
 * - Submits atomic order via `POST /api/orders` and redirects to `/orders/:orderId`.
 */
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  Gamepad2,
  Loader2,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Tag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { clearTradeInCredit, useStorefrontState } from '../storefront/storefrontState';

const PAYMENT_METHODS = [
  {
    id: 'COD',
    title: 'Cash on Delivery (COD)',
    subtitle: 'Pay cash to the courier upon delivery',
    icon: Banknote,
    accent: 'emerald',
  },
  {
    id: 'INSTAPAY',
    title: 'InstaPay Egypt',
    subtitle: 'Instant IPA transfer verification',
    icon: Smartphone,
    accent: 'cyan',
  },
  {
    id: 'VODAFONE_CASH',
    title: 'Vodafone Cash',
    subtitle: 'Mobile wallet payment simulation',
    icon: Wallet,
    accent: 'rose',
  },
];

export default function CheckoutPage() {
  const { tradeIn } = useStorefrontState();
  const { user } = useAuth();
  const { items, subtotalEgp, itemCount, loading, updateQuantity, removeItem, refreshCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [busyItemId, setBusyItemId] = useState(null);

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');

  // Shipping & Payment state
  const [shipping, setShipping] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    city: user?.city || 'Cairo',
    shipping_address: user?.shipping_address || '',
    notes: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [paymentReference, setPaymentReference] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);

  // Pre-fill shipping details from user profile when available
  useEffect(() => {
    if (!user) return;
    setShipping((prev) => ({
      full_name: prev.full_name || user.full_name || '',
      phone: prev.phone || user.phone || '',
      city: prev.city || user.city || 'Cairo',
      shipping_address: prev.shipping_address || user.shipping_address || '',
      notes: prev.notes,
    }));
  }, [user]);

  // Keep applied coupon accurate if cart subtotal changes
  useEffect(() => {
    if (!appliedCoupon || subtotalEgp <= 0) return;
    let cancelled = false;
    api
      .post('/coupons/validate', { code: appliedCoupon.code, subtotal_egp: subtotalEgp })
      .then(({ data }) => {
        if (!cancelled) {
          setAppliedCoupon(data);
          setCouponError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          const msg = err.response?.data?.detail || 'Applied coupon is no longer valid for this subtotal.';
          setAppliedCoupon(null);
          setCouponError(typeof msg === 'string' ? msg : 'Coupon removed due to subtotal change.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [subtotalEgp, appliedCoupon?.code]);

  const handleQtyChange = async (item, delta) => {
    const nextQty = item.quantity + delta;
    if (nextQty < 1 || nextQty > item.stock_qty) return;
    setBusyItemId(item.id);
    try {
      await updateQuantity(item.id, nextQty);
    } finally {
      setBusyItemId(null);
    }
  };

  const handleRemove = async (itemId) => {
    setBusyItemId(itemId);
    try {
      await removeItem(itemId);
    } finally {
      setBusyItemId(null);
    }
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponError('Please enter a promo code.');
      return;
    }
    setCouponLoading(true);
    setCouponError('');
    try {
      const { data } = await api.post('/coupons/validate', {
        code,
        subtotal_egp: subtotalEgp,
      });
      setAppliedCoupon(data);
      setCouponInput(data.code);
      showToast(data.message || `Coupon ${data.code} applied!`, 'success');
    } catch (err) {
      const msg = err.response?.data?.detail || 'Invalid promo code.';
      const errText = typeof msg === 'string' ? msg : 'Invalid promo code.';
      setAppliedCoupon(null);
      setCouponError(errText);
      showToast(errText, 'error');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError('');
  };

  const discountEgp = appliedCoupon ? Number(appliedCoupon.discount_egp || 0) : 0;
  const afterCouponEgp = Math.max(0, Number((subtotalEgp - discountEgp).toFixed(2)));
  const tradeInQuoteCode = tradeIn?.quote_code || null;
  const tradeInCreditEgp = tradeInQuoteCode
    ? Math.min(Number(tradeIn.trade_in_value_egp || 0), afterCouponEgp)
    : 0;
  const finalTotalEgp = Math.max(0, Number((afterCouponEgp - tradeInCreditEgp).toFixed(2)));

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (items.length === 0) {
      showToast('Your cart is empty.', 'warning');
      return;
    }
    if (!shipping.full_name.trim() || !shipping.phone.trim() || !shipping.city.trim() || !shipping.shipping_address.trim()) {
      showToast('Please complete all required shipping fields.', 'warning');
      return;
    }
    if (paymentMethod === 'INSTAPAY' && !paymentReference.trim()) {
      showToast('Please enter your InstaPay Reference Number or Sender IPA.', 'warning');
      return;
    }
    if (paymentMethod === 'VODAFONE_CASH' && !paymentReference.trim()) {
      showToast('Please enter your Vodafone Cash wallet number or transaction reference.', 'warning');
      return;
    }

    setPlacingOrder(true);
    try {
      const payload = {
        payment_method: paymentMethod,
        payment_reference: paymentMethod === 'COD' ? '' : paymentReference.trim(),
        coupon_code: appliedCoupon ? appliedCoupon.code : null,
        full_name: shipping.full_name.trim(),
        phone: shipping.phone.trim(),
        city: shipping.city.trim(),
        shipping_address: shipping.shipping_address.trim(),
        notes: shipping.notes.trim(),
        trade_in_quote_code: tradeInQuoteCode,
      };
      const { data } = await api.post('/orders', payload);
      if (tradeInQuoteCode) clearTradeInCredit();
      await refreshCart();
      showToast(`Order ${data.order_number} placed successfully!`, 'success');
      navigate(`/orders/${data.id}`);
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to place order. Please review your details.';
      if (tradeInQuoteCode && typeof msg === 'string' && msg.toLowerCase().includes('trade-in')) {
        clearTradeInCredit();
      }
      showToast(typeof msg === 'string' ? msg : 'Failed to place order.', 'error');
    } finally {
      setPlacingOrder(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-slate-400 text-sm flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
        Loading your shopping cart…
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="p-10 rounded-2xl bg-[#111827] border border-slate-800 text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center">
            <ShoppingBag className="w-7 h-7 text-violet-400" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-white">Your Cart is Empty</h1>
            <p className="text-sm text-slate-400">
              Browse PlayGrid EG’s catalog of PS5/PS4 games, consoles, and DualSense controllers to start an order.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              to="/store"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white text-sm font-bold shadow-lg transition-all"
            >
              Browse Storefront
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/orders"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-sm font-semibold transition-colors"
            >
              View My Orders
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-mono uppercase text-violet-300">
            PlayGrid EG · Secure Egyptian Checkout
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5 mt-0.5">
            <ShoppingBag className="w-7 h-7 text-cyan-400" />
            Checkout ({itemCount} {itemCount === 1 ? 'Item' : 'Items'})
          </h1>
        </div>
        <Link
          to="/store"
          className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 transition-colors"
        >
          ← Continue Shopping
        </Link>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Cart Items + Promo Coupon + Totals */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl bg-[#111827] border border-slate-800 divide-y divide-slate-800/80 overflow-hidden shadow-xl">
            {items.map((item) => {
              const isBusy = busyItemId === item.id;
              return (
                <div key={item.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="w-20 h-20 rounded-xl bg-[#090d16] border border-slate-800 overflow-hidden flex items-center justify-center shrink-0">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <Gamepad2 className="w-8 h-8 text-slate-600" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-cyan-300">
                        {item.platform}
                      </span>
                      <span className="text-[11px] font-mono text-violet-300">{item.category}</span>
                    </div>
                    <h2 className="text-sm font-bold text-white truncate">{item.title}</h2>
                    <p className="text-xs text-slate-400">
                      Unit Price:{' '}
                      <span className="font-mono text-slate-200">
                        {item.unit_price_egp.toLocaleString()} EGP
                      </span>{' '}
                      · Stock: {item.stock_qty}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="inline-flex items-center rounded-xl bg-[#090d16] border border-slate-700 p-1">
                      <button
                        type="button"
                        disabled={isBusy || item.quantity <= 1}
                        onClick={() => handleQtyChange(item, -1)}
                        className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-mono font-bold text-white">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={isBusy || item.quantity >= item.stock_qty}
                        onClick={() => handleQtyChange(item, 1)}
                        className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right min-w-[92px]">
                      <p className="text-sm font-extrabold font-mono text-emerald-300">
                        {item.line_total_egp.toLocaleString()} EGP
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRemove(item.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors disabled:opacity-40"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Promo Code Box */}
          <div className="p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Tag className="w-4 h-4 text-cyan-400" />
                Promo Coupon
              </h2>
              <span className="text-[11px] font-mono text-slate-400">
                Try: <span className="text-cyan-300">PLAY10</span> or <span className="text-emerald-300">CAIRO250</span>
              </span>
            </div>

            <form onSubmit={handleApplyCoupon} className="flex gap-2.5">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Enter promo code (e.g. PLAY10)"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm font-mono text-white uppercase focus:outline-none focus:border-cyan-500"
              />
              <button
                type="submit"
                disabled={couponLoading}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white transition-colors disabled:opacity-60"
              >
                {couponLoading ? 'Applying…' : 'Apply'}
              </button>
            </form>

            {appliedCoupon && (
              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs">
                <div className="flex items-center gap-2 text-emerald-300 font-semibold">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>
                    <span className="font-mono font-bold">{appliedCoupon.code}</span> applied —{' '}
                    -{Number(appliedCoupon.discount_egp).toLocaleString()} EGP
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveCoupon}
                  className="text-slate-400 hover:text-white p-1"
                  aria-label="Remove coupon"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {couponError && (
              <p className="text-xs text-rose-400 font-medium">{couponError}</p>
            )}

            {/* Totals Breakdown */}
            <div className="pt-3 border-t border-slate-800 space-y-2 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>Subtotal</span>
                <span className="font-mono">{subtotalEgp.toLocaleString()} EGP</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Promo Discount</span>
                <span className={`font-mono ${discountEgp > 0 ? 'text-emerald-400 font-semibold' : 'text-slate-500'}`}>
                  -{discountEgp.toLocaleString()} EGP
                </span>
              </div>
              {tradeInCreditEgp > 0 && (
                <div className="flex justify-between text-slate-300">
                  <span>Trade-In Credit ({tradeInQuoteCode})</span>
                  <span className="font-mono text-emerald-400 font-semibold">
                    -{tradeInCreditEgp.toLocaleString()} EGP
                  </span>
                </div>
              )}
              <div className="flex justify-between text-slate-300">
                <span>Delivery across Egypt</span>
                <span className="font-mono text-emerald-400">FREE</span>
              </div>
              <div className="pt-2 border-t border-slate-800 flex justify-between items-baseline">
                <span className="font-bold text-white">Final Total</span>
                <span className="text-xl font-extrabold font-mono text-cyan-300">
                  {finalTotalEgp.toLocaleString()} EGP
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Shipping & Multi-Payment Form */}
        <form
          onSubmit={handlePlaceOrder}
          className="lg:col-span-5 p-6 rounded-2xl bg-[#111827] border border-slate-800 space-y-5 shadow-xl"
        >
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <MapPin className="w-5 h-5 text-violet-400" />
              Shipping &amp; Payment
            </h2>
            <p className="text-xs text-slate-400">
              Confirm your delivery address and choose an Egyptian payment method.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={shipping.full_name}
                onChange={(e) => setShipping({ ...shipping, full_name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Phone Number</label>
              <input
                type="text"
                required
                placeholder="+2010..."
                value={shipping.phone}
                onChange={(e) => setShipping({ ...shipping, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Governorate / City</label>
              <input
                type="text"
                required
                value={shipping.city}
                onChange={(e) => setShipping({ ...shipping, city: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1">Shipping Address</label>
              <textarea
                rows={2}
                required
                value={shipping.shipping_address}
                onChange={(e) => setShipping({ ...shipping, shipping_address: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1">Delivery Notes (Optional)</label>
              <input
                type="text"
                value={shipping.notes}
                onChange={(e) => setShipping({ ...shipping, notes: e.target.value })}
                placeholder="Landmark, floor, or preferred delivery time"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Payment Method Selector */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Select Payment Method
            </label>

            <div className="space-y-2.5">
              {PAYMENT_METHODS.map((pm) => {
                const Icon = pm.icon;
                const active = paymentMethod === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => {
                      setPaymentMethod(pm.id);
                      setPaymentReference('');
                    }}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center gap-3 ${
                      active
                        ? 'bg-cyan-500/10 border-cyan-500/60 shadow-[0_0_20px_rgba(6,182,212,0.12)]'
                        : 'bg-[#090d16] border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        active ? 'bg-cyan-500/20 text-cyan-300' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-white">{pm.title}</p>
                      <p className="text-[11px] text-slate-400">{pm.subtitle}</p>
                    </div>
                    {active && <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {/* Dynamic Payment Instructions */}
            {paymentMethod === 'COD' && (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 leading-relaxed">
                <strong>Cash on Delivery Confirmed:</strong> Pay{' '}
                <span className="font-mono font-bold">{finalTotalEgp.toLocaleString()} EGP</span> in cash to the courier when your PlayGrid EG package arrives.
              </div>
            )}

            {paymentMethod === 'INSTAPAY' && (
              <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/30 space-y-3 text-xs">
                <div className="space-y-1 text-cyan-100">
                  <p className="font-bold">InstaPay Transfer Instructions:</p>
                  <p>
                    Send <span className="font-mono font-bold">{finalTotalEgp.toLocaleString()} EGP</span> to PlayGrid’s official IPA handle:{' '}
                    <span className="px-2 py-0.5 rounded bg-[#090d16] border border-cyan-500/40 font-mono text-cyan-300 font-bold">
                      playgrid@instapay
                    </span>
                  </p>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-cyan-200 mb-1">
                    InstaPay Reference Number / Sender IPA *
                  </label>
                  <input
                    type="text"
                    required
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="e.g. IPN-948201 or ahmed@instapay"
                    className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-cyan-500/40 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>
            )}

            {paymentMethod === 'VODAFONE_CASH' && (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-3 text-xs">
                <div className="space-y-1 text-rose-100">
                  <p className="font-bold">Vodafone Cash Transfer Instructions:</p>
                  <p>
                    Transfer <span className="font-mono font-bold">{finalTotalEgp.toLocaleString()} EGP</span> to wallet:{' '}
                    <span className="px-2 py-0.5 rounded bg-[#090d16] border border-rose-500/40 font-mono text-rose-300 font-bold">
                      0100-PLAYGRID
                    </span>
                  </p>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-rose-200 mb-1">
                    Sender Wallet Number / Transaction Ref *
                  </label>
                  <input
                    type="text"
                    required
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="e.g. 01011223344 / VFC-7721"
                    className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-rose-500/40 text-xs font-mono text-white focus:outline-none focus:border-rose-400"
                  />
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={placingOrder}
            className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {placingOrder ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Confirming Order…
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                Place Order ({finalTotalEgp.toLocaleString()} EGP)
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
