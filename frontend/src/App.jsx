import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SettingsProvider } from './context/SettingsContext';
import { ToastProvider } from './context/ToastContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import MobileBottomNav from './components/MobileBottomNav';
import OnboardingModal from './components/OnboardingModal';
import Footer from './components/Footer';
import StoreAssistant from './components/StoreAssistant';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './modules/home/HomePage';
import LoginPage from './modules/auth/LoginPage';
import RegisterPage from './modules/auth/RegisterPage';
import AccountHubPage from './modules/account/AccountHubPage';
import StorefrontPage from './modules/storefront/StorefrontPage';

// Code-split heavier diagnostic, 3D, and BI modules for fast mobile load & zero bundle bloat
const PublicSerialCheckPage = lazy(() => import('./modules/vault/PublicSerialCheckPage'));
const MyVaultPage = lazy(() => import('./modules/vault/MyVaultPage'));
const GamepadLabPage = lazy(() => import('./modules/gamepad/GamepadLabPage'));
const VerifyCertPage = lazy(() => import('./modules/gamepad/VerifyCertPage'));
const ProductDetailPage = lazy(() => import('./modules/storefront/ProductDetailPage'));
const SquadBundlesPage = lazy(() => import('./modules/storefront/SquadBundlesPage'));
const TradeInPage = lazy(() => import('./modules/storefront/TradeInPage'));
const CheckoutPage = lazy(() => import('./modules/checkout/CheckoutPage'));
const MyOrdersPage = lazy(() => import('./modules/checkout/MyOrdersPage'));
const OrderDetailPage = lazy(() => import('./modules/checkout/OrderDetailPage'));
const AdminBIPage = lazy(() => import('./modules/admin_bi/AdminBIPage'));
const SettingsPage = lazy(() => import('./modules/settings/SettingsPage'));
const SupportAboutPage = lazy(() => import('./modules/support/SupportAboutPage'));

function RouteFallback() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-16 text-center text-xs font-mono text-slate-400">
      Loading PlayGrid EG module…
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <SettingsProvider>
        <AuthProvider>
          <ToastProvider>
            <CartProvider>
              <div className="min-h-screen w-full max-w-[100vw] overflow-x-clip flex flex-col bg-transparent text-slate-100 pb-20 md:pb-0">
                <Navbar />
                <main className="flex-1 w-full max-w-[100vw] overflow-x-clip">
                  <Suspense fallback={<RouteFallback />}>
                    <Routes>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/register" element={<RegisterPage />} />
                      <Route path="/account" element={<AccountHubPage />} />
                      <Route path="/settings" element={<SettingsPage />} />
                      <Route path="/support" element={<SupportAboutPage />} />
                      <Route path="/pro-tools" element={<Navigate to="/gamepad-lab" replace />} />
                      <Route path="/vault/check" element={<PublicSerialCheckPage />} />
                      <Route
                        path="/vault/my-devices"
                        element={
                          <ProtectedRoute>
                            <MyVaultPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route path="/gamepad-lab" element={<GamepadLabPage />} />
                      <Route path="/verify-cert/:certCode" element={<VerifyCertPage />} />
                      <Route
                        path="/admin/security"
                        element={<Navigate to="/admin/bi?section=security" replace />}
                      />

                      <Route path="/store" element={<StorefrontPage />} />
                      <Route path="/store/:productId" element={<ProductDetailPage />} />
                      <Route path="/squad-bundles" element={<SquadBundlesPage />} />
                      <Route path="/squad-bundles/:shareCode" element={<SquadBundlesPage />} />
                      <Route path="/trade-in" element={<TradeInPage />} />
                      <Route
                        path="/checkout"
                        element={
                          <ProtectedRoute>
                            <CheckoutPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/orders"
                        element={
                          <ProtectedRoute>
                            <MyOrdersPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/orders/:orderId"
                        element={
                          <ProtectedRoute>
                            <OrderDetailPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/admin/bi"
                        element={
                          <ProtectedRoute allowedRoles={['super_admin', 'inventory_manager']}>
                            <AdminBIPage />
                          </ProtectedRoute>
                        }
                      />

                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </Suspense>
                </main>
                <Footer />
                <MobileBottomNav />
                <OnboardingModal />
                <StoreAssistant />
              </div>
            </CartProvider>
          </ToastProvider>
        </AuthProvider>
      </SettingsProvider>
    </BrowserRouter>
  );
}
