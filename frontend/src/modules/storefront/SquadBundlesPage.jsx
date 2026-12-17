import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Copy,
  Gamepad2,
  Minus,
  Plus,
  Share2,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { StoreHubBar } from '../../components/HubSubNav';

const SQUAD_TIERS = [
  { size: 2, discount: 8, label: 'Duo Squad (2 Players)', badge: '8% OFF' },
  { size: 3, discount: 12, label: 'Trio Squad (3 Players)', badge: '12% OFF' },
  { size: 4, discount: 15, label: 'Full Lobby (4 Players)', badge: '15% OFF' },
];

/**
 * Interactive Squad Split-Cost Bundle Builder & Shareable Invite Portal (/squad-bundles).
 * Calculates tiered discounts (2=8%, 3=12%, 4=15%), exact per-player EGP share,
 * persistent share links, and live slot claim status.
 */
export default function SquadBundlesPage() {
  const { shareCode } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addBundleToCart } = useCart();
  const { language } = useSettings();
  const isAr = language === 'ar';
  const { showToast } = useToast();

  const [products, setProducts] = useState([]);
  const [recentBundles, setRecentBundles] = useState([]);
  const [activeBundle, setActiveBundle] = useState(null);

  const [bundleTitle, setBundleTitle] = useState('Weekend Co-Op & DualSense Squad');
  const [hostName, setHostName] = useState(user?.full_name || 'Squad Captain');
  const [squadSize, setSquadSize] = useState(4);
  const [selectedQty, setSelectedQty] = useState({});
  const [preview, setPreview] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const [claimerName, setClaimerName] = useState(user?.full_name || '');
  const [creating, setCreating] = useState(false);
  const [claimingSlot, setClaimingSlot] = useState(null);

  useEffect(() => {
    if (user?.full_name) {
      setHostName(user.full_name);
      setClaimerName(user.full_name);
    }
  }, [user]);

  useEffect(() => {
    api
      .get('/products')
      .then((res) => {
        const list = res.data || [];
        setProducts(list);
        if (list.length > 0 && Object.keys(selectedQty).length === 0) {
          const coopGame = list.find((p) => p.genres_tags?.toLowerCase().includes('co-op')) || list[0];
          const pad = list.find((p) => p.title?.toLowerCase().includes('dualsense')) || list[1];
          const init = {};
          if (coopGame) init[coopGame.id] = 1;
          if (pad) init[pad.id] = 2;
          setSelectedQty(init);
        }
      })
      .catch(() => {});

    api
      .get('/squad-bundles')
      .then((res) => setRecentBundles(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!shareCode) {
      setActiveBundle(null);
      return;
    }
    api
      .get(`/squad-bundles/${encodeURIComponent(shareCode)}`)
      .then((res) => setActiveBundle(res.data))
      .catch(() => {
        showToast(`Squad bundle '${shareCode}' was not found.`, 'error');
        setActiveBundle(null);
      });
  }, [shareCode]);

  const selectedItemsPayload = Object.entries(selectedQty)
    .filter(([, qty]) => qty > 0)
    .map(([pid, qty]) => ({ product_id: Number(pid), quantity: qty }));

  useEffect(() => {
    if (selectedItemsPayload.length === 0) {
      setPreview(null);
      return;
    }
    api
      .post('/squad-bundles/preview', {
        squad_size: squadSize,
        items: selectedItemsPayload,
      })
      .then((res) => setPreview(res.data))
      .catch(() => {});
  }, [squadSize, JSON.stringify(selectedItemsPayload)]);

  const updateItemQty = (productId, delta) => {
    setSelectedQty((prev) => {
      const nextQty = Math.max(0, Math.min(8, (prev[productId] || 0) + delta));
      const copy = { ...prev };
      if (nextQty === 0) {
        delete copy[productId];
      } else {
        copy[productId] = nextQty;
      }
      return copy;
    });
  };

  const handleCreateBundle = async (e) => {
    e.preventDefault();
    if (selectedItemsPayload.length === 0) {
      showToast('Select at least one game, controller, or headset.', 'warning');
      return;
    }
    setCreating(true);
    try {
      const { data } = await api.post('/squad-bundles', {
        title: bundleTitle,
        host_name: hostName || 'Squad Captain',
        squad_size: squadSize,
        items: selectedItemsPayload,
      });
      setActiveBundle(data);
      setRecentBundles((prev) => [data, ...prev]);
      showToast(`Squad bundle ${data.share_code} created!`, 'success');
      navigate(`/squad-bundles/${data.share_code}`);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Could not create squad bundle.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleClaimSlot = async (slotNumber) => {
    if (!activeBundle) return;
    const name = (claimerName || '').trim();
    if (name.length < 2) {
      showToast('Enter your name to claim a squad slot.', 'warning');
      return;
    }
    setClaimingSlot(slotNumber);
    try {
      const { data } = await api.post(
        `/squad-bundles/${encodeURIComponent(activeBundle.share_code)}/slots/${slotNumber}/claim`,
        { claimer_name: name }
      );
      setActiveBundle(data);
      showToast(`Slot #${slotNumber} claimed for ${name}!`, 'success');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Could not claim slot.', 'error');
    } finally {
      setClaimingSlot(null);
    }
  };

  const shareUrl = activeBundle
    ? `${window.location.origin}/squad-bundles/${activeBundle.share_code}`
    : '';

  const copyShareUrl = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Squad invite link copied to clipboard!', 'success');
    } catch {
      showToast('Copy failed; please copy from the invite input.', 'warning');
    }
  };

  const filteredProducts = products.filter((p) => {
    if (categoryFilter === 'COOP') return p.genres_tags?.toLowerCase().includes('co-op');
    if (categoryFilter === 'HARDWARE') return p.category === 'Accessories' || p.category === 'Consoles';
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6">
      <StoreHubBar />
      {/* Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-violet-950/60 via-[#111827] to-cyan-950/50 border border-violet-500/35 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-[11px] font-mono uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            PlayGrid EG · Squad Split-Cost Bundle Engine
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <Users className="w-7 h-7 text-violet-400" />
            {isAr ? 'باقات تقسيم التكلفة للأصحاب (Squad Bundles)' : 'Squad Split-Cost Bundles'}
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl">
            {isAr
              ? 'جمّع باقتك مع 2–4 أصحاب من الألعاب والدراعات والسماعات واحصل على خصم حتى 15% ورابط مشاركة فوري بالجنيه.'
              : 'Team up with 2–4 friends to bundle Co-Op games, DualSense controllers, and Pulse 3D headsets. Unlock up to 15% tiered discount and share one live EGP split link.'}
          </p>
        </div>
        <Link
          to="/store"
          className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white shrink-0"
        >
          Back to Storefront
        </Link>
      </div>

      {/* Active Shared Squad Invite View */}
      {activeBundle && (
        <section className="p-6 rounded-2xl bg-[#111827] border border-cyan-500/45 shadow-2xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/40 text-xs font-mono font-bold text-cyan-300">
                  {activeBundle.share_code}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold border ${
                    activeBundle.status === 'READY'
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  }`}
                >
                  {activeBundle.status === 'READY' ? 'SQUAD READY (ALL CLAIMED)' : `${activeBundle.claimed_slots_count}/${activeBundle.squad_size} SLOTS CLAIMED`}
                </span>
              </div>
              <h2 className="text-xl font-extrabold text-white mt-1.5">{activeBundle.title}</h2>
              <p className="text-xs text-slate-400">Hosted by {activeBundle.host_name}</p>
            </div>

            <div className="text-right">
              <p className="text-xs text-slate-400">Exact Share Per Player</p>
              <p className="text-3xl font-extrabold font-mono text-emerald-300">
                {activeBundle.per_player_egp.toLocaleString()} EGP
              </p>
              <p className="text-[11px] font-mono text-violet-300">
                {activeBundle.discount_pct}% Squad Discount (-{activeBundle.discount_egp.toLocaleString()} EGP)
              </p>
            </div>
          </div>

          {/* Shareable Link Copy Bar */}
          <div className="p-3.5 rounded-xl bg-[#090d16] border border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="flex items-center gap-2 text-xs text-slate-400 shrink-0">
              <Share2 className="w-4 h-4 text-cyan-400" />
              <span>Invite Link:</span>
            </div>
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 px-3 py-1.5 rounded-lg bg-[#111827] border border-slate-800 text-xs font-mono text-cyan-300"
            />
            <button
              type="button"
              onClick={copyShareUrl}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-xs font-bold text-white"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Invite Link
            </button>
          </div>

          {/* Bundle Items + Slot Claim Cards */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-2.5">
              <p className="text-xs font-mono uppercase text-slate-400">Included Gear ({activeBundle.items.length})</p>
              {activeBundle.items.map((item) => (
                <div key={item.product_id} className="p-3 rounded-xl bg-[#090d16] border border-slate-800 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-white">{item.title}</p>
                    <p className="text-slate-400 font-mono">
                      {item.quantity} × {item.unit_price_egp.toLocaleString()} EGP
                    </p>
                  </div>
                  <span className="font-mono font-bold text-cyan-300">{item.line_total_egp.toLocaleString()} EGP</span>
                </div>
              ))}
              <div className="p-3 rounded-xl bg-emerald-950/25 border border-emerald-500/30 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-300">Discounted Squad Total</span>
                <span className="font-extrabold text-emerald-300">{activeBundle.total_egp.toLocaleString()} EGP</span>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-mono uppercase text-slate-400">Live Squad Seats</p>
                <input
                  type="text"
                  value={claimerName}
                  onChange={(e) => setClaimerName(e.target.value)}
                  placeholder="Your display name to claim a seat…"
                  className="px-3 py-1.5 rounded-lg bg-[#090d16] border border-slate-700 text-xs text-white"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {activeBundle.slots.map((slot) => {
                  const claimed = slot.status === 'CLAIMED';
                  return (
                    <div
                      key={slot.id}
                      className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                        claimed
                          ? 'bg-emerald-950/25 border-emerald-500/40'
                          : 'bg-[#090d16] border-slate-800'
                      }`}
                    >
                      <div>
                        <p className="text-[11px] font-mono text-slate-400">PLAYER #{slot.slot_number}</p>
                        <p className="text-sm font-bold text-white">
                          {claimed ? slot.claimer_name : 'Open Squad Seat'}
                        </p>
                        <p className="text-xs font-mono text-emerald-300">{slot.share_egp.toLocaleString()} EGP</p>
                      </div>
                      {claimed ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 text-[11px] font-mono font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Claimed
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={claimingSlot === slot.slot_number}
                          onClick={() => handleClaimSlot(slot.slot_number)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold disabled:opacity-50"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          {claimingSlot === slot.slot_number ? 'Claiming…' : 'Claim Slot'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Builder Grid */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 p-6 rounded-2xl bg-[#111827] border border-slate-800 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-white">1. Pick Games &amp; Co-Op Hardware</h2>
            <div className="flex gap-1.5">
              {[
                { id: 'ALL', label: 'All' },
                { id: 'COOP', label: 'Co-Op Games' },
                { id: 'HARDWARE', label: 'Controllers & Headsets' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                    categoryFilter === tab.id
                      ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
                      : 'bg-[#090d16] border-slate-800 text-slate-400'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 max-h-[520px] overflow-y-auto pr-1">
            {filteredProducts.map((p) => {
              const qty = selectedQty[p.id] || 0;
              return (
                <div
                  key={p.id}
                  className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                    qty > 0
                      ? 'bg-violet-950/25 border-violet-500/50'
                      : 'bg-[#090d16] border-slate-800'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                      {p.image_url ? (
                        <img src={p.image_url} alt={p.title} className="w-full h-full object-cover" />
                      ) : (
                        <Gamepad2 className="w-5 h-5 text-slate-500" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-mono text-cyan-400">{p.platform} · {p.category}</span>
                      <h3 className="text-xs font-bold text-white line-clamp-1">{p.title}</h3>
                      <p className="text-xs font-mono text-emerald-300 mt-0.5">{p.price_egp.toLocaleString()} EGP</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800/70">
                    <span className="text-[11px] text-slate-400">In Bundle: {qty}</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateItemQty(p.id, -1)}
                        className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                        aria-label={`Remove ${p.title}`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateItemQty(p.id, 1)}
                        className="p-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300"
                        aria-label={`Add ${p.title}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Tier Selection & Summary */}
        <form onSubmit={handleCreateBundle} className="lg:col-span-5 p-6 rounded-2xl bg-[#111827] border border-slate-800 space-y-5">
          <h2 className="text-lg font-bold text-white">2. Configure Squad Split &amp; Share</h2>

          <div className="space-y-3">
            <label className="block text-xs font-semibold text-slate-300">Squad Name</label>
            <input
              type="text"
              required
              minLength={3}
              value={bundleTitle}
              onChange={(e) => setBundleTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm text-white"
            />
          </div>

          <div className="space-y-3">
            <label className="block text-xs font-semibold text-slate-300">Host / Captain Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={hostName}
              onChange={(e) => setHostName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm text-white"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-300">Squad Size &amp; Tiered Discount</label>
            <div className="grid grid-cols-3 gap-2">
              {SQUAD_TIERS.map((tier) => (
                <button
                  key={tier.size}
                  type="button"
                  onClick={() => setSquadSize(tier.size)}
                  className={`p-3 rounded-xl border text-center transition-all ${
                    squadSize === tier.size
                      ? 'bg-violet-500/20 border-violet-400 text-white'
                      : 'bg-[#090d16] border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="block text-sm font-extrabold">{tier.size} Players</span>
                  <span className="block text-[11px] font-mono text-emerald-300 font-bold mt-0.5">
                    {tier.badge}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {preview ? (
            <div className="p-4 rounded-xl bg-[#090d16] border border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Retail Subtotal</span>
                <span className="font-mono">{preview.subtotal_egp.toLocaleString()} EGP</span>
              </div>
              <div className="flex justify-between text-emerald-300">
                <span>Squad Tier Discount ({preview.discount_pct}%)</span>
                <span className="font-mono">-{preview.discount_egp.toLocaleString()} EGP</span>
              </div>
              <div className="flex justify-between text-white font-bold pt-2 border-t border-slate-800">
                <span>Bundle Total</span>
                <span className="font-mono">{preview.total_egp.toLocaleString()} EGP</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-slate-800">
                <span className="text-cyan-300 font-bold">Exact Share / Player</span>
                <span className="text-xl font-extrabold font-mono text-emerald-300">
                  {preview.per_player_egp.toLocaleString()} EGP
                </span>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#090d16] border border-slate-800 text-xs text-slate-400 text-center">
              Select at least 1 item on the left to calculate live EGP split.
            </div>
          )}

          <button
            type="submit"
            disabled={creating || !preview}
            className="w-full min-h-[46px] py-3 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 text-white font-bold text-sm shadow-lg disabled:opacity-50"
          >
            {creating ? 'Generating Shareable Link…' : 'Create Persistent Squad Invite Link'}
          </button>

          {preview && (
            <button
              type="button"
              onClick={async () => {
                const payload = Object.entries(selectedQty)
                  .filter(([, q]) => q > 0)
                  .map(([pid, q]) => ({ product_id: Number(pid), quantity: Number(q) }));
                const ok = await addBundleToCart(payload, { autoDemoSignIn: true });
                if (ok) navigate('/checkout');
              }}
              className="w-full min-h-[44px] py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 font-bold text-xs transition-all"
            >
              1-Tap Add Entire Squad Bundle to Cart &rarr;
            </button>
          )}
        </form>
      </div>

      {/* Recent Squads */}
      {recentBundles.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-white">Active Community Squads</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentBundles.map((b) => (
              <Link
                key={b.share_code}
                to={`/squad-bundles/${b.share_code}`}
                className="p-4 rounded-xl bg-[#111827] border border-slate-800 hover:border-cyan-500/50 transition-colors space-y-2"
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-cyan-300 font-bold">{b.share_code}</span>
                  <span className="text-emerald-300">{b.claimed_slots_count}/{b.squad_size} Claimed</span>
                </div>
                <p className="text-sm font-bold text-white line-clamp-1">{b.title}</p>
                <p className="text-xs font-mono text-slate-400">
                  {b.per_player_egp.toLocaleString()} EGP / player · {b.discount_pct}% Off
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
