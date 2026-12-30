import React, { lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AdminAuthProvider } from "../../context/AdminAuthContext";

const AdminLayout = lazy(() => import("../../components/Admin/AdminLayout"));
const AdminLoginPage = lazy(() => import("./AdminLoginPage"));
const AdminDashboardPage = lazy(() => import("./AdminDashboardPage"));
const AdminSellPage = lazy(() => import("./AdminSellPage"));
const AdminProductsPage = lazy(() => import("./AdminProductsPage"));
const AdminCategoriesPage = lazy(() => import("./AdminCategoriesPage"));
const AdminInventoryPage = lazy(() => import("./AdminInventoryPage"));
const AdminOrdersPage = lazy(() => import("./AdminOrdersPage"));
const AdminCustomersPage = lazy(() => import("./AdminCustomersPage"));
const AdminInquiriesPage = lazy(() => import("./AdminInquiriesPage"));
const AdminReportsPage = lazy(() => import("./AdminReportsPage"));
const AdminSettingsPage = lazy(() => import("./AdminSettingsPage"));

export default function AdminRoutes() {
  return (
    <AdminAuthProvider>
      <Routes>
        <Route path="login" element={<AdminLoginPage />} />
        <Route element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="sell" element={<AdminSellPage />} />
          <Route path="products" element={<AdminProductsPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="inventory" element={<AdminInventoryPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="customers" element={<AdminCustomersPage />} />
          <Route path="inquiries" element={<AdminInquiriesPage />} />
          <Route path="reports" element={<AdminReportsPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
        </Route>
      </Routes>
    </AdminAuthProvider>
  );
}
