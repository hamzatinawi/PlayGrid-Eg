import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './modules/home/HomePage';
import LoginPage from './modules/auth/LoginPage';
import RegisterPage from './modules/auth/RegisterPage';
import PublicSerialCheckPage from './modules/vault/PublicSerialCheckPage';
import MyVaultPage from './modules/vault/MyVaultPage';
import GamepadLabPage from './modules/gamepad/GamepadLabPage';
import VerifyCertPage from './modules/gamepad/VerifyCertPage';
import AdminSecurityPage from './modules/security/AdminSecurityPage';
import StorefrontPage from './modules/storefront/StorefrontPage';
import CheckoutPage from './modules/checkout/CheckoutPage';
import MyOrdersPage from './modules/checkout/MyOrdersPage';
import OrderDetailPage from './modules/checkout/OrderDetailPage';
import AdminBIPlaceholderPage from './modules/admin_bi/AdminBIPlaceholderPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <CartProvider>
            <div className="min-h-screen flex flex-col bg-[#090d16] text-slate-100">
              <Navbar />
              <main className="flex-1">
                <Routes>
                  {/* === ROLE 1 ROUTES (Integration, Security, Serial Vault, Gamepad Lab) === */}
                  <Route path="/" element={<HomePage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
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
                    element={
                      <ProtectedRoute allowedRoles={['super_admin']}>
                        <AdminSecurityPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* === TEAMMATE ROUTES (Roles 2, 3 & 4: Storefront, Checkout & Admin BI) === */}
                  <Route path="/store" element={<StorefrontPage />} />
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
                  <Route path="/admin/bi" element={<AdminBIPlaceholderPage />} />

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
            </div>
          </CartProvider>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
