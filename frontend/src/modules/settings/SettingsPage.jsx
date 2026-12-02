import React from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Globe,
  RotateCcw,
  Settings as SettingsIcon,
  ShoppingBag,
  Sliders,
  Sparkles,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { SUPPORTED_LANGUAGES } from '../../i18n/translations';
import { clearCart, clearTradeInCredit, useStorefrontState } from '../storefront/storefrontState';

function ToggleRow({ id, label, hint, checked, onChange }) {
  return (
    <label
      htmlFor={id}
      className="flex items-start justify-between gap-4 p-4 rounded-xl bg-[#090d16] border border-slate-800 hover:border-slate-700 cursor-pointer"
    >
      <div className="space-y-0.5">
        <span className="block text-sm font-semibold text-white">{label}</span>
        {hint && <span className="block text-xs text-slate-400">{hint}</span>}
      </div>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 accent-cyan-400 cursor-pointer shrink-0"
      />
    </label>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { cartCount, tradeInCreditEgp } = useStorefrontState();
  const {
    language,
    assistantAutoLang,
    preferredPlatform,
    compactAssistant,
    reducedMotion,
    t,
    langMeta,
    setLanguage,
    updateSettings,
    resetSettings,
  } = useSettings();

  const s = t.settings;
  const isRtl = langMeta.dir === 'rtl';

  const handleLanguagePick = (code) => {
    setLanguage(code);
    showToast(s.savedToast, 'success');
  };

  const handleToggle = (key, value) => {
    updateSettings({ [key]: value });
    showToast(s.savedToast, 'success');
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-[#111827] border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <SettingsIcon className="w-3.5 h-3.5" />
            {s.badge}
          </span>
          <h1 className="text-2xl font-extrabold text-white">{s.title}</h1>
          <p className="text-xs text-slate-400">{s.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetSettings();
            showToast(s.savedToast, 'info');
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {s.resetAll}
        </button>
      </div>

      {/* Language & Assistant Sync */}
      <section className="p-6 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0">
            <Globe className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">{s.langSection}</h2>
            <p className="text-xs text-slate-400">{s.langDesc}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {SUPPORTED_LANGUAGES.map((l) => {
            const active = language === l.code;
            return (
              <button
                key={l.code}
                type="button"
                onClick={() => handleLanguagePick(l.code)}
                className={`p-3.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-cyan-500/15 border-cyan-500/60 text-white shadow-lg shadow-cyan-500/10'
                    : 'bg-[#090d16] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div>
                  <p className="text-sm font-bold">{l.nativeName}</p>
                  <p className="text-[11px] font-mono text-slate-400">
                    {l.name} · {l.short}
                  </p>
                </div>
                {active && (
                  <span className="w-6 h-6 rounded-full bg-cyan-500 text-slate-950 flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <ToggleRow
          id="setting-auto-lang"
          label={s.autoSyncLabel}
          hint={s.autoSyncHint}
          checked={assistantAutoLang}
          onChange={(v) => handleToggle('assistantAutoLang', v)}
        />
      </section>

      {/* Storefront & Accessibility */}
      <section className="p-6 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center shrink-0">
            <Sliders className="w-5 h-5 text-violet-400" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">{s.storeSection}</h2>
            <p className="text-xs text-slate-400">{s.platformHint}</p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#090d16] border border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <label htmlFor="setting-platform" className="text-sm font-semibold text-white">
            {s.platformLabel}
          </label>
          <select
            id="setting-platform"
            value={preferredPlatform}
            onChange={(e) => handleToggle('preferredPlatform', e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-[#111827] border border-slate-700 text-xs text-white"
          >
            <option value="">{s.platformAll}</option>
            <option value="PS5">PS5</option>
            <option value="PS4">PS4</option>
          </select>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <ToggleRow
            id="setting-compact-bot"
            label={s.compactLabel}
            hint={s.compactHint}
            checked={compactAssistant}
            onChange={(v) => handleToggle('compactAssistant', v)}
          />
          <ToggleRow
            id="setting-reduced-motion"
            label={s.motionLabel}
            hint={s.motionHint}
            checked={reducedMotion}
            onChange={(v) => handleToggle('reducedMotion', v)}
          />
        </div>
      </section>

      {/* Local Cart & Account */}
      <div className="grid md:grid-cols-2 gap-6">
        <section className="p-6 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold text-white">{s.cartSection}</h2>
          </div>
          <div className="space-y-2 text-xs">
            <p className="flex justify-between text-slate-300">
              <span>{s.cartItems}</span>
              <span className="font-mono text-cyan-300 font-bold">{cartCount}</span>
            </p>
            <p className="flex justify-between text-slate-300">
              <span>{s.tradeCredit}</span>
              <span className="font-mono text-emerald-300 font-bold">{tradeInCreditEgp.toLocaleString()} EGP</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              disabled={cartCount === 0}
              onClick={() => {
                clearCart();
                showToast(s.savedToast, 'info');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 disabled:opacity-40"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {s.clearCart}
            </button>
            <button
              type="button"
              disabled={tradeInCreditEgp === 0}
              onClick={() => {
                clearTradeInCredit();
                showToast(s.savedToast, 'info');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 disabled:opacity-40"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {s.clearCredit}
            </button>
          </div>
        </section>

        <section className="p-6 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
          <div className="flex items-center gap-2.5">
            <UserIcon className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-bold text-white">{s.accountSection}</h2>
          </div>
          {user ? (
            <div className="p-3.5 rounded-xl bg-[#090d16] border border-slate-800 space-y-1 text-xs">
              <p className="text-slate-400">{s.signedInAs}</p>
              <p className="text-sm font-bold text-white">{user.full_name}</p>
              <p className="font-mono text-cyan-300">{user.email} · {user.role}</p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">{s.notSignedIn}</p>
              <div className="flex gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-xs font-bold text-white"
                >
                  {t.nav.signIn}
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200"
                >
                  {t.nav.createAccount}
                </Link>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
