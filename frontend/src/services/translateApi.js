import api from './api.js';

// Cache key prefix
const CACHE_PREFIX = 'translation_cache_';
const QUOTA_EXCEEDED_KEY = 'translation_quota_exceeded';
const RATE_LIMIT_KEY = 'translation_rate_limit';

// Cache expiration time (24 hours)
const CACHE_EXPIRATION = 24 * 60 * 60 * 1000;

// Rate limiting: max requests per minute
const MAX_REQUESTS_PER_MINUTE = 10;
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute

// Cache helper functions
const getCacheKey = (text, sourceLang, targetLang) => {
  return `${CACHE_PREFIX}${sourceLang}_${targetLang}_${text}`;
};

const getCachedTranslation = (text, sourceLang, targetLang) => {
  try {
    const cacheKey = getCacheKey(text, sourceLang, targetLang);
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const { translation, timestamp } = JSON.parse(cached);
      // Check if cache is still valid
      if (Date.now() - timestamp < CACHE_EXPIRATION) {
        return translation;
      }
      // Remove expired cache
      localStorage.removeItem(cacheKey);
    }
  } catch (error) {
    console.warn('Cache read error:', error);
  }
  return null;
};

const setCachedTranslation = (text, sourceLang, targetLang, translation) => {
  try {
    const cacheKey = getCacheKey(text, sourceLang, targetLang);
    const cacheData = {
      translation,
      timestamp: Date.now()
    };
    localStorage.setItem(cacheKey, JSON.stringify(cacheData));
  } catch (error) {
    console.warn('Cache write error:', error);
    // If storage is full, try to clear old cache entries
    try {
      clearOldCacheEntries();
    } catch (e) {
      console.warn('Failed to clear old cache:', e);
    }
  }
};

const clearOldCacheEntries = () => {
  try {
    const keys = Object.keys(localStorage);
    const now = Date.now();
    let cleared = 0;
    keys.forEach(key => {
      if (key.startsWith(CACHE_PREFIX)) {
        try {
          const cached = localStorage.getItem(key);
          if (cached) {
            const { timestamp } = JSON.parse(cached);
            if (now - timestamp >= CACHE_EXPIRATION) {
              localStorage.removeItem(key);
              cleared++;
            }
          }
        } catch (e) {
          // Remove invalid cache entries
          localStorage.removeItem(key);
          cleared++;
        }
      }
    });
    if (cleared > 0) {
      console.log(`Cleared ${cleared} old cache entries`);
    }
  } catch (error) {
    console.warn('Error clearing old cache:', error);
  }
};

// Check if quota is exceeded
const isQuotaExceeded = () => {
  try {
    const quotaData = localStorage.getItem(QUOTA_EXCEEDED_KEY);
    if (quotaData) {
      const { until } = JSON.parse(quotaData);
      if (Date.now() < until) {
        return true;
      } else {
        // Quota reset, clear the flag
        localStorage.removeItem(QUOTA_EXCEEDED_KEY);
      }
    }
  } catch (error) {
    console.warn('Error checking quota:', error);
  }
  return false;
};

// Set quota exceeded flag
const setQuotaExceeded = (resetTime) => {
  try {
    const quotaData = {
      until: resetTime || (Date.now() + 24 * 60 * 60 * 1000) // Default: 24 hours
    };
    localStorage.setItem(QUOTA_EXCEEDED_KEY, JSON.stringify(quotaData));
  } catch (error) {
    console.warn('Error setting quota flag:', error);
  }
};

