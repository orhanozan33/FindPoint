import React, { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { MapPin, LayoutGrid, Radius, Menu, X, Plus } from 'lucide-react';
import { getListings, getCategories } from './services/api';
import { getCurrentUser } from './services/authApi';
import { useLanguage } from './contexts/LanguageContext';
import { useAutoTranslate } from './hooks/useAutoTranslate';
import { t } from './utils/translations';
import CategoryFilter from './components/Listings/CategoryFilter';
import CategoryDetails from './components/Listings/CategoryDetails';
import ListingGrid from './components/Listings/ListingGrid';
import MapContainer from './components/Map/MapContainer';
import ListingDetail from './components/Listings/ListingDetail';
import SearchSidebar from './components/Filters/SearchSidebar';
import LoginModal from './components/Auth/LoginModal';
import UserMenu from './components/Auth/UserMenu';
import NotificationMenu from './components/Notifications/NotificationMenu';
import MessageMenu from './components/Messages/MessageMenu';
import CreateListingModal from './components/Listings/CreateListingModal';
import CreateBusinessModal from './components/Business/CreateBusinessModal';

function App() {
  const { language } = useLanguage();
  
  // Otomatik çeviri: Kullanıcı dili Türkçe değilse, sayfadaki Türkçe metinleri çevir ve kalıcı olarak kaydet
  useAutoTranslate(language, true);
  
  const [listings, setListings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedListing, setSelectedListing] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  // Sayfa görünümünü localStorage'dan yükle veya varsayılan liste görünümü
  const [showMap, setShowMap] = useState(() => {
    const savedView = localStorage.getItem('preferredView');
    return savedView === 'map';
  });
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState(null);
  // Yarıçap değerini localStorage'dan yükle veya varsayılan 5 kullan
  const [radius, setRadius] = useState(() => {
    const savedRadius = localStorage.getItem('searchRadius');
    return savedRadius ? parseInt(savedRadius, 10) : 5;
  });
  const [showCreateListing, setShowCreateListing] = useState(false);
  const [showCreateBusiness, setShowCreateBusiness] = useState(false);
  const [editingListing, setEditingListing] = useState(null);
  const [editingBusiness, setEditingBusiness] = useState(null);
  const [locationSelectMode, setLocationSelectMode] = useState(false);
  const [selectedLocationForForm, setSelectedLocationForForm] = useState(null);
  const [filters, setFilters] = useState({
    query: '',
    minPrice: '',
    maxPrice: '',
    province: '',
    city: '',
    subcategory: '',
    bedrooms: '',
    bathrooms: '',
    parking: '',
    laundry: '',
    petFriendly: '',
    furnished: '',
    utilities: '',
    brand: '',
    model: '',
    year: '',
    fuel: '',
    transmission: '',
    electronicsBrand: '',
    electronicsModel: '',
    ram: '',
    storage: '',
    screenSize: '',
    color: '',
    condition: '',
  });
  const [error, setError] = useState(null);
  const [showRadiusPopup, setShowRadiusPopup] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [user, setUser] = useState(null);
  const [openMessagesMenu, setOpenMessagesMenu] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const errorTimeoutRef = React.useRef(null);
  const socketRef = useRef(null);
  
  // Socket.io URL helper
  const getSocketUrl = useCallback(() => {
    // Eğer environment variable varsa onu kullan
    if (import.meta.env.VITE_API_URL) {
      return import.meta.env.VITE_API_URL.replace('/api', '');
    }
    
    // Mobilde (ngrok üzerinden) backend ngrok URL'sini kullan
    if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      // Backend ngrok URL'si
      return 'https://tannic-zulma-succinic.ngrok-free.dev';
    }
    return 'http://localhost:3000';
  }, []);

  // Debug: API URL'sini console'a yazdır
  useEffect(() => {
    console.log('🌐 Current hostname:', window.location.hostname);
    console.log('🌐 API URL:', import.meta.env.VITE_API_URL || 'auto-detected');
  }, []);

  useEffect(() => {
    loadCategories();
    loadListings();
    loadUser();
    
    // Kullanıcı konumunu al - sabit bir şehir merkezi yok, merkeze kullanıcı konumu baz alınır
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            name: 'Konumum',
          });
        },
        () => {
          // Kullanıcı izin vermezse, userLocation boş kalır.
          // Harita genel Kanada görünümü ile açılır, merkez sabit bir şehre bağlanmaz.
        }
      );
    } else {
      // Geolocation desteklenmiyorsa da kullanıcı konumu zorlanmaz.
    }
    
    // Socket.io bağlantısı - yeni ilanlar için
    const socket = io(getSocketUrl(), {
      transports: ['polling', 'websocket'], // polling'i önce dene
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: Infinity,
      timeout: 20000,
      forceNew: false,
      autoConnect: true
    });
    
    socket.on('connect', () => {
      console.log('🔌 Socket.io bağlandı (App - listings)');
    });
    
    // Yeni ilan eklendiğinde - selectedCategory'yi closure'dan al
    const handleNewListing = (newListing) => {
      console.log('📋 Yeni ilan eklendi:', newListing);
      // Mevcut filtrelerle uyumluysa ekle
      setListings(prev => {
        // Duplicate kontrolü
        if (prev.some(l => l.id === newListing.id)) {
          return prev;
        }
        // Ana sayfada (kategori seçilmediğinde) Personel Arayanlar, İş Arayanlar ve İşletme kategorilerini filtrele
        // selectedCategory state'ini closure'dan al
        const currentSelectedCategory = selectedCategory;
        if (!currentSelectedCategory) {
          const excludedCategories = ['eleman-arayanlar', 'is-arayanlar', 'isletme', 'business'];
          const categorySlug = newListing.category_slug || newListing.category;
          if (excludedCategories.includes(categorySlug)) {
            console.log('🔍 Yeni ilan ana sayfada gösterilmeyecek (kategori filtresi):', categorySlug);
            return prev;
          }
        }
        return [newListing, ...prev];
      });
    };
    
    socket.on('new-listing', handleNewListing);
    
    // İlan güncellendiğinde
    socket.on('listing-updated', (data) => {
      console.log('📋 İlan güncellendi:', data);
      const listingId = data.listingId || data.id;
      const newStatus = data.status;
      const reservedUntil = data.reserved_until;
      const reservedBy = data.reserved_by;
      
      if (!listingId) return;
      
      // Liste güncelle
      setListings(prev => 
        prev.map(l => {
          if (l.id === listingId) {
            const updated = { ...l, status: newStatus };
            if (reservedUntil) {
              updated.reserved_until = reservedUntil;
            } else if (newStatus !== 'reserved') {
              updated.reserved_until = null;
            }
            if (reservedBy) {
              updated.reserved_by = reservedBy;
            } else if (newStatus !== 'reserved') {
              updated.reserved_by = null;
            }
            return updated;
          }
          return l;
        })
      );
      
      // Eğer açık olan listing güncellendiyse, selectedListing'i de güncelle
      setSelectedListing(prev => {
        if (prev && prev.id === listingId) {
          const updated = { ...prev, status: newStatus };
          if (reservedUntil) {
            updated.reserved_until = reservedUntil;
          } else if (newStatus !== 'reserved') {
            updated.reserved_until = null;
          }
          if (reservedBy) {
            updated.reserved_by = reservedBy;
          } else if (newStatus !== 'reserved') {
            updated.reserved_by = null;
          }
          return updated;
        }
        return prev;
      });
    });
    
    // İlan silindiğinde
    socket.on('listing-deleted', (listingId) => {
      console.log('📋 İlan silindi:', listingId);
      setListings(prev => prev.filter(l => l.id !== listingId));
    });
    
    // Yeni sipariş bildirimi (NotificationMenu'de işlenecek)
    socket.on('new-order', (orderData) => {
      console.log('🛒 Yeni sipariş:', orderData);
    });
    
    socketRef.current = socket;
    
    return () => {
      if (socketRef.current) {
        socketRef.current.off('new-listing', handleNewListing);
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [getSocketUrl, selectedCategory]);

  // Kullanıcı değiştiğinde socket room'a katıl
  useEffect(() => {
    if (user?.id && socketRef.current) {
      socketRef.current.emit('join-user-room', user.id);
    }
  }, [user?.id]);

  const loadUser = async () => {
    const token = localStorage.getItem('userToken');
    if (token) {
      try {
        const userData = await getCurrentUser();
        console.log('Loaded user from API:', userData);
        setUser(userData);
        localStorage.setItem('user', JSON.stringify(userData));
      } catch (error) {
        console.error('Error loading user:', error);
        localStorage.removeItem('userToken');
        localStorage.removeItem('user');
      }
    } else {
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        const parsedUser = JSON.parse(savedUser);
        console.log('Loaded user from localStorage:', parsedUser);
        setUser(parsedUser);
      }
    }
  };

  useEffect(() => {
    loadListings();
  }, [selectedCategory, userLocation, radius, filters, language]); // language eklendi

  // Dil değiştiğinde kategorileri de yeniden yükle
  useEffect(() => {
    loadCategories();
  }, [language]); // language değiştiğinde kategorileri yeniden yükle
  
  // languageChanged event'i için de dinle (LanguageContext'ten gelebilir)
  useEffect(() => {
    const handleLanguageChange = () => {
      loadCategories();
      loadListings();
    };
    
    window.addEventListener('languageChanged', handleLanguageChange);
    return () => {
      window.removeEventListener('languageChanged', handleLanguageChange);
    };
  }, []);

  // selectedCategory değiştiğinde socket listener'ı güncelle
  useEffect(() => {
    if (socketRef.current) {
      // Socket listener'ı güncellemek için yeniden bağlanmaya gerek yok
      // Çünkü closure içinde selectedCategory'yi kullanıyoruz
    }
  }, [selectedCategory]);

  const loadCategories = async () => {
    try {
      const data = await getCategories();
      setCategories(data);
    } catch (error) {
      console.error('Kategoriler yüklenemedi:', error);
      // Kategori hatası için ayrı bir hata gösterme, sadece console'da logla
      // Çünkü bu sürekli tekrar eden bir hata olabilir
    }
  };

  const loadListings = async () => {
    setLoading(true);
    // Önceki hata timeout'unu temizle
    if (errorTimeoutRef.current) {
      clearTimeout(errorTimeoutRef.current);
    }
    
    try {
      const params = {};
      if (selectedCategory) {
        params.category = selectedCategory;
      }
      // Ana sayfada (kategori seçilmediğinde) backend otomatik olarak 
      // Personel Arayanlar, İş Arayanlar ve İşletme kategorilerini filtreler
      if (userLocation) {
        params.lat = userLocation.lat;
        params.lng = userLocation.lng;
        params.radius = radius;
      }
      if (filters.query && filters.query.trim()) {
        // Case-insensitive arama için backend'e gönder (backend zaten LOWER kullanıyor)
        params.search = filters.query.trim();
        console.log('🔍 Frontend: Arama parametresi gönderiliyor:', params.search);
      } else {
        console.log('🔍 Frontend: Arama parametresi boş, gönderilmiyor');
      }
      if (filters.minPrice) {
        params.minPrice = filters.minPrice;
      }
      if (filters.maxPrice) {
        params.maxPrice = filters.maxPrice;
      }
      if (filters.province) {
        params.province = filters.province;
      }
      if (filters.city) {
        params.city = filters.city;
      }
      if (filters.subcategory) {
        params.subcategory = filters.subcategory;
      }
      if (filters.bedrooms) {
        params.bedrooms = filters.bedrooms;
      }
      if (filters.bathrooms) {
        params.bathrooms = filters.bathrooms;
      }
      if (filters.parking) {
        params.parking = filters.parking;
      }
      if (filters.laundry) {
        params.laundry = filters.laundry;
      }
      if (filters.petFriendly) {
        params.petFriendly = filters.petFriendly;
      }
      if (filters.furnished) {
        params.furnished = filters.furnished;
      }
      if (filters.utilities) {
        params.utilities = filters.utilities;
      }
      if (filters.brand) {
        params.brand = filters.brand;
      }
      if (filters.model) {
        params.model = filters.model;
      }
      if (filters.year) {
        params.year = filters.year;
      }
      if (filters.fuel) {
        params.fuel = filters.fuel;
      }
      if (filters.transmission) {
        params.transmission = filters.transmission;
      }
      if (filters.electronicsBrand) {
        params.electronicsBrand = filters.electronicsBrand;
      }
      if (filters.electronicsModel) {
        params.electronicsModel = filters.electronicsModel;
      }
      if (filters.ram) {
        params.ram = filters.ram;
      }
      if (filters.storage) {
        params.storage = filters.storage;
      }
      if (filters.screenSize) {
        params.screenSize = filters.screenSize;
      }
      if (filters.color) {
        params.color = filters.color;
      }
      if (filters.condition) {
        params.condition = filters.condition;
      }
      // language parametresi api.js'te localStorage'dan otomatik alınıyor
      const data = await getListings(params);
      
      // Ana sayfada (kategori seçilmediğinde) Personel Arayanlar, İş Arayanlar ve İşletme kategorilerini filtrele
      const filteredData = !selectedCategory 
        ? data.filter(listing => {
            const categorySlug = listing.category_slug || listing.category;
            const excludedCategories = ['eleman-arayanlar', 'is-arayanlar', 'isletme', 'business'];
            if (excludedCategories.includes(categorySlug)) {
              console.log('🔍 Frontend: İlan filtrelendi (ana sayfa):', categorySlug, listing.title);
              return false;
            }
            return true;
          })
        : data;
      
      setListings(filteredData);
      setError(null);
      return data; // Dönen veriyi return et
    } catch (error) {
      console.error('İlanlar yüklenemedi:', error);
      // Hata mesajını kullanıcıya gösterme, sadece console'da logla
      // setError(null); // Hata mesajını gösterme
      return []; // Hata durumunda boş array döndür
    } finally {
      setLoading(false);
    }
  };

  const handleListingClick = (listing) => {
    setSelectedListing(listing);
    setShowDetail(true);
  };

  const handleCategoryChange = (categorySlug) => {
    setSelectedCategory(categorySlug);
    setShowDetail(false);
    setSelectedListing(null);
    // Kategori değiştiğinde kategoriye özel filtreleri temizle
    if (categorySlug) {
      setFilters(prev => ({
        ...prev,
        subcategory: '',
        bedrooms: '',
        bathrooms: '',
        parking: '',
        laundry: '',
        petFriendly: '',
        furnished: '',
        utilities: '',
      }));
    }
  };

  return (
    <div className="min-h-screen bg-gray-200 overflow-x-hidden">
      
      {/* Header */}
      <header className="bg-gray-200 border-b border-gray-400 sticky top-0 z-20 w-full">
        <div className="max-w-7xl mx-auto px-2 sm:px-4 py-2 sm:py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 sm:gap-3 flex-shrink-0">
              {/* Mobil Menü Toggle Butonu */}
              <button
                onClick={() => setShowMobileMenu(!showMobileMenu)}
                className="md:hidden flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-cyan-50 hover:bg-cyan-100 border border-cyan-100 transition-colors flex-shrink-0"
                aria-label="Menüyü aç/kapat"
              >
                {showMobileMenu ? (
                  <X className="w-4 h-4 sm:w-5 sm:h-5 text-gray-700" />
                ) : (
                  <Menu className="w-4 h-4 sm:w-5 sm:h-5 text-gray-700" />
                )}
              </button>
              <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
                <div 
                  onClick={() => {
                    setShowMap(false);
                    setSelectedListing(null);
                    setShowDetail(false);
                    setSelectedCategory(null);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
                >
                  <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-2xl bg-gradient-to-tr from-blue-600 via-sky-500 to-cyan-400 flex items-center justify-center shadow-md">
                    <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-white fill-white" />
                  </div>
                  <h1 className="text-[15.52px] sm:text-xl font-bold bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-400 bg-clip-text text-transparent whitespace-nowrap">
                    FindPoint
                  </h1>
                </div>
              </div>
              <button
                onClick={() => {
                  const newView = !showMap;
                  setShowMap(newView);
                  localStorage.setItem('preferredView', newView ? 'map' : 'list');
                }}
                className={`flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all border flex-shrink-0 ${
                  showMap
                    ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/30'
                    : 'bg-cyan-50 text-gray-700 border-cyan-100 hover:border-cyan-200 hover:bg-cyan-100'
                }`}
              >
                {showMap ? (
                  <>
                    <LayoutGrid className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span className="hidden sm:inline md:inline">{t('list', language)}</span>
                  </>
                ) : (
                  <>
                    <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span className="hidden sm:inline md:inline">{t('map', language)}</span>
                  </>
                )}
              </button>
              
              {/* Yarıçap Ayarı Butonu */}
              <div className="relative">
                <button
                  onClick={() => setShowRadiusPopup(!showRadiusPopup)}
                  className="flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-1 sm:py-1.5 bg-cyan-50 rounded-full border border-cyan-100 hover:bg-cyan-100 transition-colors flex-shrink-0"
                >
                  <Radius className="w-3 h-3 sm:w-4 sm:h-4 text-gray-600" />
                  <span className="text-[10px] sm:text-xs font-medium text-gray-700 whitespace-nowrap">{radius} km</span>
                </button>
                
                {/* Yarıçap Popup - Butonun altında */}
                {showRadiusPopup && (
                  <>
                    {/* Backdrop */}
                    <div 
                      className="fixed inset-0 z-40" 
                      onClick={() => setShowRadiusPopup(false)}
                    />
                    {/* Popup */}
                    <div className="absolute left-0 top-full mt-2 bg-white rounded-lg shadow-xl border border-gray-300 p-4 z-50 min-w-[200px]">
                      <div className="flex items-center justify-between mb-3">
                        <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                          <Radius className="w-4 h-4 text-gray-600" />
                          {t('radiusSetting', language)}
                        </label>
                        <button
                          onClick={() => setShowRadiusPopup(false)}
                          className="text-gray-400 hover:text-gray-600 transition-colors p-1.5 hover:bg-gray-200 rounded"
                        >
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-600">{t('distance', language)}</span>
                          <span className="text-sm font-bold text-blue-600">{radius} km</span>
                        </div>
                        <input
                          type="range"
                          min="1"
                          max="100"
                          value={radius}
                          onChange={(e) => {
                            const newRadius = parseInt(e.target.value);
                            setRadius(newRadius);
                            localStorage.setItem('searchRadius', newRadius.toString());
                          }}
                          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                          style={{
                            background: `linear-gradient(to right, #2563eb 0%, #2563eb ${((radius - 1) / 99) * 100}%, #e5e7eb ${((radius - 1) / 99) * 100}%, #e5e7eb 100%)`
                          }}
                        />
                        <div className="flex items-center justify-between text-xs text-gray-400">
                          <span>1 km</span>
                          <span>100 km</span>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* İlan Ekle Butonu */}
              {user && (
                <button
                  onClick={() => setShowCreateListing(true)}
                  className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 bg-blue-50 rounded-full border border-blue-200 hover:bg-blue-100 transition-colors flex-shrink-0"
                >
                  <Plus className="w-3 h-3 sm:w-4 sm:h-4 text-blue-600" />
                  <span className="text-[10px] sm:text-xs font-medium text-blue-700 whitespace-nowrap">{t('addListing', language)}</span>
                </button>
              )}
            </div>
            
            {/* Bildirim, Mesaj ve Kullanıcı Menüsü - Sağ Üst */}
            <div className="flex items-center gap-2 flex-shrink-0 relative" style={{ zIndex: 100 }}>
              {user && (
                <>
                  <NotificationMenu 
                    user={user} 
                    onOpenMessages={(conversationId, listingId) => {
                      setOpenMessagesMenu(true);
                      if (conversationId) {
                        setTimeout(() => {
                          window.dispatchEvent(new CustomEvent('openConversation', { detail: { conversationId } }));
                        }, 300);
                      } else if (listingId) {
                        // ListingId'ye göre conversation'ı bul
                        setTimeout(() => {
                          window.dispatchEvent(new CustomEvent('openConversationByListing', { detail: { listingId } }));
                        }, 300);
                      }
                    }}
                    onOpenListingDetail={(listingId) => {
                      // ListingId'ye göre ilanı bul ve aç
                      const listing = listings.find(l => l.id === listingId);
                      if (listing) {
                        setSelectedListing(listing);
                        setShowDetail(true);
                      } else {
                        // İlan listede yoksa, API'den çek
                        const loadListing = async () => {
                          try {
                            const token = localStorage.getItem('userToken') || localStorage.getItem('token');
                            const apiUrl = window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' 
                              ? '/api' 
                              : 'http://localhost:3000/api';
                            const response = await fetch(`${apiUrl}/listings/${listingId}`, {
                              headers: {
                                'Authorization': `Bearer ${token}`
                              }
                            });
                            if (response.ok) {
                              const listingData = await response.json();
                              setSelectedListing(listingData);
                              setShowDetail(true);
                            }
                          } catch (error) {
                            console.error('İlan yüklenirken hata:', error);
                          }
                        };
                        loadListing();
                      }
                    }}
                  />
                  <MessageMenu user={user} onOpen={openMessagesMenu} onOpenChange={setOpenMessagesMenu} />
                </>
              )}
              <UserMenu 
                user={user} 
                onLoginClick={() => setShowLoginModal(true)}
                onUserUpdate={(updatedUser) => {
                  setUser(updatedUser);
                  localStorage.setItem('user', JSON.stringify(updatedUser));
                }}
                onListingClick={(listing) => {
                  setSelectedListing(listing);
                  setShowDetail(true);
                }}
                onCreateBusiness={() => {
                  setEditingBusiness(null);
                  setShowCreateBusiness(true);
                }}
                onEditBusiness={(business) => {
                  setEditingBusiness(business);
                  setShowCreateBusiness(true);
                }}
                onBusinessClick={(business) => {
                  setSelectedListing(business);
                  setShowDetail(true);
                }}
                onBusinessCreated={() => {
                  // İşletme ilanı oluşturulduğunda UserMenu içindeki listeyi yenile
                  // UserMenu kendi içinde loadBusinessListings çağıracak
                }}
              />
            </div>
          </div>
          
          {/* İlan Ekle Modal */}
          {showCreateListing && (
            <CreateListingModal
              isOpen={showCreateListing}
              editingListing={editingListing}
              onClose={() => {
                setShowCreateListing(false);
                setEditingListing(null);
                setLocationSelectMode(false);
                setSelectedLocationForForm(null);
              }}
              user={user}
              onSuccess={() => {
                loadListings();
                setShowCreateListing(false);
                setEditingListing(null);
                setLocationSelectMode(false);
                setSelectedLocationForForm(null);
              }}
              onOpenMapForLocation={() => {
                setShowMap(true);
                localStorage.setItem('preferredView', 'map');
                setLocationSelectMode(true);
                // Form modalını kapat ama state'i koru
              }}
              onLocationSelected={selectedLocationForForm}
            />
          )}

          {/* İşletme İlanı Modal */}
          {showCreateBusiness && (
            <CreateBusinessModal
              isOpen={showCreateBusiness}
              onClose={() => {
                setShowCreateBusiness(false);
                setEditingBusiness(null);
              }}
              onSuccess={async () => {
                setShowCreateBusiness(false);
                // listing.id kullan (business_id değil, çünkü selectedListing'de listing.id var)
                const editingId = editingBusiness?.id;
                setEditingBusiness(null);
                // Liste yeniden yükle ve dönen veriyi al
                const updatedListings = await loadListings();
                // Eğer bir ilan düzenleniyorsa ve detay sayfası açıksa, selectedListing'i de güncelle
                if (editingId && selectedListing && selectedListing.id === editingId && updatedListings) {
                  // Liste yeniden yüklendi, güncellenmiş ilanı bul
                  const updatedListing = updatedListings.find(l => l.id === editingId);
                  if (updatedListing) {
                    setSelectedListing(updatedListing);
                  }
                }
              }}
              editingBusiness={editingBusiness}
            />
          )}

        </div>
      </header>

      {/* Category Filter veya Category Details */}
      {selectedCategory ? (
        <CategoryDetails
          selectedCategory={selectedCategory}
          category={categories.find(cat => cat.slug === selectedCategory)}
          onBack={() => {
            setSelectedCategory(null);
            setFilters(prev => ({
              ...prev,
              subcategory: '',
              bedrooms: '',
              bathrooms: '',
              balcony: '',
            }));
          }}
          onFilterChange={setFilters}
          filters={filters}
        />
      ) : (
        <CategoryFilter
          categories={categories}
          selectedCategory={selectedCategory}
          onCategoryChange={handleCategoryChange}
        />
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto w-full overflow-x-hidden">
        <div className="flex flex-col md:flex-row md:items-stretch gap-4 md:gap-6 px-0 md:px-0 w-full">
          {/* Sol arama paneli - Mobilde toggle ile göster/gizle */}
          <div className={`${showMobileMenu ? 'block' : 'hidden'} md:block md:w-48 lg:w-52 flex-shrink-0`}>
            <SearchSidebar 
              filters={filters} 
              onChange={setFilters} 
              loading={loading}
              categories={categories}
              selectedCategory={selectedCategory}
              onCategoryChange={handleCategoryChange}
              onClose={() => setShowMobileMenu(false)}
            />
          </div>

          {/* Sağ içerik: liste veya harita */}
          <div className="flex-1">
            {/* Mobilde menü açıkken backdrop - Animasyonlu */}
            {showMobileMenu && (
              <div 
                className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-30 animate-in fade-in duration-300"
                onClick={() => setShowMobileMenu(false)}
              />
            )}
            {showMap ? (
              <div className="h-[calc(100vh-180px)] sm:h-[calc(100vh-200px)] md:h-[calc(100vh-220px)] min-h-[400px] sm:min-h-[500px]">
                <MapContainer
                  listings={listings}
                  selectedCategory={selectedCategory}
                  selectedListing={selectedListing}
                  setSelectedListing={(listing) => {
                    setSelectedListing(listing);
                    setShowDetail(true);
                  }}
                  radius={radius}
                  userLocation={userLocation}
                  onLocationChange={setUserLocation}
                  locationSelectMode={locationSelectMode}
                  onLocationSelect={(location) => {
                    // Konum seçildiğinde userLocation'ı güncelle ve filtreleme yap
                    setUserLocation({
                      lat: location.lat,
                      lng: location.lng,
                      name: t('selectedLocation', language)
                    });
                    setLocationSelectMode(false);
                    // Form modalını açma, sadece konumu güncelle
                  }}
                  onLocationSelectModeChange={setLocationSelectMode}
                />
              </div>
            ) : (
              <ListingGrid
                listings={listings}
                onListingClick={handleListingClick}
                loading={loading}
              />
            )}
          </div>
        </div>
      </main>

      {/* Listing Detail Modal */}
      {showDetail && selectedListing && (
        <ListingDetail
          listing={selectedListing}
          currentUserId={user?.id}
          onClose={() => {
            setShowDetail(false);
            setSelectedListing(null);
          }}
          onEdit={(listing) => {
            // İşletme ilanı ise CreateBusinessModal'ı aç, değilse CreateListingModal'ı aç
            if (listing.category === 'isletme' || listing.category === 'business') {
              setEditingBusiness(listing);
              setShowDetail(false);
              setShowCreateBusiness(true);
            } else {
            setEditingListing(listing);
            setShowDetail(false);
            setShowCreateListing(true);
            }
          }}
          onOpenMessages={(conversationId) => {
            setShowDetail(false);
            setSelectedListing(null);
            setOpenMessagesMenu(true);
            // Conversation ID'yi MessageMenu'ye geçir
            if (conversationId) {
              setTimeout(() => {
                window.dispatchEvent(new CustomEvent('openConversation', { detail: { conversationId } }));
              }, 300);
            }
          }}
          onListingUpdate={(updatedListing) => {
            // Listing state'ini güncelle
            setListings(prev => prev.map(l => l.id === updatedListing.id ? updatedListing : l));
            setSelectedListing(updatedListing);
          }}
          onShowOnMap={(listing) => {
            setShowDetail(false);
            setShowMap(true);
            localStorage.setItem('preferredView', 'map');
            // Haritayı ilanın konumuna odakla
            if (listing.latitude && listing.longitude) {
              setUserLocation({
                lat: parseFloat(listing.latitude),
                lng: parseFloat(listing.longitude),
                name: listing.title || t('listingLocation', language)
              });
            }
            // selectedListing'i set et - position property'si ile
            const listingWithPosition = {
              ...listing,
              position: listing.latitude && listing.longitude 
                ? [parseFloat(listing.latitude), parseFloat(listing.longitude)]
                : null
            };
            setSelectedListing(listingWithPosition);
          }}
        />
      )}

      {/* Login Modal */}
      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onSuccess={() => {
          loadUser();
        }}
      />

      {/* Sağ Alt Köşe - App Store ve Google Play Logoları */}
      <div className="fixed bottom-4 right-4 z-50 flex gap-2">
        <a
          href="https://apps.apple.com/app/idXXXXXXXXX"
          target="_blank"
          rel="noopener noreferrer"
          className="block"
          style={{ width: '135px', height: '40px' }}
        >
          <img
            src="https://tools.applemediaservices.com/api/badges/download-on-the-app-store/black/en-us?size=250x83&releaseDate=1289433600"
            alt="Download on the App Store"
            className="w-full h-full object-cover"
            style={{ width: '135px', height: '40px', objectFit: 'cover' }}
          />
        </a>
        <a
          href="https://play.google.com/store/apps/details?id=your.package.name"
          target="_blank"
          rel="noopener noreferrer"
          className="block"
          style={{ width: '135px', height: '40px' }}
        >
          <img
            src="https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png"
            alt="Get it on Google Play"
            className="w-full h-full object-cover"
            style={{ width: '135px', height: '40px', objectFit: 'cover' }}
          />
        </a>
      </div>

    </div>
  );
}

export default App;
