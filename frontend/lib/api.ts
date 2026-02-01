import axios from 'axios';
import { auth } from './auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use((config) => {
  const authHeaders = auth.getAuthHeaders();
  config.headers = { ...config.headers, ...authHeaders };
  return config;
});

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      auth.clearAuthState();
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  
  register: (userData: any) =>
    api.post('/auth/register', userData),
  
  me: () =>
    api.get('/auth/me'),
  
  logout: () =>
    api.post('/auth/logout'),
};

// Products API
export const productsAPI = {
  getAll: (params?: any) =>
    api.get('/products', { params }),
  
  getById: (id: string) =>
    api.get(`/products/${id}`),
  
  create: (productData: any) =>
    api.post('/products', productData),
  
  update: (id: string, productData: any) =>
    api.put(`/products/${id}`, productData),
  
  delete: (id: string) =>
    api.delete(`/products/${id}`),
  
  checkAvailability: (id: string, startDate: string, endDate: string) =>
    api.get(`/products/${id}/availability`, { params: { startDate, endDate } }),
  
  getCalendar: (id: string, fromDate?: string) =>
    api.get(`/products/${id}/calendar`, { params: { fromDate } }),
};

// Orders API
export const ordersAPI = {
  getAll: () =>
    api.get('/orders'),
  
  getById: (id: string) =>
    api.get(`/orders/${id}`),
  
  create: (orderData: any) =>
    api.post('/orders', orderData),
  
  updateStatus: (id: string, status: string) =>
    api.put(`/orders/${id}/status`, { status }),
  
  confirm: (id: string) =>
    api.post(`/orders/${id}/confirm`),
};

// Admin API
export const adminAPI = {
  // Users
  getUsers: () =>
    api.get('/admin/users'),
  
  createUser: (userData: any) =>
    api.post('/admin/users', userData),
  
  updateUser: (id: string, userData: any) =>
    api.put(`/admin/users/${id}`, userData),
  
  deleteUser: (id: string) =>
    api.delete(`/admin/users/${id}`),
  
  // Settings
  getSettings: () =>
    api.get('/admin/settings'),
  
  updateSettings: (settings: any) =>
    api.put('/admin/settings', settings),
  
  // Reports
  getRevenueReport: (period?: string) =>
    api.get('/admin/reports/revenue', { params: { period } }),
  
  getProductsReport: () =>
    api.get('/admin/reports/products'),
  
  getActiveRentals: () =>
    api.get('/admin/reports/active-rentals'),
  
  getOverdueRentals: () =>
    api.get('/admin/reports/overdue'),
  
  updateLateFees: () =>
    api.post('/admin/update-late-fees'),
  
  getDashboard: () =>
    api.get('/admin/dashboard'),
};

// Cart API
export const cartAPI = {
  getCart: () =>
    api.get('/cart'),
  
  addToCart: (cartData: any) =>
    api.post('/cart', cartData),
  
  updateCartItem: (id: string, cartData: any) =>
    api.put(`/cart/${id}`, cartData),
  
  removeFromCart: (id: string) =>
    api.delete(`/cart/${id}`),
  
  clearCart: () =>
    api.delete('/cart'),
  
  cleanupExpired: () =>
    api.post('/cart/cleanup'),
};

// Payment API
export const paymentAPI = {
  getPaymentDetails: (orderId: string) =>
    api.get(`/payment/${orderId}`),
  
  processPayment: (orderId: string, paymentData: any) =>
    api.post(`/payment/${orderId}/process`, paymentData),
  
  getPaymentStatus: (orderId: string) =>
    api.get(`/payment/${orderId}/status`),
};

// Quotations API
export const quotationsAPI = {
  getAll: () =>
    api.get('/quotations'),
  
  getById: (id: string) =>
    api.get(`/quotations/${id}`),
  
  requestQuotation: (quotationData: any) =>
    api.post('/quotations/request', quotationData),
  
  modifyQuotation: (id: string, quotationData: any) =>
    api.put(`/quotations/${id}/modify`, quotationData),
  
  acceptQuotation: (id: string) =>
    api.post(`/quotations/${id}/accept`),
  
  rejectQuotation: (id: string, reason?: string) =>
    api.post(`/quotations/${id}/reject`, { reason }),
};

export default api;