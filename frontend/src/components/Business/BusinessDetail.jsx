import React, { useState, useEffect } from 'react';
import { X, MapPin, Phone, Mail, Clock, Calendar, Star, Image as ImageIcon, ZoomIn, ChevronLeft, ChevronRight, FileText, CheckCircle } from 'lucide-react';
import { getBusinessDetails } from '../../services/businessApi';

const BusinessDetail = ({ businessId, onClose, onShowOnMap }) => {
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [showImageModal, setShowImageModal] = useState(false);
  const [imageModalIndex, setImageModalIndex] = useState(0);

  useEffect(() => {
    if (businessId) {
      loadBusinessDetails();
    }
  }, [businessId]);

  const loadBusinessDetails = async () => {
    try {
      setLoading(true);
      const data = await getBusinessDetails(businessId);
      setBusiness(data);
    } catch (error) {
      console.error('Error loading business details:', error);
    } finally {
      setLoading(false);
    }
  };

  const getBaseUrl = () => {
    if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      return '';
    }
    return 'http://localhost:3000';
  };

  const getImageUrl = (imagePath) => {
    if (!imagePath) return null;
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return imagePath;
    }
    const baseUrl = getBaseUrl();
    return `${baseUrl}${imagePath}`;
  };

  const getAllImages = () => {
    const images = [];
    if (business?.images && Array.isArray(business.images)) {
      images.push(...business.images);
    } else if (business?.image) {
      images.push(business.image);
    }
    return images;
  };

  const getMenuFiles = () => {
    if (business?.business_data?.menu && Array.isArray(business.business_data.menu)) {
      return business.business_data.menu;
    }
    return [];
  };

  const formatOpeningHours = (hours) => {
    if (!hours || typeof hours !== 'object') return null;
    const dayLabels = {
      monday: 'Pazartesi',
      tuesday: 'Salı',
      wednesday: 'Çarşamba',
      thursday: 'Perşembe',
      friday: 'Cuma',
      saturday: 'Cumartesi',
      sunday: 'Pazar'
    };
    return Object.entries(hours).map(([day, time]) => (
      <div key={day} className="flex justify-between py-1 border-b border-gray-100 last:border-0">
        <span className="font-medium text-gray-700">{dayLabels[day] || day}:</span>
        <span className="text-gray-600">{time || 'Kapalı'}</span>
      </div>
    ));
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
        <div className="bg-white rounded-lg p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (!business) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
        <div className="bg-white rounded-lg p-8 text-center">
          <p className="text-gray-600">İşletme bulunamadı</p>
          <button
            onClick={onClose}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Kapat
          </button>
        </div>
      </div>
    );
  }

  const images = getAllImages();
  const menuFiles = getMenuFiles();
  const businessData = business.business_data || {};

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 overflow-y-auto">
        <div className="min-h-screen flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl my-8 relative">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-400 text-white p-6 rounded-t-lg">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-4">
                  <span className="text-5xl">{business.sector_icon || '🏢'}</span>
                  <div>
                    <h2 className="text-2xl font-bold">{business.business_name}</h2>
                    <p className="text-blue-100">{business.sector_name || business.sector}</p>
                    {business.business_type && (
                      <p className="text-sm text-blue-100 mt-1">{business.business_type}</p>
                    )}
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Görseller */}
              {images.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-3 flex items-center space-x-2">
                    <ImageIcon className="w-5 h-5" />
                    <span>Görseller</span>
                  </h3>
                  <div className="relative">
                    <div className="relative w-full h-96 bg-gray-100 rounded-lg overflow-hidden group">
                      <img
                        src={getImageUrl(images[selectedImageIndex])}
                        alt={`Görsel ${selectedImageIndex + 1}`}
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          e.target.src = 'https://placehold.co/800x600/cccccc/ffffff?text=Resim+Yok';
                        }}
                      />
                      {images.length > 1 && (
                        <>
                          <button
                            onClick={() => setSelectedImageIndex((prev) => (prev - 1 + images.length) % images.length)}
                            className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/50 text-white p-2 rounded-full hover:bg-black/70 transition-colors opacity-0 group-hover:opacity-100"
                          >
                            <ChevronLeft className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => setSelectedImageIndex((prev) => (prev + 1) % images.length)}
                            className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/50 text-white p-2 rounded-full hover:bg-black/70 transition-colors opacity-0 group-hover:opacity-100"
                          >
                            <ChevronRight className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => {
                              setImageModalIndex(selectedImageIndex);
                              setShowImageModal(true);
                            }}
                            className="absolute top-4 right-4 bg-black/50 text-white p-2 rounded-full hover:bg-black/70 transition-colors opacity-0 group-hover:opacity-100"
                          >
                            <ZoomIn className="w-5 h-5" />
                          </button>
                        </>
                      )}
                    </div>
                    {images.length > 1 && (
                      <div className="grid grid-cols-6 gap-2 mt-3">
                        {images.map((img, index) => (
                          <button
                            key={index}
                            onClick={() => setSelectedImageIndex(index)}
                            className={`relative aspect-square rounded-lg overflow-hidden border-2 ${
                              selectedImageIndex === index
                                ? 'border-blue-500 ring-2 ring-blue-200'
                                : 'border-gray-200 hover:border-blue-300'
                            }`}
                          >
                            <img
                              src={getImageUrl(img)}
                              alt={`Thumbnail ${index + 1}`}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.src = 'https://placehold.co/150x150/cccccc/ffffff?text=Resim';
                              }}
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Açıklama */}
              {business.description && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold mb-2">Hakkında</h3>
                  <p className="text-gray-700 whitespace-pre-wrap">{business.description}</p>
                </div>
              )}

              {/* İşletme Detayları */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Çalışma Saatleri */}
                {businessData.opening_hours && (
                  <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
                    <h3 className="text-lg font-semibold mb-3 flex items-center space-x-2">
                      <Clock className="w-5 h-5 text-blue-600" />
                      <span>Çalışma Saatleri</span>
                    </h3>
                    <div className="space-y-1">
                      {formatOpeningHours(businessData.opening_hours)}
                    </div>
                  </div>
                )}

                {/* Konum ve İletişim */}
                <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
                  <h3 className="text-lg font-semibold mb-3">İletişim Bilgileri</h3>
                  <div className="space-y-2">
                    {(business.address || business.city || business.province) && (
                      <div className="flex items-start space-x-2 text-gray-700">
                        <MapPin className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                        <div>
                          {business.address && <p>{business.address}</p>}
                          {(business.city || business.province) && (
                            <p>{business.city}{business.city && business.province ? ', ' : ''}{business.province}</p>
                          )}
                        </div>
                      </div>
                    )}
                    {business.phone && business.show_phone !== false && (
                      <div className="flex items-center space-x-2 text-gray-700">
                        <Phone className="w-5 h-5 text-blue-600" />
                        <a href={`tel:${business.phone}`} className="hover:text-blue-600">
                          {business.phone}
                        </a>
                      </div>
                    )}
                    {business.email && (
                      <div className="flex items-center space-x-2 text-gray-700">
                        <Mail className="w-5 h-5 text-blue-600" />
                        <a href={`mailto:${business.email}`} className="hover:text-blue-600">
                          {business.email}
                        </a>
                      </div>
                    )}
                    {(business.latitude && business.longitude) && (
                      <button
                        onClick={() => {
                          if (onShowOnMap) {
                            onShowOnMap({
                              lat: parseFloat(business.latitude),
                              lng: parseFloat(business.longitude),
                              name: business.business_name
                            });
                          }
                          onClose();
                        }}
                        className="w-full mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2"
                      >
                        <MapPin className="w-4 h-4" />
                        <span>Haritada Göster</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Sektör Özel Bilgiler */}
              {Object.entries(businessData).map(([key, value]) => {
                if (key === 'menu' || key === 'images' || key === 'opening_hours') return null;
                
                if (Array.isArray(value) && value.length > 0) {
                  return (
                    <div key={key} className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
                      <h3 className="text-lg font-semibold mb-2 capitalize">
                        {key.replace(/_/g, ' ')}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {value.map((item, idx) => (
                          <span
                            key={idx}
                            className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                }

                if (typeof value === 'boolean') {
                  return (
                    <div key={key} className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
                      <div className="flex items-center space-x-2">
                        {value ? (
                          <CheckCircle className="w-5 h-5 text-green-600" />
                        ) : (
                          <X className="w-5 h-5 text-red-600" />
                        )}
                        <span className="font-medium capitalize">{key.replace(/_/g, ' ')}</span>
                      </div>
                    </div>
                  );
                }

                if (typeof value === 'string' && value) {
                  return (
                    <div key={key} className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
                      <h3 className="text-lg font-semibold mb-2 capitalize">
                        {key.replace(/_/g, ' ')}
                      </h3>
                      <p className="text-gray-700">{value}</p>
                    </div>
                  );
                }

                return null;
              })}

              {/* Menü Dosyaları */}
              {menuFiles.length > 0 && (
                <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
                  <h3 className="text-lg font-semibold mb-3">Menü</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {menuFiles.map((menuFile, index) => (
                      <a
                        key={index}
                        href={getImageUrl(menuFile)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block border border-gray-200 rounded-lg overflow-hidden hover:border-blue-500 transition-colors"
                      >
                        {menuFile.endsWith('.pdf') ? (
                          <div className="p-4 bg-red-50 text-center">
                            <FileText className="w-8 h-8 text-red-600 mx-auto mb-2" />
                            <p className="text-sm text-gray-700">PDF Menü</p>
                          </div>
                        ) : (
                          <img
                            src={getImageUrl(menuFile)}
                            alt={`Menü ${index + 1}`}
                            className="w-full h-32 object-cover"
                            onError={(e) => {
                              e.target.src = 'https://placehold.co/300x200/cccccc/ffffff?text=Menü';
                            }}
                          />
                        )}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Image Modal */}
      {showImageModal && images.length > 0 && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-[60] flex items-center justify-center">
          <button
            onClick={() => setShowImageModal(false)}
            className="absolute top-4 right-4 text-white p-2 hover:bg-white/20 rounded-lg"
          >
            <X className="w-6 h-6" />
          </button>
          <button
            onClick={() => setImageModalIndex((prev) => (prev - 1 + images.length) % images.length)}
            className="absolute left-4 text-white p-2 hover:bg-white/20 rounded-lg"
          >
            <ChevronLeft className="w-8 h-8" />
          </button>
          <img
            src={getImageUrl(images[imageModalIndex])}
            alt={`Görsel ${imageModalIndex + 1}`}
            className="max-w-[90vw] max-h-[90vh] object-contain"
            onError={(e) => {
              e.target.src = 'https://placehold.co/800x600/cccccc/ffffff?text=Resim+Yok';
            }}
          />
          <button
            onClick={() => setImageModalIndex((prev) => (prev + 1) % images.length)}
            className="absolute right-4 text-white p-2 hover:bg-white/20 rounded-lg"
          >
            <ChevronRight className="w-8 h-8" />
          </button>
        </div>
      )}
    </>
  );
};

export default BusinessDetail;

