import React from 'react';
import {
  Box,
  CheckCircle2,
  Clock,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';

export const ORDER_STEPS = [
  { key: 'PLACED', label: 'Placed', icon: ShoppingBag },
  { key: 'CONFIRMED', label: 'Confirmed', icon: CheckCircle2 },
  { key: 'DIAGNOSTIC_VERIFIED', label: 'Diagnostic Verified', icon: ShieldCheck },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', icon: Truck },
  { key: 'DELIVERED', label: 'Delivered', icon: PackageCheck },
];

export const ORDER_STATUS_META = {
  PLACED: {
    cls: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
    icon: ShoppingBag,
    label: 'PLACED',
  },
  CONFIRMED: {
    cls: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40',
    icon: CheckCircle2,
    label: 'CONFIRMED',
  },
  PACKED: {
    cls: 'bg-violet-500/15 text-violet-300 border-violet-500/40',
    icon: Box,
    label: 'PACKED',
  },
  SHIPPED: {
    cls: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    icon: Truck,
    label: 'SHIPPED',
  },
  DIAGNOSTIC_VERIFIED: {
    cls: 'bg-violet-500/15 text-violet-300 border-violet-500/40',
    icon: ShieldCheck,
    label: 'DIAGNOSTIC VERIFIED',
  },
  OUT_FOR_DELIVERY: {
    cls: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
    icon: Truck,
    label: 'OUT FOR DELIVERY',
  },
  DELIVERED: {
    cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    icon: PackageCheck,
    label: 'DELIVERED',
  },
  RETURN_REQUESTED: {
    cls: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
    icon: RotateCcw,
    label: 'RETURN REQUESTED',
  },
};

export const PAYMENT_METHOD_LABELS = {
  COD: 'Cash on Delivery (COD)',
  INSTAPAY: 'InstaPay Egypt',
  VODAFONE_CASH: 'Vodafone Cash',
};

export function formatOrderDate(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return date.toLocaleString('en-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function OrderStatusBadge({ status }) {
  const cfg = ORDER_STATUS_META[status] || {
    cls: 'bg-slate-700/40 text-slate-300 border-slate-600/60',
    icon: Clock,
    label: status || 'UNKNOWN',
  };
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold border ${cfg.cls}`}
    >
      <Icon className="w-3.5 h-3.5" />
      {cfg.label}
    </span>
  );
}
