import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

import Home from "./components/Pages/Home";
import AboutPage from "./components/Pages/AboutPage";
import Cursor from "./components/3d/Cursor";
import SmoothScroll from "./components/3d/SmoothScroll";
import Work from "./components/Pages/Work";
import { Contact } from "./components/Pages/Contact";
import BookCall from "./components/Contact/BookCall";
import Gallery from "./components/Pages/Gallery";

import { CartProvider } from "./context/CartContext";
import { AdminAuthProvider } from "./context/AdminAuthContext";

// Storefront pages (isolated)
import ShopPage from "./pages/Shop/ShopPage";
import ProductDetailsPage from "./pages/Shop/ProductDetailsPage";
import CartPage from "./pages/Shop/CartPage";
import CheckoutPage from "./pages/Shop/CheckoutPage";
import OrderConfirmationPage from "./pages/Shop/OrderConfirmationPage";

// Admin dashboard (isolated & protected)
import AdminLayout from "./components/Admin/AdminLayout";
import AdminLoginPage from "./pages/Admin/AdminLoginPage";
import AdminDashboardPage from "./pages/Admin/AdminDashboardPage";
import AdminProductsPage from "./pages/Admin/AdminProductsPage";
import AdminCategoriesPage from "./pages/Admin/AdminCategoriesPage";
import AdminInventoryPage from "./pages/Admin/AdminInventoryPage";
import AdminOrdersPage from "./pages/Admin/AdminOrdersPage";
import AdminCustomersPage from "./pages/Admin/AdminCustomersPage";
import AdminInquiriesPage from "./pages/Admin/AdminInquiriesPage";
import AdminReportsPage from "./pages/Admin/AdminReportsPage";
import AdminSettingsPage from "./pages/Admin/AdminSettingsPage";

const App = () => {
  return (
    <AdminAuthProvider>
      <CartProvider>
        <Router>
          <div className="min-h-screen bg-black text-white">
            {/* Global Components (automatically disabled on /admin/*) */}
            <Cursor />
            <SmoothScroll />

            {/* Routes */}
            <Routes>
              {/* Existing Portfolio Routes (Preserved) */}
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="works" element={<Work />} />
              <Route path="Gallery" element={<Gallery />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="BookCall" element={<BookCall />} />

              {/* Storefront Routes */}
              <Route path="/shop" element={<ShopPage />} />
              <Route path="/shop/category/:slug" element={<ShopPage />} />
              <Route path="/shop/product/:slug" element={<ProductDetailsPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/order-confirmation/:orderNumber" element={<OrderConfirmationPage />} />

              {/* Admin Auth & Protected Dashboard Routes */}
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboardPage />} />
                <Route path="products" element={<AdminProductsPage />} />
                <Route path="categories" element={<AdminCategoriesPage />} />
                <Route path="inventory" element={<AdminInventoryPage />} />
                <Route path="orders" element={<AdminOrdersPage />} />
                <Route path="customers" element={<AdminCustomersPage />} />
                <Route path="inquiries" element={<AdminInquiriesPage />} />
                <Route path="reports" element={<AdminReportsPage />} />
                <Route path="settings" element={<AdminSettingsPage />} />
              </Route>
            </Routes>
          </div>
        </Router>
      </CartProvider>
    </AdminAuthProvider>
  );
};

export default App;
