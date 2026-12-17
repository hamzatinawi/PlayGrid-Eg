import React from 'react';
import { NavLink } from 'react-router-dom';
import { ArrowRightLeft, Cpu, Package, Shield, ShieldCheck, Store, Users } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

function HubBar({ title, badge, items }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-2.5 sm:p-3 rounded-2xl bg-[#0f1522]/85 border border-white/[0.08]">
      <div className="flex items-center gap-2 px-1">
        <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300">
          {title}
        </span>
        {badge && (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
            {badge}
          </span>
        )}
      </div>
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              `min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                isActive
                  ? 'bg-blue-600/20 text-blue-200 border border-blue-500/40 shadow-sm'
                  : 'bg-white/[0.03] text-slate-300 hover:text-white border border-white/[0.06]'
              }`
            }
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            {label}
          </NavLink>
        ))}
      </div>
    </div>
  );
}

export function StoreHubBar() {
  const { t } = useSettings();
  const h = t.hubs;
  return (
    <HubBar
      title={h.storeTitle}
      badge={h.storeBadge}
      items={[
        { to: '/store', label: h.storeCatalog, icon: Store },
        { to: '/squad-bundles', label: h.squadBundles, icon: Users },
        { to: '/trade-in', label: h.tradeEstimator, icon: ArrowRightLeft },
      ]}
    />
  );
}

export function ProToolsHubBar() {
  const { t } = useSettings();
  const h = t.hubs;
  return (
    <HubBar
      title={h.proTitle}
      badge={h.proBadge}
      items={[
        { to: '/gamepad-lab', label: h.gamepadLab, icon: Cpu },
        { to: '/vault/check', label: h.serialWarranty, icon: ShieldCheck },
        { to: '/trade-in', label: h.tradeValue, icon: ArrowRightLeft },
      ]}
    />
  );
}

export function VaultOrdersHubBar() {
  const { t } = useSettings();
  const h = t.hubs;
  return (
    <HubBar
      title={h.vaultTitle}
      badge={h.vaultBadge}
      items={[
        { to: '/vault/my-devices', label: h.myVault, icon: Shield },
        { to: '/orders', label: h.ordersTracking, icon: Package },
      ]}
    />
  );
}
