import api from './api';

// İşletme sektörlerini getir
export const getBusinessSectors = async () => {
  try {
    const response = await api.get('/business/sectors');
    return response.data;
  } catch (error) {
    console.error('Error fetching business sectors:', error);
    throw error;
  }
};

// Kullanıcının işletme açma yetkisi var mı kontrol et
export const checkBusinessPermission = async () => {
  try {
    const response = await api.get('/business/permission');
    return response.data;
  } catch (error) {
    console.error('Error checking business permission:', error);
    throw error;
  }
};

// İşletme ilanı oluştur
export const createBusinessListing = async (formData) => {
  try {
    const response = await api.post('/business', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 60000, // 60 saniye timeout
    });
    return response.data;
  } catch (error) {
    console.error('Error creating business listing:', error);
    throw error;
  }
};

// Bekleyen işletme ilanlarını getir (admin)
export const getPendingBusinessListings = async () => {
  try {
    const response = await api.get('/business/pending');
    return response.data;
  } catch (error) {
    console.error('Error fetching pending business listings:', error);
    throw error;
  }
};

// İşletme ilanını onayla/reddet (admin)
export const approveBusinessListing = async (id, data) => {
  try {
    const response = await api.put(`/business/${id}/approve`, data);
    return response.data;
  } catch (error) {
    console.error('Error approving business listing:', error);
    throw error;
  }
};

// İşletme ilanını onay sürecine al (admin)
export const sendBusinessListingToApproval = async (id) => {
  try {
    const response = await api.put(`/business/${id}/send-to-approval`);
    return response.data;
  } catch (error) {
    console.error('Error sending business listing to approval:', error);
    throw error;
  }
};

// Kullanıcının işletme ilanlarını getir
export const getMyBusinesses = async () => {
  try {
    const response = await api.get('/business/my-businesses');
    return response.data;
  } catch (error) {
    console.error('Error fetching my businesses:', error);
    throw error;
  }
};

// Aktif işletme ilanlarını getir (admin)
export const getActiveBusinessListings = async () => {
  try {
    const response = await api.get('/business/active');
    return response.data;
  } catch (error) {
    console.error('Error fetching active business listings:', error);
    throw error;
  }
};

// İşletme detayını getir
export const getBusinessDetails = async (id) => {
  try {
    const response = await api.get(`/business/${id}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching business details:', error);
    throw error;
  }
};

// İşletme ilanını güncelle
export const updateBusinessListing = async (id, formData) => {
  try {
    const response = await api.put(`/business/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 60000, // 60 saniye timeout
    });
    return response.data;
  } catch (error) {
    console.error('Error updating business listing:', error);
    throw error;
  }
};





