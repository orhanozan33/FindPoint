import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Bell, X } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { t } from '../../utils/translations';
import { io } from 'socket.io-client';

// API URL helper
const getApiUrl = () => {
  // Eğer environment variable varsa onu kullan
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  
  // Mobilde (ngrok üzerinden) backend ngrok URL'sini kullan
  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    // Backend ngrok URL'si
    return 'https://tannic-zulma-succinic.ngrok-free.dev/api';
  }
  return 'http://localhost:3000/api';
};

// Socket.io URL helper
const getSocketUrl = () => {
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
};

const NotificationMenu = ({ user, onOpenMessages, onOpenListingDetail }) => {
  const { language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [loading, setLoading] = useState(false);
  const menuRef = useRef(null);
  const socketRef = useRef(null);

  // Pozisyonu localStorage'dan yükle
  useEffect(() => {
    const savedPosition = localStorage.getItem('notificationMenuPosition');
    if (savedPosition) {
      try {
        const pos = JSON.parse(savedPosition);
        setPosition(pos);
      } catch (e) {
        console.error('Error loading notification menu position:', e);
      }
    }
  }, []);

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

  // Bildirimleri yükle - sadece ilk yüklemede ve socket bağlantısı kurulduğunda
  const loadNotifications = useCallback(async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const token = localStorage.getItem('userToken') || localStorage.getItem('token');
      
      const [notificationsResponse, countResponse] = await Promise.all([
        fetch(`${getApiUrl()}/notifications`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }),
        fetch(`${getApiUrl()}/notifications/unread-count`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })
      ]);

      if (notificationsResponse.ok) {
        const notificationsData = await notificationsResponse.json();
        // Mesaj bildirimlerini hariç tut (sadece diğer bildirimler gösterilecek)
        const filteredNotifications = notificationsData.filter(n => n.type !== 'new_message');
        setNotifications(filteredNotifications);
      }

      if (countResponse.ok) {
        const countData = await countResponse.json();
        setUnreadCount(countData.count || 0);
      }
    } catch (error) {
      console.error('Bildirimler yüklenirken hata:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Socket.io bağlantısı - tek seferlik, sadece socket ile çalış
  useEffect(() => {
    if (!user) return;
    
    // Mevcut socket varsa yeniden oluşturma
    if (socketRef.current?.connected) {
      return;
    }
    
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
      console.log('🔌 Socket.io bağlandı (notifications), userId:', user.id);
      socket.emit('user-connected', user.id);
      // İlk bağlantıda bildirimleri yükle
      loadNotifications();
    });
    
    socket.on('connect_error', (error) => {
      console.error('❌ Socket.io bağlantı hatası:', error);
    });
    
    // Yeni sipariş bildirimi
    socket.on('new-order', (orderData) => {
      console.log('🛒 Yeni sipariş bildirimi:', orderData);
      const notification = {
        id: `order_${orderData.orderId}`,
        type: 'order',
        title: 'Yeni Sipariş',
        message: `${orderData.listingTitle} için yeni sipariş geldi!`,
        listingId: orderData.listingId,
        orderId: orderData.orderId,
        createdAt: new Date().toISOString(),
        read: false
      };
      setNotifications(prev => [notification, ...prev]);
      setUnreadCount(prev => prev + 1);
    });

    socket.on('new-notification', (notification) => {
      console.log('📬 Yeni bildirim alındı:', notification);
      // Mesaj bildirimlerini hariç tut (sadece diğer bildirimler gösterilecek)
      if (notification.type === 'new_message') {
        console.log('🚫 Mesaj bildirimi, bildirim menüsünde gösterilmeyecek:', notification.type);
        return;
      }
      setNotifications(prev => {
        // Duplicate kontrolü
        if (prev.some(n => n.id === notification.id)) {
          return prev;
        }
        return [notification, ...prev];
      });
      setUnreadCount(prev => prev + 1);
    });
    
    // Bildirim güncellemeleri için (okundu işaretleme vs.)
    socket.on('notification-updated', (updatedNotification) => {
      setNotifications(prev => 
        prev.map(n => n.id === updatedNotification.id ? updatedNotification : n)
      );
    });
    
    socketRef.current = socket;
    
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [user, loadNotifications]);

  if (!user) {
    return null;
  }

  const handleNotificationClick = useCallback(async (notification) => {
    if (notification.read) return;
    
    try {
      const token = localStorage.getItem('userToken') || localStorage.getItem('token');
      await fetch(`${getApiUrl()}/notifications/${notification.id}/read`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      // Local state'i güncelle
      setNotifications(prev => 
        prev.map(n => n.id === notification.id ? { ...n, read: true } : n)
      );
    setUnreadCount(prev => Math.max(0, prev - 1));
      
      // Mesaj bildirimi ise mesaj kutusunu aç
      if (notification.type === 'new_message' && notification.listingId && onOpenMessages) {
        console.log('📬 Mesaj bildirimi tıklandı, mesaj kutusu açılıyor:', notification);
        onOpenMessages(null, notification.listingId);
      }
      
      // Sipariş bildirimi ise siparişler sayfasına yönlendir (UserMenu'de gösterilecek)
      if (notification.type === 'order') {
        console.log('🛒 Sipariş bildirimi tıklandı');
        // UserMenu'de siparişler sekmesini açmak için custom event gönder
        window.dispatchEvent(new CustomEvent('openOrdersMenu'));
        setIsOpen(false);
        return;
      }
      
      // İlan ile ilgili bildirimlerde (listing_reserved, listing_sold, vb.) ilan detayını aç
      if (notification.listingId && onOpenListingDetail && notification.type !== 'new_message') {
        console.log('📋 İlan bildirimi tıklandı, ilan detayı açılıyor:', notification.listingId);
        onOpenListingDetail(notification.listingId);
      }
    } catch (error) {
      console.error('Bildirim okundu işaretlenirken hata:', error);
    }
  }, [onOpenMessages]);

  const markAllAsRead = useCallback(async () => {
    try {
      const token = localStorage.getItem('userToken') || localStorage.getItem('token');
      await fetch(`${getApiUrl()}/notifications/mark-all-read`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
    } catch (error) {
      console.error('Tüm bildirimler okundu işaretlenirken hata:', error);
    }
  }, []);

  const formatTime = useCallback((date) => {
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Şimdi';
    if (minutes < 60) return `${minutes} dakika önce`;
    if (hours < 24) return `${hours} saat önce`;
    return `${days} gün önce`;
  }, []);

  return (
    <>
      <style>{`
        @keyframes bellRing {
          0%, 100% { transform: rotate(0deg); }
          10%, 30% { transform: rotate(-12deg); }
          20%, 40% { transform: rotate(12deg); }
          50% { transform: rotate(0deg); }
        }
        .bell-ring-animation {
          animation: bellRing 1.5s ease-in-out;
          animation-iteration-count: infinite;
          animation-delay: 10s;
        }
      `}</style>
      <div className="relative flex-shrink-0 z-[100]">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="relative flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full hover:bg-gray-300 transition-colors p-0 flex-shrink-0 z-[100]"
        >
          <Bell className="w-5 h-5 sm:w-6 sm:h-6 text-gray-700 bell-ring-animation" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center z-[101]">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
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
            className="fixed w-[calc(81vw-2rem)] sm:w-[259px] md:w-[292px] lg:w-[324px] bg-white rounded-lg shadow-xl border border-gray-200 z-[9999] h-[calc(81vh-4rem)] sm:h-[409px] md:h-[486px] flex flex-col m-4 sm:m-0"
            style={{
              right: position.x === 0 ? '16px' : `${window.innerWidth - position.x - 259}px`,
              top: position.y === 0 ? (window.innerWidth < 640 ? 'calc(100% - 409px - 80px)' : '80px') : `${position.y}px`
            }}
          >
          <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-800">{t('notifications', language)}</h3>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-xs text-blue-600 hover:text-blue-800"
              >
                {t('markAllAsRead', language)}
              </button>
            )}
          </div>

          <div className="overflow-y-auto flex-1">
            {loading ? (
              <div className="px-4 py-8 text-center text-sm text-gray-500">
                {t('loading', language)}
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-gray-500">
                {t('noNotifications', language)}
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {notifications.map((notification) => (
                  <NotificationItem
                    key={notification.id}
                    notification={notification}
                    onClick={handleNotificationClick}
                    formatTime={formatTime}
                  />
                ))}
              </div>
            )}
          </div>
          </div>
        </>,
        document.body
      ) : null}
      </div>
    </>
  );
};

// Notification item component - memoize edilmiş
const NotificationItem = React.memo(({ notification, onClick, formatTime }) => (
  <div
    onClick={() => onClick(notification)}
    className={`px-3 py-2 hover:bg-gray-50 cursor-pointer transition-colors ${
      !notification.read ? 'bg-blue-50' : ''
    }`}
  >
    <div className="flex items-start gap-3">
      <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
        !notification.read ? 'bg-blue-600' : 'bg-transparent'
      }`} />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-gray-900">{notification.title}</p>
        {notification.message && (
          <p className="text-[11px] text-gray-700 mt-0.5 line-clamp-2">{notification.message}</p>
        )}
        <p className="text-[10px] text-gray-500 mt-0.5">
          {formatTime(new Date(notification.createdAt))}
        </p>
      </div>
    </div>
  </div>
));

NotificationItem.displayName = 'NotificationItem';

export default React.memo(NotificationMenu);

