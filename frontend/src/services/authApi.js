import axios from 'axios';

const getApiUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return '/api';
  }
  return 'http://localhost:3000/api';
};

const getBaseUrl = () => {
  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return '';
  }
  return 'http://localhost:3000';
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
  const token = localStorage.getItem('userToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    console.log('Request interceptor - Token added to headers');
  } else {
    console.warn('Request interceptor - No token found in localStorage');
  }
  return config;
});

// Response interceptor - 401 hatalarını yakala
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.error('401 Unauthorized - Token may be invalid or expired');
      // Token'ı temizle
      localStorage.removeItem('userToken');
      localStorage.removeItem('user');
      // Sayfayı yenile (login modal açılacak)
      if (window.location.pathname !== '/admin/login') {
        window.location.reload();
      }
    }
    return Promise.reject(error);
  }
);

export const login = async (email, password) => {
  const response = await api.post('/auth/login', { email, password });
  if (response.data.token) {
    localStorage.setItem('userToken', response.data.token);
    localStorage.setItem('user', JSON.stringify(response.data.user));
  }
  return response.data;
};

export const uploadProfilePhoto = async (file) => {
  try {
    const formData = new FormData();
    formData.append('photo', file);
    
    const baseUrl = getBaseUrl();
    const response = await axios.post(`${baseUrl}/api/upload/profile`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    console.log('Upload response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Upload error details:', error);
    throw error;
  }
};

export const register = async (data) => {
  // Önce profil resmini yükle
  let photoUrl = null;
  if (data.profilePhoto) {
    try {
      console.log('Uploading profile photo...');
      const uploadResult = await uploadProfilePhoto(data.profilePhoto);
      console.log('Upload result:', uploadResult);
      photoUrl = uploadResult.photoUrl;
      console.log('Photo URL saved:', photoUrl);
    } catch (error) {
      console.error('Photo upload error:', error);
      throw new Error('Profil resmi yüklenirken hata oluştu');
    }
  }
  
  // Sonra kullanıcıyı kaydet
  const registerData = {
    email: data.email,
    password: data.password,
    firstName: data.firstName,
    lastName: data.lastName,
    phone: data.phone,
    address: data.address,
    province: data.province,
    city: data.city,
    postalCode: data.postalCode,
    photoUrl: photoUrl
  };
  
  console.log('Registering user with data:', { ...registerData, password: '***' });
  const response = await api.post('/auth/register', registerData);
  console.log('Register response:', response.data);
  
  if (response.data.token) {
    localStorage.setItem('userToken', response.data.token);
    localStorage.setItem('user', JSON.stringify(response.data.user));
    console.log('User saved to localStorage:', response.data.user);
  }
  return response.data;
};

export const logout = () => {
  localStorage.removeItem('userToken');
  localStorage.removeItem('user');
};

export const getCurrentUser = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};

export const updateUserProfile = async (data) => {
  const token = localStorage.getItem('userToken');
  if (!token) {
    throw new Error('Token bulunamadı. Lütfen tekrar giriş yapın.');
  }
  
  console.log('Updating profile with token:', token ? 'Token exists' : 'No token');
  const response = await api.put('/auth/profile', data);
  if (response.data) {
    localStorage.setItem('user', JSON.stringify(response.data));
  }
  return response.data;
};

export const changePassword = async (currentPassword, newPassword) => {
  const response = await api.put('/auth/change-password', {
    currentPassword,
    newPassword
  });
  return response.data;
};

export const changeEmail = async (newEmail, password) => {
  const response = await api.put('/auth/change-email', {
    newEmail,
    password
  });
  if (response.data) {
    localStorage.setItem('user', JSON.stringify(response.data));
  }
  return response.data;
};

export default api;
