import React from 'react';
import { FileText, ShoppingBag } from 'lucide-react';

export default function CheckoutPlaceholderPage() {
  const plannedEndpoints = [
    'POST /api/coupons/validate (Seeded: PLAY10, CAIRO250)',
    'POST /api/orders (Atomic stock deduction + COD/Wallet)',
    'GET /api/orders/my (Order tracking history)',
    'GET /api/orders/{order_id}/invoice.pdf (EGP Invoice)',
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="p-8 rounded-2xl bg-[#111827] border border-violet-500/30 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-violet-500/15 border border-violet-500/40 flex items-center justify-center">
            <ShoppingBag className="w-6 h-6 text-violet-400" />
          </div>
          <div>
            <span className="text-xs font-mono text-violet-300 uppercase">Teammate 2 Handoff Slot</span>
            <h1 className="text-2xl font-extrabold text-white">Checkout, Coupons &amp; PDF Invoices</h1>
          </div>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed">
          Database tables (<code className="text-cyan-300">orders</code>, <code className="text-cyan-300">order_items</code>, <code className="text-cyan-300">coupons</code>) and demo coupons (<code className="text-emerald-300">PLAY10</code>, <code className="text-emerald-300">CAIRO250</code>) are pre-seeded. Member 2 implements this module inside <code className="text-cyan-300">frontend/src/modules/checkout/</code>.
        </p>
        <div className="p-4 rounded-xl bg-[#090d16] border border-slate-800 space-y-2">
          <p className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-cyan-400" />
            Contracted API Endpoints (docs/API_CONTRACT.md)
          </p>
          <ul className="space-y-1.5 text-xs font-mono text-cyan-300">
            {plannedEndpoints.map((ep) => (
              <li key={ep}>• {ep}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