// Rate limiting check
const checkRateLimit = () => {
  try {
    const rateLimitData = localStorage.getItem(RATE_LIMIT_KEY);
    const now = Date.now();
    
    if (rateLimitData) {
      const { requests, windowStart } = JSON.parse(rateLimitData);
      
      // Reset window if it's been more than 1 minute
      if (now - windowStart >= RATE_LIMIT_WINDOW) {
        const newData = { requests: [now], windowStart: now };
        localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(newData));
        return true;
      }
      
      // Filter out requests outside the current window
      const validRequests = requests.filter(timestamp => now - timestamp < RATE_LIMIT_WINDOW);
      
      if (validRequests.length >= MAX_REQUESTS_PER_MINUTE) {
        return false; // Rate limit exceeded
      }
      
      // Add current request
      validRequests.push(now);
      const newData = { requests: validRequests, windowStart: windowStart };
      localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(newData));
      return true;
    } else {
      // First request
      const newData = { requests: [now], windowStart: now };
      localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(newData));
      return true;
    }
  } catch (error) {
    console.warn('Rate limit check error:', error);
    return true; // Allow request on error
  }
};

// Extract reset time from MyMemory error message
const extractResetTime = (errorMessage) => {
  try {
    // Parse "NEXT AVAILABLE IN 06 HOURS 14 MINUTES 11 SECONDS"
    const match = errorMessage.match(/NEXT AVAILABLE IN\s+(\d+)\s+HOURS\s+(\d+)\s+MINUTES\s+(\d+)\s+SECONDS/i);
    if (match) {
      const hours = parseInt(match[1], 10);
      const minutes = parseInt(match[2], 10);
      const seconds = parseInt(match[3], 10);
      const totalMs = (hours * 3600 + minutes * 60 + seconds) * 1000;
      return Date.now() + totalMs;
    }
  } catch (error) {
    console.warn('Error parsing reset time:', error);
  }
  return null;
};

// Metnin dilini tahmin et (basit kontrol)
const detectLanguage = (text) => {
  // Türkçe karakterler varsa Türkçe
  if (/[çğıöşüÇĞIİÖŞÜ]/.test(text)) {
    return 'tr';
  }
  // Fransızca karakterler varsa Fransızca
  if (/[àâäéèêëïîôùûüÿçÀÂÄÉÈÊËÏÎÔÙÛÜŸÇ]/.test(text)) {
    return 'fr';
  }
  // İspanyolca karakterler varsa İspanyolca
  if (/[ñáéíóúüÑÁÉÍÓÚÜ]/.test(text)) {
    return 'es';
  }
  // Varsayılan İngilizce
  return 'en';
};

// Backend API URL helper
const getApiUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return '/api';
  }
  return 'http://localhost:3000/api';
};

