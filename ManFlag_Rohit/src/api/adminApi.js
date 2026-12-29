import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

const TOKEN_KEY = "manflag_admin_token";

export const getAdminToken = () => localStorage.getItem(TOKEN_KEY);
export const setAdminToken = (token) => {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
};

const adminClient = axios.create({
  baseURL: `${API_BASE_URL}/admin`,
  headers: {
    Accept: "application/json",
  },
  timeout: 15000,
});

adminClient.interceptors.request.use((config) => {
  const token = getAdminToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

adminClient.interceptors.response.use(
  (res) => res.data,
  (err) => {
    if (err.response?.status === 401) {
      setAdminToken(null);
      window.dispatchEvent(new Event("manflag-admin-unauthorized"));
    }
    if (err.response?.data) return Promise.reject(err.response.data);
    return Promise.reject({
      success: false,
      message: "Unable to connect to the server.",
    });
  }
);

// Auth
export const adminLogin = (payload) => adminClient.post("/login", payload);
export const adminLogout = () => adminClient.post("/logout");
export const fetchAdminMe = () => adminClient.get("/me");
export const updateAdminProfile = (payload) =>
  adminClient.put("/profile", payload);
export const updateAdminPassword = (payload) =>
  adminClient.put("/password", payload);

// Dashboard
export const fetchDashboard = () => adminClient.get("/dashboard");

// Categories
export const fetchAdminCategories = () => adminClient.get("/categories");
export const createCategory = (formData) =>
  adminClient.post("/categories", formData);
export const updateCategory = (id, formData) =>
  adminClient.post(`/categories/${id}`, formData);
export const deleteCategory = (id) => adminClient.delete(`/categories/${id}`);

// Products
export const fetchAdminProducts = (params = {}) =>
  adminClient.get("/products", { params });
export const fetchAdminProduct = (id) => adminClient.get(`/products/${id}`);
export const createProduct = (formData) =>
  adminClient.post("/products", formData);
export const updateProduct = (id, payload) =>
  payload instanceof FormData
    ? adminClient.post(`/products/${id}`, payload)
    : adminClient.put(`/products/${id}`, payload);
export const deleteProduct = (id) => adminClient.delete(`/products/${id}`);
export const deleteProductImage = (productId, imageId) =>
  adminClient.delete(`/products/${productId}/images/${imageId}`);
export const setPrimaryProductImage = (productId, imageId) =>
  adminClient.put(`/products/${productId}/images/${imageId}/primary`);

// Inventory
export const fetchInventory = (params = {}) =>
  adminClient.get("/inventory", { params });
export const adjustInventory = (payload) =>
  adminClient.post("/inventory/adjustments", payload);
export const fetchInventoryTransactions = (params = {}) =>
  adminClient.get("/inventory/transactions", { params });

// Orders
export const fetchAdminOrders = (params = {}) =>
  adminClient.get("/orders", { params });
export const fetchAdminOrder = (id) => adminClient.get(`/orders/${id}`);
export const createAdminOrder = (payload) =>
  adminClient.post("/orders", payload);
export const updateOrderStatus = (id, payload) =>
  adminClient.put(`/orders/${id}/status`, payload);
export const recordOrderPayment = (id, payload) =>
  adminClient.put(`/orders/${id}/payment`, payload);

// Customers
export const fetchAdminCustomers = (params = {}) =>
  adminClient.get("/customers", { params });
export const fetchAdminCustomer = (id) => adminClient.get(`/customers/${id}`);

// Inquiries
export const fetchAdminInquiries = (params = {}) =>
  adminClient.get("/inquiries", { params });
export const updateAdminInquiry = (id, payload) =>
  adminClient.put(`/inquiries/${id}`, payload);
export const convertInquiryToOrder = (id, payload) =>
  adminClient.post(`/inquiries/${id}/convert`, payload);

// Reports
export const fetchAdminReports = (params = {}) =>
  adminClient.get("/reports", { params });

export const downloadReportCsv = async (type) => {
  const token = getAdminToken();
  const res = await fetch(`${API_BASE_URL}/admin/reports/export/${type}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error("Export failed");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `manflag-${type}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

// Settings
export const fetchAdminSettings = () => adminClient.get("/settings");
export const updateAdminSettings = (settings) =>
  adminClient.put("/settings", { settings });
