import { useEffect, useRef } from 'react';

// Sayfadaki Türkçe metinleri topla ve backend'e gönder
const collectTurkishTexts = () => {
  const texts = new Set();
  
  // Tüm text node'ları bul
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode: function(node) {
        // Boş veya sadece whitespace içeren node'ları atla
        if (!node.textContent || !node.textContent.trim()) {
          return NodeFilter.FILTER_REJECT;
        }
        
        // Script ve style tag'lerini atla
        const parent = node.parentElement;
        if (parent && (parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE')) {
          return NodeFilter.FILTER_REJECT;
        }
        
        // Gizli elementleri atla
        if (parent && (parent.style.display === 'none' || parent.hidden)) {
          return NodeFilter.FILTER_REJECT;
        }
        
        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );

  let node;
  while (node = walker.nextNode()) {
    const text = node.textContent.trim();
    
    // Minimum uzunluk kontrolü (çok kısa metinleri atla)
    if (text.length < 3) {
      continue;
    }
    
    // Sadece sayı veya özel karakter içeren metinleri atla
    if (/^[0-9\s\-\+\$€£¥%.,;:!?()\[\]{}]+$/.test(text)) {
      continue;
    }
    
    // Türkçe karakter içeren metinleri topla (Türkçe olma ihtimali yüksek)
    if (/[çğıöşüÇĞIİÖŞÜ]/.test(text) || text.length > 10) {
      // Maksimum uzunluk kontrolü (çok uzun metinleri atla - muhtemelen description)
      if (text.length > 500) {
        continue;
      }
      
      texts.add(text);
    }
  }

  return Array.from(texts);
};

// Backend'e toplu çeviri kayıt isteği gönder
const saveTranslationsBatch = async (texts, sourceLang, targetLang) => {
  if (!texts || texts.length === 0 || sourceLang === targetLang) {
    console.log('ℹ️ Çeviri kaydetme atlandı:', { textsCount: texts?.length || 0, sourceLang, targetLang });
    return;
  }

  try {
    // Maksimum 50 metin gönder (çok fazla istek yapmamak için)
    const textsToSend = texts.slice(0, 50);
    
    console.log(`📤 Çeviri kaydetme isteği gönderiliyor:`, {
      textsCount: textsToSend.length,
      sourceLang,
      targetLang,
      sampleTexts: textsToSend.slice(0, 3)
    });
    
    // api import edilmiş mi kontrol et
    const apiModule = await import('../services/api.js');
    const apiInstance = apiModule.default || apiModule;
    
    const response = await apiInstance.post('/translations/batch-save', {
      texts: textsToSend,
      sourceLang,
      targetLang
    });

    if (response.data.success) {
      console.log(`✅ ${response.data.saved} çeviri kalıcı olarak kaydedildi, ${response.data.skipped} atlandı, ${response.data.total} toplam`);
      if (response.data.saved === 0 && response.data.skipped > 0) {
        console.log(`ℹ️ Tüm çeviriler zaten veritabanında mevcut (${response.data.skipped} skipped)`);
      }
      if (response.data.errors && response.data.errors.length > 0) {
        console.warn(`⚠️ ${response.data.errors.length} çeviri hatası:`, response.data.errors.slice(0, 3));
      }
    } else {
      console.warn('⚠️ Çeviri kaydetme başarısız:', response.data);
    }
  } catch (error) {
    // Hata detaylarını göster
    console.warn('❌ Çeviri kayıt hatası:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status
    });
  }
};

// Otomatik çeviri hook'u
export const useAutoTranslate = (language, enabled = true) => {
  const lastProcessedRef = useRef(null);
  const processingRef = useRef(false);

  useEffect(() => {
    // Türkçe ise çeviri yapmaya gerek yok
    if (language === 'tr' || !enabled) {
      return;
    }

    // Zaten işleniyorsa bekle
    if (processingRef.current) {
      return;
    }

    // Sayfa yüklendikten sonra bekle (DOM hazır olsun)
    const timeoutId = setTimeout(async () => {
      processingRef.current = true;

      try {
        // Sayfadaki Türkçe metinleri topla
        const turkishTexts = collectTurkishTexts();

        if (turkishTexts.length === 0) {
          processingRef.current = false;
          return;
        }

        // Aynı metinleri tekrar işleme (performans için)
        const textsKey = turkishTexts.sort().join('|').substring(0, 100);
        if (lastProcessedRef.current === textsKey) {
          processingRef.current = false;
          return;
        }

        lastProcessedRef.current = textsKey;

        // Backend'e gönder ve kalıcı olarak kaydet
        await saveTranslationsBatch(turkishTexts, 'tr', language);

      } catch (error) {
        console.warn('Otomatik çeviri hatası:', error);
      } finally {
        processingRef.current = false;
      }
    }, 2000); // 2 saniye bekle (sayfa yüklensin)

    return () => {
      clearTimeout(timeoutId);
    };
  }, [language, enabled]);
};

