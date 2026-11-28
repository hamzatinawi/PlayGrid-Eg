import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRightLeft,
  Award,
  CheckCircle2,
  Cpu,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';

const CATEGORIES = [
  { id: 'CONSOLE', label: 'Console' },
  { id: 'CONTROLLER', label: 'Controller' },
  { id: 'GAME_DISC', label: 'Game Disc' },
];

const GRADES = [
  { id: 'MINT', label: 'Mint (100%)' },
  { id: 'GOOD', label: 'Good (85%)' },
  { id: 'FAIR', label: 'Fair (68%)' },
];

const CART_KEY = 'playgrid_storefront_cart';
const TRADEIN_KEY = 'playgrid_tradein_credit';
const STATE_EVENT = 'playgrid:storefront-state';

/**
 * Instant Trade-In Valuation Calculator integrated with Gamepad Lab certificates.
 * Displays New Item Price - Trade-In Credit = Net Cash Payable and applies credit
 * cleanly into persisted cart/checkout state.
 */
export default function TradeInCalculator({ targetProduct = null, onCreditApplied = null }) {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [catalog, setCatalog] = useState([]);
  const [category, setCategory] = useState('CONTROLLER');
  const [deviceModel, setDeviceModel] = useState('');
  const [conditionGrade, setConditionGrade] = useState('MINT');
  const [certCode, setCertCode] = useState('');
  const [quote, setQuote] = useState(null);
  const [calculating, setCalculating] = useState(false);

  useEffect(() => {
    api
      .get('/trade-in/catalog')
      .then((res) => {
        const models = res.data?.models || [];
        setCatalog(models);
        const firstForCat = models.find((m) => m.device_category === 'CONTROLLER') || models[0];
        if (firstForCat) {
          setCategory(firstForCat.device_category);
          setDeviceModel(firstForCat.device_model);
        }
      })
      .catch(() => {});
  }, []);

  const filteredModels = catalog.filter((m) => m.device_category === category);

  useEffect(() => {
    if (filteredModels.length > 0 && !filteredModels.some((m) => m.device_model === deviceModel)) {
      setDeviceModel(filteredModels[0].device_model);
    }
  }, [category, catalog]);

  const handleCalculate = async (e) => {
    if (e) e.preventDefault();
    if (!deviceModel) return;
    setCalculating(true);
    try {
      const payload = {
        device_category: category,
        device_model: deviceModel,
        condition_grade: conditionGrade,
        cert_code: certCode.trim() ? certCode.trim().toUpperCase() : null,
      };
      if (targetProduct?.id) {
        payload.target_product_id = targetProduct.id;
      } else if (targetProduct?.price_egp) {
        payload.target_price_egp = targetProduct.price_egp;
      }
      const { data } = await api.post('/trade-in/estimate', payload);
      setQuote(data);
      showToast(`Instant valuation ready: ${data.trade_in_value_egp.toLocaleString()} EGP`, 'success');
    } catch (err) {
      setQuote(null);
      showToast(err.response?.data?.detail || 'Could not estimate trade-in value.', 'error');
    } finally {
      setCalculating(false);
    }
  };

  const handleApplyCredit = (goToCheckout = false) => {
    if (!quote) return;
    localStorage.setItem(TRADEIN_KEY, JSON.stringify(quote));

    if (targetProduct?.id) {
      try {
        const raw = localStorage.getItem(CART_KEY);
        const items = raw ? JSON.parse(raw) : [];
        if (!items.some((i) => i.id === targetProduct.id)) {
          items.push({
            id: targetProduct.id,
            title: targetProduct.title,
            price_egp: targetProduct.price_egp,
            platform: targetProduct.platform || 'PS5',
            condition: targetProduct.condition || 'NEW',
            image_url: targetProduct.image_url || '',
            quantity: 1,
          });
          localStorage.setItem(CART_KEY, JSON.stringify(items));
        }
      } catch {
        // ignore storage errors
      }
    }

    window.dispatchEvent(new CustomEvent(STATE_EVENT));
    showToast(
      `Applied ${quote.trade_in_value_egp.toLocaleString()} EGP trade-in credit (${quote.quote_code}) to checkout!`,
      'success'
    );
    if (onCreditApplied) onCreditApplied(quote);
    if (goToCheckout) {
      navigate('/checkout', { state: { tradeInQuote: quote, targetProduct } });
    }
  };

  const targetPrice = targetProduct?.price_egp ?? quote?.target_price_egp ?? 0;
  const credit = quote?.trade_in_value_egp ?? 0;
  const netPayable = Math.max(0, targetPrice - credit);

  return (
    <div className="p-6 rounded-2xl bg-[#111827] border border-emerald-500/35 space-y-5 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center">
            <ArrowRightLeft className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <p className="text-[11px] font-mono uppercase text-emerald-300">
              PlayGrid Instant Trade-In + Gamepad Lab Bonus
            </p>
            <h3 className="text-base font-extrabold text-white">
              Trade In Old Gear for Instant EGP Credit
            </h3>
          </div>
        </div>
        {targetProduct && (
          <span className="text-xs font-mono text-slate-300">
            Upgrading to: <strong className="text-cyan-300">{targetProduct.title}</strong>
          </span>
        )}
      </div>

      <form onSubmit={handleCalculate} className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                category === cat.id
                  ? 'bg-emerald-500/15 border-emerald-400 text-emerald-200'
                  : 'bg-[#090d16] border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Device / Disc Model</label>
            <select
              value={deviceModel}
              onChange={(e) => setDeviceModel(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-xs text-white"
            >
              {filteredModels.map((m) => (
                <option key={m.device_model} value={m.device_model}>
                  {m.device_model} (Base {m.base_value_egp.toLocaleString()} EGP)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Condition Grade</label>
            <div className="grid grid-cols-3 gap-1.5">
              {GRADES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setConditionGrade(g.id)}
                  className={`py-2.5 px-2 rounded-xl text-[11px] font-mono font-bold border transition-all ${
                    conditionGrade === g.id
                      ? 'bg-cyan-500/15 border-cyan-400 text-cyan-200'
                      : 'bg-[#090d16] border-slate-800 text-slate-400'
                  }`}
                >
                  {g.id}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Gamepad Lab Certificate Integration */}
        <div className="p-3.5 rounded-xl bg-[#090d16] border border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5">
              <Cpu className="w-4 h-4" />
              Gamepad Lab Certificate ID (Optional +15% Grade A Bonus)
            </label>
            <button
              type="button"
              onClick={() => setCertCode('PG-CERT-DEMO01')}
              className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300"
            >
              Use PG-CERT-DEMO01
            </button>
          </div>
          <input
            type="text"
            value={certCode}
            onChange={(e) => setCertCode(e.target.value)}
            placeholder="Enter PG-CERT-XXXXXX to verify live stick drift & trigger health…"
            className="w-full px-3.5 py-2 rounded-xl bg-[#111827] border border-slate-700 text-xs font-mono text-white"
          />
        </div>

        <button
          type="submit"
          disabled={calculating || !deviceModel}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider shadow-lg disabled:opacity-50"
        >
          {calculating ? 'Calculating Live Valuation…' : 'Calculate Instant Trade-In Credit'}
        </button>
      </form>

      {quote && (
        <div className="space-y-4 pt-2 border-t border-slate-800">
          {quote.cert_metrics && (
            <div className="p-3.5 rounded-xl bg-cyan-950/30 border border-cyan-500/40 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-cyan-400" />
                  Verified {quote.cert_metrics.cert_code} · Grade {quote.cert_metrics.health_grade} ({quote.cert_metrics.health_score}/100)
                </p>
                <p className="text-[11px] font-mono text-slate-300">
                  Drift L {quote.cert_metrics.left_drift_pct}% / R {quote.cert_metrics.right_drift_pct}% · Triggers {quote.cert_metrics.l2_max_pressure}%/{quote.cert_metrics.r2_max_pressure}%
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-xs font-mono font-bold text-emerald-300">
                {quote.cert_metrics.bonus_label}
              </span>
            </div>
          )}

          {/* Transparent EGP Breakdown */}
          <div className="p-4 rounded-xl bg-[#090d16] border border-emerald-500/30 space-y-2 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Base Valuation × Condition ({quote.condition_multiplier}x) × Cert ({quote.cert_bonus_multiplier}x)</span>
              <span className="font-mono text-slate-200">{quote.base_value_egp.toLocaleString()} EGP</span>
            </div>
            {targetPrice > 0 && (
              <div className="flex justify-between text-slate-200">
                <span>New Item Price</span>
                <span className="font-mono font-bold">{targetPrice.toLocaleString()} EGP</span>
              </div>
            )}
            <div className="flex justify-between text-emerald-300 font-semibold">
              <span>Instant Trade-In Credit ({quote.quote_code})</span>
              <span className="font-mono">-{credit.toLocaleString()} EGP</span>
            </div>
            {targetPrice > 0 && (
              <div className="flex justify-between items-center pt-2 border-t border-slate-800">
                <span className="text-white font-bold">Net Cash Payable</span>
                <span className="text-2xl font-extrabold font-mono text-emerald-300">
                  {netPayable.toLocaleString()} EGP
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => handleApplyCredit(false)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-bold text-emerald-200"
            >
              <CheckCircle2 className="w-4 h-4" />
              Apply Credit to Cart
            </button>
            <button
              type="button"
              onClick={() => handleApplyCredit(true)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-xs font-bold text-white"
            >
              <ShoppingBag className="w-4 h-4" />
              Proceed to Checkout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
