import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Gamepad2,
  Heart,
  MessageSquarePlus,
  ShieldCheck,
  ShoppingBag,
  Star,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import TrustBadges from './TrustBadges';
import TradeInCalculator from './TradeInCalculator';
import { useStorefrontState } from './storefrontState';

/**
 * Product Detail page showing specs, live Serial Vault & Gamepad Lab badges,
 * verified purchase reviews, cart actions, and modular 3D/Trade-In extension slots.
 */
export default function ProductDetailPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { user, demoLogin } = useAuth();
  const { addToCart } = useCart();
  const { language } = useSettings();
  const isAr = language === 'ar';
  const { showToast } = useToast();
  const { tradeInCreditEgp } = useStorefrontState();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [angles, setAngles] = useState([]);
  const [activeAngleIdx, setActiveAngleIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [inWishlist, setInWishlist] = useState(false);

  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadProduct = async () => {
    setLoading(true);
    setError('');
    try {
      const [prodRes, revRes] = await Promise.all([
        api.get(`/products/${productId}`),
        api.get(`/products/${productId}/reviews`),
      ]);
      setProduct(prodRes.data);
      setReviews(revRes.data || []);
      setAngles([]);
      setActiveAngleIdx(0);
      setZoomed(false);
    } catch (err) {
      setError(err.response?.data?.detail || 'Product not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
  }, [productId]);

  useEffect(() => {
    if (!user || !productId) return;
    api
      .get('/wishlist')
      .then((res) => {
        const found = (res.data || []).some((w) => String(w.product_id) === String(productId));
        setInWishlist(found);
      })
      .catch(() => {});
  }, [user, productId]);

  const handleToggleWishlist = async () => {
    if (!user) {
      showToast('Sign in to save items to your wishlist.', 'warning');
      return;
    }
    try {
      if (inWishlist) {
        await api.delete(`/wishlist/${product.id}`);
        setInWishlist(false);
        showToast('Removed from wishlist.', 'info');
      } else {
        await api.post(`/wishlist/${product.id}`);
        setInWishlist(true);
        showToast('Saved to wishlist.', 'success');
      }
    } catch {
      showToast('Could not update wishlist.', 'error');
    }
  };

  const handleAddAndCheckout = async (goCheckout = false) => {
    if (!user) {
      try {
        await demoLogin('customer');
      } catch {
        showToast('Please sign in to add items to your cart.', 'warning');
        navigate('/login');
        return;
      }
    }
    const ok = await addToCart(product.id, 1);
    if (ok && goCheckout) navigate('/checkout');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to post a review.', 'warning');
      return;
    }
    setSubmittingReview(true);
    try {
      const { data } = await api.post(`/products/${product.id}/reviews`, {
        rating,
        title: reviewTitle,
        comment: reviewComment,
      });
      setReviews((prev) => [data, ...prev]);
      setReviewTitle('');
      setReviewComment('');
      showToast('Review published!', 'success');
      loadProduct();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Could not submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return <div className="max-w-6xl mx-auto px-4 py-16 text-center text-slate-400 text-sm">Loading product passport…</div>;
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-lg font-bold text-rose-300">{error || 'Product not found'}</p>
        <Link to="/store" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 text-sm text-white">
          <ArrowLeft className="w-4 h-4" /> Back to Storefront
        </Link>
      </div>
    );
  }

  const isPreOwned = product.condition === 'VERIFIED_PRE_OWNED';
  const netAfterTradeIn = Math.max(0, product.price_egp - tradeInCreditEgp);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/store" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-cyan-300">
          <ArrowLeft className="w-4 h-4" /> {isAr ? 'العودة إلى المتجر' : 'Back to Store'}
        </Link>
        <span className="text-xs font-mono text-slate-400">
          SKU #{product.id} · {product.platform} · {product.category}
        </span>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: HD Product Studio Gallery & Multi-Angle Inspection */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-3xl bg-[#0f1522]/90 border border-white/[0.08] overflow-hidden shadow-2xl">
            <div className="px-4 py-2.5 bg-[#0b1120] border-b border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-xs font-mono text-cyan-300">
                  {product.platform}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-md text-xs font-mono font-bold border ${
                    isPreOwned
                      ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/50'
                      : 'bg-slate-900/90 text-slate-200 border-slate-700'
                  }`}
                >
                  {isPreOwned ? `VERIFIED PRE-OWNED (${product.condition_grade})` : 'NEW FACTORY SEALED'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-cyan-300"
              >
                {zoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
                {zoomed ? (isAr ? 'تصغير' : 'Reset Zoom') : isAr ? 'تكبير 2x' : 'Inspect 2x'}
              </button>
            </div>

            <div
              onClick={() => setZoomed((z) => !z)}
              className="relative aspect-[4/3] w-full bg-slate-950/90 flex items-center justify-center p-4 overflow-hidden cursor-zoom-in"
            >
              {(angles[activeAngleIdx]?.image_url || product.image_url) ? (
                <>
                  <img
                    src={angles[activeAngleIdx]?.image_url || product.image_url}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-25 scale-110 pointer-events-none"
                  />
                  <img
                    src={angles[activeAngleIdx]?.image_url || product.image_url}
                    alt={product.title}
                    className={`relative z-10 max-h-full max-w-full w-auto h-auto object-contain rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.7)] transition-transform duration-300 ${
                      zoomed ? 'scale-150 cursor-zoom-out' : 'hover:scale-[1.03]'
                    }`}
                  />
                </>
              ) : (
                <div className="flex flex-col items-center gap-3 text-slate-500">
                  <Gamepad2 className="w-16 h-16 text-cyan-500/60" />
                  <span className="text-xs font-mono uppercase">{product.platform} · {product.category}</span>
                </div>
              )}
            </div>

            {angles.length > 1 && (
              <div className="px-4 py-3 bg-[#0b1120] border-t border-slate-800 flex items-center gap-2 overflow-x-auto no-scrollbar">
                {angles.map((ang, idx) => (
                  <button
                    key={ang.id || idx}
                    type="button"
                    onClick={() => {
                      setActiveAngleIdx(idx);
                      setZoomed(false);
                    }}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap transition-all ${
                      activeAngleIdx === idx
                        ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50'
                        : 'bg-[#111827] text-slate-300 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {ang.label || `Angle ${idx + 1}`}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#111827] border border-slate-800">
              <span className="text-slate-400 block">{isAr ? 'التصنيف العمري' : 'PEGI Rating'}</span>
              <span className="font-mono font-bold text-white mt-0.5 block">{product.pegi_rating}</span>
            </div>
            <div className="p-3 rounded-xl bg-[#111827] border border-slate-800">
              <span className="text-slate-400 block">{isAr ? 'الضمان' : 'Warranty'}</span>
              <span className="font-mono font-bold text-emerald-300 mt-0.5 block">
                {product.warranty_months} {isAr ? 'شهر' : 'Months'}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#111827] border border-slate-800">
              <span className="text-slate-400 block">{isAr ? 'المخزون المتاح' : 'Inventory'}</span>
              <span className="font-mono font-bold text-cyan-300 mt-0.5 block">
                {product.stock_qty} {isAr ? 'متاح بالقاهرة' : 'in Cairo Hub'}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Product Info + Live Trust Badges */}
        <div className="lg:col-span-6 space-y-5">
          <div className="p-6 rounded-3xl bg-[#0f1522]/90 border border-white/[0.08] space-y-5 shadow-xl">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/40 text-[11px] font-mono text-violet-300">
                  {product.category}
                </span>
                {product.review_count > 0 && (
                  <span className="inline-flex items-center gap-1 text-xs font-mono text-amber-300">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {product.avg_rating.toFixed(1)} ({product.review_count} reviews)
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{product.title}</h1>
              <p className="text-sm text-slate-300 leading-relaxed">{product.description}</p>
              {product.genres_tags && (
                <p className="text-xs font-mono text-slate-400">Tags: {product.genres_tags}</p>
              )}
            </div>

            <div className="p-4 rounded-xl bg-[#090d16] border border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-400">{isAr ? 'السعر الرسمي في مصر' : 'Price (Egypt Retail EGP)'}</p>
                <p className="text-3xl font-extrabold font-mono text-emerald-300">
                  {product.price_egp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                </p>
                {tradeInCreditEgp > 0 && (
                  <p className="text-xs font-mono text-cyan-300 mt-1">
                    With Trade-In Credit (-{tradeInCreditEgp.toLocaleString()} EGP):{' '}
                    <strong className="text-white">{netAfterTradeIn.toLocaleString()} EGP Net</strong>
                  </p>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleToggleWishlist}
                  className={`p-3 rounded-xl border transition-colors ${
                    inWishlist
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-rose-300'
                  }`}
                  aria-label="Toggle wishlist"
                >
                  <Heart className={`w-5 h-5 ${inWishlist ? 'fill-rose-400' : ''}`} />
                </button>
                <button
                  type="button"
                  disabled={product.stock_qty <= 0}
                  onClick={() => handleAddAndCheckout(false)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-600/25 disabled:opacity-40 transition-all"
                >
                  <ShoppingBag className="w-4 h-4" />
                  {isAr ? 'أضف للسلة' : 'Add to Cart'}
                </button>
                <button
                  type="button"
                  disabled={product.stock_qty <= 0}
                  onClick={() => handleAddAndCheckout(true)}
                  className="px-4 py-3 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-white disabled:opacity-40 transition-colors"
                >
                  {isAr ? 'اشتري الآن' : 'Buy Now'}
                </button>
              </div>
            </div>

            {product.inspection_summary && (
              <p className="text-xs text-emerald-300 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                {product.inspection_summary}
              </p>
            )}

            <TrustBadges product={product} liveFetch />
          </div>

          <TradeInCalculator targetProduct={product} />
        </div>
      </div>

      {/* Verified Purchase Reviews */}
      <section className="p-6 rounded-2xl bg-[#111827] border border-slate-800 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <MessageSquarePlus className="w-5 h-5 text-cyan-400" />
            Verified Gamer Reviews ({reviews.length})
          </h2>
          <span className="text-xs font-mono text-slate-400">
            Verified Purchase badge granted automatically from completed orders
          </span>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={handleReviewSubmit} className="lg:col-span-5 p-4 rounded-xl bg-[#090d16] border border-slate-800 space-y-3">
            <h3 className="text-sm font-bold text-white">Write a Review</h3>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Rating</label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[#111827] border border-slate-700 text-xs text-white"
              >
                <option value={5}>5 Stars — Excellent</option>
                <option value={4}>4 Stars — Very Good</option>
                <option value={3}>3 Stars — Solid</option>
                <option value={2}>2 Stars — Fair</option>
                <option value={1}>1 Star — Poor</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Headline</label>
              <input
                type="text"
                required
                minLength={3}
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="e.g. Zero stick drift out of the box"
                className="w-full px-3 py-2 rounded-xl bg-[#111827] border border-slate-700 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Review Details</label>
              <textarea
                rows={3}
                required
                minLength={5}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share build quality, delivery speed in Cairo/Giza/Alex, or Gamepad Lab check…"
                className="w-full px-3 py-2 rounded-xl bg-[#111827] border border-slate-700 text-xs text-white"
              />
            </div>
            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-xs font-bold text-white disabled:opacity-50"
            >
              {submittingReview ? 'Submitting…' : 'Post Review'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {reviews.length === 0 ? (
              <div className="p-8 text-center rounded-xl bg-[#090d16] border border-slate-800 text-xs text-slate-400">
                No reviews yet. Be the first gamer in Egypt to review this item!
              </div>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="p-4 rounded-xl bg-[#090d16] border border-slate-800 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">{rev.title}</span>
                      {rev.verified_purchase && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-[10px] font-mono text-emerald-300">
                          <CheckCircle2 className="w-3 h-3" /> VERIFIED PURCHASE
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-mono text-amber-300">{'★'.repeat(rev.rating)}</span>
                  </div>
                  <p className="text-xs text-slate-300">{rev.comment}</p>
                  <p className="text-[11px] font-mono text-slate-500">
                    By {rev.author_name} · {new Date(rev.created_at).toLocaleDateString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
