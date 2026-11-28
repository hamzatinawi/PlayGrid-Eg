import { useEffect, useState } from 'react';

const CART_KEY = 'playgrid_storefront_cart';
const TRADEIN_KEY = 'playgrid_tradein_credit';
const STATE_EVENT = 'playgrid:storefront-state';

function emitStateChange() {
  window.dispatchEvent(new CustomEvent(STATE_EVENT));
}

/**
 * Read persisted storefront cart items from localStorage.
 * @returns {Array<{id:number,title:string,price_egp:number,platform:string,condition:string,image_url:string,quantity:number}>}
 */
export function getCartItems() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Add or increment a product in the local storefront checkout draft cart.
 * @param {object} product
 * @param {number} qty
 */
export function addToCart(product, qty = 1) {
  const items = getCartItems();
  const existing = items.find((i) => i.id === product.id);
  if (existing) {
    existing.quantity += qty;
  } else {
    items.push({
      id: product.id,
      title: product.title,
      price_egp: product.price_egp,
      platform: product.platform,
      condition: product.condition || 'NEW',
      image_url: product.image_url || '',
      quantity: qty,
    });
  }
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  emitStateChange();
}

/**
 * Remove a product from the local storefront cart.
 * @param {number} productId
 */
export function removeFromCart(productId) {
  const next = getCartItems().filter((i) => i.id !== productId);
  localStorage.setItem(CART_KEY, JSON.stringify(next));
  emitStateChange();
}

/**
 * Clear all items in the local storefront cart.
 */
export function clearCart() {
  localStorage.removeItem(CART_KEY);
  emitStateChange();
}

/**
 * Read active applied trade-in quote credit from localStorage.
 * @returns {object|null}
 */
export function getAppliedTradeIn() {
  try {
    const raw = localStorage.getItem(TRADEIN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Persist an applied trade-in credit quote so checkout/product pages reflect net EGP payable.
 * @param {object} quote
 */
export function applyTradeInCredit(quote) {
  localStorage.setItem(TRADEIN_KEY, JSON.stringify(quote));
  emitStateChange();
}

/**
 * Clear active applied trade-in credit.
 */
export function clearTradeInCredit() {
  localStorage.removeItem(TRADEIN_KEY);
  emitStateChange();
}

/**
 * Reactive hook syncing storefront cart & trade-in credit across Role 2 pages.
 */
export function useStorefrontState() {
  const [cartItems, setCartItems] = useState(getCartItems);
  const [tradeIn, setTradeIn] = useState(getAppliedTradeIn);

  useEffect(() => {
    const sync = () => {
      setCartItems(getCartItems());
      setTradeIn(getAppliedTradeIn());
    };
    window.addEventListener(STATE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(STATE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const cartSubtotal = cartItems.reduce((sum, i) => sum + i.price_egp * i.quantity, 0);
  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const tradeInCreditEgp = tradeIn?.trade_in_value_egp || 0;
  const netPayableEgp = Math.max(0, cartSubtotal - tradeInCreditEgp);

  return {
    cartItems,
    cartCount,
    cartSubtotal,
    tradeIn,
    tradeInCreditEgp,
    netPayableEgp,
  };
}
