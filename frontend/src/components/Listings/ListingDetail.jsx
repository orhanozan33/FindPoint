import React from 'react';
import { X, MapPin, Phone, Calendar, Edit, Trash2, ZoomIn, ChevronLeft, ChevronRight, MessageCircle, Star, User, Eye, ShoppingCart, Image as ImageIcon, Mail } from 'lucide-react';
import { formatPrice, formatDate } from '../../utils/helpers';
import { getCurrentUser } from '../../services/authApi';
import { deleteListing, cancelReserve, trackListingEvent } from '../../services/api';
import api from '../../services/api';
import UserProfileCard from '../Messages/UserProfileCard';
import ConfirmModal from '../ConfirmModal';
import Alert from '../Alert';
import OrderModal from '../Orders/OrderModal';
import { useLanguage } from '../../contexts/LanguageContext';
import { t } from '../../utils/translations';

const ListingDetail = ({ listing, onClose, onShowOnMap, onEdit, currentUserId, onOpenMessages, onListingUpdate }) => {
  const { language } = useLanguage();
  const [user, setUser] = React.useState(null);
  const [deleting, setDeleting] = React.useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = React.useState(0);
  const [showImageModal, setShowImageModal] = React.useState(false);
  const [showMessageModal, setShowMessageModal] = React.useState(false);
  const [messageText, setMessageText] = React.useState('');
  const [sendingMessage, setSendingMessage] = React.useState(false);
  const [ownerProfile, setOwnerProfile] = React.useState(null);
  const [showOwnerProfile, setShowOwnerProfile] = React.useState(false);
  const [loadingOwnerProfile, setLoadingOwnerProfile] = React.useState(false);
  const [cancelingReserve, setCancelingReserve] = React.useState(false);
  const [currentListing, setCurrentListing] = React.useState(listing);
  const [showConfirmModal, setShowConfirmModal] = React.useState(false);
  const [confirmModalConfig, setConfirmModalConfig] = React.useState(null);
  const [alertMessage, setAlertMessage] = React.useState(null);
  const [alertType, setAlertType] = React.useState('info');
  const [showOrderModal, setShowOrderModal] = React.useState(false);
  const [showReservationModal, setShowReservationModal] = React.useState(false);
  const [orderSelectedItems, setOrderSelectedItems] = React.useState([]);
  const [orderQuantities, setOrderQuantities] = React.useState({});
  const [orderNote, setOrderNote] = React.useState('');
  const [reservationForm, setReservationForm] = React.useState({
    date: '',
    time: '',
    firstName: '',
    lastName: '',
    phone: ''
  });
  const [submittingReservation, setSubmittingReservation] = React.useState(false);

  // Resim URL'lerini hazırla
  const getBaseUrl = () => {
    if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      return '';
    }
    return 'http://localhost:3000';
  };

  const getAllImages = () => {
    const images = [];
    
    // Önce images array'ini kontrol et
    if (listing.images && Array.isArray(listing.images) && listing.images.length > 0) {
      listing.images.forEach(img => {
        if (img.startsWith('http://') || img.startsWith('https://')) {
          images.push(img);
        } else {
          images.push(`${getBaseUrl()}${img}`);
        }
      });
    }
    
    // images yoksa image field'ını kontrol et
    if (images.length === 0 && listing.image) {
      if (listing.image.startsWith('http://') || listing.image.startsWith('https://')) {
        images.push(listing.image);
      } else {
        images.push(`${getBaseUrl()}${listing.image}`);
      }
    }
    
    // Hiç resim yoksa placeholder
    if (images.length === 0) {
      images.push(`https://placehold.co/600x400/3B82F6/white?text=${listing.title}`);
    }
    
    return images;
  };

  const allImages = getAllImages();

  // selectedImageIndex değiştiğinde veya listing değiştiğinde sıfırla
  React.useEffect(() => {
    setSelectedImageIndex(0);
  }, [listing.id]);

  React.useEffect(() => {
    const loadUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
    };
    loadUser();
  }, []);

  // listing prop'u değiştiğinde currentListing state'ini güncelle
  React.useEffect(() => {
    if (listing) {
      setCurrentListing(listing);
    }
  }, [listing]);

  // currentListing için fallback - listing prop'unu kullan
  const displayListing = currentListing && currentListing.id ? currentListing : listing;

  // isOwner'ı hesapla (user yüklendikten sonra)
  const isOwner = user && (displayListing.userId === user.id || (currentUserId && displayListing.userId === currentUserId));
  
  // Rezerve durumu kontrolü - sadece status kontrolü (reserved_until kontrolü badge için yapılıyor)
  const isReserved = displayListing.status === 'reserved';
  
  // Debug log'ları
  React.useEffect(() => {
    console.log('🔍 ListingDetail Debug:', {
      isOwner,
      isReserved,
      listingStatus: displayListing.status,
      listingUserId: displayListing.userId,
      user: user?.id,
      currentUserId,
      displayListingId: displayListing.id,
      reservedUntil: displayListing.reserved_until,
      reservedBy: displayListing.reserved_by
    });
  }, [isOwner, isReserved, displayListing.status, displayListing.userId, user, currentUserId, displayListing.id, displayListing.reserved_until, displayListing.reserved_by]);
  
  // Rezerve iptal et
  const handleCancelReserve = async () => {
    setConfirmModalConfig({
      title: 'Rezervasyon İptal',
      message: 'Rezervasyonu iptal etmek istediğinize emin misiniz?',
      confirmText: 'Evet, İptal Et',
      cancelText: 'Hayır',
      type: 'confirm',
      onConfirm: async () => {
        setShowConfirmModal(false);
        setCancelingReserve(true);
        try {
          console.log('🔍 Rezerve iptal API çağrısı yapılıyor, listingId:', displayListing.id);
          const result = await cancelReserve(displayListing.id);
          console.log('🔍 Rezerve iptal API sonucu:', result);
          
          // Listing state'ini güncelle
          const updatedListing = {
            ...displayListing,
            status: 'active',
            reserved_until: null,
            reserved_by: null
          };
          setCurrentListing(updatedListing);
          
          // Parent component'e bildir
          if (onListingUpdate) {
            onListingUpdate(updatedListing);
          }
          
          setAlertMessage('Rezervasyon başarıyla iptal edildi');
          setAlertType('success');
        } catch (error) {
          console.error('❌ Rezerve iptal hatası:', error);
          console.error('❌ Error response:', error.response);
          console.error('❌ Error message:', error.message);
          setAlertMessage(error.response?.data?.error || error.message || 'Rezervasyon iptal edilirken hata oluştu');
          setAlertType('error');
        } finally {
          setCancelingReserve(false);
        }
      }
    });
    setShowConfirmModal(true);
  };

  // İlan sahibinin bilgilerini yükle
  React.useEffect(() => {
    const loadOwnerProfile = async () => {
      if (!listing?.userId || isOwner) return; // İlan sahibi kendisiyse yükleme
      
      try {
        setLoadingOwnerProfile(true);
        const token = localStorage.getItem('userToken') || localStorage.getItem('token');
        
        const getApiUrl = () => {
          if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
            return '/api';
          }
          return 'http://localhost:3000/api';
        };

        const response = await fetch(`${getApiUrl()}/users/${listing.userId}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          const data = await response.json();
          setOwnerProfile(data);
        }
      } catch (error) {
        console.error('İlan sahibi bilgileri yüklenirken hata:', error);
      } finally {
        setLoadingOwnerProfile(false);
      }
    };

    loadOwnerProfile();
  }, [listing?.userId, isOwner, user, currentUserId]);

  const handleDelete = async () => {
    setConfirmModalConfig({
      title: t('deleteListing', language),
      message: t('deleteListingConfirm', language),
      confirmText: t('yesDelete', language),
      cancelText: t('cancel', language),
      type: 'danger',
      onConfirm: async () => {
        setShowConfirmModal(false);
        try {
          setDeleting(true);
          await deleteListing(listing.id);
          setAlertMessage(t('listingDeleted', language));
          setAlertType('success');
          setTimeout(() => {
            onClose();
            window.location.reload();
          }, 1500);
        } catch (error) {
          console.error('Error deleting listing:', error);
          setAlertMessage(t('errorDeletingListing', language));
          setAlertType('error');
        } finally {
          setDeleting(false);
        }
      }
    });
    setShowConfirmModal(true);
  };

  const handleSendMessage = async () => {
    if (!messageText.trim() || !user) return;

    try {
      setSendingMessage(true);
      const token = localStorage.getItem('userToken') || localStorage.getItem('token');
      
      // API URL helper
      const getApiUrl = () => {
        if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
          return '/api';
        }
        return 'http://localhost:3000/api';
      };

      const response = await fetch(`${getApiUrl()}/messages/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          listingId: listing.id,
          receiverId: listing.userId,
          message: messageText.trim()
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Mesaj gönderilemedi');
      }

      const data = await response.json();
      console.log('Mesaj gönderildi:', data);
      console.log('Listing ID:', listing.id);
      console.log('Receiver ID:', listing.userId);
      console.log('Sender ID:', user.id);
      
      // Conversation ID'yi hesapla (backend'deki getConversationId fonksiyonu ile aynı mantık)
      const getConversationId = (listingId, userId1, userId2) => {
        const ids = [userId1, userId2].sort();
        return `${listingId}_${ids[0]}_${ids[1]}`;
      };
      const conversationId = getConversationId(listing.id, user.id, listing.userId);
      
      setMessageText('');
      setShowMessageModal(false);
      
      // Mesaj bölümünü aç ve conversation'ı direkt aç
      if (onOpenMessages) {
        onOpenMessages(conversationId);
      }
      
    } catch (error) {
      console.error('Mesaj gönderme hatası:', error);
      setAlertMessage(error.message || 'Mesaj gönderilirken hata oluştu');
      setAlertType('error');
    } finally {
      setSendingMessage(false);
    }
  };

  if (!listing) return null;

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-2 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div 
        className="bg-white rounded-2xl max-w-6xl w-full max-h-[95vh] sm:max-h-[90vh] overflow-hidden flex flex-col shadow-2xl relative m-2 sm:m-4"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
        }}
      >
        {/* Modern Web Sitesi Header */}
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 px-4 sm:px-6 py-4 sm:py-5 flex justify-between items-center z-10 shadow-lg" style={{
          background: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 50%, #7c3aed 100%)',
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)'
        }}>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white drop-shadow-lg">{t('listingDetails', language)}</h2>
          <div className="flex items-center gap-2">
            {isOwner && onEdit && (
              <>
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onEdit(listing);
                    onClose();
                  }}
                  className="p-2 sm:p-2.5 hover:bg-white/20 active:bg-white/30 rounded-full transition-colors touch-manipulation relative z-20"
                  aria-label={t('edit', language)}
                  title={t('edit', language)}
                >
                  <Edit size={20} className="text-white pointer-events-none" />
                </button>
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleDelete();
                  }}
                  disabled={deleting}
                  className="p-2 sm:p-2.5 hover:bg-white/20 active:bg-white/30 rounded-full transition-colors touch-manipulation relative z-20 disabled:opacity-50"
                  aria-label={t('delete', language)}
                  title={t('delete', language)}
                >
                  <Trash2 size={20} className="text-white pointer-events-none" />
                </button>
              </>
            )}
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onClose();
              }}
              className="p-2 sm:p-2.5 hover:bg-white/20 active:bg-white/30 rounded-full transition-colors touch-manipulation relative z-20"
              aria-label="Kapat"
            >
              <X size={24} className="text-white pointer-events-none" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className={`${(listing.category === 'isletme' || listing.category === 'business') ? 'flex flex-col' : 'grid grid-cols-1 lg:grid-cols-2'} gap-3 sm:gap-4 lg:gap-6 p-3 sm:p-4 lg:p-6`}>
            {/* Sol Taraf - Fotoğraflar (İşletme kategorisinde gizle) */}
            {!(listing.category === 'isletme' || listing.category === 'business') && (
            <div className="space-y-3">
              {/* Büyük Resim */}
              <div className="relative bg-gray-100 rounded-xl shadow-lg overflow-hidden group cursor-pointer" onClick={() => setShowImageModal(true)}>
                <img
                  src={allImages[selectedImageIndex]}
                  alt={listing.title}
                  className="w-full h-64 sm:h-80 object-contain mx-auto"
                  onError={(e) => {
                    e.target.src = `https://placehold.co/600x400/3B82F6/white?text=${listing.title}`;
                  }}
                />
                {/* Büyüteç İkonu */}
                <div className="absolute top-2 right-2 bg-white/90 hover:bg-white rounded-full p-2 shadow-lg transition-all opacity-0 group-hover:opacity-100">
                  <ZoomIn className="w-5 h-5 text-gray-700" />
                </div>
              </div>
              
              {/* Küçük Resimler - Tüm resimler sıralı */}
              {allImages.length > 1 && (
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 overflow-x-auto">
                  {allImages.map((img, idx) => (
                    <img
                      key={idx}
                      src={img}
                      alt={`${listing.title} ${idx + 1}`}
                      onClick={() => setSelectedImageIndex(idx)}
                      className={`w-full h-16 sm:h-20 object-contain bg-gray-100 rounded-lg border-2 transition-colors cursor-pointer ${
                        selectedImageIndex === idx
                          ? 'border-blue-500 ring-2 ring-blue-300'
                          : 'border-gray-200 hover:border-blue-400'
                      }`}
                      onError={(e) => {
                        e.target.src = `https://placehold.co/150x150/3B82F6/white?text=${idx + 1}`;
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
            )}

            {/* Sağ Taraf - Detaylar (İşletme kategorisinde tam genişlik) */}
            <div className={`${(listing.category === 'isletme' || listing.category === 'business') ? 'w-full' : ''} space-y-4`}>
              <div>
                <div className="flex items-start justify-between gap-4 mb-2">
                  <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 flex-1">
                    {displayListing.title}
                  </h1>
                  <div className="flex items-center gap-2">
                    {/* İlan Durumu Badge */}
                    {(() => {
                      const reservedUntil = displayListing.reserved_until ? new Date(displayListing.reserved_until) : null;
                      const isReservedForBadge = displayListing.status === 'reserved' && reservedUntil && reservedUntil > new Date();
                      const isActive = !isReservedForBadge && (displayListing.status === 'active' || !displayListing.status || displayListing.status !== 'sold');
                      
                      if (isReservedForBadge) {
                        return (
                          <div className="bg-red-600 text-white px-3 py-1 rounded-md font-bold text-xs sm:text-sm shadow-lg transform -rotate-1" style={{
                            textShadow: '0 2px 4px rgba(0,0,0,0.3)',
                            boxShadow: '0 4px 8px rgba(220, 38, 38, 0.4), inset 0 1px 0 rgba(255,255,255,0.2)'
                          }}>
                            {t('reserved', language)}
                          </div>
                        );
                      } else if (isActive) {
                        return (
                          <div className="text-white px-3 py-1 rounded-md font-bold text-xs sm:text-sm shadow-lg transform rotate-1" style={{
                            textShadow: '0 2px 4px rgba(0,0,0,0.3)',
                            boxShadow: '0 4px 8px rgba(217, 70, 239, 0.4), inset 0 1px 0 rgba(255,255,255,0.2), 0 0 20px rgba(217, 70, 239, 0.3)',
                            background: 'linear-gradient(135deg, #d946ef 0%, #a855f7 100%)'
                          }}>
                            {t('active', language)}
                          </div>
                        );
                      }
                      return null;
                    })()}
                    {displayListing.views !== undefined && displayListing.views !== null && (
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-700 bg-gray-100 px-2 py-1 rounded-md whitespace-nowrap">
                      <Eye 
                        size={16} 
                        className="text-blue-500"
                        style={{
                          animation: 'blink 5s infinite'
                        }}
                      />
                        <style>{`
                          @keyframes blink {
                            0%, 90%, 100% { 
                              opacity: 1; 
                              transform: scaleY(1);
                            }
                            92%, 98% { 
                              opacity: 0.3; 
                              transform: scaleY(0.1);
                            }
                          }
                        `}</style>
                        <span>{displayListing.views || 0}</span>
                      </div>
                    )}
                  </div>
                </div>
                {/* Fiyat - İşletme ilanlarında gösterilmez */}
                {!(listing.category === 'isletme' || listing.category === 'business') && (
                <div className="text-2xl sm:text-3xl md:text-4xl font-bold text-blue-600 mb-4">
                  {formatPrice(displayListing.price)}
                  {displayListing.category === 'housing' || displayListing.category === 'konut' ? <span className="text-lg font-normal text-gray-600">/ay</span> : null}
                </div>
                )}
                
                {/* Rezerve İptal Butonu - Sadece ilan sahibi ve rezerve durumunda */}
                {isOwner && isReserved && (
                  <div className="mb-4">
                    <button
                      onClick={() => {
                        console.log('🔍 Rezerve İptal Butonu Tıklandı');
                        handleCancelReserve();
                      }}
                      disabled={cancelingReserve}
                      className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {cancelingReserve ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          <span>{t('canceling', language)}</span>
                        </>
                      ) : (
                        <span>Rezervasyonu İptal Et</span>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {listing.description && (
                <div className="bg-gradient-to-br from-gray-50 to-white rounded-2xl p-5 shadow-md border border-gray-100" style={{
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                }}>
                  <h3 className="font-bold text-gray-900 mb-3 text-base flex items-center gap-2">
                    <span className="text-2xl">📝</span>
                    <span>{t('description', language)}</span>
                  </h3>
                  <p className="text-gray-700 whitespace-pre-wrap text-sm leading-relaxed">{listing.description}</p>
                </div>
              )}

              {/* İşletme Kategorisi - Modern Web Sitesi Tarzı Gösterim */}
              {(listing.category === 'isletme' || listing.category === 'business') && listing.details?.businessData && (
                <div className="bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 rounded-3xl p-6 sm:p-8 mb-6 border-2 border-blue-200 shadow-2xl" style={{
                  background: 'linear-gradient(135deg, #eff6ff 0%, #e0e7ff 50%, #f3e8ff 100%)',
                  boxShadow: '0 20px 25px -5px rgba(59, 130, 246, 0.3), 0 10px 10px -5px rgba(59, 130, 246, 0.2)'
                }}>
                  <div className="text-center mb-8">
                    <h2 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 mb-3 drop-shadow-lg" style={{
                      background: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 50%, #7c3aed 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent'
                    }}>
                      {listing.details.businessData.business_name || listing.title}
                    </h2>
                    {listing.details.businessData.business_type && (
                      <p className="text-xl text-gray-700 font-semibold">{listing.details.businessData.business_type}</p>
                    )}
                  </div>

                  {/* İşletme Açıklaması - Modern Tasarım */}
                  {listing.details.businessData.description && (
                    <div className="bg-white rounded-2xl p-5 mb-6 shadow-lg border border-gray-100" style={{
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)'
                    }}>
                      <h3 className="font-bold text-gray-900 mb-3 text-lg flex items-center gap-2">
                        <span className="text-2xl">ℹ️</span>
                        <span>{t('aboutUs', language)}</span>
                      </h3>
                      <p className="text-gray-700 whitespace-pre-wrap leading-relaxed text-base">
                        {listing.details.businessData.description}
                      </p>
                    </div>
                  )}

                  {/* İletişim ve Sosyal Medya */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    {/* İletişim Bilgileri - Modern Tasarım */}
                    <div className="bg-white rounded-2xl p-5 shadow-lg border border-gray-100" style={{
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)'
                    }}>
                      <h3 className="font-bold text-gray-900 mb-4 text-lg flex items-center gap-2">
                        <Phone className="w-6 h-6 text-blue-600" />
                        <span>{t('contact', language)}</span>
                      </h3>
                      <div className="space-y-2">
                        {listing.details.businessData.phone && (
                          <a 
                            href={`tel:${listing.details.businessData.phone}`}
                            className="flex items-center gap-2 text-blue-600 hover:text-blue-800"
                          >
                            📞 {listing.details.businessData.phone}
                          </a>
                        )}
                        {listing.phone && (
                          <a 
                            href={`tel:${listing.phone}`}
                            className="flex items-center gap-2 text-blue-600 hover:text-blue-800"
                          >
                            📞 {listing.phone}
                          </a>
                        )}
                        {listing.details.businessData.whatsapp && (
                          <a 
                            href={`https://wa.me/${listing.details.businessData.whatsapp.replace(/[^0-9]/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-green-600 hover:text-green-800"
                          >
                            <svg className="w-5 h-5" fill="#25D366" viewBox="0 0 24 24">
                              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                            </svg>
                            WhatsApp: {listing.details.businessData.whatsapp}
                          </a>
                        )}
                        {listing.details.businessData.website && (
                          <a 
                            href={listing.details.businessData.website} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-blue-600 hover:text-blue-800 underline"
                          >
                            🌐 Web Sitesi
                          </a>
                        )}
                        {listing.details.businessData.email && (
                          <a 
                            href={`mailto:${listing.details.businessData.email}`}
                            className="flex items-center gap-2 text-blue-600 hover:text-blue-800"
                          >
                            ✉️ {listing.details.businessData.email}
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Sosyal Medya - Modern Tasarım */}
                    {(listing.details.businessData.facebook || listing.details.businessData.instagram || 
                      listing.details.businessData.twitter || listing.details.businessData.linkedin) && (
                      <div className="bg-white rounded-2xl p-5 shadow-lg border border-gray-100" style={{
                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)'
                      }}>
                        <h3 className="font-bold text-gray-900 mb-4 text-lg">{t('socialMedia', language)}</h3>
                        <div className="flex flex-wrap gap-3">
                          {listing.details.businessData.facebook && (
                            <a 
                              href={listing.details.businessData.facebook.startsWith('http') ? listing.details.businessData.facebook : `https://${listing.details.businessData.facebook}`}
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                            >
                              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                              </svg>
                              Facebook
                            </a>
                          )}
                          {listing.details.businessData.instagram && (
                            <a 
                              href={listing.details.businessData.instagram.startsWith('http') ? listing.details.businessData.instagram : `https://${listing.details.businessData.instagram}`}
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-lg hover:from-purple-600 hover:to-pink-600 transition-colors flex items-center gap-2"
                            >
                              <svg className="w-5 h-5" viewBox="0 0 24 24">
                                <defs>
                                  <linearGradient id="instagram-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" stopColor="#833AB4" />
                                    <stop offset="50%" stopColor="#FD1D1D" />
                                    <stop offset="100%" stopColor="#FCB045" />
                                  </linearGradient>
                                </defs>
                                <path fill="url(#instagram-gradient)" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                              </svg>
                              Instagram
                            </a>
                          )}
                          {listing.details.businessData.twitter && (
                            <a 
                              href={listing.details.businessData.twitter.startsWith('http') ? listing.details.businessData.twitter : `https://${listing.details.businessData.twitter}`}
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="bg-black text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors"
                            >
                              Twitter/X
                            </a>
                          )}
                          {listing.details.businessData.linkedin && (
                            <a 
                              href={listing.details.businessData.linkedin.startsWith('http') ? listing.details.businessData.linkedin : `https://${listing.details.businessData.linkedin}`}
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="bg-blue-700 text-white px-4 py-2 rounded-lg hover:bg-blue-800 transition-colors"
                            >
                              LinkedIn
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Hizmetler/Ürünler */}
                  {listing.details.businessData.services && (
                    <div className="bg-white rounded-lg p-4 mb-4 shadow-sm">
                      <h3 className="font-semibold text-gray-800 mb-3">Hizmetler / Ürünler</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {listing.details.businessData.services.split('\n').filter(s => s.trim()).map((service, idx) => (
                          <div key={idx} className="flex items-center gap-2 text-gray-700">
                            <span className="text-blue-600">✓</span>
                            <span>{service.trim()}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Mutfak Türü ve İşletme Türü */}
                  {(listing.details.businessData.cuisine_types && Array.isArray(listing.details.businessData.cuisine_types) && listing.details.businessData.cuisine_types.length > 0) ||
                   (listing.details.businessData.business_types && Array.isArray(listing.details.businessData.business_types) && listing.details.businessData.business_types.length > 0) ? (
                    <div className="bg-white rounded-2xl p-5 mb-4 shadow-lg border border-gray-100" style={{
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)'
                    }}>
                      <h3 className="font-bold text-gray-900 mb-4 text-lg">Türler</h3>
                      {listing.details.businessData.cuisine_types && Array.isArray(listing.details.businessData.cuisine_types) && listing.details.businessData.cuisine_types.length > 0 && (
                        <div className="mb-3">
                          <h4 className="text-sm font-semibold text-gray-700 mb-2">Mutfak Türü</h4>
                          <div className="flex flex-wrap gap-2">
                            {listing.details.businessData.cuisine_types.map((cuisine, idx) => (
                              <span key={idx} className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-sm font-medium">
                                {cuisine}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {listing.details.businessData.business_types && Array.isArray(listing.details.businessData.business_types) && listing.details.businessData.business_types.length > 0 && (
                        <div>
                          <h4 className="text-sm font-semibold text-gray-700 mb-2">{t('businessType', language)}</h4>
                          <div className="flex flex-wrap gap-2">
                            {listing.details.businessData.business_types.map((type, idx) => (
                              <span key={idx} className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                                {type}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : null}

                  {/* Hizmetler ve Çalışma Saatleri - Yan Yana */}
                  {((listing.details.businessData.delivery || listing.details.businessData.takeout || listing.details.businessData.reservation) || listing.details.businessData.opening_hours) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      {/* Sol Taraf - Hizmetler */}
                      {(listing.details.businessData.delivery || listing.details.businessData.takeout || listing.details.businessData.reservation) && (
                        <div className="bg-white rounded-2xl p-5 shadow-lg border border-gray-100" style={{
                          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)'
                        }}>
                          <h3 className="font-bold text-gray-900 mb-4 text-lg">Hizmetler</h3>
                          <div className="space-y-3">
                            {listing.details.businessData.delivery && (
                              <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg border border-green-200">
                                <span className="text-2xl">🚚</span>
                                <span className="font-semibold text-green-700">Teslimat</span>
                              </div>
                            )}
                            {listing.details.businessData.takeout && (
                              <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg border border-blue-200">
                                <span className="text-2xl">📦</span>
                                <span className="font-semibold text-blue-700">Paket Servis</span>
                              </div>
                            )}
                            {listing.details.businessData.reservation && (
                              <button
                                onClick={() => setShowReservationModal(true)}
                                className="flex items-center justify-between gap-2 p-3 bg-purple-50 rounded-lg border border-purple-200 hover:bg-purple-100 transition-colors cursor-pointer w-full text-left"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="text-2xl">📅</span>
                                  <span className="font-semibold text-purple-700">Rezervasyon</span>
                                </div>
                                <span className="text-xs font-medium text-purple-600 bg-purple-200 px-2 py-1 rounded">bildir</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Sağ Taraf - Çalışma Saatleri */}
                  {listing.details.businessData.opening_hours && (
                        <div className="bg-white rounded-2xl p-5 shadow-lg border border-gray-100" style={{
                          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)'
                        }}>
                          <h3 className="font-bold text-gray-900 mb-4 text-lg flex items-center gap-2">
                            <Calendar className="w-6 h-6 text-blue-600" />
                            <span>{t('workingHours', language)}</span>
                      </h3>
                          <div className="grid grid-cols-1 gap-2">
                        {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day, index) => {
                          const dayLabels = [
                            t('monday', language),
                            t('tuesday', language),
                            t('wednesday', language),
                            t('thursday', language),
                            t('friday', language),
                            t('saturday', language),
                            t('sunday', language)
                          ];
                          const hours = listing.details.businessData.opening_hours[day];
                          if (!hours) return null;
                          return (
                            <div key={day} className="flex justify-between items-center text-sm">
                              <span className="font-medium text-gray-700">{dayLabels[index]}</span>
                              <span className="text-gray-600">{hours || 'Kapalı'}</span>
                            </div>
                          );
                        })}
                      </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Menü Dosyaları (PDF) - Resim Tarzında Önizleme */}
                  {((listing.details.businessData.menuFiles && Array.isArray(listing.details.businessData.menuFiles) && listing.details.businessData.menuFiles.length > 0) ||
                    (listing.details.businessData.menu && Array.isArray(listing.details.businessData.menu) && listing.details.businessData.menu.length > 0 && 
                     listing.details.businessData.menu.every(item => typeof item === 'string'))) && (
                    <div className="bg-white rounded-2xl p-5 mb-4 shadow-lg border border-gray-100" style={{
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)'
                    }}>
                      <h3 className="font-bold text-gray-900 mb-4 text-lg">Menü Dosyaları</h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                        {(listing.details.businessData.menuFiles || listing.details.businessData.menu)
                          .filter(item => typeof item === 'string' && (item.endsWith('.pdf') || item.includes('/uploads/business/') || item.startsWith('/uploads/')))
                          .map((menuFile, idx) => {
                            const fileUrl = menuFile.startsWith('http') ? menuFile : `${getBaseUrl()}${menuFile}`;
                            return (
                              <a
                                key={idx}
                                href={fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group relative bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-4 border-2 border-gray-200 hover:border-blue-400 hover:shadow-lg transition-all cursor-pointer overflow-hidden"
                              >
                                {/* PDF Thumbnail */}
                                <div className="aspect-[3/4] bg-gradient-to-br from-red-50 to-red-100 rounded-lg flex items-center justify-center mb-3 relative overflow-hidden">
                                  <div className="absolute inset-0 bg-gradient-to-br from-red-400/20 to-red-600/20"></div>
                                  <div className="relative z-10 text-center">
                                    <div className="text-5xl mb-2">📄</div>
                                    <div className="text-xs font-semibold text-red-700">PDF</div>
                                  </div>
                                </div>
                                {/* Dosya Adı */}
                                <div className="text-center">
                                  <p className="text-sm font-semibold text-gray-800 truncate group-hover:text-blue-600 transition-colors">
                                    {menuFile.split('/').pop()?.replace('.pdf', '') || `Menü ${idx + 1}`}
                                  </p>
                                  <p className="text-xs text-gray-500 mt-1">Tıklayarak aç</p>
                                </div>
                                {/* Hover Overlay */}
                                <div className="absolute inset-0 bg-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl"></div>
                              </a>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {/* Dijital Menü (Menü Öğeleri) - menuItems veya menu (object array) */}
                  {((listing.details.businessData.menuItems && Array.isArray(listing.details.businessData.menuItems) && listing.details.businessData.menuItems.length > 0) ||
                    (listing.details.businessData.menu && Array.isArray(listing.details.businessData.menu) && listing.details.businessData.menu.length > 0 && 
                     listing.details.businessData.menu.some(item => typeof item === 'object' && item.name))) && (
                    <DigitalMenu 
                      menu={listing.details.businessData.menuItems || listing.details.businessData.menu.filter(item => typeof item === 'object' && item.name)} 
                      businessName={listing.details.businessData.business_name || listing.title}
                      listing={displayListing}
                      user={user}
                      showOrderModal={showOrderModal}
                      setShowOrderModal={setShowOrderModal}
                      showReservationModal={showReservationModal}
                      setShowReservationModal={setShowReservationModal}
                      onOrderDataChange={(items, quantities, note) => {
                        setOrderSelectedItems(items);
                        setOrderQuantities(quantities);
                        setOrderNote(note);
                      }}
                    />
                  )}
                </div>
              )}

              {/* Kategoriye Özel Detaylar - Kompakt Modern */}
              {listing.details && typeof listing.details === 'object' && (
                  <div className="bg-gray-50 rounded-xl p-3 sm:p-4 mb-4">
                    {(listing.category === 'konut' || listing.category === 'housing') && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {listing.details.bedrooms && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg text-center shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">Yatak</div>
                            <div className="text-base sm:text-lg font-bold text-gray-800">{listing.details.bedrooms}+</div>
                          </div>
                        )}
                        {listing.details.bathrooms && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg text-center shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">Banyo</div>
                            <div className="text-base sm:text-lg font-bold text-gray-800">{listing.details.bathrooms}+</div>
                          </div>
                        )}
                        {listing.details.parking && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg text-center shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">Otopark</div>
                            <div className="text-xs sm:text-sm font-semibold text-gray-800">{listing.details.parking}</div>
                          </div>
                        )}
                        {listing.details.laundry && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg text-center shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">{t('laundryOption', language)}</div>
                            <div className="text-xs sm:text-sm font-semibold text-gray-800">{listing.details.laundry}</div>
                          </div>
                        )}
                        {listing.details.petFriendly && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg text-center shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">Evcil Hayvan</div>
                            <div className="text-xs sm:text-sm font-semibold text-gray-800">{listing.details.petFriendly}</div>
                          </div>
                        )}
                        {listing.details.furnished && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg text-center shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">Eşyalı</div>
                            <div className="text-xs sm:text-sm font-semibold text-gray-800">{listing.details.furnished}</div>
                          </div>
                        )}
                        {listing.details.utilities && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg text-center shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">Faturalar</div>
                            <div className="text-xs sm:text-sm font-semibold text-gray-800">{listing.details.utilities}</div>
                          </div>
                        )}
                      </div>
                    )}

                    {(listing.category === 'araba' || listing.category === 'vehicle') && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {listing.details.brand && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">Marka</div>
                            <div className="text-xs sm:text-sm font-bold text-gray-800">{listing.details.brand}</div>
                          </div>
                        )}
                        {listing.details.model && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">Model</div>
                            <div className="text-xs sm:text-sm font-bold text-gray-800">{listing.details.model}</div>
                          </div>
                        )}
                        {listing.year && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">Yıl</div>
                            <div className="text-xs sm:text-sm font-bold text-gray-800">{listing.year}</div>
                          </div>
                        )}
                        {listing.details.fuel && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">Yakıt</div>
                            <div className="text-xs sm:text-sm font-bold text-gray-800">{listing.details.fuel}</div>
                          </div>
                        )}
                        {listing.details.transmission && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">Vites</div>
                            <div className="text-xs sm:text-sm font-bold text-gray-800">{listing.details.transmission}</div>
                          </div>
                        )}
                      </div>
                    )}

                    {(listing.category === 'elektronik') && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {listing.details.electronicsBrand && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">Marka</div>
                            <div className="text-xs sm:text-sm font-bold text-gray-800">{listing.details.electronicsBrand}</div>
                          </div>
                        )}
                        {listing.details.electronicsModel && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">Model</div>
                            <div className="text-xs sm:text-sm font-bold text-gray-800">{listing.details.electronicsModel}</div>
                          </div>
                        )}
                        {listing.details.ram && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">RAM</div>
                            <div className="text-xs sm:text-sm font-bold text-gray-800">{listing.details.ram}</div>
                          </div>
                        )}
                        {listing.details.storage && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">Depolama</div>
                            <div className="text-xs sm:text-sm font-bold text-gray-800">{listing.details.storage}</div>
                          </div>
                        )}
                        {listing.details.screenSize && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">Ekran</div>
                            <div className="text-xs sm:text-sm font-bold text-gray-800">{listing.details.screenSize}</div>
                          </div>
                        )}
                        {listing.details.color && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">Renk</div>
                            <div className="text-xs sm:text-sm font-bold text-gray-800">{listing.details.color}</div>
                          </div>
                        )}
                        {listing.details.condition && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">Durum</div>
                            <div className="text-xs sm:text-sm font-bold text-gray-800">{listing.details.condition}</div>
                          </div>
                        )}
                      </div>
                    )}

                    {(listing.category === 'beyaz-esya') && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {listing.details.beyazEsyaBrand && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">Marka</div>
                            <div className="text-xs sm:text-sm font-bold text-gray-800">{listing.details.beyazEsyaBrand}</div>
                          </div>
                        )}
                        {listing.details.beyazEsyaModel && (
                          <div className="bg-white p-2 sm:p-2.5 rounded-lg shadow-sm">
                            <div className="text-[10px] sm:text-xs text-gray-500 mb-1">Model</div>
                            <div className="text-xs sm:text-sm font-bold text-gray-800">{listing.details.beyazEsyaModel}</div>
                          </div>
                        )}
                      </div>
                    )}

                    {listing.subcategory && (
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <div className="text-xs text-gray-500 mb-1">Alt Kategori</div>
                        <div className="text-sm font-semibold text-gray-800">{listing.subcategory}</div>
                      </div>
                    )}

                    {/* Personel Arayanlar - İş Detayları */}
                    {((listing.category === 'eleman-arayanlar' || listing.category_slug === 'eleman-arayanlar') && listing.details?.jobFields && Object.keys(listing.details.jobFields).length > 0) && (
                      <div className="mt-4 pt-4 border-t border-gray-300">
                        <h4 className="text-base sm:text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                          <span className="text-xl">💼</span>
                            <span>{t('jobDetails', language)}</span>
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {Object.entries(listing.details.jobFields).map(([key, value]) => {
                            if (!value || value === '' || value === null || (Array.isArray(value) && value.length === 0)) {
                              return null;
                            }
                            // Key'i çevir
                            const fieldLabels = {
                              'position_title': t('positionTitle', language),
                              'job_type': t('jobType', language),
                              'work_hours': t('workingHours', language),
                              'salary_range': 'Maaş Aralığı',
                              'experience_required': 'Deneyim Gereksinimi',
                              'education_required': 'Eğitim Gereksinimleri',
                              'salary_type': 'Maaş Türü',
                              'benefits': 'Avantajlar',
                              'additional_benefits': 'Ek Avantajlar',
                              'start_date': 'Başlangıç Tarihi',
                              'application_deadline': 'Son Başvuru Tarihi',
                              'urgent': 'Acil İlan',
                              'job_description': 'İş Tanımı',
                              'responsibilities': 'Sorumluluklar',
                              'success_criteria': 'Başarı Kriterleri',
                              'language_requirements': 'Dil Gereksinimleri',
                              'languages_required': 'Dil Gereksinimleri',
                              'certifications_required': 'Sertifika Gereksinimleri',
                              'pos_knowledge': 'POS Sistemi Bilgisi',
                              'coffee_knowledge': 'Kahve Bilgisi',
                              'machine_experience': 'Makine Deneyimi',
                              'latte_art': 'Latte Art',
                              'kitchen_experience': 'Mutfak Deneyimi',
                              'cuisine_type': 'Mutfak Türü',
                              'programming_languages': 'Programlama Dilleri',
                              'frameworks_required': 'Framework\'ler',
                              'tech_experience': 'Deneyim Seviyesi',
                              'technical_skills': 'Teknik Bilgiler',
                              'it_certifications': 'Sertifikalar',
                              'tools_systems': 'Araçlar ve Sistemler',
                              'vehicle_brands': 'Araç Markaları',
                              'repair_types': 'Tamir Türleri',
                              'repair_experience': 'Deneyim Seviyesi',
                              'sales_experience': 'Satış Deneyimi',
                              'customer_service': 'Müşteri Hizmetleri',
                              'product_knowledge': 'Ürün Bilgisi',
                              'healthcare_experience': 'Sağlık Deneyimi',
                              'specializations': 'Uzmanlık Alanları',
                              'license_requirements': 'Lisans Gereksinimleri',
                              'teaching_experience': 'Öğretim Deneyimi',
                              'subjects': 'Branşlar',
                              'age_groups': 'Yaş Grupları',
                              'license_class': 'Sürücü Belgesi Sınıfı',
                              'vehicle_types': 'Araç Türleri',
                              'driving_experience': 'Sürüş Deneyimi',
                              'general_experience': 'Deneyim Seviyesi',
                              'special_requirements': 'Özel Gereksinimler'
                            };
                            const label = fieldLabels[key] || key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
                            return (
                              <div key={key} className="bg-white p-3 rounded-lg shadow-sm">
                                <div className="text-xs text-gray-500 mb-1">{label}</div>
                                <div className="text-sm font-semibold text-gray-800 break-words">
                                  {Array.isArray(value) ? value.join(', ') : String(value)}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

              {/* İş Arayanlar - CV Bilgileri */}
              {(() => {
                const isJobSeekerCategory = listing.category === 'is-arayanlar' || listing.category === 'job-seekers' || listing.category_slug === 'is-arayanlar';
                const hasJobSeekerFields = listing.details?.jobSeekerFields && Object.keys(listing.details.jobSeekerFields).length > 0;
                return isJobSeekerCategory && hasJobSeekerFields;
              })() && (
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 md:p-6 border-2 border-blue-200 shadow-lg mb-4">
                  <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                    <span className="text-2xl">📄</span>
                    <span>Resimli CV</span>
                  </h3>
                  
                  <div className="bg-white rounded-lg p-4 md:p-6 shadow-md overflow-hidden">
                    {/* Üst Kısım - Profil Fotoğrafı ve İsim */}
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6 mb-6 pb-6 border-b-2 border-gray-200">
                      {/* Profil Fotoğrafı */}
                      <div className="flex-shrink-0">
                        {listing.details.jobSeekerFields.profile_photo ? (
                          <img
                            src={listing.details.jobSeekerFields.profile_photo}
                            alt="Profil"
                            className="w-24 h-24 sm:w-32 sm:h-32 object-cover rounded-full border-4 border-blue-500 shadow-lg"
                          />
                        ) : (
                          <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full border-4 border-blue-300 bg-gray-100 flex items-center justify-center">
                            <ImageIcon className="w-12 h-12 sm:w-16 sm:h-16 text-gray-400" />
                          </div>
                        )}
                      </div>
                      
                      {/* İsim ve İletişim Bilgileri */}
                      <div className="flex-1 w-full text-center sm:text-left min-w-0">
                        <h3 className="text-xl sm:text-2xl font-bold text-gray-800 mb-2 break-words">
                          {listing.details.jobSeekerFields.first_name} {listing.details.jobSeekerFields.last_name}
                        </h3>
                        {listing.details.jobSeekerFields.desired_position && (
                          <p className="text-base sm:text-lg text-blue-600 font-semibold mb-3 break-words">
                            {listing.details.jobSeekerFields.desired_position}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-3 sm:gap-4 justify-center sm:justify-start text-xs sm:text-sm text-gray-600">
                          {listing.details.jobSeekerFields.email && (
                            <div className="flex items-center gap-1 min-w-0">
                              <Mail className="w-4 h-4 flex-shrink-0" />
                              <span className="break-all">{listing.details.jobSeekerFields.email}</span>
                            </div>
                          )}
                          {listing.details.jobSeekerFields.phone && (
                            <div className="flex items-center gap-1">
                              <Phone className="w-4 h-4 flex-shrink-0" />
                              <span className="break-all">{listing.details.jobSeekerFields.phone}</span>
                            </div>
                          )}
                          {(listing.details.jobSeekerFields.city || listing.details.jobSeekerFields.province) && (
                            <div className="flex items-center gap-1">
                              <MapPin className="w-4 h-4 flex-shrink-0" />
                              <span className="break-words">{listing.details.jobSeekerFields.city}{listing.details.jobSeekerFields.province ? `, ${listing.details.jobSeekerFields.province}` : ''}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                      {/* Sol Kolon */}
                      <div className="space-y-4">
                        {/* İş Arayış Bilgileri */}
                        {(listing.details.jobSeekerFields.job_type || listing.details.jobSeekerFields.experience_level || listing.details.jobSeekerFields.salary_expectation) && (
                          <div className="bg-gray-50 rounded-lg p-4">
                            <h5 className="text-sm sm:text-base font-semibold text-gray-800 mb-3 flex items-center gap-2">
                              <span className="text-base sm:text-lg">💼</span>
                              <span>{t('jobSeekerInfo', language)}</span>
                            </h5>
                            <div className="space-y-2 text-xs sm:text-sm">
                              {listing.details.jobSeekerFields.job_type && (
                                <p className="break-words"><span className="text-gray-600 font-medium">{t('jobType', language)}:</span> <span className="text-gray-800">{listing.details.jobSeekerFields.job_type}</span></p>
                              )}
                              {listing.details.jobSeekerFields.experience_level && (
                                <p className="break-words"><span className="text-gray-600 font-medium">Deneyim:</span> <span className="text-gray-800">{listing.details.jobSeekerFields.experience_level}</span></p>
                              )}
                              {listing.details.jobSeekerFields.salary_expectation && (
                                <p className="break-words"><span className="text-gray-600 font-medium">Maaş Beklentisi:</span> <span className="text-gray-800">${listing.details.jobSeekerFields.salary_expectation} CAD</span></p>
                              )}
                              {listing.details.jobSeekerFields.available_start_date && (
                                <p className="break-words"><span className="text-gray-600 font-medium">Başlangıç:</span> <span className="text-gray-800">{listing.details.jobSeekerFields.available_start_date}</span></p>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Eğitim */}
                        {(listing.details.jobSeekerFields.education_level || listing.details.jobSeekerFields.school_name || listing.details.jobSeekerFields.field_of_study) && (
                          <div className="bg-gray-50 rounded-lg p-4">
                            <h5 className="text-sm sm:text-base font-semibold text-gray-800 mb-3 flex items-center gap-2">
                              <span className="text-base sm:text-lg">🎓</span>
                              <span>Eğitim</span>
                            </h5>
                            <div className="space-y-2 text-xs sm:text-sm">
                              {listing.details.jobSeekerFields.education_level && (
                                <p className="break-words"><span className="text-gray-600 font-medium">Seviye:</span> <span className="text-gray-800">{listing.details.jobSeekerFields.education_level}</span></p>
                              )}
                              {listing.details.jobSeekerFields.school_name && (
                                <p className="break-words"><span className="text-gray-600 font-medium">Okul:</span> <span className="text-gray-800">{listing.details.jobSeekerFields.school_name}</span></p>
                              )}
                              {listing.details.jobSeekerFields.field_of_study && (
                                <p className="break-words"><span className="text-gray-600 font-medium">Bölüm:</span> <span className="text-gray-800">{listing.details.jobSeekerFields.field_of_study}</span></p>
                              )}
                              {listing.details.jobSeekerFields.graduation_year && (
                                <p className="break-words"><span className="text-gray-600 font-medium">Mezuniyet:</span> <span className="text-gray-800">{listing.details.jobSeekerFields.graduation_year}</span></p>
                              )}
                            </div>
                          </div>
                        )}

                        {/* İş Deneyimi */}
                        {(listing.details.jobSeekerFields.work_experience || listing.details.jobSeekerFields.previous_barista_experience || listing.details.jobSeekerFields.previous_service_experience || listing.details.jobSeekerFields.previous_kitchen_experience || listing.details.jobSeekerFields.previous_projects || listing.details.jobSeekerFields.previous_it_experience || listing.details.jobSeekerFields.previous_repair_experience || listing.details.jobSeekerFields.previous_sales_experience || listing.details.jobSeekerFields.previous_nursing_experience || listing.details.jobSeekerFields.previous_teaching_experience || listing.details.jobSeekerFields.previous_driving_experience) && (
                          <div className="bg-gray-50 rounded-lg p-4">
                            <h5 className="text-sm sm:text-base font-semibold text-gray-800 mb-3 flex items-center gap-2">
                              <span className="text-base sm:text-lg">💼</span>
                              <span>{t('workExperience', language)}</span>
                            </h5>
                            <div className="space-y-2 text-xs sm:text-sm text-gray-700 whitespace-pre-wrap break-words">
                              {listing.details.jobSeekerFields.work_experience && <p>{listing.details.jobSeekerFields.work_experience}</p>}
                              {listing.details.jobSeekerFields.previous_barista_experience && <p><strong>Barista Deneyimi:</strong> {listing.details.jobSeekerFields.previous_barista_experience}</p>}
                              {listing.details.jobSeekerFields.previous_service_experience && <p><strong>Servis Deneyimi:</strong> {listing.details.jobSeekerFields.previous_service_experience}</p>}
                              {listing.details.jobSeekerFields.previous_kitchen_experience && <p><strong>Mutfak Deneyimi:</strong> {listing.details.jobSeekerFields.previous_kitchen_experience}</p>}
                              {listing.details.jobSeekerFields.previous_projects && <p><strong>Yazılım Projeleri:</strong> {listing.details.jobSeekerFields.previous_projects}</p>}
                              {listing.details.jobSeekerFields.previous_it_experience && <p><strong>IT Deneyimi:</strong> {listing.details.jobSeekerFields.previous_it_experience}</p>}
                              {listing.details.jobSeekerFields.previous_repair_experience && <p><strong>Tamir Deneyimi:</strong> {listing.details.jobSeekerFields.previous_repair_experience}</p>}
                              {listing.details.jobSeekerFields.previous_sales_experience && <p><strong>Satış Deneyimi:</strong> {listing.details.jobSeekerFields.previous_sales_experience}</p>}
                              {listing.details.jobSeekerFields.previous_nursing_experience && <p><strong>Hemşirelik Deneyimi:</strong> {listing.details.jobSeekerFields.previous_nursing_experience}</p>}
                              {listing.details.jobSeekerFields.previous_teaching_experience && <p><strong>Öğretim Deneyimi:</strong> {listing.details.jobSeekerFields.previous_teaching_experience}</p>}
                              {listing.details.jobSeekerFields.previous_driving_experience && <p><strong>Sürücülük Deneyimi:</strong> {listing.details.jobSeekerFields.previous_driving_experience}</p>}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Sağ Kolon */}
                      <div className="space-y-4">
                        {/* Beceriler */}
                        {(listing.details.jobSeekerFields.programming_languages || listing.details.jobSeekerFields.frameworks || listing.details.jobSeekerFields.databases || listing.details.jobSeekerFields.technical_knowledge || listing.details.jobSeekerFields.coffee_knowledge || listing.details.jobSeekerFields.machine_experience || listing.details.jobSeekerFields.service_experience || listing.details.jobSeekerFields.kitchen_experience || listing.details.jobSeekerFields.languages || listing.details.jobSeekerFields.soft_skills || listing.details.jobSeekerFields.special_skills) && (
                          <div className="bg-gray-50 rounded-lg p-4">
                            <h5 className="text-sm sm:text-base font-semibold text-gray-800 mb-3 flex items-center gap-2">
                              <span className="text-base sm:text-lg">🛠️</span>
                              <span>Beceriler</span>
                            </h5>
                            <div className="space-y-2 text-xs sm:text-sm">
                              {listing.details.jobSeekerFields.programming_languages && (
                                <div>
                                  <p className="text-gray-600 font-medium mb-1">Programlama Dilleri:</p>
                                  <p className="text-gray-800 break-words">{listing.details.jobSeekerFields.programming_languages}</p>
                                </div>
                              )}
                              {listing.details.jobSeekerFields.frameworks && (
                                <div>
                                  <p className="text-gray-600 font-medium mb-1">Framework'ler:</p>
                                  <p className="text-gray-800 break-words">{listing.details.jobSeekerFields.frameworks}</p>
                                </div>
                              )}
                              {listing.details.jobSeekerFields.databases && (
                                <div>
                                  <p className="text-gray-600 font-medium mb-1">Veritabanları:</p>
                                  <p className="text-gray-800 break-words">{listing.details.jobSeekerFields.databases}</p>
                                </div>
                              )}
                              {listing.details.jobSeekerFields.technical_knowledge && (
                                <div>
                                  <p className="text-gray-600 font-medium mb-1">Teknik Bilgiler:</p>
                                  <p className="text-gray-800 break-words">{listing.details.jobSeekerFields.technical_knowledge}</p>
                                </div>
                              )}
                              {listing.details.jobSeekerFields.coffee_knowledge && (
                                <div>
                                  <p className="text-gray-600 font-medium mb-1">Kahve Bilgisi:</p>
                                  <p className="text-gray-800 break-words">{listing.details.jobSeekerFields.coffee_knowledge}</p>
                                </div>
                              )}
                              {listing.details.jobSeekerFields.machine_experience && (
                                <div>
                                  <p className="text-gray-600 font-medium mb-1">Makine Deneyimi:</p>
                                  <p className="text-gray-800 break-words">{listing.details.jobSeekerFields.machine_experience}</p>
                                </div>
                              )}
                              {listing.details.jobSeekerFields.service_experience && (
                                <div>
                                  <p className="text-gray-600 font-medium mb-1">Servis Deneyimi:</p>
                                  <p className="text-gray-800 break-words">{listing.details.jobSeekerFields.service_experience}</p>
                                </div>
                              )}
                              {listing.details.jobSeekerFields.kitchen_experience && (
                                <div>
                                  <p className="text-gray-600 font-medium mb-1">Mutfak Deneyimi:</p>
                                  <p className="text-gray-800 break-words">{listing.details.jobSeekerFields.kitchen_experience}</p>
                                </div>
                              )}
                              {listing.details.jobSeekerFields.languages && (
                                <div>
                                  <p className="text-gray-600 font-medium mb-1">Diller:</p>
                                  <p className="text-gray-800 break-words">{Array.isArray(listing.details.jobSeekerFields.languages) ? listing.details.jobSeekerFields.languages.join(', ') : listing.details.jobSeekerFields.languages}</p>
                                </div>
                              )}
                              {listing.details.jobSeekerFields.soft_skills && (
                                <div>
                                  <p className="text-gray-600 font-medium mb-1">Yumuşak Beceriler:</p>
                                  <p className="text-gray-800 break-words">{listing.details.jobSeekerFields.soft_skills}</p>
                                </div>
                              )}
                              {listing.details.jobSeekerFields.special_skills && (
                                <div>
                                  <p className="text-gray-600 font-medium mb-1">{t('specialSkills', language)}:</p>
                                  <p className="text-gray-800 break-words">{listing.details.jobSeekerFields.special_skills}</p>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Sertifikalar */}
                        {(listing.details.jobSeekerFields.certifications || listing.details.jobSeekerFields.coffee_certifications || listing.details.jobSeekerFields.service_certifications || listing.details.jobSeekerFields.kitchen_certifications || listing.details.jobSeekerFields.tech_certifications || listing.details.jobSeekerFields.it_certifications || listing.details.jobSeekerFields.it_certifications_detail || listing.details.jobSeekerFields.automotive_certifications || listing.details.jobSeekerFields.sales_certifications || listing.details.jobSeekerFields.nursing_certifications_detail || listing.details.jobSeekerFields.teaching_certifications || listing.details.jobSeekerFields.driving_certifications) && (
                          <div className="bg-gray-50 rounded-lg p-4">
                            <h5 className="text-sm sm:text-base font-semibold text-gray-800 mb-3 flex items-center gap-2">
                              <span className="text-base sm:text-lg">🏆</span>
                              <span>Sertifikalar</span>
                            </h5>
                            <div className="space-y-2 text-xs sm:text-sm text-gray-700 whitespace-pre-wrap break-words">
                              {listing.details.jobSeekerFields.certifications && <p>{listing.details.jobSeekerFields.certifications}</p>}
                              {listing.details.jobSeekerFields.coffee_certifications && <p><strong>Kahve Sertifikaları:</strong> {listing.details.jobSeekerFields.coffee_certifications}</p>}
                              {listing.details.jobSeekerFields.service_certifications && <p><strong>Servis Sertifikaları:</strong> {listing.details.jobSeekerFields.service_certifications}</p>}
                              {listing.details.jobSeekerFields.kitchen_certifications && <p><strong>Mutfak Sertifikaları:</strong> {listing.details.jobSeekerFields.kitchen_certifications}</p>}
                              {listing.details.jobSeekerFields.tech_certifications && <p><strong>Teknoloji Sertifikaları:</strong> {listing.details.jobSeekerFields.tech_certifications}</p>}
                              {listing.details.jobSeekerFields.it_certifications && <p><strong>IT Sertifikaları:</strong> {listing.details.jobSeekerFields.it_certifications}</p>}
                              {listing.details.jobSeekerFields.it_certifications_detail && <p><strong>IT Sertifikaları:</strong> {listing.details.jobSeekerFields.it_certifications_detail}</p>}
                              {listing.details.jobSeekerFields.automotive_certifications && <p><strong>Otomotiv Sertifikaları:</strong> {listing.details.jobSeekerFields.automotive_certifications}</p>}
                              {listing.details.jobSeekerFields.sales_certifications && <p><strong>Satış Sertifikaları:</strong> {listing.details.jobSeekerFields.sales_certifications}</p>}
                              {listing.details.jobSeekerFields.nursing_certifications_detail && <p><strong>Hemşirelik Sertifikaları:</strong> {listing.details.jobSeekerFields.nursing_certifications_detail}</p>}
                              {listing.details.jobSeekerFields.teaching_certifications && <p><strong>Eğitim Sertifikaları:</strong> {listing.details.jobSeekerFields.teaching_certifications}</p>}
                              {listing.details.jobSeekerFields.driving_certifications && <p><strong>Sürücülük Sertifikaları:</strong> {listing.details.jobSeekerFields.driving_certifications}</p>}
                            </div>
                          </div>
                        )}

                        {/* Linkler */}
                        {listing.details.jobSeekerFields.linkedin_url && (
                          <div className="bg-gray-50 rounded-lg p-4">
                            <h5 className="text-sm sm:text-base font-semibold text-gray-800 mb-3 flex items-center gap-2">
                              <span className="text-base sm:text-lg">🔗</span>
                              <span>Linkler</span>
                            </h5>
                            <div className="space-y-2 text-xs sm:text-sm">
                              <p>
                                <span className="text-gray-600 font-medium">LinkedIn: </span>
                                <a href={listing.details.jobSeekerFields.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline break-all">
                                  {listing.details.jobSeekerFields.linkedin_url}
                                </a>
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Özet/Hakkımda */}
                        {listing.details.jobSeekerFields.summary && (
                          <div className="bg-gray-50 rounded-lg p-4">
                            <h5 className="text-sm sm:text-base font-semibold text-gray-800 mb-3 flex items-center gap-2">
                              <span className="text-base sm:text-lg">📝</span>
                              <span>Özet</span>
                            </h5>
                            <p className="text-xs sm:text-sm text-gray-700 whitespace-pre-wrap break-words">{listing.details.jobSeekerFields.summary}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {listing.createdAt && (
                <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 rounded-xl p-3 mb-3">
                  <Calendar size={14} />
                  <span>İlan Tarihi: {formatDate(listing.createdAt)}</span>
                </div>
              )}

              {(listing.userPhone && listing.showPhone) || listing.address || (!isOwner && user) ? (
                <div className="flex gap-1.5 mb-3">
                  {/* Mesaj Gönder Butonu - Sadece ilan sahibi değilse */}
                  {!isOwner && user && (
                    <>
                      <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-md p-2 border border-green-200" style={{ flex: '1 1 0', minWidth: '110px' }}>
                        <div className="flex items-center gap-1 mb-1.5">
                          <MessageCircle size={12} className="text-green-600" />
                          <span className="font-semibold text-gray-800 text-[10px]">Mesaj</span>
                        </div>
                        <button
                          onClick={() => setShowMessageModal(true)}
                          className="w-full py-1 px-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white text-[10px] font-semibold rounded hover:from-green-600 hover:to-emerald-700 transition-all"
                        >
                          {t('sendMessage', language)}
                        </button>
                      </div>
                      
                      {/* İlan Sahibi Bilgileri */}
                      {loadingOwnerProfile ? (
                        <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-md p-2 border border-purple-200" style={{ flex: '1 1 0', minWidth: '110px' }}>
                          <div className="flex items-center gap-1 mb-1.5">
                            <User size={12} className="text-purple-600" />
                            <span className="font-semibold text-gray-800 text-[10px]">{t('owner', language)}</span>
                          </div>
                          <div className="text-[10px] text-gray-500">{t('loading', language)}</div>
                        </div>
                      ) : ownerProfile ? (
                        <div 
                          onClick={() => setShowOwnerProfile(true)}
                          className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-md p-2 border border-purple-200 cursor-pointer hover:shadow-sm transition-all"
                          style={{ flex: '1 1 0', minWidth: '110px' }}
                        >
                          <div className="flex items-center gap-1 mb-1.5">
                            <User size={12} className="text-purple-600" />
                            <span className="font-semibold text-gray-800 text-[10px]">{t('owner', language)}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {ownerProfile.user.photoUrl ? (
                              <img
                                src={ownerProfile.user.photoUrl.startsWith('http') 
                                  ? ownerProfile.user.photoUrl 
                                  : `${getBaseUrl()}${ownerProfile.user.photoUrl}`}
                                alt={ownerProfile.user.fullName || ownerProfile.user.displayName}
                                className="w-6 h-6 rounded-full object-cover border border-purple-300"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                }}
                              />
                            ) : (
                              <div className="w-6 h-6 rounded-full bg-purple-600 flex items-center justify-center text-white text-[10px] font-semibold border border-purple-300">
                                {(ownerProfile.user.fullName || ownerProfile.user.displayName || 'K')[0].toUpperCase()}
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-gray-900 text-[10px] truncate">
                                {ownerProfile.user.fullName || ownerProfile.user.displayName || 'Kullanıcı'}
                              </p>
                              <div className="flex items-center gap-0.5 mt-0.5">
                                <Star size={8} className="text-yellow-500 fill-yellow-500" />
                                <span className="text-[10px] font-semibold text-gray-700">
                                  {ownerProfile.stats.averageRating > 0 
                                    ? ownerProfile.stats.averageRating.toFixed(1) 
                                    : '0.0'}
                                </span>
                                <span className="text-[10px] text-gray-500">
                                  ({ownerProfile.stats.totalRatings})
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : null}
                    </>
                  )}

                  {/* Telefon */}
                  {listing.userPhone && listing.showPhone && (
                    <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-md p-2 border border-blue-200" style={{ flex: '1 1 0', minWidth: '110px' }}>
                      <div className="flex items-center gap-1 mb-1.5">
                        <Phone size={12} className="text-blue-600" />
                        <span className="font-semibold text-gray-800 text-[10px]">İletişim</span>
                      </div>
                      <a
                        href={`tel:${listing.userPhone}`}
                        className="text-blue-600 font-bold text-xs hover:underline block"
                      >
                        {listing.userPhone}
                      </a>
                    </div>
                  )}
                  
                  {/* Adres */}
                  {listing.address && (
                    <div className="bg-gray-50 rounded-md p-2 border border-gray-200" style={{ flex: '1 1 0', minWidth: '110px' }}>
                      <div className="flex items-center gap-1 mb-1.5">
                        <MapPin size={12} className="flex-shrink-0 text-blue-600" />
                        <span className="font-semibold text-gray-800 text-[10px]">Konum</span>
                      </div>
                      <div className="text-[10px] font-medium text-gray-800 mb-1.5 truncate">
                        {listing.city && listing.province 
                          ? `${listing.city}, ${listing.province}` 
                          : listing.address}
                      </div>
                      {listing.latitude && listing.longitude && onShowOnMap && (
                        <button
                          onClick={() => {
                            onShowOnMap(listing);
                            onClose();
                          }}
                          className="flex items-center justify-center w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 transition-all shadow-sm hover:shadow-md mx-auto"
                          title="Haritada göster"
                        >
                          <MapPin size={10} className="text-white" fill="white" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* Rezervasyon Modal */}
      {showReservationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-[60] flex items-center justify-center p-4" onClick={() => setShowReservationModal(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Calendar className="w-6 h-6 text-purple-600" />
                <span>Rezervasyon Yap</span>
              </h2>
              <button
                onClick={() => setShowReservationModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={async (e) => {
              e.preventDefault();
              if (!reservationForm.date || !reservationForm.time || !reservationForm.firstName || !reservationForm.lastName || !reservationForm.phone) {
                setAlertMessage('Lütfen tüm alanları doldurun');
                setAlertType('error');
                return;
              }

              setSubmittingReservation(true);
              try {
                const response = await fetch(`${getBaseUrl()}/api/business/reservation`, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('userToken')}`
                  },
                  body: JSON.stringify({
                    listingId: listing.id,
                    businessListingId: listing.details?.businessListingId,
                    date: reservationForm.date,
                    time: reservationForm.time,
                    firstName: reservationForm.firstName,
                    lastName: reservationForm.lastName,
                    phone: reservationForm.phone
                  })
                });

                const data = await response.json();
                if (!response.ok) {
                  throw new Error(data.error || 'Rezervasyon yapılırken hata oluştu');
                }

                setAlertMessage('Rezervasyon talebiniz başarıyla gönderildi! İşletme size en kısa sürede dönüş yapacaktır.');
                setAlertType('success');
                setShowReservationModal(false);
                setReservationForm({ date: '', time: '', firstName: '', lastName: '', phone: '' });
              } catch (error) {
                console.error('Rezervasyon hatası:', error);
                setAlertMessage(error.message || 'Rezervasyon yapılırken hata oluştu');
                setAlertType('error');
              } finally {
                setSubmittingReservation(false);
              }
            }}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tarih <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={reservationForm.date}
                    onChange={(e) => setReservationForm({ ...reservationForm, date: e.target.value })}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Saat <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    value={reservationForm.time}
                    onChange={(e) => setReservationForm({ ...reservationForm, time: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      İsim <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={reservationForm.firstName}
                      onChange={(e) => setReservationForm({ ...reservationForm, firstName: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Soyisim <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={reservationForm.lastName}
                      onChange={(e) => setReservationForm({ ...reservationForm, lastName: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('phone', language)} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    value={reservationForm.phone}
                    onChange={(e) => setReservationForm({ ...reservationForm, phone: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    placeholder="+1 (555) 123-4567"
                    required
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowReservationModal(false)}
                    className="flex-1 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReservation}
                    className="flex-1 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                  >
                    {submittingReservation ? 'Gönderiliyor...' : 'Rezervasyon Yap'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Büyük Resim Modal */}
      {showImageModal && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-90 z-[60] flex items-center justify-center p-4"
          onClick={() => setShowImageModal(false)}
        >
          <div className="relative max-w-7xl max-h-[95vh] w-full h-full flex items-center justify-center">
            <img
              src={allImages[selectedImageIndex]}
              alt={listing.title}
              className="max-w-full max-h-full object-contain"
              onClick={(e) => e.stopPropagation()}
              onError={(e) => {
                e.target.src = `https://placehold.co/1200x800/3B82F6/white?text=${listing.title}`;
              }}
            />
            {/* Kapat Butonu */}
            <button
              onClick={() => setShowImageModal(false)}
              className="absolute top-4 right-4 bg-white/90 hover:bg-white rounded-full p-2 shadow-lg transition-all"
              aria-label="Kapat"
            >
              <X size={24} className="text-gray-700" />
            </button>
            {/* Önceki/Sonraki Butonları */}
            {allImages.length > 1 && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedImageIndex((prev) => (prev > 0 ? prev - 1 : allImages.length - 1));
                  }}
                  className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white rounded-full p-3 shadow-lg transition-all"
                  aria-label="Önceki"
                >
                  <ChevronLeft size={24} className="text-gray-700" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedImageIndex((prev) => (prev < allImages.length - 1 ? prev + 1 : 0));
                  }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white rounded-full p-3 shadow-lg transition-all"
                  aria-label="Sonraki"
                >
                  <ChevronRight size={24} className="text-gray-700" />
                </button>
              </>
            )}
            {/* Resim Sayacı */}
            {allImages.length > 1 && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white/90 rounded-full px-4 py-2 shadow-lg">
                <span className="text-sm text-gray-700">
                  {selectedImageIndex + 1} / {allImages.length}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mesaj Gönderme Modal */}
      {showMessageModal && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-[70] flex items-center justify-center p-4"
          onClick={() => setShowMessageModal(false)}
        >
          <div 
            className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">{t('sendMessage', language)}</h3>
              <button
                onClick={() => setShowMessageModal(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={20} className="text-gray-600" />
              </button>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mesajınız
              </label>
              <textarea
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="İlan sahibine mesajınızı yazın..."
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 resize-none"
                rows={5}
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowMessageModal(false)}
                className="flex-1 py-2.5 px-4 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-semibold"
              >
                İptal
              </button>
              <button
                onClick={handleSendMessage}
                disabled={!messageText.trim() || sendingMessage}
                className="flex-1 py-2.5 px-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sendingMessage ? 'Gönderiliyor...' : 'Gönder'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Kullanıcı Profil Modal */}
      {showOwnerProfile && listing?.userId && (
        <UserProfileCard
          userId={listing.userId}
          currentUserId={user?.id || currentUserId}
          onClose={() => setShowOwnerProfile(false)}
        />
      )}

      {/* Confirm Modal */}
      {showConfirmModal && confirmModalConfig && (
        <ConfirmModal
          isOpen={showConfirmModal}
          title={confirmModalConfig.title}
          message={confirmModalConfig.message}
          confirmText={confirmModalConfig.confirmText}
          cancelText={confirmModalConfig.cancelText}
          type={confirmModalConfig.type}
          onConfirm={confirmModalConfig.onConfirm}
          onCancel={() => setShowConfirmModal(false)}
        />
      )}

      {/* Alert Modal */}
      {alertMessage && (
        <Alert
          message={alertMessage}
          type={alertType}
          onClose={() => setAlertMessage(null)}
        />
      )}

      {/* Sipariş Modal */}
      {showOrderModal && listing && (
        <OrderModal
          isOpen={showOrderModal}
          onClose={() => setShowOrderModal(false)}
          listing={listing}
          currentUser={user}
          selectedItems={orderSelectedItems}
          quantities={orderQuantities}
          orderNote={orderNote}
          onSuccess={(message) => {
            setAlertMessage(message);
            setAlertType('success');
          }}
        />
      )}
    </div>
  );
};

// Dijital Menü Component
const DigitalMenu = ({ menu, businessName, listing, user, showOrderModal, setShowOrderModal, onOrderDataChange }) => {
  const [selectedItems, setSelectedItems] = React.useState([]);
  const [quantities, setQuantities] = React.useState({});
  const [orderNote, setOrderNote] = React.useState('');

  // Base URL helper
  const getBaseUrl = () => {
    if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      return '';
    }
    return 'http://localhost:3000';
  };

  // Resim URL'ini düzelt
  const getImageUrl = (item) => {
    // Önce image field'ını kontrol et, sonra imageUrl
    const imagePath = item.image || item.imageUrl;
    if (!imagePath) return null;
    
    // Zaten tam URL ise direkt dön
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return imagePath;
    }
    
    // Base64 data URL ise direkt dön
    if (imagePath.startsWith('data:image/')) {
      return imagePath;
    }
    
    // Relative path ise base URL ekle
    return `${getBaseUrl()}${imagePath.startsWith('/') ? '' : '/'}${imagePath}`;
  };

  // Menüyü kategorilere göre grupla
  const menuByCategory = menu.reduce((acc, item) => {
    const category = item.category || 'Diğer';
    if (!acc[category]) acc[category] = [];
    acc[category].push(item);
    return acc;
  }, {});

  const toggleItem = (item) => {
    const itemId = item.id || item.name;
    if (selectedItems.find(i => (i.id || i.name) === itemId)) {
      setSelectedItems(selectedItems.filter(i => (i.id || i.name) !== itemId));
      setQuantities(prev => {
        const newQty = { ...prev };
        delete newQty[itemId];
        return newQty;
      });
    } else {
      setSelectedItems([...selectedItems, item]);
      setQuantities(prev => ({ ...prev, [itemId]: 1 }));
    }
  };

  const updateQuantity = (itemId, change) => {
    setQuantities(prev => {
      const newQty = (prev[itemId] || 1) + change;
      if (newQty < 1) return prev;
      return { ...prev, [itemId]: newQty };
    });
  };

  const getTotalPrice = () => {
    return selectedItems.reduce((total, item) => {
      const itemId = item.id || item.name;
      const qty = quantities[itemId] || 1;
      return total + (parseFloat(item.price || 0) * qty);
    }, 0);
  };

  const handleOrder = () => {
    // Seçili öğeleri parent component'e bildir
    if (onOrderDataChange) {
      onOrderDataChange(selectedItems, quantities, orderNote);
    }
    if (setShowOrderModal) {
      setShowOrderModal(true);
    }
    if (user && listing) {
      trackListingEvent(listing.id, 'click', user.id);
    }
  };

  return (
    <div className="w-full">
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-t-xl p-4 sm:p-6 mb-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white/20 rounded-lg flex items-center justify-center">
            <span className="text-2xl sm:text-3xl">📱</span>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-xl sm:text-2xl font-bold text-white mb-1">Dijital Menü</h3>
              <span className="text-sm text-white/80 font-medium">• Online sipariş verebilirsiniz</span>
            </div>
            <p className="text-sm text-white/90">{businessName}</p>
          </div>
        </div>
      </div>

      {/* Menü Kategorileri */}
      <div className="bg-white rounded-b-xl p-4 sm:p-6 space-y-6">
        {Object.entries(menuByCategory).map(([category, items]) => (
          <div key={category} className="w-full">
            <h4 className="text-lg sm:text-xl font-bold text-purple-900 mb-4 pb-2 border-b-2 border-purple-300">
              {category}
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
              {items.map((item, idx) => {
                const itemId = item.id || idx;
                const isSelected = selectedItems.find(i => (i.id || i.name) === (item.id || item.name));
                const quantity = quantities[itemId] || 1;
                const imageUrl = getImageUrl(item);
                
                return (
                  <div
                    key={itemId}
                    onClick={() => toggleItem(item)}
                    className={`bg-white rounded-lg border-2 cursor-pointer transition-all overflow-hidden ${
                      isSelected 
                        ? 'border-purple-600 bg-purple-50 shadow-md' 
                        : 'border-gray-200 hover:border-purple-300 hover:shadow-sm'
                    }`}
                  >
                    {/* Resim Alanı */}
                    <div className="w-full h-32 sm:h-36 md:h-40 bg-gray-100 overflow-hidden flex items-center justify-center">
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={item.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.nextElementSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div className={`${imageUrl ? 'hidden' : 'flex'} items-center justify-center w-full h-full bg-gradient-to-br from-purple-100 to-pink-100`}>
                        <span className="text-4xl text-purple-400">🍽️</span>
                      </div>
                    </div>
                    
                    {/* İçerik Alanı */}
                    <div className="p-2 sm:p-3">
                      <div className="flex items-start justify-between gap-1 sm:gap-2 mb-1 sm:mb-2">
                        <h5 className="font-bold text-gray-900 text-xs sm:text-sm md:text-base flex-1 line-clamp-1">{item.name}</h5>
                        <span className="text-sm sm:text-base md:text-lg font-bold text-purple-600 whitespace-nowrap ml-1">
                          ${parseFloat(item.price || 0).toFixed(2)}
                        </span>
                      </div>
                      
                      {item.description && (
                        <p className="text-xs sm:text-sm text-gray-600 mb-2 line-clamp-2">{item.description}</p>
                      )}
                    
                      {isSelected && (
                        <div className="mt-3 pt-3 border-t border-purple-200 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                updateQuantity(itemId, -1);
                              }}
                              className="w-8 h-8 rounded-full bg-purple-600 text-white hover:bg-purple-700 flex items-center justify-center font-bold transition-colors"
                            >
                              -
                            </button>
                            <span className="font-bold text-purple-900 w-8 text-center">{quantity}</span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                updateQuantity(itemId, 1);
                              }}
                              className="w-8 h-8 rounded-full bg-purple-600 text-white hover:bg-purple-700 flex items-center justify-center font-bold transition-colors"
                            >
                              +
                            </button>
                          </div>
                          <span className="font-bold text-purple-900">
                            ${(parseFloat(item.price || 0) * quantity).toFixed(2)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Sipariş Özeti */}
      {selectedItems.length > 0 && (
        <div className="mt-6 bg-white rounded-lg p-4 shadow-lg border-2 border-purple-300">
          <h4 className="font-bold text-purple-900 mb-3 text-lg">🛒 Sipariş Özeti</h4>
          <div className="space-y-2 mb-4 max-h-48 overflow-y-auto">
            {selectedItems.map((item) => {
              const itemId = item.id || item.name;
              const qty = quantities[itemId] || 1;
              return (
                <div key={itemId} className="flex justify-between items-center text-sm">
                  <span>{item.name} x{qty}</span>
                  <span className="font-semibold">${(parseFloat(item.price || 0) * qty).toFixed(2)}</span>
                </div>
              );
            })}
          </div>
          
          <div className="mb-3">
            <label className="block text-sm font-medium text-gray-700 mb-1">Sipariş Notu (Opsiyonel)</label>
            <textarea
              value={orderNote}
              onChange={(e) => setOrderNote(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
              placeholder="Özel istekleriniz..."
            />
          </div>

          <div className="flex items-center justify-between mb-4 pt-3 border-t-2 border-purple-200">
            <span className="text-lg font-bold text-gray-900">Toplam:</span>
            <span className="text-2xl font-bold text-purple-600">${getTotalPrice().toFixed(2)}</span>
          </div>

          <button
            onClick={handleOrder}
            className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold py-3 px-6 rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all shadow-lg text-lg"
          >
            📦 Sipariş Ver
          </button>
        </div>
      )}
    </div>
  );
};

export default ListingDetail;

