import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Gamepad2,
  GitCompare,
  Heart,
  Loader2,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Star,
  Store,
  Tag,
  X,
} from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import TrustBadges from './TrustBadges';
import ProductCompareModal from './ProductCompareModal';
import RecommendationWidget from '../admin_bi/RecommendationWidget';
import { useStorefrontState } from './storefrontState';

const BILINGUAL_QUICK_CHIPS = [
  { label: 'PS5 فيفا', query: 'فيفا ps5' },
  { label: 'دراع 0% Drift', query: 'دراع مفحوص' },
  { label: 'بلايستيشن مستعمل', query: 'بلايستيشن مستعمل' },
  { label: 'Co-op تعاوني', query: 'تعاوني' },
  { label: 'Action / سبايدرمان', query: 'سبايدرمان' },
];

/**
 * Main Role 2 Storefront & Smart Discovery catalog page supporting bilingual Arabic/English
 * multi-keyword search, condition/platform/PEGI/price filters, wishlist, and 2-item comparison.
 */
export default function StorefrontPage() {
  const { user } = useAuth();
  const { items: cartItems, itemCount, subtotalEgp, addToCart } = useCart();
  const { preferredPlatform } = useSettings();
  const { showToast } = useToast();
  const { tradeInCreditEgp } = useStorefrontState();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [platform, setPlatform] = useState(() => preferredPlatform || '');
  const [condition, setCondition] = useState('');
  const [pegi, setPegi] = useState('');
  const [maxPrice, setMaxPrice] = useState(30000);
  const [sort, setSort] = useState('featured');
  const [onlyWishlist, setOnlyWishlist] = useState(false);

  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [compareIds, setCompareIds] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [finderOpen, setFinderOpen] = useState(true);

  useEffect(() => {
    if (!user) {
      setWishlistIds(new Set());
      return;
    }
    api
      .get('/wishlist')
      .then((res) => setWishlistIds(new Set((res.data || []).map((w) => w.product_id))))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = { sort };
    if (category) params.category = category;
    if (platform) params.platform = platform;
    if (condition) params.condition = condition;
    if (pegi) params.pegi = pegi;
    if (maxPrice < 30000) params.max_price = maxPrice;
    if (search.trim()) params.search = search.trim();

    api
      .get('/products', { params })
      .then((res) => {
        if (active) setProducts(res.data || []);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [category, platform, condition, pegi, maxPrice, sort, search]);

  const toggleWishlist = async (product) => {
    if (!user) {
      showToast('Sign in to save items to your wishlist.', 'warning');
      return;
    }
    const isSaved = wishlistIds.has(product.id);
    try {
      if (isSaved) {
        await api.delete(`/wishlist/${product.id}`);
        setWishlistIds((prev) => {
          const next = new Set(prev);
          next.delete(product.id);
          return next;
        });
        showToast(`Removed '${product.title}' from wishlist.`, 'info');
      } else {
        await api.post(`/wishlist/${product.id}`);
        setWishlistIds((prev) => new Set(prev).add(product.id));
        showToast(`Saved '${product.title}' to wishlist.`, 'success');
      }
    } catch {
      showToast('Could not update wishlist.', 'error');
    }
  };

  const toggleCompare = (productId) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 2) {
        showToast('Maximum 2 items can be compared side-by-side.', 'warning');
        return [prev[1], productId];
      }
      return [...prev, productId];
    });
  };

  const netPayableEgp = Math.max(0, subtotalEgp - tradeInCreditEgp);

  const displayedProducts = onlyWishlist
    ? products.filter((p) => wishlistIds.has(p.id))
    : products;

  const resetFilters = () => {
    setSearch('');
    setCategory('');
    setPlatform('');
    setCondition('');
    setPegi('');
    setMaxPrice(30000);
    setSort('featured');
    setOnlyWishlist(false);
  };

  const handleAddToCart = async (product) => {
    if (!user) {
      showToast('Please sign in to add items to your cart.', 'warning');
      navigate('/login', { state: { from: '/store' } });
      return;
    }
    setAddingId(product.id);
    try {
      await addToCart(product.id, 1);
    } finally {
      setAddingId(null);
    }
  };

  const cartQtyMap = new Map(cartItems.map((item) => [item.product_id, item.quantity]));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-24">
      {/* Storefront Hero Header */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-cyan-950/50 via-[#111827] to-violet-950/40 border border-cyan-500/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1">
          <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Verified Gaming Catalog · Bilingual Search &amp; Anti-Theft Hardware
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <Store className="w-7 h-7 text-cyan-400" />
            PlayGrid EG Catalog ({displayedProducts.length} Items)
          </h1>
          <p className="text-xs text-slate-300">
            Search in English or Egyptian Arabic, inspect 3D models, compare specs side-by-side, and verify pre-owned hardware live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/squad-bundles"
            className="px-3.5 py-2 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/40 text-xs font-semibold text-violet-200 transition-colors"
          >
            Squad Split Bundles (Up to 15% Off)
          </Link>
          <Link
            to="/trade-in"
            className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-semibold text-emerald-200 transition-colors"
          >
            Trade-In Calculator
          </Link>
          <Link
            to="/checkout"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#090d16] border border-slate-700 hover:border-cyan-500/50 text-xs font-mono text-cyan-300"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {itemCount} items · {netPayableEgp.toLocaleString()} EGP
            {tradeInCreditEgp > 0 && (
              <span className="text-emerald-400">(-{tradeInCreditEgp.toLocaleString()} Credit)</span>
            )}
          </Link>
        </div>
      </div>

      {/* Condition Tabs + Search Bar */}
      <div className="p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { value: '', label: 'All Listings' },
              { value: 'NEW', label: 'Factory Sealed (New)' },
              { value: 'VERIFIED_PRE_OWNED', label: 'Verified Pre-Owned' },
            ].map((tab) => (
              <button
                key={tab.value || 'all'}
                type="button"
                onClick={() => setCondition(tab.value)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  condition === tab.value
                    ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/50'
                    : 'bg-[#090d16] text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
            {user && (
              <button
                type="button"
                onClick={() => setOnlyWishlist((w) => !w)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  onlyWishlist
                    ? 'bg-rose-500/15 text-rose-300 border-rose-500/50'
                    : 'bg-[#090d16] text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                <Heart className="w-3.5 h-3.5" />
                Wishlist ({wishlistIds.size})
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setFinderOpen((o) => !o)}
              aria-expanded={finderOpen}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                finderOpen
                  ? 'bg-violet-500/20 text-violet-200 border-violet-500/50'
                  : 'bg-[#090d16] text-violet-300 border-violet-500/30 hover:border-violet-400/60'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {finderOpen ? 'Hide Smart Finder' : 'Smart Game Finder (AR / EN)'}
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs text-slate-400 hover:text-cyan-300 font-mono"
            >
              Reset Filters
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="relative md:col-span-5">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search English or Arabic (e.g. PS5, فيفا, دراع, مستعمل)…"
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-500"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="md:col-span-2 px-3 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-xs text-white"
          >
            <option value="">All Categories</option>
            <option value="Games">Games</option>
            <option value="Consoles">Consoles</option>
            <option value="Accessories">Accessories</option>
          </select>

          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="md:col-span-2 px-3 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-xs text-white"
          >
            <option value="">All Platforms</option>
            <option value="PS5">PS5</option>
            <option value="PS4">PS4</option>
          </select>

          <select
            value={pegi}
            onChange={(e) => setPegi(e.target.value)}
            className="md:col-span-1 px-2.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-xs text-white"
          >
            <option value="">PEGI</option>
            <option value="3+">3+</option>
            <option value="7+">7+</option>
            <option value="12+">12+</option>
            <option value="16+">16+</option>
            <option value="18+">18+</option>
            <option value="N/A">Hardware</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="md:col-span-2 px-3 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-xs text-white"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
            <option value="newest">Newest Listings</option>
          </select>
        </div>

        {/* Budget Slider + Quick Bilingual Chips */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-1 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono text-slate-400">Quick Search:</span>
            {BILINGUAL_QUICK_CHIPS.map((chip) => (
              <button
                key={chip.query}
                type="button"
                onClick={() => setSearch(chip.query)}
                className="px-2.5 py-1 rounded-lg bg-[#090d16] border border-slate-800 hover:border-cyan-500/50 text-[11px] text-cyan-300 transition-colors"
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs">
            <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-slate-400">Max Budget:</span>
            <input
              type="range"
              min={1000}
              max={30000}
              step={500}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-32 accent-cyan-400"
            />
            <span className="font-mono font-bold text-emerald-300 min-w-[84px] text-right">
              {maxPrice >= 30000 ? 'Any EGP' : `≤ ${maxPrice.toLocaleString()} EGP`}
            </span>
          </div>
        </div>
      </div>

      {/* Expandable Smart Recommendation Widget (Role 4 PG-404) */}
      {finderOpen && <RecommendationWidget />}

      {/* Product Grid */}
      {loading ? (
        <div className="p-14 text-center rounded-2xl bg-[#111827] border border-slate-800 text-slate-400 text-sm">
          Searching Egyptian gaming catalog &amp; syncing Serial Vault badges…
        </div>
      ) : displayedProducts.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-[#111827] border border-slate-800 space-y-3">
          <p className="text-base font-bold text-white">No matching gaming items found</p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Your search was logged to our Search-Gap Radar so PlayGrid EG stocks high-demand Egyptian titles next.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-xs font-semibold text-cyan-300"
            >
              Show All Products
            </button>
            <button
              type="button"
              onClick={() => setFinderOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-500/15 border border-violet-500/40 text-xs font-semibold text-violet-200"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Try Smart Game Finder
            </button>
          </div>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {displayedProducts.map((p) => {
            const isPreOwned = p.condition === 'VERIFIED_PRE_OWNED';
            const inWishlist = wishlistIds.has(p.id);
            const inCompare = compareIds.includes(p.id);

            return (
              <div
                key={p.id}
                className={`rounded-2xl bg-[#111827] border transition-all overflow-hidden flex flex-col justify-between shadow-lg ${
                  isPreOwned
                    ? 'border-emerald-500/35 hover:border-emerald-400/70'
                    : 'border-slate-800 hover:border-cyan-500/40'
                }`}
              >
                <div>
                  {/* Dedicated Metadata Header Bar (outside cover artwork) */}
                  <div className="px-3.5 py-2.5 bg-[#0b1120] border-b border-slate-800/80 flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border whitespace-nowrap ${
                        isPreOwned
                          ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/50'
                          : 'bg-slate-900/90 text-slate-300 border-slate-700'
                      }`}
                    >
                      {isPreOwned ? `PRE-OWNED · ${p.condition_grade}` : 'NEW SEALED'}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-[10px] font-mono text-cyan-300">
                        {p.platform}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-[10px] font-mono text-slate-300">
                        PEGI {p.pegi_rating}
                      </span>
                    </div>
                  </div>

                  {/* Framed Artwork Container (full cover/hardware visible with dark vignette) */}
                  <Link
                    to={`/store/${p.id}`}
                    className="relative block aspect-[4/3] w-full bg-slate-950/90 overflow-hidden p-3 flex items-center justify-center group border-b border-slate-800/60"
                  >
                    {p.image_url ? (
                      <>
                        <img
                          src={p.image_url}
                          alt=""
                          aria-hidden="true"
                          className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-25 scale-110 pointer-events-none"
                        />
                        <div className="relative z-10 w-full h-full flex items-center justify-center rounded-xl bg-slate-950/60 ring-1 ring-inset ring-white/10 overflow-hidden p-1.5">
                          <img
                            src={p.image_url}
                            alt={p.title}
                            className="max-h-full max-w-full w-auto h-auto object-contain rounded-lg shadow-[0_8px_24px_rgba(0,0,0,0.65)] brightness-[0.95] contrast-[1.03] group-hover:scale-[1.04] transition-transform duration-300"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                          <div className="pointer-events-none absolute inset-0 rounded-xl shadow-[inset_0_0_28px_rgba(2,6,23,0.75)]" />
                        </div>
                      </>
                    ) : (
                      <Gamepad2 className="w-12 h-12 text-slate-700 group-hover:text-cyan-400 transition-colors" />
                    )}
                  </Link>

                  <div className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-mono text-violet-300 flex items-center gap-1">
                        <Tag className="w-3 h-3" /> {p.category}
                      </p>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleWishlist(p)}
                          title={inWishlist ? 'Remove from wishlist' : 'Save to wishlist'}
                          className={`p-1.5 rounded-lg border transition-colors ${
                            inWishlist
                              ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                              : 'bg-[#090d16] border-slate-800 text-slate-400 hover:text-rose-300'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${inWishlist ? 'fill-rose-400' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCompare(p.id)}
                          title="Compare product"
                          className={`p-1.5 rounded-lg border transition-colors ${
                            inCompare
                              ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
                              : 'bg-[#090d16] border-slate-800 text-slate-400 hover:text-cyan-300'
                          }`}
                        >
                          <GitCompare className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <Link to={`/store/${p.id}`} className="block">
                      <h2 className="text-sm font-bold text-white hover:text-cyan-300 transition-colors line-clamp-1">
                        {p.title}
                      </h2>
                    </Link>

                    <p className="text-xs text-slate-400 line-clamp-2">{p.description}</p>

                    <TrustBadges product={p} compact />

                    {p.review_count > 0 && (
                      <div className="flex items-center gap-1 text-[11px] text-amber-300 font-mono">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{p.avg_rating.toFixed(1)}</span>
                        <span className="text-slate-400">({p.review_count})</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-4 pb-4 pt-3 border-t border-slate-800/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-base font-extrabold font-mono text-emerald-300">
                      {p.price_egp.toLocaleString()} EGP
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {p.stock_qty > 0 ? `Stock: ${p.stock_qty}` : 'Out of stock'}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      to={`/store/${p.id}`}
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors"
                    >
                      Inspect <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      type="button"
                      disabled={p.stock_qty === 0 || addingId === p.id}
                      onClick={() => handleAddToCart(p)}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                        p.stock_qty === 0
                          ? 'bg-slate-800/70 text-slate-500 border border-slate-800 cursor-not-allowed'
                          : 'bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white shadow-md disabled:opacity-60'
                      }`}
                    >
                      {addingId === p.id ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Adding…
                        </>
                      ) : p.stock_qty === 0 ? (
                        'Out of Stock'
                      ) : (
                        <>
                          <ShoppingCart className="w-3.5 h-3.5" />
                          Add to Cart
                          {cartQtyMap.get(p.id) ? ` (${cartQtyMap.get(p.id)})` : ''}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sticky Compare Bar */}
      {compareIds.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 px-5 py-3 rounded-2xl bg-[#0d1424]/95 border border-cyan-500/50 shadow-2xl backdrop-blur-xl flex items-center gap-4">
          <div className="text-xs text-slate-200 flex items-center gap-2">
            <GitCompare className="w-4 h-4 text-cyan-400" />
            <span>
              <strong>{compareIds.length}/2</strong> items selected for comparison
            </span>
          </div>
          {compareIds.length === 2 ? (
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-xs font-bold text-white"
            >
              Compare Now
            </button>
          ) : (
            <span className="text-[11px] font-mono text-slate-400">Pick 1 more item</span>
          )}
          <button
            type="button"
            onClick={() => setCompareIds([])}
            className="text-xs text-slate-400 hover:text-white"
          >
            Clear
          </button>
        </div>
      )}

      {compareOpen && compareIds.length === 2 && (
        <ProductCompareModal
          leftId={compareIds[0]}
          rightId={compareIds[1]}
          onClose={() => setCompareOpen(false)}
        />
      )}
    </div>
  );
}
