import React, { useState } from 'react';
import { BarChart3, LayoutDashboard, Radar, ShoppingBag, Sparkles, Undo2, Warehouse } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import OverviewTab from './OverviewTab';
import StockTab from './StockTab';
import OrdersTab from './OrdersTab';
import ReturnsTab from './ReturnsTab';
import RadarTab from './RadarTab';
import RecommendationsTab from './RecommendationsTab';

// Role 4 — Admin BI & Analytics dashboard (PG-401 … PG-405).
// Each tab is its own component; add new ones to TABS below.
const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, Component: OverviewTab },
  { id: 'stock', label: 'Stock', icon: Warehouse, Component: StockTab },
  { id: 'orders', label: 'Orders', icon: ShoppingBag, Component: OrdersTab },
  { id: 'returns', label: 'Returns', icon: Undo2, Component: ReturnsTab },
  { id: 'radar', label: 'Radar', icon: Radar, Component: RadarTab },
  { id: 'recommendations', label: 'Recommendations', icon: Sparkles, Component: RecommendationsTab },
];

export default function AdminBIPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState(TABS[0].id);
  const current = TABS.find((t) => t.id === activeTab) || TABS[0];
  const { Component } = current;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-6 rounded-2xl bg-[#111827] border border-slate-800">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-amber-400">
            Role 4 · Admin BI &amp; Analytics{user?.role ? ` · ${user.role}` : ''}
          </span>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2 mt-0.5">
            <BarChart3 className="w-6 h-6 text-cyan-400" />
            Sales, Inventory &amp; Demand Intelligence
          </h1>
        </div>

        <nav
          aria-label="Admin BI sections"
          className="flex gap-1 overflow-x-auto rounded-xl bg-[#090d16] p-1 border border-slate-800 max-w-full"
        >
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-current={activeTab === id ? 'page' : undefined}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                activeTab === id
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </nav>
      </div>

      <Component />
    </div>
  );
}
