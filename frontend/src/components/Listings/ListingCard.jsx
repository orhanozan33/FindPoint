import React, { useState, useEffect, useMemo } from 'react';
import { MapPin, Bed, Bath, Calendar } from 'lucide-react';
import { getCategoryEmoji, formatPrice } from '../../utils/helpers';
import { trackListingEvent } from '../../services/api';
import { getCurrentUser } from '../../services/authApi';
import { useLanguage } from '../../contexts/LanguageContext';
import { translateListing } from '../../utils/translateContent';

const getBaseUrl = () => {
  // Ngrok veya production URL'si kullanılıyorsa window.location.origin kullan
  // Çünkü backend static files'ı serve ediyor
  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    // Ngrok veya production - backend aynı origin'de serve ediyor
    return window.location.origin;
  }
  // Desktop'ta localhost
  return 'http://localhost:3000';
};

const ListingCard = React.memo(({ listing, onClick }) => {
  const { language } = useLanguage();
  const [currentUser, setCurrentUser] = useState(null);
  const [translatedListing, setTranslatedListing] = useState(listing);
  
  // İlan içeriğini çevir
  useEffect(() => {
    const translate = async () => {
      if (listing) {
        const translated = await translateListing(listing, language);
        setTranslatedListing(translated);
      }
    };
    translate();
  }, [listing, language]);

  // Kullanıcı bilgisini yükle
  useEffect(() => {
    const loadUser = async () => {
      try {
        const token = localStorage.getItem('userToken');
        if (token) {
          const user = await getCurrentUser();
          setCurrentUser(user);
        }
      } catch (error) {
        // Kullanıcı yoksa devam et
      }
    };
    loadUser();
  }, []);

  // Rezerve durumunu kontrol et - useMemo ile memoize et
  const reservedUntil = useMemo(() => {
    if (listing.status === 'reserved' && listing.reserved_until) {
      return new Date(listing.reserved_until);
    }
    return null;
  }, [listing.status, listing.reserved_until]);
  
  const isReserved = listing.status === 'reserved' && listing.reserved_until;
  const isReservedActive = useMemo(() => {
    return isReserved && reservedUntil && reservedUntil > new Date();
  }, [isReserved, reservedUntil]);
  
  // Geri sayım sayacı
  const [timeRemaining, setTimeRemaining] = useState(null);
  
  useEffect(() => {
    if (!isReservedActive || !reservedUntil) {
      setTimeRemaining(null);
      return;
    }
    
    const updateTimer = () => {
      const now = new Date();
      const diff = reservedUntil.getTime() - now.getTime();
      
      if (diff <= 0) {
        setTimeRemaining(null);
        return;
      }
      
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      
      setTimeRemaining({
        hours: hours.toString().padStart(2, '0'),
        minutes: minutes.toString().padStart(2, '0'),
        seconds: seconds.toString().padStart(2, '0')
      });
    };
    
    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    
    return () => clearInterval(interval);
  }, [isReservedActive, reservedUntil]);

  // Resim URL'ini belirle - ListingDetail ile aynı mantık
  const getImageUrl = () => {
    const baseUrl = getBaseUrl();
    
    // İşletme ilanları için businessData.images kontrolü
    const businessData = listing.details?.businessData || listing.business_data;
    if (businessData?.images && Array.isArray(businessData.images) && businessData.images.length > 0) {
      const firstImage = businessData.images[0];
      if (firstImage && (firstImage.startsWith('http://') || firstImage.startsWith('https://'))) {
        return firstImage;
      }
      if (firstImage) {
        return `${baseUrl}${firstImage.startsWith('/') ? '' : '/'}${firstImage}`;
      }
    }
    
    // Önce images array'ini kontrol et
    if (listing.images && Array.isArray(listing.images) && listing.images.length > 0) {
      const firstImage = listing.images[0];
      // Eğer zaten tam URL ise direkt dön
      if (firstImage && (firstImage.startsWith('http://') || firstImage.startsWith('https://'))) {
        return firstImage;
      }
      // Relative path ise base URL ekle (ListingDetail ile aynı mantık)
      if (firstImage) {
        return `${baseUrl}${firstImage.startsWith('/') ? '' : '/'}${firstImage}`;
      }
    }
    
    // images yoksa image field'ını kontrol et
    if (listing.image) {
      if (listing.image.startsWith('http://') || listing.image.startsWith('https://')) {
        return listing.image;
      }
      // Relative path ise base URL ekle
      return `${baseUrl}${listing.image.startsWith('/') ? '' : '/'}${listing.image}`;
    }
    
    // Hiç resim yoksa placeholder
    const businessName = businessData?.business_name || listing.business_name || translatedListing.title || listing.title;
    return `https://placehold.co/400x300/3B82F6/white?text=${businessName?.substring(0, 1) || getCategoryEmoji(listing.category)}`;
  };

  // Kart görüntülendiğinde analytics kaydı
  useEffect(() => {
    if (listing.id) {
      trackListingEvent(listing.id, 'view', currentUser?.id);
    }
  }, [listing.id, currentUser?.id]);

  const handleCardClick = () => {
    if (onClick) {
      onClick(listing);
      // Tıklanma analytics kaydı
      trackListingEvent(listing.id, 'click', currentUser?.id);
    }
  };

  return (
    <div
      onClick={handleCardClick}
      className={`bg-white rounded-xl shadow-lg overflow-visible cursor-pointer hover:shadow-2xl transition-all duration-300 aspect-square flex flex-col w-full h-full transform hover:scale-[1.02] ${
        isReservedActive ? 'border-4 border-red-500 animate-pulse' : 'border border-gray-200'
      }`}
      style={{ 
        position: 'relative',
        background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
      }}
    >
      {/* Resim Alanı - Optimize edilmiş */}
      <div className={`relative flex items-center justify-center ${isReservedActive ? 'bg-red-500' : 'bg-gray-100'}`} style={{ height: '70%', minHeight: '70%', overflow: 'hidden', position: 'relative' }}>
        {!isReservedActive ? (
          <img
            src={getImageUrl()}
            alt={translatedListing.title || listing.title}
            className="w-full h-full object-contain"
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              width: 'auto',
              height: 'auto'
            }}
            loading="lazy"
            onError={(e) => {
              console.error('Image load error:', {
                attemptedUrl: e.target.src,
                listingId: listing.id,
                baseUrl: getBaseUrl(),
                images: listing.images,
                image: listing.image,
                windowLocation: window.location.href
              });
              e.target.src = `https://placehold.co/400x400/3B82F6/white?text=${getCategoryEmoji(listing.category)}`;
            }}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full w-full p-2">
            {/* REZERVE EDİLDİ Yazısı - LED Efekti */}
            <div className="text-white font-bold text-center mb-2" style={{
              fontSize: 'clamp(12px, 2.5vw, 18px)',
              textShadow: `
                0 0 5px #fff,
                0 0 10px #fff,
                0 0 15px #fff,
                0 0 20px #fff,
                0 0 35px #fff,
                0 0 40px #fff
              `,
              letterSpacing: '2px',
              fontWeight: '900'
            }}>
              REZERVE EDİLDİ
            </div>
            
            {/* Geri Sayım Sayacı */}
            {timeRemaining && (
              <div className="text-white font-mono text-center" style={{
                fontSize: 'clamp(14px, 3vw, 22px)',
                textShadow: `
                  0 0 5px #fff,
                  0 0 10px #fff,
                  0 0 15px #fff
                `,
                fontWeight: '700'
              }}>
                {timeRemaining.hours}:{timeRemaining.minutes}:{timeRemaining.seconds}
              </div>
            )}
          </div>
        )}
        
        <div className="absolute top-1 left-1 sm:top-2 sm:left-2 bg-white px-1 py-0.5 sm:px-2 sm:py-1 rounded text-[10px] sm:text-sm font-semibold">
          {listing.category_icon || listing.categoryIcon || getCategoryEmoji(listing.category || listing.category_slug)}
        </div>
      </div>
      
      {/* Bilgi Alanı - Modern Web Sitesi Tasarımı */}
      <div className={`p-1 sm:p-2 md:p-3 lg:p-4 flex-shrink-0 ${isReservedActive ? 'bg-red-200 animate-pulse' : 'bg-gradient-to-br from-white via-gray-50 to-white'}`} style={{ 
        height: '30%',
        minHeight: '30%',
        position: 'relative',
        zIndex: 10,
        overflow: 'visible',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        visibility: 'visible',
        opacity: 1,
        borderTop: '1px solid rgba(0, 0, 0, 0.05)',
        boxShadow: '0 -2px 8px rgba(0, 0, 0, 0.05)'
      }}>
        {/* Başlık ve Fiyat - Yan Yana (Mobil ve Desktop) */}
        <div className="flex flex-row items-start justify-between gap-0.5 sm:gap-1 md:gap-2 mb-0.5 sm:mb-1 md:mb-2">
          {/* İlan Başlığı - Mobilde belirgin ve kalın - 2 satıra izin ver */}
          <h3 className="font-extrabold text-sm sm:text-xs md:text-sm lg:text-base text-gray-900 flex-1 line-clamp-2 break-words" title={translatedListing.title || listing.title} style={{
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            wordBreak: 'break-word',
            minHeight: '2em',
            visibility: 'visible',
            opacity: 1,
            position: 'relative',
            zIndex: 10,
            maxWidth: (listing.category === 'isletme' || listing.category === 'business') ? '100%' : '70%',
            fontWeight: '900',
            fontSize: 'clamp(14px, 4vw, 16px)',
            lineHeight: '1.3',
            color: '#111827',
            textShadow: '0 1px 2px rgba(0,0,0,0.1)',
            letterSpacing: '0.01em'
          }}>
            {translatedListing.title || listing.title}
          </h3>
          
          {/* Fiyat - İşletme, İş Arayanlar ve Personel Arayanlar ilanları için gösterme */}
          {(listing.category !== 'isletme' && 
            listing.category !== 'business' && 
            listing.category !== 'is-arayanlar' && 
            listing.category !== 'job-seekers' &&
            listing.category !== 'eleman-arayanlar' &&
            listing.category !== 'personnel-seekers' &&
            listing.category_slug !== 'is-arayanlar' &&
            listing.category_slug !== 'eleman-arayanlar') && (
          <div className="flex-shrink-0" style={{ 
            visibility: 'visible !important', 
            opacity: '1 !important',
            display: 'block !important',
            position: 'relative',
            zIndex: 999,
            transform: 'scale(1)',
            willChange: 'auto'
          }}>
            <span className="font-extrabold text-gray-900 whitespace-nowrap" style={{
              display: 'block !important',
              lineHeight: '1.3',
              visibility: 'visible !important',
              opacity: '1 !important',
              color: '#111827 !important',
              fontWeight: '900 !important',
              fontSize: 'clamp(16px, 5vw, 20px)',
              textShadow: '0 1px 2px rgba(0,0,0,0.1)',
              letterSpacing: '0.01em'
            }}>
              {formatPrice(listing.price)}
              {listing.category === 'housing' && (
                <span className="text-gray-600 ml-0.5" style={{
                  visibility: 'visible !important',
                  opacity: '1 !important',
                  fontSize: 'clamp(10px, 3vw, 14px)',
                  fontWeight: '700'
                }}>/ay</span>
              )}
            </span>
          </div>
          )}
        </div>

        {/* Detaylar */}
        {listing.category === 'housing' && (
          <div className="flex items-center gap-1 sm:gap-2 text-[8px] sm:text-xs md:text-sm text-gray-600 mb-1 sm:mb-2">
            {listing.bedrooms !== null && listing.bedrooms !== undefined && (
              <span className="flex items-center gap-0.5 sm:gap-1">
                <Bed size={10} />
                {listing.bedrooms === 0 ? 'Studio' : `${listing.bedrooms}+`}
              </span>
            )}
            {listing.bathrooms && (
              <span className="flex items-center gap-0.5 sm:gap-1">
                <Bath size={10} />
                {listing.bathrooms}+
              </span>
            )}
            {listing.sqft && (
              <span className="text-gray-600">
                {listing.sqft}m²
              </span>
            )}
          </div>
        )}

        {listing.category === 'vehicle' && (
          <div className="flex items-center gap-1 sm:gap-2 text-[8px] sm:text-xs md:text-sm text-gray-600 mb-1 sm:mb-2">
            {listing.year && (
              <span className="flex items-center gap-0.5 sm:gap-1">
                <Calendar size={10} />
                {listing.year}
              </span>
            )}
            {listing.mileage && (
              <span>
                {(listing.mileage / 1000).toFixed(0)}k km
              </span>
            )}
          </div>
        )}

        {/* Konum - Mobilde belirgin ve kalın */}
        {(listing.address || listing.city || listing.province) && (
          <div className="flex items-center gap-0.5 sm:gap-1 min-w-0" style={{
            fontSize: 'clamp(11px, 3vw, 13px)',
            fontWeight: '700',
            color: '#374151',
            lineHeight: '1.3',
            letterSpacing: '0.01em',
            width: '100%',
            overflow: 'hidden'
          }}>
            <span style={{ 
              color: '#6B7280',
              fontWeight: '800',
              fontSize: 'clamp(12px, 3.2vw, 14px)',
              flexShrink: 0
            }}>@</span>
            <span className="truncate min-w-0" style={{
              fontWeight: '700',
              color: '#374151',
              textShadow: '0 0.5px 1px rgba(0,0,0,0.05)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              minWidth: 0
            }}>
              {listing.address || (listing.city && listing.province ? `${listing.city}, ${listing.province}` : listing.city || listing.province || '')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
});

ListingCard.displayName = 'ListingCard';

export default ListingCard;

