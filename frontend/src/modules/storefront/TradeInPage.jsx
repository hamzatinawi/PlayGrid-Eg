import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightLeft, ShieldCheck } from 'lucide-react';
import api from '../../api/client';
import { useSettings } from '../../context/SettingsContext';
import TradeInCalculator from './TradeInCalculator';
import { ProToolsHubBar } from '../../components/HubSubNav';

/**
 * Standalone Instant Trade-In Hub (/trade-in) accessible from Navbar.
 * Allows selecting any catalog upgrade target and inspecting applied checkout credit.
 */
export default function TradeInPage() {
  const { language } = useSettings();
  const isAr = language === 'ar';
  const [products, setProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [appliedQuote, setAppliedQuote] = useState(() => {
    try {
      const raw = localStorage.getItem('playgrid_tradein_credit');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    api
      .get('/products')
      .then((res) => {
        const list = res.data || [];
        setProducts(list);
        const preferred = list.find((p) => p.category === 'Consoles') || list[0];
        if (preferred) setSelectedProductId(String(preferred.id));
      })
      .catch(() => {});
  }, []);

  const targetProduct = products.find((p) => String(p.id) === String(selectedProductId)) || null;

  return (
    <div className="max-w-5xl mx-auto px-3.5 sm:px-6 py-5 sm:py-8 space-y-5">
      <ProToolsHubBar />
      <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-950/50 via-[#111827] to-cyan-950/50 border border-emerald-500/35 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            PlayGrid EG · Instant Trade-In &amp; Hardware Upgrade Engine
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <ArrowRightLeft className="w-7 h-7 text-emerald-400" />
            {isAr ? 'حاسبة الاستبدال الفوري للأجهزة والدراعات' : 'Egyptian Console & Controller Trade-In'}
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl">
            {isAr
              ? 'احصل على رصيد فوري بالجنيه مقابل جهاز PS5 أو PS4 أو DualSense — واكسب حتى +15% زيادة بشهادة معمل الهاردوير.'
              : 'Get instant EGP credit for your PS5, PS4, DualSense, or game discs—and unlock up to +15% bonus valuation with a verified Gamepad Lab certificate.'}
          </p>
        </div>
        <Link
          to="/gamepad-lab"
          className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-cyan-300"
        >
          Run Gamepad Lab Diagnostics
        </Link>
      </div>

      {/* Target Upgrade Selector */}
      <div className="p-5 rounded-2xl bg-[#111827] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-white">Select Target Item You Want to Buy</p>
          <p className="text-[11px] text-slate-400">Used to compute Net Cash Payable (New Item Price - Trade-In Credit)</p>
        </div>
        <select
          value={selectedProductId}
          onChange={(e) => setSelectedProductId(e.target.value)}
          className="sm:w-96 px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-xs text-white"
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title} — {p.price_egp.toLocaleString()} EGP
            </option>
          ))}
        </select>
      </div>

      <TradeInCalculator targetProduct={targetProduct} onCreditApplied={setAppliedQuote} />

      {appliedQuote && (
        <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/40 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-emerald-200">
            Active Checkout Credit: <strong className="font-mono">{appliedQuote.quote_code}</strong> (-{appliedQuote.trade_in_value_egp.toLocaleString()} EGP)
          </span>
          <Link to="/store" className="font-semibold text-cyan-300 hover:underline">
            Browse Storefront with Credit Applied &rarr;
          </Link>
        </div>
      )}
    </div>
  );
}