// MyMemory Translation API kullanarak metin çevirisi yap
export const translateText = async (text, targetLang, sourceLang = 'tr') => {
  try {
    if (!text || !text.trim()) {
      return text;
    }
    
    // Dil kodlarını MyMemory formatına çevir
    const langMap = {
      'en': 'en',
      'fr': 'fr',
      'tr': 'tr',
      'es': 'es'
    };
    
    const targetLangCode = langMap[targetLang] || 'en';
    
    // Kaynak dil belirtilmemişse varsayılan olarak Türkçe kabul et
    // (Sayfadaki tüm metinler Türkçe olduğu için)
    let sourceLangCode = sourceLang;
    if (!sourceLangCode || sourceLangCode === 'auto' || sourceLangCode === null) {
      // Önce Türkçe karakter kontrolü yap
      if (/[çğıöşüÇĞIİÖŞÜ]/.test(text)) {
        sourceLangCode = 'tr';
      } else {
        // Türkçe karakter yoksa detectLanguage kullan ama varsayılan 'tr'
        const detected = detectLanguage(text);
        // Eğer algılanan dil İngilizce ise ve metin kısa ise, Türkçe olabilir
        // Sayfadaki metinler Türkçe olduğu için varsayılan 'tr' kullan
        sourceLangCode = detected === 'en' && text.length < 10 ? 'tr' : detected;
      }
    }
    sourceLangCode = langMap[sourceLangCode] || sourceLangCode;
    
    // Aynı dilse çeviri yapma
    if (sourceLangCode === targetLangCode) {
      console.log('ℹ️ Kaynak ve hedef dil aynı, çeviri yapılmıyor');
      return text;
    }
    
    // Önce backend'den kontrol et (kalıcı veritabanı - öncelikli)
    try {
      const apiUrl = getApiUrl();
      const backendResponse = await fetch(`${apiUrl}/translations/get?sourceText=${encodeURIComponent(text.trim())}&sourceLang=${sourceLangCode}&targetLang=${targetLangCode}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (backendResponse.ok) {
        const backendData = await backendResponse.json();
        if (backendData.translatedText) {
          // Backend'den çeviri bulundu, cache'e kaydet ve döndür
          setCachedTranslation(text, sourceLangCode, targetLangCode, backendData.translatedText);
          return backendData.translatedText;
        }
        // Çeviri bulunamadı, sessizce devam et (localStorage veya API'den çeviri yapılacak)
      }
    } catch (backendError) {
      // Backend hatası olsa bile devam et (localStorage'a fallback)
      console.warn('Backend çeviri kontrolü hatası (sessiz):', backendError.message);
    }
    
    // Backend'de yoksa localStorage cache'den kontrol et
    const cached = getCachedTranslation(text, sourceLangCode, targetLangCode);
    if (cached) {
      console.log('💾 Çeviri localStorage cache\'den alındı');
      return cached;
    }
    
    // Quota aşıldıysa direkt orijinal metni döndür (gereksiz istek yapma)
    if (isQuotaExceeded()) {
      return text;
    }
    
    // Backend'den çeviri kontrol et (kalıcı veritabanı)
    try {
      const apiUrl = getApiUrl();
      const response = await fetch(`${apiUrl}/translations/translate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: text.trim(),
          sourceLang: sourceLangCode,
          targetLang: targetLangCode
        })
      });

      if (response.ok) {
        const data = await response.json();
        const translatedText = data.translatedText || text;
        
        // Backend'den geldiyse (fromCache: true veya false)
        if (data.fromCache) {
          console.log('✅ Çeviri backend veritabanından alındı');
        } else {
          console.log('✅ Çeviri yapıldı ve backend\'e kaydedildi');
        }
        
        // LocalStorage'a da kaydet (hızlı erişim için)
        setCachedTranslation(text, sourceLangCode, targetLangCode, translatedText);
        
        return translatedText;
      } else if (response.status === 429) {
        // Quota exceeded - backend'den geldi
        const errorData = await response.json().catch(() => ({}));
        
        // Extract reset time if available
        const errorMessage = errorData.message || '';
        const resetTime = extractResetTime(errorMessage);
        setQuotaExceeded(resetTime);
        
        // Show user-friendly message (only once per session, sessizce)
        if (!sessionStorage.getItem('quota_warning_shown')) {
          const resetDate = resetTime ? new Date(resetTime).toLocaleString() : 'later today';
          // Sadece bir kez, sessizce logla
          console.log(`ℹ️ Çeviri servisi günlük limitine ulaştı. ${resetDate} sonra devam edecek. Şimdilik orijinal metinler gösteriliyor.`);
          sessionStorage.setItem('quota_warning_shown', 'true');
        }
        
        // 429 hatası geldiğinde backend'den dönen translatedText varsa onu kullan (fallback)
        if (errorData.translatedText) {
          return errorData.translatedText;
        }
        
        // Yoksa orijinal metni döndür
        return text;
      } else {
        // Backend hatası - fallback olarak eski yöntemi kullan
        console.warn('⚠️ Backend çeviri hatası, fallback kullanılıyor:', response.status);
      }
    } catch (backendError) {
      console.warn('⚠️ Backend bağlantı hatası, fallback kullanılıyor:', backendError);
      // Backend'e ulaşılamazsa fallback olarak direkt MyMemory API'yi kullan
    }
    
    // Fallback: Check if quota is exceeded (localStorage'dan)
    if (isQuotaExceeded()) {
      console.warn('⚠️ Translation quota exceeded. Using cached translations or original text.');
      return text;
    }
    
    // Fallback: Check rate limit
    if (!checkRateLimit()) {
      console.warn('⚠️ Translation rate limit exceeded. Please wait a moment.');
      return text;
    }
    
    // Fallback: Direkt MyMemory API kullan (backend çalışmıyorsa)
    console.log('🔄 Çeviri yapılıyor (fallback):', { text, sourceLang: sourceLangCode, targetLang: targetLangCode, textLength: text?.length });
    
    const apiUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${sourceLangCode}|${targetLangCode}`;
    
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
      mode: 'cors'
    });
    
    const data = await response.json();
    
    // Handle 429 error (rate limit/quota exceeded)
    if (response.status === 429 || data.responseStatus === 429) {
      console.error('❌ Translation API error: 429 - Quota exceeded');
      console.error('Error response:', data);
      
      // Extract reset time from error message
      const errorMessage = data.responseDetails || data.responseData?.translatedText || '';
      const resetTime = extractResetTime(errorMessage);
      setQuotaExceeded(resetTime);
      
      // Show user-friendly message (only once per session)
      if (!sessionStorage.getItem('quota_warning_shown')) {
        const resetDate = resetTime ? new Date(resetTime).toLocaleString() : 'later today';
        console.warn(`⚠️ Translation service quota exceeded. Translations will resume after ${resetDate}. Using original text for now.`);
        sessionStorage.setItem('quota_warning_shown', 'true');
      }
      
      return text;
    }
    
    if (!response.ok) {
      console.error('❌ Translation API error:', response.status, response.statusText);
      return text;
    }
    
    if (data.responseStatus === 200 && data.responseData && data.responseData.translatedText) {
      let translated = data.responseData.translatedText.trim();
      
      // Check if response is actually an error message
      if (translated.includes('MYMEMORY WARNING') || translated.includes('QUOTA')) {
        console.error('❌ Translation quota exceeded in response');
        const resetTime = extractResetTime(translated);
        setQuotaExceeded(resetTime);
        return text;
      }
      
      console.log('✅ Çeviri başarılı (fallback):', { original: text, translated });
      
      // Çeviri aynıysa orijinal metni döndür
      if (translated.toLowerCase() === text.toLowerCase()) {
        console.warn('⚠️ Çeviri sonucu orijinal metinle aynı');
        return text;
      }
      
      // Backend'e kaydet (eğer backend çalışıyorsa)
      try {
        const backendApiUrl = getApiUrl();
        await fetch(`${backendApiUrl}/translations/translate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text: text.trim(),
            sourceLang: sourceLangCode,
            targetLang: targetLangCode
          })
        }).catch(() => {
          // Backend'e kaydedilemezse sessizce devam et
        });
      } catch (e) {
        // Backend hatası - sessizce devam et
      }
      
      // LocalStorage'a da kaydet
      setCachedTranslation(text, sourceLangCode, targetLangCode, translated);
      
      return translated;
    }
    
    // Hata durumunda orijinal metni döndür
    console.warn('⚠️ Çeviri başarısız, orijinal metin döndürülüyor. Response:', data);
    if (data.responseDetails) {
      console.warn('Hata detayı:', data.responseDetails);
    }
    return text;
  } catch (error) {
    console.error('❌ Translation error:', error);
    return text;
  }
};

// İlan içeriğini çevir
export const translateListing = async (listing, targetLang) => {
  try {
    const translated = { ...listing };
    
    // Başlık ve açıklama çevir
    if (listing.title) {
      translated.title = await translateText(listing.title, targetLang);
    }
    if (listing.description) {
      translated.description = await translateText(listing.description, targetLang);
    }
    if (listing.categoryName) {
      translated.categoryName = await translateText(listing.categoryName, targetLang);
    }
    
    return translated;
  } catch (error) {
    console.error('Listing translation error:', error);
    return listing;
  }
};

