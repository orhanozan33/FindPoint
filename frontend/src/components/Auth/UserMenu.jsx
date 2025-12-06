import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { User, LogOut, Settings, Shield, X, FileText, CheckCircle, Store, ChevronLeft, Camera, Save, Lock, Mail, ShoppingCart, Eye, Plus, Edit, Calendar } from 'lucide-react';
import { logout, updateUserProfile, uploadProfilePhoto, changePassword, changeEmail } from '../../services/authApi';
import { useLanguage } from '../../contexts/LanguageContext';
import { t } from '../../utils/translations';
import { useNavigate } from 'react-router-dom';
import { getUserListings, getMyOrders, updateOrderStatus, getReservations, approveReservation } from '../../services/api';
import { getMyBusinesses } from '../../services/businessApi';

// Kanada eyaletleri ve şehirleri
const CANADIAN_PROVINCES = {
  'Alberta': ['Calgary', 'Edmonton', 'Red Deer', 'Lethbridge'],
  'British Columbia': ['Vancouver', 'Victoria', 'Surrey', 'Burnaby', 'Richmond'],
  'Manitoba': ['Winnipeg', 'Brandon'],
  'New Brunswick': ['Moncton', 'Saint John', 'Fredericton'],
  'Newfoundland and Labrador': ['St. John\'s'],
  'Northwest Territories': ['Yellowknife'],
  'Nova Scotia': ['Halifax', 'Dartmouth'],
  'Nunavut': ['Iqaluit'],
  'Ontario': ['Toronto', 'Ottawa', 'Mississauga', 'Brampton', 'Hamilton', 'London', 'Markham', 'Vaughan', 'Kitchener', 'Windsor'],
  'Prince Edward Island': ['Charlottetown'],
  'Quebec': ['Montreal', 'Quebec City', 'Laval', 'Gatineau', 'Longueuil'],
  'Saskatchewan': ['Saskatoon', 'Regina'],
  'Yukon': ['Whitehorse']
};

const getBaseUrl = () => {
  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return '';
  }
  return 'http://localhost:3000';
};

