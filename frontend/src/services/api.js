import axios from 'axios';

// Mobilde ngrok URL'sini kullan, desktop'ta localhost
const getApiUrl = () => {
  // Eğer environment variable varsa onu kullan
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  
  // Mobilde (ngrok üzerinden) veya production'da
  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    // Ngrok backend URL'sini kullan (frontend ngrok URL'si değil, backend ngrok URL'si)
    // Backend ngrok URL'si: https://tannic-zulma-succinic.ngrok-free.dev
    const backendNgrokUrl = 'https://tannic-zulma-succinic.ngrok-free.dev';
    return `${backendNgrokUrl}/api`;
  }
  
  // Desktop'ta localhost
  return 'http://localhost:3000/api';
};

const API_BASE_URL = getApiUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 saniye timeout
});

// Token'ı header'a ekle
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('userToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const getListings = async (params = {}) => {
  try {
    // Kullanıcı dilini ekle (her zaman)
    const language = localStorage.getItem('userLanguage') || 'en';
    const paramsWithLang = { ...params, language };
    console.log('🌐 getListings - language parametresi:', language);
    const response = await api.get('/listings', { params: paramsWithLang });
    return response.data;
  } catch (error) {
    console.error('Error fetching listings:', error);
    throw error;
  }
};

export const getUserListings = async (status = null) => {
  try {
    // Kullanıcı dilini ekle
    const language = localStorage.getItem('userLanguage') || 'en';
    const params = { 
      userId: 'me', // Backend'de token'dan alınacak
      language
    };
    // Status parametresi sadece 'sold' için gönder (aktif ilanlar için gönderme, rezerve ilanları da dahil etmek için)
    if (status === 'sold') {
      params.status = status;
    }
    // status='active' veya null ise status parametresi gönderme, backend tüm aktif ve rezerve ilanları döndürecek
    const response = await api.get('/listings', { params });
    return response.data;
  } catch (error) {
    console.error('Error fetching user listings:', error);
    throw error;
  }
};

export const getListing = async (id) => {
  try {
    // Kullanıcı dilini ekle
    const language = localStorage.getItem('userLanguage') || 'en';
    const response = await api.get(`/listings/${id}`, { params: { language } });
    return response.data;
  } catch (error) {
    console.error('Error fetching listing:', error);
    throw error;
  }
};

export const getCategories = async () => {
  try {
    // Kullanıcı dilini ekle
    const language = localStorage.getItem('userLanguage') || 'en';
    const response = await api.get('/listings/categories/all', { params: { language } });
    return response.data;
  } catch (error) {
    console.error('Error fetching categories:', error);
    throw error;
  }
};

export const createListing = async (listingData) => {
  try {
    const response = await api.post('/listings', listingData);
    return response.data;
  } catch (error) {
    console.error('Error creating listing:', error);
    throw error;
  }
};

export const updateListing = async (id, listingData) => {
  try {
    const response = await api.put(`/listings/${id}`, listingData);
    return response.data;
  } catch (error) {
    console.error('Error updating listing:', error);
    throw error;
  }
};

export const deleteListing = async (id) => {
  try {
    const response = await api.delete(`/listings/${id}`);
    return response.data;
  } catch (error) {
    console.error('Error deleting listing:', error);
    throw error;
  }
};

export const cancelReserve = async (listingId) => {
  try {
    const response = await api.post('/messages/cancel-reserve', { listingId });
    return response.data;
  } catch (error) {
    console.error('Error canceling reserve:', error);
    throw error;
  }
};

// Sipariş fonksiyonları
export const createOrder = async (orderData) => {
  try {
    const response = await api.post('/orders', orderData);
    return response.data;
  } catch (error) {
    console.error('Error creating order:', error);
    throw error;
  }
};

export const getMyOrders = async (status = null) => {
  try {
    const params = status ? { status } : {};
    const response = await api.get('/orders/my-orders', { params });
    return response.data;
  } catch (error) {
    console.error('Error fetching orders:', error);
    throw error;
  }
};

export const updateOrderStatus = async (orderId, status) => {
  try {
    const response = await api.patch(`/orders/${orderId}/status`, { status });
    return response.data;
  } catch (error) {
    console.error('Error updating order status:', error);
    throw error;
  }
};

// Analytics fonksiyonları
export const trackListingEvent = async (listingId, eventType, userId = null) => {
  try {
    const response = await api.post('/orders/analytics', {
      listingId,
      eventType,
      userId
    });
    return response.data;
  } catch (error) {
    console.error('Error tracking event:', error);
    // Analytics hataları kritik değil, sessizce devam et
    return null;
  }
};

export const getListingAnalytics = async (listingId) => {
  try {
    const response = await api.get(`/orders/analytics/${listingId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching analytics:', error);
    throw error;
  }
};

export const getActiveBusinessListings = async () => {
  try {
    const response = await api.get('/business/active');
    return response.data;
  } catch (error) {
    console.error('Error fetching active business listings:', error);
    throw error;
  }
};

// Rezervasyon fonksiyonları
export const getReservations = async () => {
  try {
    const response = await api.get('/business/reservations');
    return response.data;
  } catch (error) {
    console.error('Error fetching reservations:', error);
    throw error;
  }
};

export const approveReservation = async (reservationId) => {
  try {
    const response = await api.patch(`/business/reservations/${reservationId}/approve`);
    return response.data;
  } catch (error) {
    console.error('Error approving reservation:', error);
    throw error;
  }
};

export default api;

