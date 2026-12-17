import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowRightLeft,
  BarChart3,
  LayoutDashboard,
  Lock,
  Menu,
  Radar,
  ShoppingBag,
  Sparkles,
  Tags,
  Undo2,
  Warehouse,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import OverviewTab from './OverviewTab';
import StockTab from './StockTab';
import InventoryTab from './InventoryTab';
import OrdersTab from './OrdersTab';
import ReturnsTab from './ReturnsTab';
import TradeInsTab from './TradeInsTab';
import RadarTab from './RadarTab';
import RecommendationsTab from './RecommendationsTab';

const AdminSecurityPage = lazy(() => import('../security/AdminSecurityPage'));

// Unified Admin Command Center: 4 sections, each grouping related tabs.
const SECTIONS = [
  {
    id: 'overview',
    label: 'Overview & BI',
    icon: LayoutDashboard,
    tabs: [
      { id: 'overview', label: 'Revenue & KPIs', icon: BarChart3, Component: OverviewTab },
      { id: 'radar', label: 'Demand Radar', icon: Radar, Component: RadarTab },
      { id: 'recommendations', label: 'Recommendations', icon: Sparkles, Component: RecommendationsTab },
    ],
  },
  {
    id: 'inventory',
    label: 'Inventory & Pricing',
    icon: Warehouse,
    tabs: [
      { id: 'pricing', label: 'Pricing & Stock Editor', icon: Tags, Component: InventoryTab },
      { id: 'stock', label: 'Low-Stock Alerts', icon: Warehouse, Component: StockTab },
    ],
  },
  {
    id: 'orders',
    label: 'Orders & Trade-Ins',
    icon: ShoppingBag,
    tabs: [
      { id: 'orders', label: 'Orders & Status', icon: ShoppingBag, Component: OrdersTab },
      { id: 'tradeins', label: 'Trade-In Queue', icon: ArrowRightLeft, Component: TradeInsTab },
      { id: 'returns', label: 'Returns', icon: Undo2, Component: ReturnsTab },
    ],
  },
  {
    id: 'security',
    label: 'Security & Audit Logs',
    icon: Lock,
    superOnly: true,
    tabs: [{ id: 'security', label: 'RBAC Audit & Ledger', icon: Lock, Component: null }],
  },
];

export default function AdminBIPage() {
  const { user } = useAuth();
  const { t, language } = useSettings();
  const isAr = language === 'ar';
  const a = t.admin;
  const TAB_AR = {
    overview: 'الإيرادات والمؤشرات',
    radar: 'رادار الطلب المفقود',
    recommendations: 'سجل الترشيحات',
    pricing: 'تعديل الأسعار والمخزون',
    stock: 'تنبيهات نقص المخزون',
    orders: 'الطلبات وحالات الشحن',
    tradeins: 'قائمة موافقات الاستبدال',
    returns: 'المرتجعات',
    security: 'الأمان وسجل التدقيق',
  };
  const [params, setParams] = useSearchParams();
  const isSuper = user?.role === 'super_admin';
  const visible = SECTIONS.filter((s) => !s.superOnly || isSuper);

  const sectionId = params.get('section') || 'overview';
  const section = visible.find((s) => s.id === sectionId) || visible[0];
  const tabId = params.get('tab');
  const tab = section.tabs.find((t) => t.id === tabId) || section.tabs[0];
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    setDrawer(false);
  }, [sectionId]);

  const go = (sId, tId) => {
    const next = new URLSearchParams();
    next.set('section', sId);
    if (tId) next.set('tab', tId);
    setParams(next, { replace: true });
  };

  const nav = (
    <nav aria-label="Admin Command Center" className="space-y-1.5">
      {visible.map((s) => {
        const active = s.id === section.id;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => go(s.id)}
            aria-current={active ? 'page' : undefined}
            className={`w-full min-h-[46px] px-3 py-2.5 rounded-xl flex items-center gap-2.5 text-left text-xs font-bold transition-all border ${
              active
                ? 'bg-amber-500/15 text-amber-200 border-amber-500/40'
                : 'text-slate-300 border-transparent hover:bg-slate-800/60'
            }`}
          >
            <s.icon className={`w-4 h-4 shrink-0 ${active ? 'text-amber-400' : 'text-slate-400'}`} />
            {a.sections[s.id] || s.label}
          </button>
        );
      })}
    </nav>
  );

  const Active = tab.Component;

  return (
    <div className="max-w-[1400px] mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8">
      <div className="flex items-center justify-between gap-3 p-4 sm:p-5 rounded-3xl bg-[#0f1522]/90 border border-white/[0.08] mb-5">
        <div className="min-w-0">
          <span className="text-[11px] font-mono uppercase tracking-widest text-amber-400">
            {a.badge}{user?.role ? ` · ${user.role.replace(/_/g, ' ')}` : ''}
          </span>
          <h1 className="text-lg sm:text-2xl font-extrabold text-white flex items-center gap-2 mt-0.5">
            <section.icon className="w-5 h-5 sm:w-6 sm:h-6 text-cyan-400 shrink-0" />
            <span className="truncate">{a.sections[section.id] || section.label}</span>
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setDrawer(true)}
          className="md:hidden min-w-[44px] min-h-[44px] rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-slate-200"
          aria-label="Open admin menu"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      <div className="md:grid md:grid-cols-[220px_minmax(0,1fr)] gap-5">
        <aside className="hidden md:block">
          <div className="sticky top-28 p-3 rounded-2xl bg-[#0f1522]/90 border border-white/[0.08]">{nav}</div>
        </aside>

        <div className="min-w-0 space-y-4">
          {section.tabs.length > 1 && (
            <div className="flex gap-1 overflow-x-auto no-scrollbar rounded-xl bg-[#090d16] p-1 border border-slate-800">
              {section.tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => go(section.id, t.id)}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                    tab.id === t.id
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <t.icon className="w-3.5 h-3.5" />
                  {isAr ? TAB_AR[t.id] || t.label : t.label}
                </button>
              ))}
            </div>
          )}

          {Active ? (
            <Active />
          ) : (
            <Suspense fallback={<p className="py-12 text-center text-xs font-mono text-slate-400">Loading security center…</p>}>
              <AdminSecurityPage />
            </Suspense>
          )}
        </div>
      </div>

      {drawer && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close admin menu"
            className="absolute inset-0 bg-black/70"
            onClick={() => setDrawer(false)}
          />
          <aside className="absolute left-0 top-0 h-full w-72 max-w-[85vw] bg-[#0d1424] border-r border-slate-800 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold text-white">Admin Command Center</span>
              <button
                type="button"
                onClick={() => setDrawer(false)}
                className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center"
                aria-label="Close"
              >
                <X className="w-5 h-5 text-slate-300" />
              </button>
            </div>
            {nav}
          </aside>
        </div>
      )}
    </div>
  );
}
