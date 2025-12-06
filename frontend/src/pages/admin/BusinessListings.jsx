import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Eye, Clock, MapPin, Phone, Mail, Calendar, Store } from 'lucide-react';
import { getPendingBusinessListings, getActiveBusinessListings, approveBusinessListing, sendBusinessListingToApproval } from '../../services/adminApi';

const BusinessListings = () => {
  const [activeTab, setActiveTab] = useState('pending'); // 'pending' veya 'active'
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedListing, setSelectedListing] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [approving, setApproving] = useState(false);
  const [approvalData, setApprovalData] = useState({
    approved: true,
    paymentAmount: '',
    expiresAt: '',
    rejectionReason: ''
  });

  useEffect(() => {
    loadListings();
  }, [activeTab]);

  const loadListings = async () => {
    try {
      setLoading(true);
      let data;
      if (activeTab === 'pending') {
        console.log('Loading pending business listings...');
        data = await getPendingBusinessListings();
        console.log('Pending listings loaded:', data);
      } else {
        console.log('Loading active business listings...');
        data = await getActiveBusinessListings();
        console.log('Active listings loaded:', data);
      }
      setListings(data || []);
    } catch (error) {
      console.error('Error loading business listings:', error);
      console.error('Error details:', error.response?.data || error.message);
      alert(`İlanlar yüklenirken hata oluştu: ${error.response?.data?.error || error.message}`);
      setListings([]);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (listing) => {
    setSelectedListing(listing);
    setApprovalData({
      approved: true,
      paymentAmount: '',
      expiresAt: '',
      rejectionReason: ''
    });
    setShowDetailModal(true);
  };

  const handleReject = async (listing) => {
    setSelectedListing(listing);
    setApprovalData({
      approved: false,
      paymentAmount: '',
      expiresAt: '',
      rejectionReason: ''
    });
    setShowDetailModal(true);
  };

  const submitApproval = async () => {
    if (!selectedListing) return;

    if (approvalData.approved && (!approvalData.paymentAmount || !approvalData.expiresAt)) {
      alert('Lütfen ödeme tutarı ve bitiş tarihini girin');
      return;
    }

    if (!approvalData.approved && !approvalData.rejectionReason) {
      alert('Lütfen red nedeni girin');
      return;
    }

    try {
      setApproving(true);
      await approveBusinessListing(selectedListing.id, {
        approved: approvalData.approved,
        paymentAmount: approvalData.approved ? parseFloat(approvalData.paymentAmount) : null,
        expiresAt: approvalData.approved ? approvalData.expiresAt : null,
        rejectionReason: !approvalData.approved ? approvalData.rejectionReason : null
      });
      setShowDetailModal(false);
      setSelectedListing(null);
      loadListings();
    } catch (error) {
      console.error('Error approving/rejecting listing:', error);
      alert('İşlem sırasında hata oluştu');
    } finally {
      setApproving(false);
    }
  };

  const handleSendToApproval = async (listing) => {
    if (!window.confirm(`${listing.business_name || listing.title} adlı işletme ilanını onay sürecine almak istediğinize emin misiniz?`)) {
      return;
    }

    try {
      setApproving(true);
      await sendBusinessListingToApproval(listing.id);
      alert('İşletme ilanı onay sürecine alındı. "Bekleyenler" sekmesinde görüntüleyebilirsiniz.');
      // Bekleyenler sekmesine geç
      setActiveTab('pending');
      // Liste otomatik olarak yenilenecek (useEffect activeTab değiştiğinde)
    } catch (error) {
      console.error('Error sending to approval:', error);
      alert('İşlem sırasında hata oluştu');
    } finally {
      setApproving(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">İşletme İlanları</h1>
        <p className="text-gray-600">Bekleyen ve aktif işletme ilanlarını yönetin</p>
      </div>

      {/* Tab Navigation */}
      <div className="mb-6 border-b border-gray-200">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab('pending')}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'pending'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Bekleyenler
            </div>
          </button>
          <button
            onClick={() => setActiveTab('active')}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'active'
                ? 'border-green-500 text-green-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <Store className="w-4 h-4" />
              Aktif İlanlar
            </div>
          </button>
        </nav>
      </div>

      {listings.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          {activeTab === 'pending' ? (
            <>
              <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <p className="text-xl text-gray-600">Bekleyen işletme ilanı yok</p>
            </>
          ) : (
            <>
              <Store className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-xl text-gray-600">Aktif işletme ilanı yok</p>
            </>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {listings.map((listing) => (
            <div key={listing.id} className="bg-white rounded-lg shadow-md overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-blue-600 to-cyan-500 p-4 text-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <span className="text-3xl">{listing.sector_icon || '🏢'}</span>
                    <div>
                      <h3 className="text-lg font-bold">{listing.business_name}</h3>
                      <p className="text-sm opacity-90">{listing.sector_name || listing.sector}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center space-x-1 text-sm">
                      <Clock className="w-4 h-4" />
                      <span>{formatDate(listing.created_at)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Content */}
              <div className="p-4">
                {/* İşletme Bilgileri */}
                <div className="mb-4">
                  <h4 className="font-semibold text-gray-900 mb-2">İşletme Bilgileri</h4>
                  <div className="space-y-1 text-sm text-gray-600">
                    {listing.business_type && (
                      <p><span className="font-medium">Tür:</span> {listing.business_type}</p>
                    )}
                    {listing.title && (
                      <p><span className="font-medium">Başlık:</span> {listing.title}</p>
                    )}
                    {listing.description && (
                      <p className="line-clamp-2"><span className="font-medium">Açıklama:</span> {listing.description}</p>
                    )}
                  </div>
                </div>

                {/* Konum */}
                {(listing.address || listing.city || listing.province) && (
                  <div className="mb-4">
                    <div className="flex items-start space-x-2 text-sm text-gray-600">
                      <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <div>
                        {listing.address && <p>{listing.address}</p>}
                        {(listing.city || listing.province) && (
                          <p>{listing.city}{listing.city && listing.province ? ', ' : ''}{listing.province}</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Kullanıcı Bilgileri */}
                <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-2 text-sm">İlan Sahibi</h4>
                  <div className="space-y-1 text-sm text-gray-600">
                    <div className="flex items-center space-x-2">
                      <Mail className="w-4 h-4" />
                      <span>{listing.email}</span>
                    </div>
                    {listing.first_name && listing.last_name && (
                      <p>{listing.first_name} {listing.last_name}</p>
                    )}
                    {listing.phone && (
                      <div className="flex items-center space-x-2">
                        <Phone className="w-4 h-4" />
                        <span>{listing.phone}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Görseller */}
                {listing.images && listing.images.length > 0 && (
                  <div className="mb-4">
                    <h4 className="font-semibold text-gray-900 mb-2 text-sm">Görseller</h4>
                    <div className="grid grid-cols-3 gap-2">
                      {listing.images.slice(0, 6).map((img, idx) => (
                        <img
                          key={idx}
                          src={getImageUrl(img)}
                          alt={`Görsel ${idx + 1}`}
                          className="w-full h-20 object-cover rounded"
                          onError={(e) => {
                            e.target.src = 'https://placehold.co/100x100/cccccc/ffffff?text=Resim';
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* İşletme Detayları */}
                {listing.business_data && typeof listing.business_data === 'object' && (
                  <div className="mb-4">
                    <h4 className="font-semibold text-gray-900 mb-2 text-sm">Detaylar</h4>
                    <div className="text-sm text-gray-600 space-y-1">
                      {Object.entries(listing.business_data).map(([key, value]) => {
                        if (key === 'menu' || key === 'images') return null;
                        if (key === 'opening_hours' && typeof value === 'object') {
                          return (
                            <div key={key} className="mb-2">
                              <span className="font-medium capitalize">{key.replace('_', ' ')}:</span>
                              <div className="ml-4 mt-1">
                                {Object.entries(value).map(([day, hours]) => (
                                  <p key={day} className="text-xs">
                                    {day}: {hours || 'Kapalı'}
                                  </p>
                                ))}
                              </div>
                            </div>
                          );
                        }
                        if (Array.isArray(value)) {
                          return (
                            <p key={key}>
                              <span className="font-medium capitalize">{key.replace('_', ' ')}:</span> {value.join(', ')}
                            </p>
                          );
                        }
                        if (typeof value === 'boolean') {
                          return (
                            <p key={key}>
                              <span className="font-medium capitalize">{key.replace('_', ' ')}:</span> {value ? 'Evet' : 'Hayır'}
                            </p>
                          );
                        }
                        return (
                          <p key={key}>
                            <span className="font-medium capitalize">{key.replace('_', ' ')}:</span> {String(value)}
                          </p>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Onay Bilgileri (Aktif ilanlar için) */}
                {activeTab === 'active' && listing.is_approved && (
                  <div className="mb-4 p-3 bg-green-50 rounded-lg border border-green-200">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <span className="font-semibold text-green-900">Onaylanmış İlan</span>
                    </div>
                    <div className="text-sm text-green-700 space-y-1">
                      {listing.approved_at && (
                        <p>Onay Tarihi: {formatDate(listing.approved_at)}</p>
                      )}
                      {listing.payment_amount && (
                        <p>Ödeme Tutarı: ${parseFloat(listing.payment_amount).toFixed(2)} CAD</p>
                      )}
                      {listing.expires_at && (
                        <p>Bitiş Tarihi: {formatDate(listing.expires_at)}</p>
                      )}
                      {listing.views !== undefined && (
                        <p>Görüntülenme: {listing.views || 0}</p>
                      )}
                      {listing.clicks !== undefined && (
                        <p>Tıklanma: {listing.clicks || 0}</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Actions - Bekleyen ilanlar için */}
                {activeTab === 'pending' && (
                  <div className="flex space-x-2 pt-4 border-t">
                    <button
                      onClick={() => handleApprove(listing)}
                      className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>Onayla</span>
                    </button>
                    <button
                      onClick={() => handleReject(listing)}
                      className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Reddet</span>
                    </button>
                  </div>
                )}

                {/* Actions - Aktif ilanlar için */}
                {activeTab === 'active' && (
                  <div className="flex space-x-2 pt-4 border-t">
                    <button
                      onClick={() => handleSendToApproval(listing)}
                      disabled={approving}
                      className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                    >
                      <Clock className="w-4 h-4" />
                      <span>{approving ? 'İşleniyor...' : 'Onay Sürecine Al'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Approval Modal */}
      {showDetailModal && selectedListing && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-6">
              <h2 className="text-xl font-bold mb-4">
                {approvalData.approved ? 'İşletmeyi Onayla' : 'İşletmeyi Reddet'}
              </h2>

              {approvalData.approved ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Ödeme Tutarı (CAD) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={approvalData.paymentAmount}
                      onChange={(e) => setApprovalData(prev => ({ ...prev, paymentAmount: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="0.00"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Bitiş Tarihi <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="datetime-local"
                      value={approvalData.expiresAt}
                      onChange={(e) => setApprovalData(prev => ({ ...prev, expiresAt: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Red Nedeni <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={approvalData.rejectionReason}
                    onChange={(e) => setApprovalData(prev => ({ ...prev, rejectionReason: e.target.value }))}
                    rows={4}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Red nedeni..."
                    required
                  />
                </div>
              )}

              <div className="flex space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowDetailModal(false);
                    setSelectedListing(null);
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  İptal
                </button>
                <button
                  onClick={submitApproval}
                  disabled={approving}
                  className={`flex-1 px-4 py-2 rounded-lg text-white transition-colors ${
                    approvalData.approved
                      ? 'bg-green-600 hover:bg-green-700'
                      : 'bg-red-600 hover:bg-red-700'
                  } disabled:bg-gray-400 disabled:cursor-not-allowed`}
                >
                  {approving ? 'İşleniyor...' : approvalData.approved ? 'Onayla' : 'Reddet'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BusinessListings;





