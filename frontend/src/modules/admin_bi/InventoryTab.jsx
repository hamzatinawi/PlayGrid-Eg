import React, { useCallback, useEffect, useState } from 'react';
import { Check, RefreshCw, Search, Star, Tags } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { apiErrorMessage, listAdminProducts, updateAdminProduct } from './adminBiApi';
import { BUTTON_CLASS, EmptyState, ErrorState, INPUT_CLASS, LoadingState, Panel, Pill, formatEGP } from './ui';

function severityOf(qty) {
  if (qty <= 0) return 'OUT_OF_STOCK';
  if (qty <= 2) return 'CRITICAL';
  if (qty <= 5) return 'LOW';
  return null;
}

function InventoryRow({ item, onSaved }) {
  const { showToast } = useToast();
  const [price, setPrice] = useState(String(item.price_egp));
  const [stock, setStock] = useState(String(item.stock_qty));
  const [saving, setSaving] = useState(false);
  const dirty = Number(price) !== item.price_egp || Number(stock) !== item.stock_qty;
  const sev = severityOf(item.stock_qty);

  const save = async () => {
    setSaving(true);
    try {
      const updated = await updateAdminProduct(item.id, {
        price_egp: Number(price),
        stock_qty: Number(stock),
      });
      showToast(`Updated ${updated.title}`, 'success');
      onSaved(updated);
    } catch (err) {
      showToast(apiErrorMessage(err, 'Could not update product.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleFeatured = async () => {
    try {
      const updated = await updateAdminProduct(item.id, { is_featured: !item.is_featured });
      onSaved(updated);
    } catch (err) {
      showToast(apiErrorMessage(err, 'Could not update product.'), 'error');
    }
  };

  return (
    <div className="p-3.5 rounded-xl bg-[#090d16] border border-slate-800 flex flex-col md:flex-row md:items-center gap-3">
      <div className="flex items-center gap-3 min-w-0 md:flex-1">
        {item.image_url ? (
          <img src={item.image_url} alt="" className="w-11 h-11 rounded-lg object-contain bg-slate-950 p-1 shrink-0" />
        ) : (
          <div className="w-11 h-11 rounded-lg bg-slate-900 shrink-0" />
        )}
        <div className="min-w-0">
          <p className="text-xs font-bold text-white truncate">{item.title}</p>
          <p className="text-[11px] font-mono text-slate-400">
            {item.platform} · {item.category}
            {sev && (
              <span className="ml-2 align-middle">
                <Pill value={sev} />
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:flex md:items-center gap-2">
        <label className="text-[10px] font-mono uppercase text-slate-500">
          Price (EGP)
          <input
            type="number"
            min="1"
            inputMode="decimal"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className={`${INPUT_CLASS} w-full md:w-28 mt-0.5 min-h-[40px] text-base md:text-xs`}
          />
        </label>
        <label className="text-[10px] font-mono uppercase text-slate-500">
          Stock
          <input
            type="number"
            min="0"
            inputMode="numeric"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            className={`${INPUT_CLASS} w-full md:w-20 mt-0.5 min-h-[40px] text-base md:text-xs`}
          />
        </label>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleFeatured}
          aria-label="Toggle featured"
          className={`min-w-[40px] min-h-[40px] rounded-xl border flex items-center justify-center ${
            item.is_featured
              ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
              : 'bg-slate-900 border-slate-700 text-slate-500'
          }`}
        >
          <Star className={`w-4 h-4 ${item.is_featured ? 'fill-amber-400' : ''}`} />
        </button>
        <button
          type="button"
          disabled={!dirty || saving}
          onClick={save}
          className={`${BUTTON_CLASS} min-h-[40px] flex-1 md:flex-initial justify-center`}
        >
          <Check className="w-3.5 h-3.5" />
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

export default function InventoryTab() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [searchDraft, setSearchDraft] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchDraft.trim()), 250);
    return () => clearTimeout(t);
  }, [searchDraft]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search) params.search = search;
      if (category) params.category = category;
      setData(await listAdminProducts(params));
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to load inventory.'));
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaved = (updated) =>
    setData((prev) =>
      prev ? { ...prev, items: prev.items.map((p) => (p.id === updated.id ? { ...p, ...updated } : p)) } : prev
    );

  return (
    <Panel
      title="Inventory & Pricing"
      subtitle={data ? `${data.total} products · lowest stock first · edits are audit-logged` : 'Loading catalog…'}
      icon={Tags}
      actions={
        <>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              placeholder="Search title / platform…"
              aria-label="Search inventory"
              className={`${INPUT_CLASS} pl-8 w-44 sm:w-56 min-h-[40px] text-base sm:text-xs`}
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter category"
            className={`${INPUT_CLASS} min-h-[40px]`}
          >
            <option value="">All categories</option>
            <option value="Games">Games</option>
            <option value="Consoles">Consoles</option>
            <option value="Accessories">Accessories</option>
          </select>
          <button type="button" onClick={load} disabled={loading} className={BUTTON_CLASS} aria-label="Refresh">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </>
      }
    >
      {error && <ErrorState message={error} onRetry={load} />}
      {!error && !data && <LoadingState />}
      {!error && data && data.items.length === 0 && <EmptyState>No products match.</EmptyState>}
      {!error && data && data.items.length > 0 && (
        <div className="space-y-2.5">
          {data.items.map((item) => (
            <InventoryRow key={item.id} item={item} onSaved={handleSaved} />
          ))}
          <p className="text-[11px] text-slate-500 pt-1">
            Lowering a price instantly triggers wishlist price-drop alerts for customers who saved the item. Total
            catalog value: {formatEGP(data.items.reduce((s, p) => s + p.price_egp * p.stock_qty, 0))}.
          </p>
        </div>
      )}
    </Panel>
  );
}
