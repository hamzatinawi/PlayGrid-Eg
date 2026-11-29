import React from 'react';
import { BarChart3, TrendingUp } from 'lucide-react';

export default function AdminBIPlaceholderPage() {
  const plannedEndpoints = [
    'GET /api/admin/bi/overview (GMV EGP, conversion, low-stock alerts)',
    'GET /api/admin/bi/revenue-series (Daily/Monthly EGP chart)',
    'GET /api/admin/bi/search-gaps (Zero-result demand intelligence)',
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="p-8 rounded-2xl bg-[#111827] border border-amber-500/30 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center">
            <BarChart3 className="w-6 h-6 text-amber-400" />
          </div>
          <div>
            <span className="text-xs font-mono text-amber-300 uppercase">Teammate 3 Handoff Slot</span>
            <h1 className="text-2xl font-extrabold text-white">Executive BI &amp; Search-Gap Radar</h1>
          </div>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed">
          Protected via <code className="text-cyan-300">require_roles("super_admin", "inventory_manager")</code> and backed by the pre-provisioned <code className="text-cyan-300">search_gaps</code> and <code className="text-cyan-300">orders</code> tables. Member 3 implements dashboards inside <code className="text-cyan-300">frontend/src/modules/admin_bi/</code>.
        </p>
        <div className="p-4 rounded-xl bg-[#090d16] border border-slate-800 space-y-2">
          <p className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-amber-400" />
            Contracted API Endpoints (docs/API_CONTRACT.md)
          </p>
          <ul className="space-y-1.5 text-xs font-mono text-amber-300">
            {plannedEndpoints.map((ep) => (
              <li key={ep}>• {ep}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
