import React, { lazy, Suspense, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

import Home from "./components/Pages/Home";
import Cursor from "./components/3d/Cursor";
import SmoothScroll from "./components/3d/SmoothScroll";
import ErrorBoundary from "./components/Site/ErrorBoundary";
import QuickBar from "./components/Site/QuickBar";
import RouteEffects from "./components/Site/RouteEffects";
import { CartProvider } from "./context/CartContext";
import { LanguageProvider } from "./i18n/LanguageContext";
import { SHOP_READY } from "./lib/site";

// Only Home is in the first download. The other pages arrive when needed, or quietly once Home is idle.
const sitePages = {
  about: () => import("./components/Pages/AboutPage"),
  works: () => import("./components/Pages/Work"),
  gallery: () => import("./components/Pages/Gallery"),
  contact: () => import("./components/Pages/Contact"),
  booking: () => import("./components/Pages/BookingPage"),
};
const AboutPage = lazy(sitePages.about);
const Work = lazy(sitePages.works);
const Gallery = lazy(sitePages.gallery);
const Contact = lazy(sitePages.contact);
const BookingPage = lazy(sitePages.booking);

const ShopPage = lazy(() => import("./pages/Shop/ShopPage"));
const ProductDetailsPage = lazy(() => import("./pages/Shop/ProductDetailsPage"));
const CartPage = lazy(() => import("./pages/Shop/CartPage"));
const CheckoutPage = lazy(() => import("./pages/Shop/CheckoutPage"));
const OrderConfirmationPage = lazy(() => import("./pages/Shop/OrderConfirmationPage"));
const AdminRoutes = lazy(() => import("./pages/Admin/AdminRoutes"));

const App = () => {
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!navigator.connection?.saveData && !window.location.pathname.startsWith("/admin")) Object.values(sitePages).forEach((load) => load().catch(() => {}));
    }, 5000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <ErrorBoundary>
    <LanguageProvider>
      <CartProvider>
        <Router>
          <div className="min-h-screen bg-black text-white">
            <RouteEffects />
            <Cursor />
            <SmoothScroll />

            <Suspense fallback={<div className="min-h-screen bg-black" role="status" aria-label="Loading" />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/works" element={<Work />} />
                <Route path="/Gallery" element={<Gallery />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/BookCall" element={<BookingPage />} />

                {/* The shop and admin need the server, so a build without one leaves them out */}
                {SHOP_READY && (
                  <>
                    <Route path="/shop" element={<ShopPage />} />
                    <Route path="/shop/category/:slug" element={<ShopPage />} />
                    <Route path="/shop/product/:slug" element={<ProductDetailsPage />} />
                    <Route path="/cart" element={<CartPage />} />
                    <Route path="/checkout" element={<CheckoutPage />} />
                    <Route path="/order-confirmation/:orderNumber" element={<OrderConfirmationPage key="confirmation" />} />
                    <Route path="/track-order" element={<OrderConfirmationPage key="track" />} />
                    <Route path="/admin/*" element={<AdminRoutes />} />
                  </>
                )}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>

            <QuickBar />
          </div>
        </Router>
      </CartProvider>
    </LanguageProvider>
    </ErrorBoundary>
  );
};

export default App;
