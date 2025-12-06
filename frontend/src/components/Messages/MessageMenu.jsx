import React, { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { MessageCircle, X, Send, Trash2, Languages } from 'lucide-react';
import { io } from 'socket.io-client';
import UserProfileCard from './UserProfileCard';
import Alert from '../Alert';
import ConfirmModal from '../ConfirmModal';
import { translateText } from '../../services/translateApi';
import { useLanguage } from '../../contexts/LanguageContext';
import { t } from '../../utils/translations';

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

const MessageMenu = ({ user, onOpen, onOpenChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [pendingConversationId, setPendingConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [loading, setLoading] = useState(false);
  const [listingOwnerId, setListingOwnerId] = useState(null);
  const [listingStatus, setListingStatus] = useState(null);
  const [isReserved, setIsReserved] = useState(false);
  const [showReserveModal, setShowReserveModal] = useState(false);
  const [reserveHours, setReserveHours] = useState(24);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [messageUsers, setMessageUsers] = useState({}); // Mesaj gönderen kullanıcı bilgileri
  const [alertMessage, setAlertMessage] = useState(null);
  const [alertType, setAlertType] = useState('error');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmModalConfig, setConfirmModalConfig] = useState(null);
  const [translatedMessages, setTranslatedMessages] = useState({}); // { messageId: translatedText }
  const [translating, setTranslating] = useState({}); // { messageId: true/false }
  const { language } = useLanguage();
  
  // Debug: Dil değişikliklerini logla
  useEffect(() => {
    console.log('🌐 MessageMenu - Kullanıcı dili:', language);
    console.log('🌐 MessageMenu - localStorage userLanguage:', localStorage.getItem('userLanguage'));
  }, [language]);
  
  const menuRef = useRef(null);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const scrollPositionRef = useRef({ top: 0, height: 0 });
  const shouldPreserveScrollRef = useRef(false);
  const socketRef = useRef(null);
  const openingConversationRef = useRef(false); // Conversation açılırken flag

  // Pozisyonu localStorage'dan yükle (bildirim menüsünün pozisyonunu kullan)
  useEffect(() => {
    const savedPosition = localStorage.getItem('notificationMenuPosition');
    if (savedPosition) {
      try {
        const pos = JSON.parse(savedPosition);
        setPosition(pos);
        // Mesaj menüsü pozisyonunu da kaydet
        localStorage.setItem('messageMenuPosition', savedPosition);
      } catch (e) {
        console.error('Error loading message menu position:', e);
      }
    }
  }, []);

  // onOpen prop'u ile isOpen state'ini senkronize et
  useEffect(() => {
    if (onOpen !== undefined) {
      setIsOpen(onOpen);
    }
  }, [onOpen]);

  // Internal state'i kullan (onOpen prop'u yoksa)
  const displayOpen = onOpen !== undefined ? onOpen : isOpen;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        if (onOpenChange) {
          onOpenChange(false);
        } else {
          setIsOpen(false);
        }
      }
    };

    if (displayOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [displayOpen, onOpenChange]);

  // API'den konuşmaları çek - useCallback ile optimize et
  const loadConversations = useCallback(async () => {
    if (!user) {
      console.log('loadConversations: Kullanıcı yok');
      return;
    }
    
    setLoading(true);
    try {
      const token = localStorage.getItem('userToken') || localStorage.getItem('token');
      if (!token) {
        console.error('Token bulunamadı');
        setLoading(false);
        return;
      }

      console.log('API URL:', `${getApiUrl()}/messages/conversations`);
      console.log('Token var:', !!token);

      const response = await fetch(`${getApiUrl()}/messages/conversations`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      console.log('Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        let error;
        try {
          error = JSON.parse(errorText);
        } catch {
          error = { error: errorText };
        }
        console.error('Konuşmalar yüklenirken hata:', response.status, error);
        setConversations([]);
        setUnreadCount(0);
        setLoading(false);
        return;
      }

      const data = await response.json();
      console.log('Konuşmalar yüklendi:', data);
      console.log('Konuşma sayısı:', data?.length || 0);
      if (data && data.length > 0) {
        console.log('İlk konuşma:', data[0]);
        console.log('İlk konuşma conversation_id:', data[0].conversation_id);
        console.log('İlk konuşma last_message:', data[0].last_message);
      }
      setConversations(data || []);
      const unread = (data || []).reduce((sum, c) => sum + (parseInt(c.unread_count) || 0), 0);
      setUnreadCount(unread);
      setLoading(false);
      
      // Render için debug
      if (data && data.length > 0) {
        console.log('Conversations state güncellendi, render edilecek:', data.length);
      }
    } catch (error) {
      console.error('Konuşmalar yüklenirken hata:', error);
      setLoading(false);
    }
  }, [user]);

  // Socket.io bağlantısı - optimize edilmiş, tek instance
  useEffect(() => {
    if (!user) return;
    
    // Mevcut socket varsa ve bağlıysa yeniden oluşturma
    if (socketRef.current?.connected) {
      return;
    }
    
    // Socket.io bağlantısını kur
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
      console.log('🔌 Socket.io bağlandı (messages)');
      // Kullanıcı ID'sini gönder
      socket.emit('user-connected', user.id);
    });
    
    socket.on('disconnect', () => {
      console.log('🔌 Socket.io bağlantısı kesildi');
    });
    
    // Yeni mesaj geldiğinde - debounce ile optimize et
    let conversationReloadTimeout;
    const handleNewMessage = (data) => {
      console.log('📨 Yeni mesaj geldi:', data);
      
      const newMessage = data.message;
      if (newMessage) {
        // deleted_by kontrolü - UUID karşılaştırması için string'e çevir
        const isDeleted = newMessage.deleted_by && (() => {
          const deletedBy = typeof newMessage.deleted_by === 'string' ? newMessage.deleted_by : String(newMessage.deleted_by);
          const userId = typeof user.id === 'string' ? user.id : String(user.id);
          return deletedBy === userId;
        })();
        
        if (isDeleted) {
          console.log('🚫 Silinen mesaj geldi (deleted_by ile işaretli), eklenmedi ve conversation listesi yenilenmeyecek:', newMessage.id, 'deleted_by:', newMessage.deleted_by);
          // Silinen mesaj geldiğinde conversation listesini yenileme (çünkü conversation zaten silinmiş)
          return;
        }
        
        // Sadece kullanıcının conversation'ına ait mesajlar için conversation listesini yenile
        // NOT: Başka kullanıcıların conversation'larına ait mesajlar için listeyi yenileme (çünkü bu conversation'lar zaten listede yok)
        const isUserConversation = (newMessage.sender_id === user.id || newMessage.receiver_id === user.id);
        if (isUserConversation) {
          // Conversation listesini yenile (debounce ile) - sadece kullanıcının conversation'ına ait silinmemiş mesajlar için
          clearTimeout(conversationReloadTimeout);
          conversationReloadTimeout = setTimeout(() => {
            console.log('🔄 Conversation listesi yenileniyor (kullanıcının conversation\'ına yeni mesaj geldi)');
            loadConversations();
          }, 300);
        } else {
          console.log('ℹ️ Başka kullanıcının conversation\'ına mesaj geldi, conversation listesi yenilenmeyecek');
        }
      }
      
      // Eğer açık conversation'a ait bir mesaj ise, mesajları yenile
      // NOT: Kullanıcı kendi gönderdiği mesajı görmeli, deleted_by kontrolü yapma
      const isSender = newMessage.sender_id === user.id;
      if (newMessage && (!isDeleted || isSender)) {
        setSelectedConversation(prev => {
          if (prev?.conversation_id === data.conversationId) {
            // Yeni mesajı direkt ekle, tüm mesajları yeniden yükleme
            setMessages(prevMessages => {
              // Eğer mesaj zaten varsa ekleme (duplicate kontrolü)
              const exists = prevMessages.some(m => m.id === newMessage.id);
              if (exists) {
                console.log('📨 Mesaj zaten var, eklenmedi:', newMessage.id);
                return prevMessages;
              }
              console.log('📨 Yeni mesaj eklendi:', newMessage.id, 'isSender:', isSender, 'isDeleted:', isDeleted);
              return [...prevMessages, newMessage];
            });
            
            // Scroll pozisyonunu koru (kullanıcı en alttaysa scroll yap)
            const container = messagesContainerRef.current;
            const wasAtBottom = container && (container.scrollHeight - container.scrollTop <= container.clientHeight + 50);
            if (wasAtBottom) {
              setTimeout(() => {
                if (messagesEndRef.current) {
                  messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
                }
              }, 100);
            }
          }
          return prev;
        });
      }
    };
    
    socket.on('new-message', handleNewMessage);
    
    // Listing güncellemesi geldiğinde
    const handleListingUpdated = (data) => {
      console.log('📋 Listing güncellendi:', data);
      // İlan durumunu güncelle
      setSelectedConversation(prev => {
        if (prev?.listing_id === data.listingId) {
          setListingStatus(data.status);
          setIsReserved(data.status === 'reserved');
        }
        return prev;
      });
    };
    
    socket.on('listing-updated', handleListingUpdated);
    
    // Mesajlar okundu olarak işaretlendiğinde conversation listesini güncelle (debounce ile)
    // NOT: Sadece kullanıcının kendi conversation'ı için güncelle, başka kullanıcıların conversation'ları için güncelleme
    let readReloadTimeout;
    socket.on('messages-read', (data) => {
      console.log('📬 Mesajlar okundu işaretlendi:', data);
      // Sadece açık conversation'a ait ise ve kullanıcının conversation'ı ise güncelle
      if (selectedConversation?.conversation_id === data.conversationId) {
        // Sadece unread count'u güncelle, conversation listesini yenileme
        // Çünkü başka kullanıcıların conversation'larını açması silinen conversation'ları geri getirebilir
        console.log('📬 Mesajlar okundu - sadece unread count güncellenecek, conversation listesi yenilenmeyecek');
        // Conversation listesini yenileme - bu, silinen conversation'ların geri gelmesine neden olabilir
      } else {
        console.log('📬 Mesajlar okundu - farklı conversation, işlem yapılmayacak');
      }
    });
    
    // Mesaj silindiğinde listeden kaldır
    let deleteReloadTimeout;
    socket.on('message-deleted', (data) => {
      console.log('🗑️ Mesaj silindi event geldi (Socket.io):', data);
      // Eğer açık conversation'daki bir mesaj silindiyse, listeden kaldır
      // NOT: setSelectedConversation içinde setMessages çağırmak yerine, doğrudan setMessages çağıralım
      if (selectedConversation?.conversation_id === data.conversationId) {
        // Mesajı state'den kaldır (hem permanent hem soft delete için) - HEMEN güncelle
        setMessages(prevMessages => {
          // UUID karşılaştırması için string'e çevir
          const messageIdStr = String(data.messageId).trim();
          // Eğer mesaj zaten yoksa, işlem yapma (duplicate kontrolü)
          const exists = prevMessages.some(m => String(m.id).trim() === messageIdStr);
          if (!exists) {
            console.log(`⚠️ Mesaj zaten state'de yok: ${data.messageId}`);
            return prevMessages;
          }
          const filtered = prevMessages.filter(m => String(m.id).trim() !== messageIdStr);
          console.log(`🗑️ Frontend: Mesaj state'den kaldırıldı (Socket.io event - HEMEN): ${data.messageId}, önceki: ${prevMessages.length}, sonra: ${filtered.length}, permanent: ${data.permanent}`);
          return filtered;
        });
      }
      // Conversation listesini yenileme - bu, silinen mesajların geri gelmesine neden olabilir
      // Eğer mesaj hard delete yapıldıysa (permanent: true), conversation listesi zaten güncellenmiş olmalı
      // Eğer mesaj soft delete yapıldıysa, conversation listesi güncellenmeyecek (çünkü mesaj hala var, sadece kullanıcının görünümünden kaldırıldı)
      if (data.permanent) {
        console.log('🔄 Hard delete yapıldı, conversation listesi yenilenmeyecek (mesaj tamamen silindi)');
      } else {
        console.log('🔄 Soft delete yapıldı, conversation listesi yenilenmeyecek (mesaj hala var, sadece görünümden kaldırıldı)');
      }
    });
    
    socketRef.current = socket;
    
    return () => {
      clearTimeout(conversationReloadTimeout);
      clearTimeout(readReloadTimeout);
      clearTimeout(deleteReloadTimeout);
      socket.off('new-message', handleNewMessage);
      socket.off('listing-updated', handleListingUpdated);
      socket.off('messages-read');
      socket.off('message-deleted');
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [user, loadConversations]);
  
  useEffect(() => {
    if (user && isOpen) {
      // Sadece menü açıldığında bir kez yükle, otomatik yenileme YOK
      loadConversations();
    }
  }, [user, isOpen]);


  // selectedConversation değiştiğinde listingOwnerId'yi güncelle
  useEffect(() => {
    if (selectedConversation?.listing_owner_id) {
      setListingOwnerId(selectedConversation.listing_owner_id);
    }
  }, [selectedConversation]);

  if (!user) {
    return null;
  }

  const handleConversationClick = async (conversation) => {
    // Eğer aynı conversation'a tıklanıyorsa, mesajları yeniden yükleme
    if (selectedConversation?.conversation_id === conversation.conversation_id) {
      return;
    }
    
    setSelectedConversation(conversation);
    setLoading(true);
    
    try {
      const token = localStorage.getItem('userToken') || localStorage.getItem('token');
      
      // İlan bilgilerini çek (owner kontrolü ve rezerve durumu için)
      const listingResponse = await fetch(`${getApiUrl()}/listings/${conversation.listing_id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (listingResponse.ok) {
        const listingData = await listingResponse.json();
        setListingOwnerId(listingData.user_id);
        setListingStatus(listingData.status);
        
        // Rezerve durumunu kontrol et
        const reserved = listingData.status === 'reserved' && listingData.reserved_until;
        if (reserved) {
          const reservedUntil = new Date(listingData.reserved_until);
          setIsReserved(reservedUntil > new Date());
        } else {
          setIsReserved(false);
        }
      } else {
        // Fallback: Conversation'dan listing owner bilgisini al
        if (conversation.listing_owner_id) {
          setListingOwnerId(conversation.listing_owner_id);
        }
        console.warn('İlan bilgileri alınamadı');
      }
      
      const response = await fetch(`${getApiUrl()}/messages/conversation/${conversation.conversation_id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        
        // Scroll pozisyonunu kaydet (eğer mesajlar zaten yüklüyse)
        const container = messagesContainerRef.current;
        const isFirstLoad = messages.length === 0;
        
        if (!isFirstLoad && container) {
          scrollPositionRef.current = {
            top: container.scrollTop,
            height: container.scrollHeight
          };
          shouldPreserveScrollRef.current = true;
        }
        
        // Scroll pozisyonunu kaydet (eğer mesajlar zaten yüklüyse)
        if (!isFirstLoad && container) {
          scrollPositionRef.current = {
            top: container.scrollTop,
            height: container.scrollHeight
          };
          shouldPreserveScrollRef.current = true;
        }
        
        // Silinen mesajları filtrele (güvenlik için frontend'de de kontrol)
        // deleted_by UUID olabilir, string karşılaştırması yap
        const filteredMessages = data.filter(msg => {
          if (!msg.deleted_by) return true; // Silinmemiş mesaj
          // UUID karşılaştırması için string'e çevir
          const deletedBy = String(msg.deleted_by).trim();
          const userId = String(user.id).trim();
          const isDeleted = deletedBy === userId;
          if (isDeleted) {
            console.log(`🚫 Frontend: Silinen mesaj filtrelendi: ${msg.id}, deleted_by: ${deletedBy}, userId: ${userId}`);
          }
          return !isDeleted;
        });
        console.log(`📨 Frontend: ${data.length} mesajdan ${filteredMessages.length} mesaj gösteriliyor (${data.length - filteredMessages.length} silinen mesaj filtrelendi)`);
        setMessages(filteredMessages);
        
        // Okundu olarak işaretle (async, scroll'u etkilemesin)
        fetch(`${getApiUrl()}/messages/read/${conversation.conversation_id}`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })
        .then(() => {
          // Conversation listesini yenile (okunmamış sayısını güncellemek için)
          loadConversations();
        })
        .catch(err => console.error('Okundu işaretleme hatası:', err));
        
        // İlk yüklemede en alta scroll yap (useLayoutEffect scroll pozisyonunu koruyacak)
        if (isFirstLoad) {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              if (messagesEndRef.current) {
                messagesEndRef.current.scrollIntoView({ behavior: 'auto' });
              }
            });
          });
        }
      }
    } catch (error) {
      console.error('Mesajlar yüklenirken hata:', error);
    } finally {
      setLoading(false);
    }
  };

  // Mesajları yükle (SADECE kullanıcı aksiyonu sonrası - mesaj gönderme, rezerve, satış)
  // NOT: Bu fonksiyon artık kullanılmıyor, handleConversationClick içindeki kod kullanılıyor
  // Ama bazı yerlerde hala çağrılıyor olabilir, bu yüzden koruyoruz
  const loadMessages = async (scrollToBottom = true, skipIfLoaded = false) => {
    if (!selectedConversation || !user) return;
    
    // Eğer skipIfLoaded true ise ve mesajlar zaten yüklüyse, atla
    // (Bu, mesaj silme sonrası gereksiz yeniden yüklemeyi önler)
    if (skipIfLoaded && messages.length > 0) {
      console.log('⚠️ loadMessages atlandı (skipIfLoaded=true, mesajlar zaten yüklü)');
      return;
    }
    
    try {
      const token = localStorage.getItem('userToken') || localStorage.getItem('token');
      
      // Scroll pozisyonunu kaydet
      const container = messagesContainerRef.current;
      const wasAtBottom = container && (container.scrollHeight - container.scrollTop <= container.clientHeight + 50);
      
      if (container && !scrollToBottom && !wasAtBottom) {
        scrollPositionRef.current = {
          top: container.scrollTop,
          height: container.scrollHeight
        };
        shouldPreserveScrollRef.current = true;
      }
      
      console.log('📥 loadMessages çağrıldı:', selectedConversation.conversation_id);
      
      const response = await fetch(`${getApiUrl()}/messages/conversation/${selectedConversation.conversation_id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        // Silinen mesajları filtrele (güvenlik için frontend'de de kontrol)
        // NOT: Kullanıcı kendi gönderdiği mesajları görmeli, deleted_by kontrolü yapma
        // deleted_by UUID olabilir, string karşılaştırması yap
        const filteredMessages = data.filter(msg => {
          // Kullanıcı kendi gönderdiği mesajları her zaman göster
          const isSender = msg.sender_id === user.id;
          if (isSender) {
            return true; // Gönderen kullanıcı kendi mesajını görmeli
          }
          
          if (!msg.deleted_by) return true; // Silinmemiş mesaj
          // UUID karşılaştırması için string'e çevir
          const deletedBy = String(msg.deleted_by).trim();
          const userId = String(user.id).trim();
          const isDeleted = deletedBy === userId;
          if (isDeleted) {
            console.log(`🚫 Frontend: Silinen mesaj filtrelendi (loadMessages): ${msg.id}, deleted_by: ${deletedBy}, userId: ${userId}`);
          }
          return !isDeleted;
        });
        console.log(`📨 Frontend: ${data.length} mesajdan ${filteredMessages.length} mesaj gösteriliyor (${data.length - filteredMessages.length} silinen mesaj filtrelendi)`);
        setMessages(filteredMessages);
        
        // Scroll pozisyonunu ayarla (useLayoutEffect scroll pozisyonunu koruyacak veya en alta gidecek)
        if (scrollToBottom || wasAtBottom) {
          shouldPreserveScrollRef.current = false;
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              if (messagesEndRef.current) {
                messagesEndRef.current.scrollIntoView({ behavior: 'auto' });
              }
            });
          });
        }
      }
    } catch (error) {
      console.error('Mesajlar yüklenirken hata:', error);
    }
  };

  // Conversation değiştiğinde mesajları YÜKLEME (handleConversationClick zaten yüklüyor)

  // onOpen prop'u değiştiğinde (menü açıldığında) pending conversation'ı aç
  useEffect(() => {
    if (onOpen && pendingConversationId && conversations.length > 0 && !openingConversationRef.current) {
      // Eğer zaten bu conversation açıksa, tekrar açma
      if (selectedConversation?.conversation_id === pendingConversationId) {
        console.log('📬 Conversation zaten açık, tekrar açılmayacak:', pendingConversationId);
        setPendingConversationId(null);
        return;
      }

      const conversation = conversations.find(c => c.conversation_id === pendingConversationId);
      if (conversation) {
        console.log('📬 Pending conversation açılıyor:', pendingConversationId);
        openingConversationRef.current = true;
        setPendingConversationId(null);
        // setTimeout ile bir sonraki render'da aç
        setTimeout(() => {
          handleConversationClick(conversation);
          // Conversation açıldıktan sonra flag'i sıfırla
          setTimeout(() => {
            openingConversationRef.current = false;
          }, 500);
        }, 100);
      } else {
        // Conversation henüz yüklenmemiş, biraz bekle ve tekrar dene
        let checkCount = 0;
        const checkInterval = setInterval(() => {
          checkCount++;
          const conversation = conversations.find(c => c.conversation_id === pendingConversationId);
          if (conversation && !openingConversationRef.current) {
            console.log('📬 Pending conversation açılıyor (gecikmeli):', pendingConversationId);
            clearInterval(checkInterval);
            openingConversationRef.current = true;
            setPendingConversationId(null);
            setTimeout(() => {
              handleConversationClick(conversation);
              setTimeout(() => {
                openingConversationRef.current = false;
              }, 500);
            }, 100);
          } else if (checkCount >= 10) {
            // 5 saniye sonra timeout (10 * 500ms)
            clearInterval(checkInterval);
            if (pendingConversationId) {
              console.log('⚠️ Pending conversation bulunamadı (timeout):', pendingConversationId);
              setPendingConversationId(null);
            }
            openingConversationRef.current = false;
          }
        }, 500);
      }
    }
  }, [onOpen, pendingConversationId, conversations, selectedConversation]);

  // openConversation event'ini dinle
  useEffect(() => {
    const handleOpenConversation = (event) => {
      const { conversationId } = event.detail;
      console.log('📬 openConversation event alındı:', conversationId);
      if (conversationId) {
        setPendingConversationId(conversationId);
        // Menü açık değilse aç
        if (!onOpen) {
          setIsOpen(true);
          if (onOpenChange) {
            onOpenChange(true);
          }
        }
      }
    };

    const handleOpenConversationByListing = (event) => {
      const { listingId } = event.detail;
      console.log('📬 openConversationByListing event alındı:', listingId);
      if (listingId && conversations.length > 0) {
        // ListingId'ye göre conversation'ı bul
        const conversation = conversations.find(c => c.listing_id === listingId);
        if (conversation) {
          console.log('📬 Conversation bulundu (listingId ile):', conversation.conversation_id);
          setPendingConversationId(conversation.conversation_id);
          // Menü açık değilse aç
          if (!onOpen) {
            setIsOpen(true);
            if (onOpenChange) {
              onOpenChange(true);
            }
          }
        } else {
          console.log('⚠️ Conversation bulunamadı (listingId ile):', listingId);
          // Conversation henüz yüklenmemiş olabilir, biraz bekle
          setTimeout(() => {
            const conversation = conversations.find(c => c.listing_id === listingId);
            if (conversation) {
              console.log('📬 Conversation bulundu (listingId ile - gecikmeli):', conversation.conversation_id);
              setPendingConversationId(conversation.conversation_id);
              if (!onOpen) {
                setIsOpen(true);
                if (onOpenChange) {
                  onOpenChange(true);
                }
              }
            }
          }, 1000);
        }
      }
    };

    window.addEventListener('openConversation', handleOpenConversation);
    window.addEventListener('openConversationByListing', handleOpenConversationByListing);
    return () => {
      window.removeEventListener('openConversation', handleOpenConversation);
      window.removeEventListener('openConversationByListing', handleOpenConversationByListing);
    };
  }, [onOpen, onOpenChange, conversations]);

  // Mesajlar güncellendiğinde scroll pozisyonunu koru
  useLayoutEffect(() => {
    if (shouldPreserveScrollRef.current && messagesContainerRef.current) {
      const container = messagesContainerRef.current;
      const { top, height } = scrollPositionRef.current;
      
      // DOM'un güncellenmesini bekle
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (container) {
            const newHeight = container.scrollHeight;
            const heightDiff = newHeight - height;
            
            // Scroll pozisyonunu geri yükle
            container.scrollTop = top + heightDiff;
            shouldPreserveScrollRef.current = false;
          }
        });
      });
    }
  }, [messages]);

  const handleReserve = async () => {
    if (!selectedConversation || !reserveHours) return;
    
    try {
      const token = localStorage.getItem('userToken') || localStorage.getItem('token');
      const response = await fetch(`${getApiUrl()}/messages/reserve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          listingId: selectedConversation.listing_id,
          reservedUserId: selectedConversation.other_user_id,
          hours: reserveHours
        })
      });

      if (response.ok) {
        setShowReserveModal(false);
        setReserveHours(24);
        setIsReserved(true);
        setListingStatus('reserved');
        // Mesajları yeniden yükle (tetiklemeli)
        await loadMessages(true);
      } else {
        const error = await response.json();
        setAlertMessage(error.error || 'Rezerve edilirken hata oluştu');
        setAlertType('error');
      }
    } catch (error) {
      console.error('Rezerve etme hatası:', error);
      setAlertMessage('Rezerve edilirken hata oluştu');
      setAlertType('error');
    }
  };

  const handleCancelReserve = async () => {
    if (!selectedConversation) return;
    
    setConfirmModalConfig({
      title: t('reserveCancel', language),
      message: t('reserveCancelConfirm', language),
      confirmText: t('yesCancel', language),
      cancelText: t('no', language),
      type: 'confirm',
      onConfirm: async () => {
        setShowConfirmModal(false);
        try {
          const token = localStorage.getItem('userToken') || localStorage.getItem('token');
          const response = await fetch(`${getApiUrl()}/messages/cancel-reserve`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              listingId: selectedConversation.listing_id
            })
          });

          if (response.ok) {
            setIsReserved(false);
            setListingStatus('active');
            // Mesajları yeniden yükle (tetiklemeli)
            await loadMessages(true);
            setAlertMessage('Rezervasyon başarıyla iptal edildi');
            setAlertType('success');
          } else {
            const error = await response.json();
            setAlertMessage(error.error || 'Rezerve iptal edilirken hata oluştu');
            setAlertType('error');
          }
        } catch (error) {
          console.error('Rezerve iptal hatası:', error);
            setAlertMessage(t('errorCancelingReserve', language));
          setAlertType('error');
        }
      }
    });
    setShowConfirmModal(true);
  };

  const handleMarkSold = async () => {
    if (!selectedConversation) return;
    
    setConfirmModalConfig({
      title: t('markAsSold', language),
      message: t('markAsSoldConfirm', language),
      confirmText: t('yesMarkSold', language),
      cancelText: t('no', language),
      type: 'warning',
      onConfirm: async () => {
        setShowConfirmModal(false);
        try {
          const token = localStorage.getItem('userToken') || localStorage.getItem('token');
          const response = await fetch(`${getApiUrl()}/messages/mark-sold`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              listingId: selectedConversation.listing_id
            })
          });

          if (response.ok) {
            setListingStatus('sold');
            // Mesajları yeniden yükle (tetiklemeli)
            await loadMessages(true);
            setAlertMessage(t('listingMarkedSold', language));
            setAlertType('success');
          } else {
            const error = await response.json();
            setAlertMessage(error.error || t('errorMarkingSold', language));
            setAlertType('error');
          }
        } catch (error) {
          console.error('İlan satıldı işaretleme hatası:', error);
          setAlertMessage(t('errorMarkingSold', language));
          setAlertType('error');
        }
      }
    });
    setShowConfirmModal(true);
  };

  const handleSendMessage = async () => {
    if (!messageText.trim() || !selectedConversation) return;
    
    try {
      const token = localStorage.getItem('userToken') || localStorage.getItem('token');
      const response = await fetch(`${getApiUrl()}/messages/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          listingId: selectedConversation.listing_id,
          receiverId: selectedConversation.other_user_id,
          message: messageText.trim()
        })
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Mesaj gönderildi:', data);
        
        // Mesajı direkt state'e ekle (Socket.io event'i gelene kadar görünsün)
        // NOT: Kullanıcı kendi gönderdiği mesajı görmeli, deleted_by kontrolü yapma
        if (data.message) {
          setMessages(prevMessages => {
            // Eğer mesaj zaten varsa ekleme (duplicate kontrolü)
            const exists = prevMessages.some(m => m.id === data.message.id);
            if (exists) {
              console.log('📨 Mesaj zaten var, eklenmedi:', data.message.id);
              return prevMessages;
            }
            console.log('📨 Mesaj direkt state\'e eklendi (gönderen kullanıcı):', data.message.id, 'deleted_by:', data.message.deleted_by);
            // Mesajı ekle, deleted_by kontrolü yapma (kullanıcı kendi mesajını görmeli)
            return [...prevMessages, data.message];
          });
        }
        
        setMessageText('');
        
        // Scroll pozisyonunu en alta al
        setTimeout(() => {
          if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
          }
        }, 100);
      } else {
        const error = await response.json();
        console.error('Mesaj gönderme hatası:', error);
        setAlertMessage(error.error || t('errorSendingMessage', language));
        setAlertType('error');
      }
    } catch (error) {
      console.error('Mesaj gönderme hatası:', error);
      setAlertMessage(t('errorSendingMessage', language));
      setAlertType('error');
    }
  };

  const formatTime = (date) => {
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Şimdi';
    if (minutes < 60) return `${minutes} dk`;
    if (hours < 24) return `${hours} sa`;
    return `${days} gün`;
  };

  return (
    <div className="relative flex-shrink-0 z-[100]">
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          const newOpenState = !displayOpen;
          console.log('📬 Mesaj butonu tıklandı:', { currentOpen: displayOpen, newOpenState, hasOnOpenChange: !!onOpenChange });
          // onOpenChange callback'ini direkt çağır, state'i parent'tan yönet
          if (onOpenChange) {
            onOpenChange(newOpenState);
          } else {
            // onOpenChange yoksa local state kullan
            setIsOpen(newOpenState);
          }
        }}
        className="relative flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full hover:bg-gray-300 transition-colors p-0 flex-shrink-0 z-[100]"
      >
        <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6 text-gray-700" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center z-[101]">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {displayOpen && typeof document !== 'undefined' ? createPortal(
        <>
          {/* Backdrop - sadece mobilde göster */}
          <div 
            className="md:hidden fixed inset-0 bg-black bg-opacity-20 z-[9998]"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('📬 Backdrop tıklandı, menü kapatılıyor');
              if (onOpenChange) {
                onOpenChange(false);
              } else {
                setIsOpen(false);
              }
            }}
          />
          <div 
            ref={menuRef}
            className="fixed w-[calc(81vw-2rem)] sm:w-[259px] md:w-[292px] lg:w-[324px] bg-white rounded-lg shadow-xl border border-gray-200 z-[9999] h-[calc(81vh-4rem)] sm:h-[409px] md:h-[486px] flex flex-col m-4 sm:m-0"
            style={{
              right: position.x === 0 ? '16px' : `${window.innerWidth - position.x - 259}px`,
              top: position.y === 0 ? (window.innerWidth < 640 ? 'calc(100% - 409px - 80px)' : '80px') : `${position.y}px`
            }}
          >
          {!selectedConversation ? (
            <>
              <div className="px-4 py-3 border-b border-gray-200">
                <h3 className="text-sm font-semibold text-gray-800">{t('messages', language)}</h3>
              </div>

              <div className="overflow-y-auto flex-1">
                {loading && conversations.length === 0 ? (
                  <div className="px-4 py-8 text-center text-sm text-gray-500">
                    {t('loading', language)}
                  </div>
                ) : conversations.length === 0 ? (
                  <div className="px-4 py-8 text-center text-sm text-gray-500">
                    {t('noMessages', language)}
                    <div className="mt-2 text-xs text-gray-400">
                      İlan detayından mesaj gönderebilirsiniz
                    </div>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {conversations.map((conversation, index) => (
                      <div
                        key={conversation.conversation_id || conversation.id || index}
                        className={`px-3 py-2 hover:bg-gray-50 transition-colors relative group ${
                          (parseInt(conversation.unread_count) || 0) > 0 ? 'bg-blue-50' : ''
                        }`}
                      >
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmModalConfig({
                              title: t('deleteConversation', language),
                              message: t('deleteConversationConfirm', language),
                              confirmText: t('yesDelete', language),
                              cancelText: t('cancel', language),
                              type: 'danger',
                              onConfirm: async () => {
                                setShowConfirmModal(false);
                                try {
                                  const token = localStorage.getItem('userToken') || localStorage.getItem('token');
                                  const response = await fetch(`${getApiUrl()}/messages/conversation/${conversation.conversation_id}`, {
                                    method: 'DELETE',
                                    headers: {
                                      'Authorization': `Bearer ${token}`
                                    }
                                  });
                                  
                                  if (response.ok) {
                                    // Konuşmayı listeden kaldır
                                    setConversations(prev => prev.filter(c => c.conversation_id !== conversation.conversation_id));
                                    // Eğer açık konuşma silindiyse, konuşmayı kapat
                                    if (selectedConversation?.conversation_id === conversation.conversation_id) {
                                      setSelectedConversation(null);
                                      setMessages([]);
                                    }
                                  } else {
                                    const error = await response.json();
                                    setAlertMessage(error.error || t('errorDeletingConversation', language));
                                    setAlertType('error');
                                  }
                                } catch (error) {
                                  console.error('Konuşma silme hatası:', error);
                                  setAlertMessage(t('errorDeletingConversation', language));
                                  setAlertType('error');
                                }
                              }
                            });
                            setShowConfirmModal(true);
                          }}
                          className="absolute top-2 right-2 w-6 h-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg z-10"
                          title={t('deleteConversation', language)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <div
                          onClick={() => handleConversationClick(conversation)}
                          className="flex items-start gap-3 cursor-pointer"
                        >
                          {(() => {
                            // Ürün resmini al
                            const getListingImageUrl = () => {
                              const baseUrl = window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' 
                                ? window.location.origin 
                                : 'http://localhost:3000';
                              
                              // Önce images array'ini kontrol et
                              if (conversation.listing_images && Array.isArray(conversation.listing_images) && conversation.listing_images.length > 0) {
                                const firstImage = conversation.listing_images[0];
                                if (firstImage && (firstImage.startsWith('http://') || firstImage.startsWith('https://'))) {
                                  return firstImage;
                                }
                                if (firstImage) {
                                  return `${baseUrl}${firstImage}`;
                                }
                              }
                              
                              // images yoksa image field'ını kontrol et
                              if (conversation.listing_image) {
                                if (conversation.listing_image.startsWith('http://') || conversation.listing_image.startsWith('https://')) {
                                  return conversation.listing_image;
                                }
                                return `${baseUrl}${conversation.listing_image}`;
                              }
                              
                              return null;
                            };
                            
                            const listingImageUrl = getListingImageUrl();
                            
                            return listingImageUrl ? (
                              <img
                                src={listingImageUrl}
                                alt={conversation.listing_title || 'Ürün'}
                                className="w-8 h-8 rounded-lg object-cover flex-shrink-0"
                                onError={(e) => {
                                  e.target.src = `https://placehold.co/32x32/3B82F6/white?text=📦`;
                                }}
                            />
                          ) : (
                              <div className="w-8 h-8 bg-gray-200 rounded-lg flex items-center justify-center text-gray-500 text-sm flex-shrink-0">
                                📦
                            </div>
                            );
                          })()}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-0.5">
                              <p className="text-xs font-semibold text-gray-900 truncate">
                                {conversation.listing_title || 'İlan'}
                              </p>
                              {parseInt(conversation.unread_count || 0) > 0 && (
                                <span className="w-4 h-4 bg-blue-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center flex-shrink-0">
                                  {conversation.unread_count}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-gray-500 truncate mb-0.5">
                              {conversation.other_user_name ? conversation.other_user_name.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ') : 'Kullanıcı'}
                            </p>
                            <p className="text-[11px] text-gray-600 truncate line-clamp-1">
                              {conversation.last_message || t('noMessages', language)}
                            </p>
                            <p className="text-[10px] text-gray-500 mt-0.5">
                              {conversation.last_message_time ? formatTime(new Date(conversation.last_message_time)) : ''}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedConversation(null)}
                    className="text-gray-600 hover:text-gray-800"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <h3 className="text-sm font-semibold text-gray-800">
                    {selectedConversation.other_user_name || 'Kullanıcı'}
                  </h3>
                </div>
              </div>

              <div 
                ref={messagesContainerRef}
                className="flex-1 overflow-y-auto px-4 py-3 space-y-3"
              >
                {loading ? (
                  <div className="text-center text-sm text-gray-500 py-4">
                    Mesaj geçmişi yükleniyor...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center text-sm text-gray-500 py-4">
                    Henüz mesaj yok
                  </div>
                ) : (
                  messages.map((msg, index) => {
                    const isSender = String(msg.sender_id).trim() === String(user.id).trim();
                    const prevMsg = index > 0 ? messages[index - 1] : null;
                    const showUserInfo = !prevMsg || prevMsg.sender_id !== msg.sender_id;
                    
                    // Debug: isSender kontrolü - HER MESAJ İÇİN
                    console.log(`🔍 Mesaj ${index} kontrolü:`, { 
                      msgSenderId: msg.sender_id, 
                      msgSenderIdStr: String(msg.sender_id).trim(),
                      userId: user.id,
                      userIdStr: String(user.id).trim(),
                      isSender,
                      msgId: msg.id,
                      isEqual: String(msg.sender_id).trim() === String(user.id).trim()
                    });
                    
                    const getImageUrl = (photoUrl) => {
                      if (!photoUrl) return null;
                      if (photoUrl.startsWith('http://') || photoUrl.startsWith('https://')) {
                        return photoUrl;
                      }
                      const baseUrl = window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' 
                        ? window.location.origin 
                        : 'http://localhost:3000';
                      return `${baseUrl}${photoUrl}`;
                    };

                    const senderName = msg.sender_name || 'Kullanıcı';
                    const senderPhoto = getImageUrl(msg.sender_photo);
                    const formattedName = senderName.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ');

                    return (
                      <div key={msg.id}>
                        {showUserInfo && !isSender && (
                          <div 
                            className="flex items-center gap-2 mb-1 cursor-pointer hover:opacity-80 transition-opacity"
                            onClick={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              console.log('Kullanıcı tıklandı:', msg.sender_id);
                              // Aynı kullanıcıya tekrar tıklandığında önce null yap, sonra set et
                              if (selectedUserId === msg.sender_id) {
                                setSelectedUserId(null);
                                setTimeout(() => setSelectedUserId(msg.sender_id), 10);
                              } else {
                                setSelectedUserId(msg.sender_id);
                              }
                            }}
                          >
                            {senderPhoto ? (
                              <img
                                src={senderPhoto}
                                alt={formattedName}
                                className="w-6 h-6 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-semibold">
                                {formattedName[0].toUpperCase()}
                              </div>
                            )}
                            <span className="text-xs font-semibold text-gray-700">
                              {formattedName}
                            </span>
                          </div>
                        )}
                        <div
                        className={`flex ${isSender ? 'justify-end' : 'justify-start'} items-start gap-2`}
                      >
                        <div
                          className={`max-w-[80%] rounded-lg px-3 py-2 relative ${
                            isSender
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                          style={{ overflow: 'visible' }}
                          onMouseEnter={() => {
                            if (isSender) {
                              console.log('🖱️ Mesaj kutusu üzerine gelindi (isSender=true):', msg.id);
                            }
                          }}
                        >
                          <p className="text-sm">{translatedMessages[msg.id] || msg.message}</p>
                          {!isSender && msg.message && (
                            <button
                              onClick={async (e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                
                                if (translating[msg.id]) return;
                                
                                if (translatedMessages[msg.id]) {
                                  // Zaten çevrilmişse, orijinal metne dön
                                  setTranslatedMessages(prev => {
                                    const newState = { ...prev };
                                    delete newState[msg.id];
                                    return newState;
                                  });
                                  return;
                                }
                                
                                setTranslating(prev => ({ ...prev, [msg.id]: true }));
                                try {
                                  const currentLang = language || localStorage.getItem('userLanguage') || 'en';
                                  console.log('🔄 Mesaj çevriliyor:', { 
                                    messageId: msg.id, 
                                    message: msg.message, 
                                    targetLang: currentLang,
                                    messageLength: msg.message?.length,
                                    languageFromContext: language,
                                    languageFromStorage: localStorage.getItem('userLanguage')
                                  });
                                  
                                  if (!msg.message || !msg.message.trim()) {
                                    console.warn('⚠️ Boş mesaj, çeviri yapılmıyor');
                                    return;
                                  }
                                  
                                  const translated = await translateText(msg.message, currentLang);
                                  console.log('✅ Çeviri tamamlandı:', { original: msg.message, translated });
                                  
                                  if (translated && translated !== msg.message && translated.trim() !== msg.message.trim()) {
                                    setTranslatedMessages(prev => ({ ...prev, [msg.id]: translated }));
                                  } else {
                                    console.warn('⚠️ Çeviri sonucu aynı veya boş, orijinal metin kullanılıyor');
                                    alert('Çeviri yapılamadı. Metin zaten bu dilde olabilir veya çeviri servisi geçici olarak kullanılamıyor.');
                                  }
                                } catch (error) {
                                  console.error('❌ Translation error:', error);
                                  alert('Çeviri yapılırken hata oluştu: ' + (error.message || 'Bilinmeyen hata'));
                                } finally {
                                  setTranslating(prev => ({ ...prev, [msg.id]: false }));
                                }
                              }}
                              disabled={translating[msg.id]}
                              className="mt-1 text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                              title={translatedMessages[msg.id] ? t('original', language) : t('translate', language)}
                            >
                              <Languages className="w-3 h-3" />
                              {translating[msg.id] ? t('translating', language) : (translatedMessages[msg.id] ? t('original', language) : t('translate', language))}
                            </button>
                          )}
                          <p className={`text-xs mt-1 ${
                            isSender ? 'text-blue-100' : 'text-gray-500'
                          }`}>
                            {formatTime(new Date(msg.created_at))}
                          </p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* İlan sahibi ise rezerve ve sattım butonları */}
              {(() => {
                const isOwner = selectedConversation && (
                  (listingOwnerId && String(listingOwnerId) === String(user.id)) || 
                  (selectedConversation.listing_owner_id && String(selectedConversation.listing_owner_id) === String(user.id))
                );
                return isOwner;
              })() && (
                <div className="px-4 py-2 border-t border-gray-200 flex gap-2">
                  {isReserved ? (
                    <button
                      onClick={handleCancelReserve}
                      className="flex-1 px-3 py-2 text-xs font-medium bg-orange-300 text-white rounded-lg hover:bg-orange-400 transition-colors"
                    >
                      {t('reserveCancel', language)}
                    </button>
                  ) : (
                    <button
                      onClick={() => setShowReserveModal(true)}
                      className="flex-1 px-3 py-2 text-xs font-medium bg-orange-300 text-white rounded-lg hover:bg-orange-400 transition-colors"
                    >
                      {t('reserve', language)}
                    </button>
                  )}
                  <button
                    onClick={handleMarkSold}
                    className="flex-1 px-3 py-2 text-xs font-medium bg-green-300 text-white rounded-lg hover:bg-green-400 transition-colors"
                  >
                    Sattım
                  </button>
                </div>
              )}

              <div className="px-4 py-3 border-t border-gray-200">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        handleSendMessage();
                      }
                    }}
                    placeholder={t('typeYourMessage', language)}
                    className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={!messageText.trim()}
                    className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          )}
          </div>
        </>,
        document.body
      ) : null}

      {/* User Profile Card */}
      {selectedUserId && (
        <UserProfileCard
          userId={selectedUserId}
          currentUserId={user.id}
          onClose={() => setSelectedUserId(null)}
        />
      )}

      {/* Rezerve Modal */}
      {showReserveModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-[10000] flex items-center justify-center">
          <div className="bg-white rounded-lg p-6 w-[90%] max-w-md">
            <h3 className="text-lg font-semibold mb-4">{t('reserveListing', language)}</h3>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('reserveHours', language)}
              </label>
              <input
                type="number"
                min="1"
                max="72"
                value={reserveHours}
                onChange={(e) => setReserveHours(Math.min(72, Math.max(1, parseInt(e.target.value) || 1)))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">{t('minMaxHours', language)}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowReserveModal(false);
                  setReserveHours(24);
                }}
                className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
              >
                {t('cancel', language)}
              </button>
              <button
                onClick={handleReserve}
                className="flex-1 px-4 py-2 text-sm font-medium text-white bg-yellow-500 rounded-lg hover:bg-yellow-600 transition-colors"
              >
                {t('reserve', language)}
              </button>
            </div>
          </div>
        </div>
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
    </div>
  );
};

export default MessageMenu;

