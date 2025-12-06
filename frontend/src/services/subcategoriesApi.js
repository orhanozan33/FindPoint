import api from './api.js';

// Belirli bir kategoriye ait alt kategorileri getir
export const getSubcategoriesByCategory = async (categorySlug) => {
  try {
    const response = await api.get(`/subcategories/category/${categorySlug}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching subcategories:', error);
    return [];
  }
};

// Tüm alt kategorileri getir (kategori slug'ına göre gruplanmış)
export const getAllSubcategories = async () => {
  try {
    const response = await api.get('/subcategories');
    return response.data;
  } catch (error) {
    console.error('Error fetching all subcategories:', error);
    return {};
  }
};

