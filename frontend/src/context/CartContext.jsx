/**
 * Role 3 — Persistent Cart Context (`CartProvider` / `useCart`).
 *
 * Syncs `items`, `subtotalEgp`, and `itemCount` with `/api/cart` when authenticated,
 * automatically resetting on sign-out. Exposes `addToCart`, `updateQuantity`,
 * `removeItem`, `clearCart`, and `refreshCart` to Storefront, Navbar, and CheckoutPage.
 */
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user, demoLogin } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState([]);
  const [subtotalEgp, setSubtotalEgp] = useState(0);
  const [itemCount, setItemCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const applyCartPayload = useCallback((data) => {
    setItems(data?.items || []);
    setSubtotalEgp(Number(data?.subtotal_egp || 0));
    setItemCount(Number(data?.total_items || 0));
  }, []);

  const refreshCart = useCallback(async () => {
    if (!user) {
      applyCartPayload({ items: [], subtotal_egp: 0, total_items: 0 });
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get('/cart');
      applyCartPayload(data);
    } catch {
      applyCartPayload({ items: [], subtotal_egp: 0, total_items: 0 });
    } finally {
      setLoading(false);
    }
  }, [user, applyCartPayload]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = useCallback(
    async (productId, quantity = 1) => {
      if (!user) {
        showToast('Please sign in to add items to your cart.', 'warning');
        return null;
      }
      try {
        const { data } = await api.post('/cart', { product_id: productId, quantity });
        applyCartPayload(data);
        showToast('Added item to your cart.', 'success');
        return data;
      } catch (err) {
        const msg = err.response?.data?.detail || 'Could not add item to cart.';
        showToast(typeof msg === 'string' ? msg : 'Could not add item to cart.', 'error');
        return null;
      }
    },
    [user, applyCartPayload, showToast]
  );

  const updateQuantity = useCallback(
    async (itemId, quantity) => {
      if (!user) return null;
      try {
        const { data } = await api.patch(`/cart/${itemId}`, { quantity });
        applyCartPayload(data);
        return data;
      } catch (err) {
        const msg = err.response?.data?.detail || 'Failed to update cart quantity.';
        showToast(typeof msg === 'string' ? msg : 'Failed to update cart quantity.', 'error');
        return null;
      }
    },
    [user, applyCartPayload, showToast]
  );

  const removeItem = useCallback(
    async (itemId) => {
      if (!user) return null;
      try {
        const { data } = await api.delete(`/cart/${itemId}`);
        applyCartPayload(data);
        showToast('Removed item from cart.', 'info');
        return data;
      } catch (err) {
        const msg = err.response?.data?.detail || 'Failed to remove cart item.';
        showToast(typeof msg === 'string' ? msg : 'Failed to remove cart item.', 'error');
        return null;
      }
    },
    [user, applyCartPayload, showToast]
  );

  const clearCart = useCallback(async () => {
    if (!user) {
      applyCartPayload({ items: [], subtotal_egp: 0, total_items: 0 });
      return null;
    }
    try {
      const { data } = await api.delete('/cart');
      applyCartPayload(data);
      return data;
    } catch {
      return null;
    }
  }, [user, applyCartPayload]);

  const addBundleToCart = useCallback(
    async (bundleItems, { autoDemoSignIn = false } = {}) => {
      if (!Array.isArray(bundleItems) || bundleItems.length === 0) return null;
      if (!user) {
        if (!autoDemoSignIn) {
          showToast('Tap 1-Click Demo Customer Login first to add bundles to your cart.', 'warning');
          return null;
        }
        try {
          await demoLogin('customer');
        } catch {
          showToast('Please sign in to add bundles to your cart.', 'warning');
          return null;
        }
      }
      try {
        const { data } = await api.post('/cart/bulk', { items: bundleItems });
        applyCartPayload(data);
        showToast(`Added ${bundleItems.length}-item bundle to your cart!`, 'success');
        return data;
      } catch (err) {
        const msg = err.response?.data?.detail || 'Could not add bundle to cart.';
        showToast(typeof msg === 'string' ? msg : 'Could not add bundle to cart.', 'error');
        return null;
      }
    },
    [user, demoLogin, applyCartPayload, showToast]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        subtotalEgp,
        itemCount,
        loading,
        refreshCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        addBundleToCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
