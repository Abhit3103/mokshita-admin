import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';


const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('mok_token') || localStorage.getItem('mokshita_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Global response error normaliser
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const msg =
      err?.response?.data?.message ||
      err?.response?.data?.error ||
      err?.message ||
      'An unexpected error occurred.';
    return Promise.reject(new Error(msg));
  }
);

// ── Auth ──────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/api/auth/register', data),
  login: (data) => api.post('/api/auth/login', data),
  me: () => api.get('/api/auth/me'),
  updateProfile: (data) => api.put('/api/auth/profile', data),
};

// ── Products ──────────────────────────────────────────────────
export const productsAPI = {
  getAll: (params) => api.get('/api/products', { params }),
  getBySlug: (slug) => api.get(`/api/products/${slug}`),
  create: (data) => api.post('/api/products', data),
  update: (id, data) => api.put(`/api/products/${id}`, data),
  delete: (id) => api.delete(`/api/products/${id}`),
};

// ── Categories ────────────────────────────────────────────────
export const categoriesAPI = {
  getAll: () => api.get('/api/categories'),
  getSubcategories: (slug) => api.get(`/api/categories/${slug}`),
};

// ── Cart ──────────────────────────────────────────────────────
export const cartAPI = {
  get: () => api.get('/api/cart'),
  add: (data) => api.post('/api/cart', data),
  update: (id, data) => api.put(`/api/cart/item/${id}`, data),
  remove: (id) => api.delete(`/api/cart/item/${id}`),
  sync: (items) => api.post('/api/cart/sync', { items }),
};

// ── Orders ────────────────────────────────────────────────────
export const ordersAPI = {
  checkout: (data) => api.post('/api/orders/checkout', data),
  myOrders: () => api.get('/api/orders/my-orders'),
};

// ── Admin ─────────────────────────────────────────────────────
export const adminAPI = {
  getAllOrders: (params) => api.get('/api/admin/orders', { params }),
  updateStatus: (id, status) => api.put(`/api/admin/orders/${id}/status`, { status }),
  updateTracking: (id, tracking_note) =>
    api.put(`/api/admin/orders/${id}/tracking`, { tracking_note }),

  // Categories & Subcategories
  createCategory: (data) => api.post('/api/admin/categories', data),
  updateCategory: (id, data) => api.put(`/api/admin/categories/${id}`, data),
  deleteCategory: (id) => api.delete(`/api/admin/categories/${id}`),
  
  createSubcategory: (data) => api.post('/api/admin/subcategories', data),
  updateSubcategory: (id, data) => api.put(`/api/admin/subcategories/${id}`, data),
  deleteSubcategory: (id) => api.delete(`/api/admin/subcategories/${id}`),

  // Customer Inquiries (Leads)
  getLeads: () => api.get('/api/leads'),

  // Razorpay secure confirmation check
  verifyRazorpayPayment: (paymentId) => api.get(`/api/payments/verify-razorpay/${paymentId}`),
};

// ── CMS ───────────────────────────────────────────────────────
export const cmsAPI = {
  getHomepage: () => api.get('/api/content/homepage'),
  updateSection: (key, content) => api.put(`/api/content/${key}`, { content }),
};

export default api;
