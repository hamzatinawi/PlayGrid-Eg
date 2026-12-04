import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Gamepad2, Loader2, Search, ShoppingCart, Store, Tag } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';

export default function StorefrontPage() {
  const { user } = useAuth();
  const { items: cartItems, addToCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [category, setCategory] = useState('');
  const [platform, setPlatform] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState(null);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (category) params.category = category;
    if (platform) params.platform = platform;
    if (search.trim()) params.search = search.trim();
    api
      .get('/products', { params })
      .then((res) => setProducts(res.data || []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [category, platform, search]);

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="p-5 rounded-2xl bg-gradient-to-r from-cyan-950/50 to-violet-950/40 border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-mono uppercase text-cyan-300">
            Role 2 (Storefront &amp; Discovery) · Live Seeded Preview
          </span>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2 mt-0.5">
            <Store className="w-6 h-6 text-cyan-400" />
            PlayGrid EG Gaming Catalog ({products.length} Items)
          </h1>
        </div>
        <p className="text-xs text-slate-300 max-w-md">
          Served live from <code className="text-cyan-300">GET /api/products</code>. Role 2 expands this module with Price/PEGI/Genre Filters, Side-by-Side 2-Product Compare, Wishlist &amp; Verified Reviews.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search PS5 games, consoles, accessories…"
            className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#111827] border border-slate-700 text-sm text-white"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl bg-[#111827] border border-slate-700 text-sm text-white"
        >
          <option value="">All Categories</option>
          <option value="Games">Games</option>
          <option value="Consoles">Consoles</option>
          <option value="Accessories">Accessories</option>
        </select>
        <select
          value={platform}
          onChange={(e) => setPlatform(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl bg-[#111827] border border-slate-700 text-sm text-white"
        >
          <option value="">All Platforms</option>
          <option value="PS5">PS5</option>
          <option value="PS4">PS4</option>
        </select>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 text-sm">Loading Egyptian gaming catalog…</div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl bg-[#111827] border border-slate-800 hover:border-cyan-500/40 transition-all overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="h-44 bg-gradient-to-br from-slate-900 to-[#090d16] relative overflow-hidden flex items-center justify-center">
                  {p.image_url ? (
                    <img
                      src={p.image_url}
                      alt={p.title}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : (
                    <Gamepad2 className="w-12 h-12 text-slate-700" />
                  )}
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/75 border border-slate-700 text-[10px] font-mono text-cyan-300">
                    {p.platform}
                  </span>
                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-black/75 border border-slate-700 text-[10px] font-mono text-slate-300">
                    PEGI {p.pegi_rating}
                  </span>
                </div>
                <div className="p-4 space-y-2">
                  <p className="text-[11px] font-mono text-violet-300 flex items-center gap-1">
                    <Tag className="w-3 h-3" /> {p.category}
                  </p>
                  <h2 className="text-sm font-bold text-white line-clamp-1">{p.title}</h2>
                  <p className="text-xs text-slate-400 line-clamp-2">{p.description}</p>
                </div>
              </div>
              <div className="px-4 pb-4 pt-3 border-t border-slate-800/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-base font-extrabold font-mono text-emerald-300">
                    {p.price_egp.toLocaleString()} EGP
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {p.stock_qty > 0 ? `Stock: ${p.stock_qty}` : 'Out of stock'}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={p.stock_qty === 0 || addingId === p.id}
                  onClick={() => handleAddToCart(p)}
                  className={`w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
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
                      {cartQtyMap.get(p.id) ? ` (${cartQtyMap.get(p.id)} in cart)` : ''}
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
