import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

export const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

export const resolveImageUrl = (pathOrUrl) => {
  if (!pathOrUrl) return null;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${API_ORIGIN}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
};

export const formatINR = (amount) => {
  const num = Number(amount || 0);
  return `${num < 0 ? "−" : ""}₹${Math.abs(num).toLocaleString("en-IN", {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

const shopClient = axios.create({
  baseURL: `${API_BASE_URL}/shop`,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
  timeout: 12000,
});

shopClient.interceptors.response.use(
  (res) => res.data,
  (err) => {
    if (err.response?.data) return Promise.reject(err.response.data);
    return Promise.reject({
      success: false,
      message: "Unable to connect to the store right now.",
    });
  }
);

export const fetchShopSettings = () => shopClient.get("/settings");
export const fetchCategories = () => shopClient.get("/categories");
export const fetchFeaturedProducts = (limit = 6) =>
  shopClient.get("/featured-products", { params: { limit } });
export const fetchProducts = (params = {}) =>
  shopClient.get("/products", { params });
export const fetchCategoryProducts = (slug, params = {}) =>
  shopClient.get(`/categories/${slug}/products`, { params });
export const fetchProductDetail = (slug) => shopClient.get(`/products/${slug}`);
export const fetchBrands = () => shopClient.get("/brands");
/** Current price and stock for cart items, straight from the server. */
export const checkCart = (items) => shopClient.post("/cart/check", { items });
export const placeShopOrder = (payload) => shopClient.post("/orders", payload);
export const lookupShopOrder = (orderNumber, phone) =>
  shopClient.get(`/orders/${encodeURIComponent(orderNumber)}`, { params: { phone } });
export const submitProductInquiry = (payload) =>
  shopClient.post("/inquiries", payload);
