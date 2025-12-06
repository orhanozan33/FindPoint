import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Store, ArrowLeft } from 'lucide-react';
import { getActiveBusinessListings } from '../services/api';
import ListingCard from '../components/Listings/ListingCard';

const BusinessListingsPage = () => {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadListings();
  }, []);

  const loadListings = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getActiveBusinessListings();
      setListings(data || []);
    } catch (err) {
      console.error('Error loading business listings:', err);
      setError('İşletme ilanları yüklenirken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const handleListingClick = (listing) => {
    navigate(`/listing/${listing.listing_id || listing.id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={loadListings}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Tekrar Dene
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-gray-700" />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <Store className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Aktif İşletmeler</h1>
                <p className="text-sm text-gray-600">
                  {listings.length} aktif işletme ilanı
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {listings.length === 0 ? (
          <div className="text-center py-16">
            <Store className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Henüz aktif işletme ilanı yok
            </h3>
            <p className="text-gray-600">
              Onaylanmış işletme ilanları burada görünecek.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {listings.map((business) => {
              // Business listing'i normal listing formatına dönüştür
              const listing = {
                id: business.listing_id || business.id,
                title: business.title || business.business_name,
                description: business.description,
                price: business.price || 0,
                address: business.address,
                city: business.city,
                province: business.province,
                images: business.images || (business.image ? [business.image] : []),
                image: business.image,
                categorySlug: 'isletme',
                categoryName: business.sector_name || 'İşletme',
                views: business.views || 0,
                clicks: business.clicks || 0,
                status: business.listing_status || 'active',
                details: {
                  businessData: {
                    business_name: business.business_name,
                    sector: business.sector,
                    menu: business.business_data?.menu || [],
                    images: business.business_data?.images || []
                  }
                }
              };

              return (
                <div
                  key={business.id}
                  onClick={() => handleListingClick(business)}
                  className="cursor-pointer"
                >
                  <ListingCard listing={listing} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default BusinessListingsPage;