const UserMenu = ({ user, onLoginClick, onUserUpdate, onListingClick, onBusinessClick, onCreateBusiness, onBusinessCreated, onEditBusiness }) => {
  const { language, changeLanguage } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showActiveListings, setShowActiveListings] = useState(false);
  const [activeListings, setActiveListings] = useState([]);
  const [showSoldListings, setShowSoldListings] = useState(false);
  const [soldListings, setSoldListings] = useState([]);
  const [showBusinessListings, setShowBusinessListings] = useState(false);
  const [businessListings, setBusinessListings] = useState([]);
  const [loadingListings, setLoadingListings] = useState(false);
  const [showOrders, setShowOrders] = useState(false);
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [showReservations, setShowReservations] = useState(false);
  const [reservations, setReservations] = useState([]);
  const [loadingReservations, setLoadingReservations] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [emailData, setEmailData] = useState({
    newEmail: '',
    password: ''
  });
  const [profileData, setProfileData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phone: user?.phone || '',
    address: user?.address || '',
    province: user?.province || '',
    city: user?.city || '',
    postalCode: user?.postalCode || '',
    language: user?.language || 'en'
  });
  const [availableCities, setAvailableCities] = useState([]);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  const loadActiveListings = async () => {
    try {
      setLoadingListings(true);
      // Backend'de userId='me' olduğunda status filtresi uygulanmıyor, 
      // ama frontend'de status parametresi gönderilmemeli
      // Aktif ve rezerve ilanları getir (sold hariç)
      const allListings = await getUserListings();
      // Sadece aktif ve rezerve ilanları filtrele (sold hariç)
      const activeAndReserved = allListings.filter(listing => 
        listing.status === 'active' || listing.status === 'reserved'
      );
      setActiveListings(activeAndReserved);
    } catch (error) {
      console.error('Error loading active listings:', error);
      setActiveListings([]);
    } finally {
      setLoadingListings(false);
    }
  };

  const loadSoldListings = async () => {
    try {
      setLoadingListings(true);
      const listings = await getUserListings('sold');
      setSoldListings(listings);
    } catch (error) {
      console.error('Error loading sold listings:', error);
      setSoldListings([]);
    } finally {
      setLoadingListings(false);
    }
  };

  const loadBusinessListings = async () => {
    try {
      setLoadingListings(true);
      // İşletme ilanlarını özel API'den al (pending dahil tüm durumlar)
      const businesses = await getMyBusinesses();
      console.log('İşletme ilanları yüklendi:', businesses);
      setBusinessListings(businesses || []);
    } catch (error) {
      console.error('Error loading business listings:', error);
      setBusinessListings([]);
    } finally {
      setLoadingListings(false);
    }
  };

  const loadOrders = async () => {
    try {
      setLoadingOrders(true);
      const ordersData = await getMyOrders();
      console.log('Orders loaded:', ordersData);
      setOrders(Array.isArray(ordersData) ? ordersData : []);
    } catch (error) {
      console.error('Error loading orders:', error);
      setOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  };

  const loadReservations = async () => {
    try {
      setLoadingReservations(true);
      const reservationsData = await getReservations();
      console.log('Reservations loaded:', reservationsData);
      setReservations(Array.isArray(reservationsData?.reservations) ? reservationsData.reservations : []);
    } catch (error) {
      console.error('Error loading reservations:', error);
      setReservations([]);
    } finally {
      setLoadingReservations(false);
    }
  };

  const handleApproveReservation = async (reservationId) => {
    try {
      await approveReservation(reservationId);
      await loadReservations();
      alert('Rezervasyon başarıyla onaylandı');
    } catch (error) {
      console.error('Error approving reservation:', error);
      alert(error.response?.data?.error || 'Rezervasyon onaylanırken hata oluştu');
    }
  };

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showOrderDetail, setShowOrderDetail] = useState(false);

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      await updateOrderStatus(orderId, newStatus);
      // Siparişleri yeniden yükle
      await loadOrders();
      // Eğer seçili sipariş güncellendiyse, onu da güncelle
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder(prev => ({ ...prev, status: newStatus }));
      }
    } catch (error) {
      console.error('Error updating order status:', error);
      alert('Sipariş durumu güncellenemedi');
    }
  };

  const handleShowOrderDetail = (order) => {
    setSelectedOrder(order);
    setShowOrderDetail(true);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Siparişler menüsünü açmak için event listener
  useEffect(() => {
    const handleOpenOrdersMenu = () => {
      setIsOpen(true);
      setShowProfileEdit(false);
      setShowSettings(false);
      setShowActiveListings(false);
      setShowSoldListings(false);
      setShowBusinessListings(false);
      setShowOrders(true);
      loadOrders();
    };

    window.addEventListener('openOrdersMenu', handleOpenOrdersMenu);
    return () => {
      window.removeEventListener('openOrdersMenu', handleOpenOrdersMenu);
    };
  }, []);

  // Debug: Kullanıcı bilgilerini logla
  useEffect(() => {
    if (user) {
      console.log('UserMenu - User data:', user);
      console.log('UserMenu - Photo URL:', user.photoUrl);
      if (user.photoUrl) {
        console.log('UserMenu - Full image URL:', `${getBaseUrl()}${user.photoUrl}`);
      }
    }
  }, [user]);

  // Profil verilerini kullanıcı değiştiğinde güncelle
  useEffect(() => {
    if (user) {
      setProfileData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || '',
        address: user.address || '',
        province: user.province || '',
        city: user.city || '',
        postalCode: user.postalCode || '',
        language: user.language || 'en'
      });
    }
  }, [user]);

  // Eyalet değiştiğinde şehirleri güncelle
  useEffect(() => {
    if (profileData.province && CANADIAN_PROVINCES[profileData.province]) {
      setAvailableCities(CANADIAN_PROVINCES[profileData.province]);
      if (!CANADIAN_PROVINCES[profileData.province].includes(profileData.city)) {
        setProfileData(prev => ({ ...prev, city: '' }));
      }
    } else {
      setAvailableCities([]);
    }
  }, [profileData.province]);

  // İşletme ilanları sekmesi açıldığında listeyi yükle
  useEffect(() => {
    if (showBusinessListings && user) {
      loadBusinessListings();
    }
  }, [showBusinessListings, user]);

  // İşletme ilanı oluşturulduğunda listeyi yenile
  useEffect(() => {
    const handleBusinessListingCreated = () => {
      if (showBusinessListings && user) {
        console.log('İşletme ilanı oluşturuldu, liste yenileniyor...');
        loadBusinessListings();
      }
    };
    
    window.addEventListener('businessListingCreated', handleBusinessListingCreated);
    return () => {
      window.removeEventListener('businessListingCreated', handleBusinessListingCreated);
    };
  }, [showBusinessListings, user]);

  const handleLogout = () => {
    logout();
    setIsOpen(false);
    window.location.reload();
  };

  const handleAdminClick = () => {
    navigate('/admin/login');
    setIsOpen(false);
  };

  const handleProfileClick = () => {
    setShowProfileEdit(true);
    setShowSettings(false);
  };

  const handleSettingsClick = () => {
    setShowSettings(true);
    setShowProfileEdit(false);
  };

  const handleChangePassword = async () => {
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      alert('Tüm alanları doldurun');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      alert('Yeni şifreler eşleşmiyor');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      alert('Yeni şifre en az 6 karakter olmalıdır');
      return;
    }

    setLoading(true);
    try {
      await changePassword(passwordData.currentPassword, passwordData.newPassword);
      alert('Şifre başarıyla değiştirildi');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      console.error('Change password error:', error);
      alert(error.response?.data?.error || error.message || 'Şifre değiştirilirken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const handleChangeEmail = async () => {
    if (!emailData.newEmail || !emailData.password) {
      alert('Tüm alanları doldurun');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailData.newEmail)) {
      alert('Geçerli bir e-posta adresi giriniz');
      return;
    }

    setLoading(true);
    try {
      const updatedUser = await changeEmail(emailData.newEmail, emailData.password);
      if (onUserUpdate) {
        onUserUpdate(updatedUser);
      }
      alert('E-posta başarıyla değiştirildi');
      setEmailData({ newEmail: '', password: '' });
      window.location.reload();
    } catch (error) {
      console.error('Change email error:', error);
      alert(error.response?.data?.error || error.message || 'E-posta değiştirilirken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPhotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      // Token kontrolü
      const token = localStorage.getItem('userToken');
      if (!token) {
        alert('Oturum süreniz dolmuş. Lütfen tekrar giriş yapın.');
        handleLogout();
        return;
      }

      let photoUrl = user.photoUrl;
      
      // Eğer yeni fotoğraf seçildiyse yükle
      if (photoFile) {
        try {
          const uploadResult = await uploadProfilePhoto(photoFile);
          photoUrl = uploadResult.photoUrl;
        } catch (uploadError) {
          console.error('Photo upload error:', uploadError);
          alert(uploadError.response?.data?.error || uploadError.message || 'Profil resmi yüklenirken hata oluştu');
          setLoading(false);
          return;
        }
      }

      // Profil bilgilerini güncelle
      try {
        const updatedUser = await updateUserProfile({
          ...profileData,
          photoUrl,
          language: profileData.language // Dil alanını açıkça gönder
        });

        if (onUserUpdate) {
          onUserUpdate(updatedUser);
        }

        // State'i temizle
        setPhotoFile(null);
        setPhotoPreview(null);
        setShowProfileEdit(false);
        
        // Dil değiştiyse LanguageContext'i, localStorage'ı güncelle ve event gönder
        if (updatedUser && updatedUser.language) {
          changeLanguage(updatedUser.language);
          localStorage.setItem('userLanguage', updatedUser.language);
          window.dispatchEvent(new Event('languageUpdated'));
        }
        
        // Sayfayı yenile
        window.location.reload();
      } catch (updateError) {
        console.error('Profile update error:', updateError);
        console.error('Error response:', updateError.response);
        
        // Token hatası ise logout yap
        if (updateError.response?.status === 401 || updateError.message?.includes('Token')) {
          alert('Oturum süreniz dolmuş. Lütfen tekrar giriş yapın.');
          handleLogout();
          return;
        }
        
        const errorMessage = updateError.response?.data?.error || updateError.message || 'Profil güncellenirken hata oluştu';
        alert(errorMessage);
      }
    } catch (error) {
      console.error('Unexpected error:', error);
      alert(error.response?.data?.error || error.message || 'Beklenmeyen bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <button
        onClick={onLoginClick}
        className="flex items-center gap-2 px-2 sm:px-4 py-1.5 sm:py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex-shrink-0"
      >
        <User className="w-4 h-4 sm:w-5 sm:h-5" />
        <span className="hidden sm:inline">Giriş Yap</span>
      </button>
    );
  }

  return (
    <div className="relative flex-shrink-0" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full hover:bg-gray-300 transition-colors p-0 flex-shrink-0"
      >
        {user.photoUrl ? (
          <img
            src={`${getBaseUrl()}${user.photoUrl}`}
            alt={user.displayName || 'User'}
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover border-2 border-blue-500 flex-shrink-0 pointer-events-none"
            onError={(e) => {
              console.error('Image load error:', user.photoUrl);
              e.target.style.display = 'none';
            }}
          />
        ) : (
          <div className="w-8 h-8 sm:w-10 sm:h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-xs sm:text-sm flex-shrink-0">
            {user.displayName?.[0]?.toUpperCase() || user.email[0].toUpperCase()}
          </div>
        )}
      </button>

      {isOpen && typeof document !== 'undefined' ? createPortal(
        <>
          {/* Backdrop - sadece mobilde göster */}
          <div 
            className="md:hidden fixed inset-0 bg-black bg-opacity-20 z-[9998]"
            onClick={() => setIsOpen(false)}
          />
          <div 
            ref={menuRef}
            className="fixed right-4 top-[80px] w-[271px] bg-white rounded-lg shadow-xl border border-gray-200 py-4 z-[9999] min-h-[406px] max-h-[80vh] overflow-y-auto"
            style={{
              top: '80px'
            }}
          >
          {!showProfileEdit && !showSettings && !showActiveListings && !showSoldListings && !showBusinessListings && !showOrders && !showReservations ? (
            <>
              <div className="px-4 py-4 border-b border-gray-200">
                <div className="flex items-center gap-3 mb-2">
                  {user.photoUrl ? (
                    <img
                      src={`${getBaseUrl()}${user.photoUrl}`}
                      alt={user.displayName || 'User'}
                      className="w-12 h-12 rounded-full object-cover cursor-pointer border-2 border-blue-500"
                      onClick={() => {
                        setShowPhotoModal(true);
                        setIsOpen(false);
                      }}
                      onError={(e) => {
                        console.error('Image load error:', user.photoUrl);
                        e.target.style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                      {user.displayName?.[0]?.toUpperCase() || user.email[0].toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">{user.displayName || t('user', language)}</p>
                    <p className="text-xs text-gray-500 truncate">{user.email}</p>
                  </div>
                </div>
              </div>

              <div className="py-2">
            <button
              onClick={handleProfileClick}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
            >
              <User className="w-4 h-4" />
              {t('profile', language)}
            </button>

            <button
              onClick={async () => {
                setShowProfileEdit(false);
                setShowSettings(false);
                setShowActiveListings(true);
                await loadActiveListings();
              }}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
            >
              <FileText className="w-4 h-4" />
              {t('activeListings', language)}
            </button>

            <button
              onClick={() => {
                setShowSoldListings(true);
                loadSoldListings();
              }}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
            >
              <CheckCircle className="w-4 h-4" />
              {t('soldListings', language)}
            </button>

            <button
              onClick={async () => {
                setShowProfileEdit(false);
                setShowSettings(false);
                setShowActiveListings(false);
                setShowSoldListings(false);
                setShowBusinessListings(true);
                await loadBusinessListings();
              }}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
            >
              <Store className="w-4 h-4" />
              <span>{t('myBusiness', language)}</span>
            </button>

            <button
              onClick={async () => {
                setShowProfileEdit(false);
                setShowSettings(false);
                setShowActiveListings(false);
                setShowSoldListings(false);
                setShowBusinessListings(false);
                setShowOrders(true);
                setShowReservations(false);
                await loadOrders();
              }}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>{t('orders', language)}</span>
            </button>

            <button
              onClick={async () => {
                setShowProfileEdit(false);
                setShowSettings(false);
                setShowActiveListings(false);
                setShowSoldListings(false);
                setShowBusinessListings(false);
                setShowOrders(false);
                setShowReservations(true);
                await loadReservations();
              }}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
            >
              <Calendar className="w-4 h-4" />
              <span>{t('reservations', language)}</span>
            </button>

            <button
              onClick={() => setShowSettings(true)}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
            >
              <Settings className="w-4 h-4" />
              {t('settings', language)}
            </button>

            {user.role === 'admin' && (
              <button
                onClick={handleAdminClick}
                className="w-full flex items-center gap-3 px-4 py-2 text-sm text-blue-600 hover:bg-blue-50"
              >
                <Shield className="w-4 h-4" />
                Admin Panel
              </button>
            )}

            <div className="border-t border-gray-200 my-1"></div>

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
            >
              <LogOut className="w-4 h-4" />
              {t('logout')}
            </button>
          </div>
            </>
          ) : showActiveListings ? (
            <div className="px-4 py-2">
              {/* Geri Butonu */}
              <button
                onClick={() => setShowActiveListings(false)}
                className="flex items-center gap-2 mb-4 text-sm text-gray-600 hover:text-gray-800"
              >
                <ChevronLeft className="w-4 h-4" />
                Geri
              </button>

              <h3 className="text-lg font-bold text-gray-800 mb-4">{t('myActiveListings', language)}</h3>

              {loadingListings ? (
                <div className="text-center py-8 text-gray-500">{t('loading', language)}</div>
              ) : activeListings.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm">Henüz aktif ilanınız yok</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[60vh] overflow-y-auto">
                  {activeListings.map((listing) => (
                    <div
                      key={listing.id}
                      onClick={() => {
                        if (onListingClick) {
                          onListingClick(listing);
                          setIsOpen(false);
                        }
                      }}
                      className="border border-gray-200 rounded-lg p-3 hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={
                            (listing.images && Array.isArray(listing.images) && listing.images.length > 0)
                              ? (listing.images[0].startsWith('http://') || listing.images[0].startsWith('https://')
                                  ? listing.images[0]
                                  : `${getBaseUrl()}${listing.images[0]}`)
                              : (listing.image
                                  ? (listing.image.startsWith('http://') || listing.image.startsWith('https://')
                                      ? listing.image
                                      : `${getBaseUrl()}${listing.image}`)
                                  : `https://placehold.co/80x80/3B82F6/white?text=${listing.title?.substring(0, 1)}`)
                          }
                          alt={listing.title}
                          className="w-16 h-16 object-cover rounded"
                          onError={(e) => {
                            e.target.src = `https://placehold.co/80x80/3B82F6/white?text=${listing.title?.substring(0, 1)}`;
                          }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-semibold text-gray-800 truncate text-sm">{listing.title}</h4>
                            {listing.status === 'reserved' && (
                              <span className="px-2 py-0.5 bg-red-500 text-white text-xs font-bold rounded whitespace-nowrap">
                                {t('reserved', language)}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-blue-600 font-bold mt-1">
                            ${parseFloat(listing.price).toLocaleString('en-CA', { minimumFractionDigits: 2 })} CAD
                          </p>
                          {listing.status === 'reserved' && listing.reserved_until && (
                            <p className="text-xs text-red-600 font-semibold mt-1">
                              {t('reservedUntil', language)}: {new Date(listing.reserved_until).toLocaleDateString('tr-TR', { 
                                day: '2-digit', 
                                month: '2-digit', 
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">
                            {listing.city && listing.province ? `${listing.city}, ${listing.province}` : t('locationNotSpecified', language)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : showSoldListings ? (
            <div className="px-4 py-2">
              {/* Geri Butonu */}
              <button
                onClick={() => setShowSoldListings(false)}
                className="flex items-center gap-2 mb-4 text-sm text-gray-600 hover:text-gray-800"
              >
                <ChevronLeft className="w-4 h-4" />
                Geri
              </button>

              <h3 className="text-lg font-bold text-gray-800 mb-4">{t('mySoldListings', language)}</h3>

              {loadingListings ? (
                <div className="text-center py-8 text-gray-500">{t('loading', language)}</div>
              ) : soldListings.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <CheckCircle className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm">Henüz satılan ilanınız yok</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[60vh] overflow-y-auto">
                  {soldListings.map((listing) => (
                    <div
                      key={listing.id}
                      onClick={() => {
                        if (onListingClick) {
                          onListingClick(listing);
                          setIsOpen(false);
                        }
                      }}
                      className="border border-gray-200 rounded-lg p-3 hover:bg-gray-50 transition-colors cursor-pointer opacity-75"
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={
                            (listing.images && Array.isArray(listing.images) && listing.images.length > 0)
                              ? (listing.images[0].startsWith('http://') || listing.images[0].startsWith('https://')
                                  ? listing.images[0]
                                  : `${getBaseUrl()}${listing.images[0]}`)
                              : (listing.image
                                  ? (listing.image.startsWith('http://') || listing.image.startsWith('https://')
                                      ? listing.image
                                      : `${getBaseUrl()}${listing.image}`)
                                  : `https://placehold.co/80x80/3B82F6/white?text=${listing.title?.substring(0, 1)}`)
                          }
                          alt={listing.title}
                          className="w-16 h-16 object-cover rounded"
                          onError={(e) => {
                            e.target.src = `https://placehold.co/80x80/3B82F6/white?text=${listing.title?.substring(0, 1)}`;
                          }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-gray-800 truncate text-sm">{listing.title}</h4>
                            <span className="px-2 py-0.5 bg-green-500 text-white text-xs font-bold rounded">
                              SATILDI
                            </span>
                          </div>
                          <p className="text-sm text-blue-600 font-bold mt-1">
                            ${parseFloat(listing.price).toLocaleString('en-CA', { minimumFractionDigits: 2 })} CAD
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {listing.city && listing.province ? `${listing.city}, ${listing.province}` : t('locationNotSpecified', language)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : showBusinessListings ? (
            <div className="px-4 py-2">
              {/* Geri Butonu */}
              <button
                onClick={() => setShowBusinessListings(false)}
                className="flex items-center gap-2 mb-4 text-sm text-gray-600 hover:text-gray-800"
              >
                <ChevronLeft className="w-4 h-4" />
                Geri
              </button>

              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-800">{t('myBusiness', language)}</h3>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    console.log('İşletme Ekle butonu tıklandı, onCreateBusiness:', onCreateBusiness);
                    if (onCreateBusiness) {
                      onCreateBusiness();
                      setIsOpen(false);
                    } else {
                      console.error('onCreateBusiness prop\'u geçirilmemiş!');
                    }
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 text-white text-xs font-semibold rounded-lg hover:bg-purple-700 transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  <span>{t('addBusiness', language)}</span>
                </button>
              </div>

              {loadingListings ? (
                <div className="text-center py-8 text-gray-500">{t('loading', language)}</div>
              ) : businessListings.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Store className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm mb-3">{t('noBusinessListingYet', language)}</p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      console.log('İşletme İlanı Oluştur butonu tıklandı, onCreateBusiness:', onCreateBusiness);
                      if (onCreateBusiness) {
                        onCreateBusiness();
                        setIsOpen(false);
                      } else {
                        console.error('onCreateBusiness prop\'u geçirilmemiş!');
                      }
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white text-sm font-semibold rounded-lg hover:bg-purple-700 transition-colors mx-auto"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t('createBusinessListing', language)}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3 max-h-[60vh] overflow-y-auto">
                  {businessListings.map((listing) => (
                    <div
                      key={listing.id}
                      onClick={() => {
                        if (onListingClick) {
                          onListingClick(listing);
                          setIsOpen(false);
                        }
                      }}
                      className="border border-gray-200 rounded-lg p-3 hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-start gap-3">
                        {(() => {
                          // Backend'den gelen veri yapısını kontrol et
                          const businessData = listing.business_data || listing.details?.businessData || {};
                          const businessName = businessData.business_name || listing.business_name || listing.title || t('business', language);
                          
                          // Kapak resmi için önce business_data.images, sonra listing.images kontrol et
                          let coverImage = null;
                          if (businessData.images && Array.isArray(businessData.images) && businessData.images.length > 0) {
                            coverImage = businessData.images[0];
                          } else if (businessData.cover_image) {
                            coverImage = businessData.cover_image;
                          } else if (listing.images && Array.isArray(listing.images) && listing.images.length > 0) {
                            coverImage = listing.images[0];
                          } else if (listing.image) {
                            coverImage = listing.image;
                          }
                          
                          const imageUrl = coverImage 
                            ? (coverImage.startsWith('http://') || coverImage.startsWith('https://')
                                ? coverImage
                                : `${getBaseUrl()}${coverImage.startsWith('/') ? '' : '/'}${coverImage}`)
                            : `https://placehold.co/80x80/3B82F6/white?text=${businessName?.substring(0, 1) || '?'}`;
                          
                          return (
                            <img
                              src={imageUrl}
                              alt={businessName}
                            className="w-16 h-16 object-cover rounded"
                            onError={(e) => {
                                e.target.src = `https://placehold.co/80x80/3B82F6/white?text=${businessName?.substring(0, 1) || '?'}`;
                            }}
                          />
                          );
                        })()}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-semibold text-gray-800 truncate text-sm">
                              {listing.business_data?.business_name || listing.business_name || listing.details?.businessData?.business_name || listing.title || t('business', language)}
                            </h4>
                            {listing.listing_status === 'reserved' && (
                              <span className="px-2 py-0.5 bg-red-500 text-white text-xs font-bold rounded whitespace-nowrap">
                                {t('reserved', language)}
                              </span>
                            )}
                            {listing.is_approved === false && (
                              <span className="px-2 py-0.5 bg-yellow-500 text-white text-xs font-bold rounded whitespace-nowrap">
                                BEKLİYOR
                              </span>
                            )}
                            {listing.is_approved === true && (
                              <span className="px-2 py-0.5 bg-green-500 text-white text-xs font-bold rounded whitespace-nowrap">
                                AKTİF
                              </span>
                            )}
                          </div>
                          {(listing.business_data?.business_type || listing.business_type || listing.details?.businessData?.business_type) && (
                            <p className="text-xs text-gray-600 mb-1">
                              {listing.business_data?.business_type || listing.business_type || listing.details?.businessData?.business_type}
                            </p>
                          )}
                          <div className="flex items-center gap-3 mt-2 text-xs text-gray-600">
                            <span className="flex items-center gap-1">
                              <Eye className="w-3 h-3" />
                              {listing.views || 0} görüntülenme
                            </span>
                            <span className="flex items-center gap-1">
                              👆 {listing.clicks || 0} tıklanma
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            {listing.city && listing.province ? `${listing.city}, ${listing.province}` : t('locationNotSpecified', language)}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onEditBusiness) {
                                  onEditBusiness(listing);
                                  setIsOpen(false);
                                }
                              }}
                              className="flex items-center gap-1 px-2 py-1 bg-blue-600 text-white text-xs font-semibold rounded hover:bg-blue-700 transition-colors"
                            >
                              <Edit className="w-3 h-3" />
                              <span>Düzenle</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : showOrders ? (
            <div className="px-4 py-2">
              {/* Geri Butonu */}
              <button
                onClick={() => setShowOrders(false)}
                className="flex items-center gap-2 mb-4 text-sm text-gray-600 hover:text-gray-800"
              >
                <ChevronLeft className="w-4 h-4" />
                Geri
              </button>

              <h3 className="text-lg font-bold text-gray-800 mb-4">Siparişler</h3>

              {loadingOrders ? (
                <div className="text-center py-8 text-gray-500">{t('loading', language)}</div>
              ) : orders.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <ShoppingCart className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm">Henüz siparişiniz yok</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[60vh] overflow-y-auto">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="border border-gray-200 rounded-lg p-3 hover:bg-gray-50 transition-colors cursor-pointer"
                      onClick={() => handleShowOrderDetail(order)}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-semibold text-gray-800 truncate text-sm">
                              {order.listing_title}
                            </h4>
                            <span className={`px-2 py-0.5 text-xs font-bold rounded whitespace-nowrap ${
                              order.status === 'pending' ? 'bg-yellow-500 text-white' :
                              order.status === 'confirmed' ? 'bg-blue-500 text-white' :
                              order.status === 'preparing' ? 'bg-purple-500 text-white' :
                              order.status === 'ready' ? 'bg-green-500 text-white' :
                              order.status === 'completed' ? 'bg-gray-500 text-white' :
                              'bg-red-500 text-white'
                            }`}>
                              {order.status === 'pending' ? t('pending', language) :
                               order.status === 'confirmed' ? t('confirmed', language) :
                               order.status === 'preparing' ? t('preparing', language) :
                               order.status === 'ready' ? t('ready', language) :
                               order.status === 'completed' ? t('completed', language) :
                               t('cancelled', language)}
                            </span>
                          </div>
                          {order.customer_id === user?.id ? (
                            order.business_owner_name && (
                              <p className="text-xs text-gray-600 mb-1">
                                {t('business', language)}: {order.business_owner_name}
                              </p>
                            )
                          ) : (
                            order.customer_name && (
                              <p className="text-xs text-gray-600 mb-1">
                                Müşteri: {order.customer_name}
                              </p>
                            )
                          )}
                          {order.total_amount && (
                            <p className="text-sm font-bold text-blue-600 mt-1">
                              ${parseFloat(order.total_amount).toFixed(2)} CAD
                            </p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(order.created_at).toLocaleDateString('tr-TR', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                          
                          {/* İşletme sahibi için durum güncelleme butonları */}
                          {order.business_owner_id === user?.id && (
                            <div className="mt-3 pt-3 border-t border-gray-200" onClick={(e) => e.stopPropagation()}>
                              <p className="text-xs font-semibold text-gray-700 mb-2">Durum Güncelle:</p>
                              <div className="flex flex-wrap gap-2">
                                {order.status === 'pending' && (
                                  <button
                                    onClick={() => handleUpdateOrderStatus(order.id, 'confirmed')}
                                    className="px-3 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                                  >
                                    Onayla
                                  </button>
                                )}
                                {order.status === 'confirmed' && (
                                  <button
                                    onClick={() => handleUpdateOrderStatus(order.id, 'preparing')}
                                    className="px-3 py-1 text-xs bg-purple-500 text-white rounded hover:bg-purple-600 transition-colors"
                                  >
                                    Hazırlanıyor
                                  </button>
                                )}
                                {order.status === 'preparing' && (
                                  <button
                                    onClick={() => handleUpdateOrderStatus(order.id, 'ready')}
                                    className="px-3 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600 transition-colors"
                                  >
                                    Hazır
                                  </button>
                                )}
                                {order.status === 'ready' && (
                                  <button
                                    onClick={() => handleUpdateOrderStatus(order.id, 'completed')}
                                    className="px-3 py-1 text-xs bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
                                  >
                                    Tamamlandı
                                  </button>
                                )}
                                {order.status !== 'completed' && order.status !== 'cancelled' && (
                                  <button
                                    onClick={() => handleUpdateOrderStatus(order.id, 'cancelled')}
                                    className="px-3 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                                  >
                                    İptal Et
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Sipariş Detay Modal */}
              {showOrderDetail && selectedOrder && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" onClick={() => setShowOrderDetail(false)}>
                  <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                    <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex items-center justify-between">
                      <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                        <ShoppingCart className="w-6 h-6 text-blue-600" />
                        {t('orderDetails', language)}
                      </h2>
                      <button
                        onClick={() => setShowOrderDetail(false)}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        <X className="w-6 h-6" />
                      </button>
                    </div>

                    <div className="p-6 space-y-4">
                      {/* Sipariş Bilgileri */}
                      <div className="border-b border-gray-200 pb-4">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="text-lg font-semibold text-gray-800">{selectedOrder.listing_title}</h3>
                          <span className={`px-3 py-1 text-xs font-bold rounded ${
                            selectedOrder.status === 'pending' ? 'bg-yellow-500 text-white' :
                            selectedOrder.status === 'confirmed' ? 'bg-blue-500 text-white' :
                            selectedOrder.status === 'preparing' ? 'bg-purple-500 text-white' :
                            selectedOrder.status === 'ready' ? 'bg-green-500 text-white' :
                            selectedOrder.status === 'completed' ? 'bg-gray-500 text-white' :
                            'bg-red-500 text-white'
                          }`}>
                            {selectedOrder.status === 'pending' ? t('pending', language) :
                             selectedOrder.status === 'confirmed' ? t('confirmed', language) :
                             selectedOrder.status === 'preparing' ? t('preparing', language) :
                             selectedOrder.status === 'ready' ? t('ready', language) :
                             selectedOrder.status === 'completed' ? t('completed', language) :
                             t('cancelled', language)}
                          </span>
                        </div>
                        {selectedOrder.customer_id === user?.id ? (
                          selectedOrder.business_owner_name && (
                            <p className="text-sm text-gray-600">
                              {t('business', language)}: {selectedOrder.business_owner_name}
                            </p>
                          )
                        ) : (
                          selectedOrder.customer_name && (
                            <p className="text-sm text-gray-600">
                              {t('customer', language)}: {selectedOrder.customer_name}
                            </p>
                          )
                        )}
                        <p className="text-sm text-gray-500 mt-1">
                          {new Date(selectedOrder.created_at).toLocaleDateString('tr-TR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>

                      {/* Sipariş Öğeleri */}
                      {selectedOrder.order_data && (
                        <div>
                          <h4 className="text-md font-semibold text-gray-800 mb-3">{t('orderItems', language)}</h4>
                          <div className="space-y-2">
                            {(() => {
                              try {
                                const orderItems = typeof selectedOrder.order_data === 'string' 
                                  ? JSON.parse(selectedOrder.order_data) 
                                  : selectedOrder.order_data;
                                
                                if (Array.isArray(orderItems) && orderItems.length > 0) {
                                  return orderItems.map((item, idx) => (
                                    <div key={idx} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                                      <div className="flex-1">
                                        <p className="font-medium text-gray-800">{item.name || t('product', language)}</p>
                                        {item.description && (
                                          <p className="text-xs text-gray-600">{item.description}</p>
                                        )}
                                      </div>
                                      <div className="text-right ml-4">
                                        <p className="text-sm font-semibold text-gray-800">
                                          {item.quantity || 1} x ${parseFloat(item.price || 0).toFixed(2)}
                                        </p>
                                        <p className="text-sm font-bold text-blue-600">
                                          ${(parseFloat(item.price || 0) * (item.quantity || 1)).toFixed(2)}
                                        </p>
                                      </div>
                                    </div>
                                  ));
                                } else {
                                  return <p className="text-sm text-gray-500">{t('orderItemsNotFound', language)}</p>;
                                }
                              } catch (e) {
                                console.error('Order data parse error:', e);
                                return <p className="text-sm text-gray-500">{t('orderItemsLoadError', language)}</p>;
                              }
                            })()}
                          </div>
                        </div>
                      )}

                      {/* Adres */}
                      {selectedOrder.address && (
                        <div>
                          <h4 className="text-md font-semibold text-gray-800 mb-2">Teslimat Adresi</h4>
                          <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded">{selectedOrder.address}</p>
                        </div>
                      )}

                      {/* Telefon */}
                      {selectedOrder.phone && (
                        <div>
                          <h4 className="text-md font-semibold text-gray-800 mb-2">Telefon</h4>
                          <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded">{selectedOrder.phone}</p>
                        </div>
                      )}

                      {/* Notlar */}
                      {selectedOrder.notes && (
                        <div>
                          <h4 className="text-md font-semibold text-gray-800 mb-2">Notlar</h4>
                          <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded">{selectedOrder.notes}</p>
                        </div>
                      )}

                      {/* Toplam */}
                      {selectedOrder.total_amount && (
                        <div className="border-t border-gray-200 pt-4">
                          <div className="flex justify-between items-center">
                            <span className="text-lg font-semibold text-gray-800">Toplam:</span>
                            <span className="text-2xl font-bold text-blue-600">
                              ${parseFloat(selectedOrder.total_amount).toFixed(2)} CAD
                            </span>
                          </div>
                        </div>
                      )}

                      {/* İşletme sahibi için durum güncelleme butonları */}
                      {selectedOrder.business_owner_id === user?.id && (
                        <div className="border-t border-gray-200 pt-4">
                          <p className="text-sm font-semibold text-gray-700 mb-3">Durum Güncelle:</p>
                          <div className="flex flex-wrap gap-2">
                            {selectedOrder.status === 'pending' && (
                              <button
                                onClick={() => {
                                  handleUpdateOrderStatus(selectedOrder.id, 'confirmed');
                                  setShowOrderDetail(false);
                                }}
                                className="px-4 py-2 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                              >
                                Onayla
                              </button>
                            )}
                            {selectedOrder.status === 'confirmed' && (
                              <button
                                onClick={() => {
                                  handleUpdateOrderStatus(selectedOrder.id, 'preparing');
                                  setShowOrderDetail(false);
                                }}
                                className="px-4 py-2 text-sm bg-purple-500 text-white rounded hover:bg-purple-600 transition-colors"
                              >
                                Hazırlanıyor
                              </button>
                            )}
                            {selectedOrder.status === 'preparing' && (
                              <button
                                onClick={() => {
                                  handleUpdateOrderStatus(selectedOrder.id, 'ready');
                                  setShowOrderDetail(false);
                                }}
                                className="px-4 py-2 text-sm bg-green-500 text-white rounded hover:bg-green-600 transition-colors"
                              >
                                Hazır
                              </button>
                            )}
                            {selectedOrder.status === 'ready' && (
                              <button
                                onClick={() => {
                                  handleUpdateOrderStatus(selectedOrder.id, 'completed');
                                  setShowOrderDetail(false);
                                }}
                                className="px-4 py-2 text-sm bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
                              >
                                Tamamlandı
                              </button>
                            )}
                            {selectedOrder.status !== 'completed' && selectedOrder.status !== 'cancelled' && (
                              <button
                                onClick={() => {
                                  handleUpdateOrderStatus(selectedOrder.id, 'cancelled');
                                  setShowOrderDetail(false);
                                }}
                                className="px-4 py-2 text-sm bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                              >
                                İptal Et
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : showReservations ? (
            <div className="px-4 py-2">
              {/* Geri Butonu */}
              <button
                onClick={() => setShowReservations(false)}
                className="flex items-center gap-2 mb-4 text-sm text-gray-600 hover:text-gray-800"
              >
                <ChevronLeft className="w-4 h-4" />
                Geri
              </button>

              <h3 className="text-lg font-bold text-gray-800 mb-4">Rezervasyonlar</h3>

              {loadingReservations ? (
                <div className="text-center py-8 text-gray-500">{t('loading', language)}</div>
              ) : reservations.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Calendar className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm">Henüz rezervasyonunuz yok</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[60vh] overflow-y-auto">
                  {reservations.map((reservation) => (
                    <div
                      key={reservation.id}
                      className="border border-gray-200 rounded-lg p-3 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        {reservation.listing_image && (
                          <img
                            src={reservation.listing_image}
                            alt={reservation.listing_title}
                            className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
                            onError={(e) => {
                              e.target.style.display = 'none';
                            }}
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-semibold text-gray-800 truncate text-sm">
                              {reservation.listing_title || 'İlan'}
                            </h4>
                            <span className={`px-2 py-0.5 text-xs font-bold rounded whitespace-nowrap ${
                              reservation.status === 'pending' ? 'bg-yellow-500 text-white' :
                              reservation.status === 'confirmed' ? 'bg-green-500 text-white' :
                              'bg-gray-500 text-white'
                            }`}>
                              {reservation.status === 'pending' ? 'BEKLEMEDE' :
                               reservation.status === 'confirmed' ? 'ONAYLANDI' :
                               t('cancelled', language)}
                            </span>
                          </div>
                          {/* Kullanıcı kendi rezervasyonunu görüyorsa işletme bilgisi, işletme sahibi görüyorsa müşteri bilgisi */}
                          {reservation.user_id === user?.id ? (
                            <>
                              {reservation.business_name && (
                                <p className="text-xs text-gray-600 mb-1">
                                  <span className="font-semibold">İşletme:</span> {reservation.business_name}
                                </p>
                              )}
                              {reservation.business_owner_name && (
                                <p className="text-xs text-gray-600 mb-1">
                                  <span className="font-semibold">İşletme Sahibi:</span> {reservation.business_owner_name}
                                </p>
                              )}
                            </>
                          ) : (
                            <>
                              <p className="text-xs text-gray-600 mb-1">
                                <span className="font-semibold">Müşteri:</span> {reservation.first_name} {reservation.last_name}
                              </p>
                              <p className="text-xs text-gray-600 mb-1">
                                <span className="font-semibold">Telefon:</span> {reservation.phone}
                              </p>
                            </>
                          )}
                          <p className="text-xs text-gray-600 mb-1">
                            <span className="font-semibold">Tarih:</span> {new Date(reservation.reservation_date).toLocaleDateString('tr-TR', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric'
                            })}
                          </p>
                          <p className="text-xs text-gray-600 mb-2">
                            <span className="font-semibold">Saat:</span> {reservation.reservation_time}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(reservation.created_at).toLocaleDateString('tr-TR', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                          
                          {/* İşletme sahibi için onaylama butonu (sadece işletme sahibi görüyorsa) */}
                          {reservation.business_owner_id === user?.id && reservation.status === 'pending' && (
                            <div className="mt-3 pt-3 border-t border-gray-200">
                              <button
                                onClick={() => handleApproveReservation(reservation.id)}
                                className="w-full px-4 py-2 text-sm bg-green-500 text-white rounded hover:bg-green-600 transition-colors font-semibold"
                              >
                                Rezervasyonu Onayla
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : showProfileEdit ? (
            <div className="px-4 py-2">
              {/* Geri Butonu */}
              <button
                onClick={() => setShowProfileEdit(false)}
                className="flex items-center gap-2 mb-4 text-sm text-gray-600 hover:text-gray-800"
              >
                <ChevronLeft className="w-4 h-4" />
                Geri
              </button>

              {/* Profil Resmi */}
              <div className="flex flex-col items-center mb-4">
                <div className="relative">
                  {photoPreview || user.photoUrl ? (
                    <img
                      src={photoPreview || `${getBaseUrl()}${user.photoUrl}`}
                      alt="Profile"
                      className="w-20 h-20 rounded-full object-cover border-2 border-blue-500"
                    />
                  ) : (
                    <div className="w-20 h-20 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-xl">
                      {user.displayName?.[0]?.toUpperCase() || user.email[0].toUpperCase()}
                    </div>
                  )}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute bottom-0 right-0 w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white hover:bg-blue-700 transition-colors"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                </div>
                <p className="text-xs text-gray-500 mt-2">Profil Resmi Değiştir</p>
              </div>

              {/* Kullanıcı Bilgileri */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">{t('name', language)}</label>
                  <input
                    type="text"
                    value={profileData.firstName}
                    onChange={(e) => setProfileData({ ...profileData, firstName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={t('name', language)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">{t('lastName', language)}</label>
                  <input
                    type="text"
                    value={profileData.lastName}
                    onChange={(e) => setProfileData({ ...profileData, lastName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={t('lastName', language)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={user.email}
                    disabled
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">{t('phone', language)}</label>
                  <input
                    type="tel"
                    value={profileData.phone}
                    onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={t('phone', language)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">{t('address', language)}</label>
                  <input
                    type="text"
                    value={profileData.address}
                    onChange={(e) => setProfileData({ ...profileData, address: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={t('address', language)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Eyalet</label>
                  <select
                    value={profileData.province}
                    onChange={(e) => setProfileData({ ...profileData, province: e.target.value, city: '' })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">{t('selectProvince', language)}</option>
                    {Object.keys(CANADIAN_PROVINCES).map((province) => (
                      <option key={province} value={province}>
                        {province}
                      </option>
                    ))}
                  </select>
                </div>

                {profileData.province && availableCities.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">{t('city', language)}</label>
                    <select
                      value={profileData.city}
                      onChange={(e) => setProfileData({ ...profileData, city: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">{t('selectCity', language)}</option>
                      {availableCities.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Posta Kodu</label>
                  <input
                    type="text"
                    value={profileData.postalCode}
                    onChange={(e) => setProfileData({ ...profileData, postalCode: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Posta Kodu"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Dil / Language</label>
                  <select
                    value={profileData.language}
                    onChange={(e) => setProfileData({ ...profileData, language: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="en">English</option>
                    <option value="fr">Français</option>
                    <option value="tr">Türkçe</option>
                    <option value="es">Español</option>
                  </select>
                </div>

                <button
                  onClick={handleSaveProfile}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-4"
                >
                  <Save className="w-4 h-4" />
                  {loading ? 'Kaydediliyor...' : 'Kaydet'}
                </button>
              </div>
            </div>
          ) : showSettings ? (
            <div className="px-4 py-2">
              {/* Geri Butonu */}
              <button
                onClick={() => setShowSettings(false)}
                className="flex items-center gap-2 mb-4 text-sm text-gray-600 hover:text-gray-800"
              >
                <ChevronLeft className="w-4 h-4" />
                Geri
              </button>

              <h3 className="text-lg font-semibold text-gray-800 mb-4">Ayarlar</h3>

              {/* Şifre Değiştirme */}
              <div className="mb-6 pb-6 border-b border-gray-200">
                <div className="flex items-center gap-2 mb-3">
                  <Lock className="w-5 h-5 text-gray-600" />
                  <h4 className="text-sm font-semibold text-gray-700">Şifre Değiştir</h4>
                </div>
                
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Mevcut Şifre</label>
                    <input
                      type="password"
                      value={passwordData.currentPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Mevcut şifrenizi girin"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Yeni Şifre</label>
                    <input
                      type="password"
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Yeni şifrenizi girin (min. 6 karakter)"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Yeni Şifre Tekrar</label>
                    <input
                      type="password"
                      value={passwordData.confirmPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Yeni şifrenizi tekrar girin"
                    />
                  </div>

                  <button
                    onClick={handleChangePassword}
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Lock className="w-4 h-4" />
                    {loading ? 'Değiştiriliyor...' : 'Şifreyi Değiştir'}
                  </button>
                </div>
              </div>

              {/* E-posta Değiştirme */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Mail className="w-5 h-5 text-gray-600" />
                  <h4 className="text-sm font-semibold text-gray-700">E-posta Değiştir</h4>
                </div>
                
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Mevcut E-posta</label>
                    <input
                      type="email"
                      value={user.email}
                      disabled
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Yeni E-posta</label>
                    <input
                      type="email"
                      value={emailData.newEmail}
                      onChange={(e) => setEmailData({ ...emailData, newEmail: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Yeni e-posta adresinizi girin"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Şifre Onayı</label>
                    <input
                      type="password"
                      value={emailData.password}
                      onChange={(e) => setEmailData({ ...emailData, password: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Şifrenizi girin (güvenlik için)"
                    />
                  </div>

                  <button
                    onClick={handleChangeEmail}
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Mail className="w-4 h-4" />
                    {loading ? 'Değiştiriliyor...' : 'E-postayı Değiştir'}
                  </button>
                </div>
              </div>
            </div>
          ) : null}
          </div>
        </>,
        document.body
      ) : null}

      {/* Fotoğraf Büyütme Modal */}
      {showPhotoModal && user.photoUrl && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-75 z-[100] flex items-center justify-center p-4"
          onClick={() => setShowPhotoModal(false)}
        >
          <div className="relative max-w-4xl max-h-[90vh]">
            <button
              onClick={() => setShowPhotoModal(false)}
              className="absolute -top-10 right-0 text-white hover:text-gray-300 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={`${getBaseUrl()}${user.photoUrl}`}
              alt={user.displayName || 'User'}
              className="max-w-full max-h-[90vh] object-contain rounded-lg"
              onClick={(e) => e.stopPropagation()}
              onError={(e) => {
                console.error('Image load error in modal:', user.photoUrl, 'Full URL:', `${getBaseUrl()}${user.photoUrl}`);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default UserMenu;

