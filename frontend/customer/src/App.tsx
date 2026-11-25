/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect } from 'react';
import { ClerkProvider, AuthenticateWithRedirectCallback } from '@clerk/clerk-react';
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import Navbar from './components/Navbar';
import BottomNav from './components/BottomNav';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import ProtectedRoute from './components/ProtectedRoute';
import CookieConsent from './components/CookieConsent';
import OfflineBanner from './components/OfflineBanner';
import VersionUpdateModal from './components/VersionUpdateModal';
import FloatingWhatsApp from './components/FloatingWhatsApp';
import DebugOverlay from './components/DebugOverlay';
import AppShell from './components/AppShell';
import Portal from './components/Portal';
import { IosInstallPrompt } from './components/IosInstallPrompt';
import { nativeApp } from './services/nativeService';
import { motion, AnimatePresence } from 'motion/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { Analytics } from '@vercel/analytics/react';

import Home from './pages/Home';
// Lazy loading secondary routes
const Shop = lazy(() => import('./pages/Shop'));
const Category = lazy(() => import('./pages/Category'));
const ProductDetails = lazy(() => import('./pages/ProductDetails'));
const Cart = lazy(() => import('./pages/Cart'));
const Checkout = lazy(() => import('./pages/Checkout'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const Profile = lazy(() => import('./pages/Profile'));
const Wishlist = lazy(() => import('./pages/Wishlist'));
const OrderSuccess = lazy(() => import('./pages/OrderSuccess'));
const PaymentRetry = lazy(() => import('./pages/PaymentRetry'));
const TrackOrder = lazy(() => import('./pages/TrackOrder'));
const Terms = lazy(() => import('./pages/Terms'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const RefundPolicy = lazy(() => import('./pages/RefundPolicy'));
const ShippingPolicy = lazy(() => import('./pages/ShippingPolicy'));
const ContactUs = lazy(() => import('./pages/ContactUs'));
const NotFound = lazy(() => import('./pages/NotFound'));


import ScrollToTop from './components/ScrollToTop';

const AnimatedRoutes = () => {
  const location = useLocation();
  return (
    <AnimatePresence 
      mode="wait"
      onExitComplete={() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
        if (document.documentElement) document.documentElement.scrollTop = 0;
        if (document.body) document.body.scrollTop = 0;
      }}
    >
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.4, ease: "easeInOut" }}
      >
        <Suspense fallback={<div className="flex h-screen items-center justify-center">Loading...</div>}>
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/category/:main" element={<Category />} />
            <Route path="/category/:main/:sub" element={<Category />} />
            <Route path="/product/:id" element={<ProductDetails />} />
            <Route path="/cart" element={<Cart />} />
            <Route 
              path="/checkout" 
              element={
                <ProtectedRoute>
                  <Checkout />
                </ProtectedRoute>
              } 
            />
            <Route path="/login/*" element={<AuthPage />} />
            <Route path="/signup/*" element={<AuthPage />} />
            <Route 
              path="/profile" 
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              } 
            />
            <Route path="/order-success" element={<OrderSuccess />} />
            <Route path="/payment-retry" element={<PaymentRetry />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/track-order" element={<TrackOrder />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/refund-policy" element={<RefundPolicy />} />
            <Route path="/shipping-policy" element={<ShippingPolicy />} />
            <Route path="/contact" element={<ContactUs />} />

            {/* OAuth callback — Clerk handles this automatically */}
            <Route path="/sso-callback" element={<AuthenticateWithRedirectCallback />} />

            {/* Fallback 404 Route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  );
};

import { LanguageProvider } from './context/LanguageContext';

const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || 'pk_test_cmVndWxhci1rb2RpYWstNjg2NS5jbGVyay5hY2NvdW50cy5kZXYk';

export default function App() {
  return (
    <ClerkProvider publishableKey={clerkPubKey}>
      <LanguageProvider>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <Router>
                <ScrollToTop />
                <AppContent />
              </Router>
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </LanguageProvider>
    </ClerkProvider>
  );
}

const AppContent = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isAuthPage = location.pathname.startsWith('/login') || location.pathname.startsWith('/signup');

  useEffect(() => {
    nativeApp.init(navigate);
  }, [navigate]);

  return (
    <AppShell>
      <DebugOverlay />
      <OfflineBanner />
      {!isAuthPage && <Navbar />}
      <div 
        className="flex-grow w-full flex flex-col"
        style={{
          paddingBottom: isAuthPage ? '0px' : 'calc(var(--bottom-nav-h, 60px) + var(--safe-bottom, 0px) + 24px)'
        }}
      >
        <AnimatedRoutes />
      </div>
      {!isAuthPage && <Footer />}

      {/* Body-Level Portal for Fixed UI Overlays (Immunized against Parent Transforms) */}
      <Portal>
        <CartDrawer />
        {!isAuthPage && <BottomNav />}
        <FloatingWhatsApp />
        <IosInstallPrompt />
        <CookieConsent />
        <VersionUpdateModal />
        <Toaster position="top-center" richColors />
      </Portal>

      <SpeedInsights />
      <Analytics />
    </AppShell>
  );
};

