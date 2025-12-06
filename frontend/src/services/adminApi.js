import axios from 'axios';

const getApiUrl = () => {
  // Eğer environment variable varsa onu kullan
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  
  // Mobilde (ngrok üzerinden) veya production'da
  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    // Vite proxy kullanıyoruz, sadece /api yeterli
    return '/api';
  }
  
  // Desktop'ta localhost - Vite proxy kullan
  return '/api';
};

const API_BASE_URL = getApiUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Token'ı header'a ekle
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('adminToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Admin API fonksiyonları
export const adminLogin = async (email, password) => {
  try {
    const response = await api.post('/admin/auth/login', { email, password });
    if (response.data.token) {
      localStorage.setItem('adminToken', response.data.token);
      localStorage.setItem('adminUser', JSON.stringify(response.data.user));
    }
    return response.data;
  } catch (error) {
    console.error('Admin login API error:', error);
    throw error;
  }
};

export const adminRegister = async (email, password, displayName) => {
  const response = await api.post('/admin/auth/register', { email, password, displayName });
  if (response.data.token) {
    localStorage.setItem('adminToken', response.data.token);
    localStorage.setItem('adminUser', JSON.stringify(response.data.user));
  }
  return response.data;
};

export const adminLogout = () => {
  localStorage.removeItem('adminToken');
  localStorage.removeItem('adminUser');
};

export const getAdminUsers = async (params = {}) => {
  const response = await api.get('/admin/users', { params });
  return response.data;
};

export const getAdminUser = async (id) => {
  const response = await api.get(`/admin/users/${id}`);
  return response.data;
};

export const updateAdminUser = async (id, data) => {
  const response = await api.put(`/admin/users/${id}`, data);
  return response.data;
};

export const deleteAdminUser = async (id) => {
  const response = await api.delete(`/admin/users/${id}`);
  return response.data;
};

export const getAdminListings = async (params = {}) => {
  const response = await api.get('/admin/listings', { params });
  return response.data;
};

export const updateListingStatus = async (id, status) => {
  const response = await api.put(`/admin/listings/${id}/status`, { status });
  return response.data;
};

export const deleteAdminListing = async (id) => {
  const response = await api.delete(`/admin/listings/${id}`);
  return response.data;
};

export const getAdminCategories = async () => {
  const response = await api.get('/admin/categories');
  return response.data;
};

export const createAdminCategory = async (data) => {
  const response = await api.post('/admin/categories', data);
  return response.data;
};

export const updateAdminCategory = async (id, data) => {
  const response = await api.put(`/admin/categories/${id}`, data);
  return response.data;
};

export const deleteAdminCategory = async (id) => {
  const response = await api.delete(`/admin/categories/${id}`);
  return response.data;
};

export const moveAdminCategory = async (id, direction) => {
  const response = await api.post(`/admin/categories/${id}/move`, { direction });
  return response.data;
};

// Subcategories Management
export const getAdminSubcategories = async (categoryId = null) => {
  const url = categoryId 
    ? `/admin/subcategories/category/${categoryId}`
    : '/admin/subcategories';
  const response = await api.get(url);
  return response.data;
};

export const createAdminSubcategory = async (data) => {
  const response = await api.post('/admin/subcategories', data);
  return response.data;
};

export const updateAdminSubcategory = async (id, data) => {
  const response = await api.put(`/admin/subcategories/${id}`, data);
  return response.data;
};

export const deleteAdminSubcategory = async (id) => {
  const response = await api.delete(`/admin/subcategories/${id}`);
  return response.data;
};

export const moveAdminSubcategory = async (id, direction) => {
  const response = await api.post(`/admin/subcategories/${id}/move`, { direction });
  return response.data;
};

export const reorderAdminSubcategory = async (id, newIndex, categoryId, groupName) => {
  const response = await api.post(`/admin/subcategories/${id}/reorder`, { 
    new_index: newIndex,
    category_id: categoryId,
    group_name: groupName || null  // null, undefined, veya boş string ise null gönder
  });
  return response.data;
};

export const transferAdminSubcategory = async (id, targetCategoryId) => {
  const response = await api.post(`/admin/subcategories/${id}/transfer`, { target_category_id: targetCategoryId });
  return response.data;
};

// Database Management
export const getDatabaseTables = async () => {
  const response = await api.get('/admin/database/tables');
  return response.data;
};

export const getTableData = async (tableName) => {
  const response = await api.get(`/admin/database/tables/${tableName}`);
  return response.data;
};

export const executeQuery = async (sql) => {
  const response = await api.post('/admin/database/query', { sql });
  return response.data;
};

export const getDatabaseStats = async () => {
  const response = await api.get('/admin/database/stats');
  return response.data;
};

// Server Management
export const getServerStatus = async () => {
  const response = await api.get('/admin/server/status');
  return response.data;
};

export const restartServer = async () => {
  const response = await api.post('/admin/server/restart');
  return response.data;
};

export const stopServer = async () => {
  const response = await api.post('/admin/server/stop');
  return response.data;
};

// Security Settings
export const getSecuritySettings = async () => {
  const response = await api.get('/admin/security/settings');
  return response.data;
};

export const updateSecuritySetting = async (key, value, description) => {
  const response = await api.put(`/admin/security/settings/${key}`, { value, description });
  return response.data;
};

export const changeAdminPassword = async (oldPassword, newPassword) => {
  const response = await api.post('/admin/security/change-password', { oldPassword, newPassword });
  return response.data;
};

export const getLoginHistory = async () => {
  const response = await api.get('/admin/security/login-history');
  return response.data;
};

// Notifications
export const getNotifications = async (params = {}) => {
  const response = await api.get('/admin/notifications', { params });
  return response.data;
};

export const getUnreadNotificationCount = async () => {
  const response = await api.get('/admin/notifications/unread-count');
  return response.data;
};

export const createNotification = async (data) => {
  const response = await api.post('/admin/notifications', data);
  return response.data;
};

export const markNotificationAsRead = async (id) => {
  const response = await api.put(`/admin/notifications/${id}/read`);
  return response.data;
};

export const markAllNotificationsAsRead = async () => {
  const response = await api.put('/admin/notifications/mark-all-read');
  return response.data;
};

export const deleteNotification = async (id) => {
  const response = await api.delete(`/admin/notifications/${id}`);
  return response.data;
};

// Business Listings
export const getPendingBusinessListings = async () => {
  const response = await api.get('/business/pending');
  return response.data;
};

export const getActiveBusinessListings = async () => {
  const response = await api.get('/business/active');
  return response.data;
};

export const approveBusinessListing = async (id, data) => {
  const response = await api.put(`/business/${id}/approve`, data);
  return response.data;
};

export const sendBusinessListingToApproval = async (id) => {
  const response = await api.put(`/business/${id}/send-to-approval`);
  return response.data;
};

export default api;

