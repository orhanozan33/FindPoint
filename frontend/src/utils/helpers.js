// Kategori renkleri
export const getCategoryColor = (category) => {
  const colors = {
    housing: '#3B82F6',
    vehicle: '#22C55E',
    buysell: '#F97316',
  };
  return colors[category] || '#6B7280';
};

// Kategori emojileri
export const getCategoryEmoji = (category) => {
  const emojis = {
    housing: '🏠',
    vehicle: '🚗',
    buysell: '🛍️',
  };
  return emojis[category] || '📦';
};

// Fiyat formatla (Kanada - CAD)
export const formatPrice = (price) => {
  if (!price) return '$0';
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
};

// Mesafe hesapla (Haversine formülü)
export const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3; // Dünya yarıçapı (metre)
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Metre cinsinden mesafe
};

// Tarih formatla
export const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
};

