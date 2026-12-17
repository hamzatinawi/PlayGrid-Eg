import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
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
import { StoreHubBar } from '../../components/HubSubNav';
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
  const { preferredPlatform, t } = useSettings();
  const s = t.store;
  const { showToast } = useToast();
  const { tradeInCreditEgp } = useStorefrontState();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') || '';
  const urlMaxPrice = Number(searchParams.get('max_price')) || 30000;
  const urlCondition = searchParams.get('condition') || '';

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState(null);
  const [search, setSearch] = useState(urlQuery);
  const [priceDrops, setPriceDrops] = useState([]);
  const [category, setCategory] = useState('');
  const [platform, setPlatform] = useState(() => preferredPlatform || '');
  const [condition, setCondition] = useState(urlCondition);
  const [pegi, setPegi] = useState('');
  const [maxPrice, setMaxPrice] = useState(urlMaxPrice);
  const [sort, setSort] = useState('featured');
  const [onlyWishlist, setOnlyWishlist] = useState(false);

  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [compareIds, setCompareIds] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [finderOpen, setFinderOpen] = useState(true);

  useEffect(() => {
    setSearch(urlQuery);
    if (searchParams.get('max_price')) setMaxPrice(Number(searchParams.get('max_price')));
    if (searchParams.get('condition')) setCondition(searchParams.get('condition'));
  }, [urlQuery, searchParams]);

  useEffect(() => {
    if (!user) {
      setWishlistIds(new Set());
      setPriceDrops([]);
      return;
    }
    api
      .get('/wishlist')
      .then((res) => {
        const list = res.data || [];
        setWishlistIds(new Set(list.map((w) => w.product_id)));
        setPriceDrops(list.filter((w) => w.has_price_drop));
      })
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
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 pb-12">
      <StoreHubBar />

      {/* Wishlist Price-Drop Alert Banner */}
      {priceDrops.length > 0 && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-emerald-950/60 via-[#111827] to-cyan-950/40 border border-emerald-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5">
            <BellRing className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
            <div className="text-xs">
              <p className="font-bold text-white">
                {s.priceDropTitle} ({priceDrops.length})
              </p>
              <p className="text-slate-300 mt-0.5">
                {priceDrops
                  .slice(0, 2)
                  .map((d) => `${d.product?.title}: -${Number(d.price_drop_egp).toLocaleString()} EGP (-${d.price_drop_pct}%)`)
                  .join(' · ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOnlyWishlist(true)}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold shrink-0"
          >
            {s.viewDrops}
          </button>
        </div>
      )}

      {/* Storefront Hero Header */}
      <div className="p-5 sm:p-6 rounded-3xl bg-[#0f1522]/90 border border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1">
          <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            {s.badge}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <Store className="w-7 h-7 text-cyan-400" />
            {s.title} ({displayedProducts.length})
          </h1>
          <p className="text-xs text-slate-300">{s.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/squad-bundles"
            className="px-3.5 py-2 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/40 text-xs font-semibold text-violet-200 transition-colors"
          >
            {s.squadCta}
          </Link>
          <Link
            to="/trade-in"
            className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-semibold text-emerald-200 transition-colors"
          >
            {s.tradeCta}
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
      <div className="p-4 sm:p-5 rounded-3xl bg-[#0f1522]/85 border border-white/[0.08] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { value: '', label: s.allListings },
              { value: 'NEW', label: s.newSealed },
              { value: 'VERIFIED_PRE_OWNED', label: s.preOwned },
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
                {s.wishlist} ({wishlistIds.size})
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
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {displayedProducts.map((p) => {
            const isPreOwned = p.condition === 'VERIFIED_PRE_OWNED';
            const inWishlist = wishlistIds.has(p.id);
            const inCompare = compareIds.includes(p.id);

            return (
              <div
                key={p.id}
                className="group rounded-2xl bg-[#0f1522]/90 border border-white/[0.08] hover:border-blue-500/50 hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex flex-col justify-between shadow-lg"
              >
                <div>
                  {/* PlayStation Store Artwork-First Square Cover */}
                  <div className="relative aspect-[4/3] w-full bg-[#070a12] overflow-hidden">
                    <Link to={`/store/${p.id}`} className="block w-full h-full">
                      {p.image_url ? (
                        <img
                          src={p.image_url}
                          alt={p.title}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Gamepad2 className="w-12 h-12 text-slate-700" />
                        </div>
                      )}
                    </Link>

                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

                    {/* Top-Left Condition Pill */}
                    {isPreOwned && (
                      <span className="absolute top-2.5 start-2.5 px-2 py-0.5 rounded-md bg-emerald-500/95 text-slate-950 text-[9px] font-mono font-extrabold shadow">
                        PRE-OWNED · {p.condition_grade}
                      </span>
                    )}

                    {/* Top-Right Floating Glass Actions */}
                    <div className="absolute top-2.5 end-2.5 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => toggleWishlist(p)}
                        title={inWishlist ? 'Remove from wishlist' : 'Save to wishlist'}
                        className={`w-8 h-8 rounded-full backdrop-blur-md border flex items-center justify-center transition-colors ${
                          inWishlist
                            ? 'bg-rose-500/90 border-rose-400 text-white'
                            : 'bg-black/55 border-white/15 text-slate-200 hover:bg-black/80'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${inWishlist ? 'fill-white' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleCompare(p.id)}
                        title="Compare product"
                        className={`w-8 h-8 rounded-full backdrop-blur-md border flex items-center justify-center transition-colors ${
                          inCompare
                            ? 'bg-blue-600 border-blue-400 text-white'
                            : 'bg-black/55 border-white/15 text-slate-200 hover:bg-black/80'
                        }`}
                      >
                        <GitCompare className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Bottom-Left Platform Pill */}
                    <span className="absolute bottom-2.5 start-2.5 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-xs border border-white/15 text-[10px] font-mono font-bold text-white">
                      {p.platform}
                    </span>

                    {p.review_count > 0 && (
                      <span className="absolute bottom-2.5 end-2.5 px-1.5 py-0.5 rounded-md bg-black/75 backdrop-blur-xs text-[10px] font-mono text-amber-300 inline-flex items-center gap-1">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {p.avg_rating.toFixed(1)}
                      </span>
                    )}
                  </div>

                  {/* Clean Metadata Body */}
                  <div className="p-3 sm:p-3.5 space-y-1.5">
                    <Link to={`/store/${p.id}`} className="block">
                      <h2 className="text-xs sm:text-sm font-bold text-white group-hover:text-blue-300 transition-colors line-clamp-1">
                        {p.title}
                      </h2>
                    </Link>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span className="truncate">{p.category}</span>
                      <span className="font-mono text-[10px] shrink-0">
                        {p.stock_qty > 0 ? `${p.stock_qty} left` : 'Sold out'}
                      </span>
                    </div>
                    <TrustBadges product={p} compact />
                  </div>
                </div>

                {/* Clean Price + PlayStation Cobalt Add-to-Cart Footer */}
                <div className="px-3 sm:px-3.5 pb-3.5 pt-2 flex items-center justify-between gap-2 border-t border-white/[0.06]">
                  <span className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-white">
                    {p.price_egp.toLocaleString()}{' '}
                    <span className="text-[10px] font-semibold text-blue-400">EGP</span>
                  </span>
                  <button
                    type="button"
                    disabled={p.stock_qty === 0 || addingId === p.id}
                    onClick={() => handleAddToCart(p)}
                    className={`min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold transition-all shrink-0 ${
                      p.stock_qty === 0
                        ? 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                        : 'bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/20 disabled:opacity-60'
                    }`}
                  >
                    {addingId === p.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : p.stock_qty === 0 ? (
                      'Sold Out'
                    ) : (
                      <>
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{s.addToCart}</span>
                        {cartQtyMap.get(p.id) ? ` (${cartQtyMap.get(p.id)})` : ''}
                      </>
                    )}
                  </button>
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
