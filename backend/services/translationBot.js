import { query, getSchema } from '../database.js';
import axios from 'axios';

const schema = getSchema();

// MyMemory API kullan (ücretsiz, günlük limit var ama daha güvenilir)
const MYMEMORY_URL = 'https://api.mymemory.translated.net/get';

// Rate limiting: MyMemory ücretsiz limiti: ~10000 kelime/gün
// Daha agresif çeviri için limitleri artırdık
let lastRequestTime = 0;
const REQUEST_INTERVAL = 1000; // 1 saniye (daha hızlı)
let requestCount = 0;
const MAX_REQUESTS_PER_HOUR = 500; // Saatte maksimum 500 istek (daha agresif)
const MAX_REQUESTS_PER_DAY = 8000; // Günlük maksimum 8000 istek (MyMemory limiti ~10000)
let hourStartTime = Date.now();
let dayStartTime = Date.now();
let dayRequestCount = 0;
let isPaused = false;
let lastSlowdownTime = 0;

// Çeviri cache
const translationCache = new Map();

// Rate limiting ile API isteği
async function rateLimitedRequest(text, sourceLang, targetLang) {
  const now = Date.now();
  
  // Son slowdown hatasından sonra 1 saat geçti mi kontrol et
  if (lastSlowdownTime > 0) {
    const timeSinceSlowdown = now - lastSlowdownTime;
    if (timeSinceSlowdown < 60 * 60 * 1000) {
      const waitTime = (60 * 60 * 1000) - timeSinceSlowdown;
      console.log(`⏸️ Son slowdown hatasından sonra ${Math.ceil(waitTime / 1000 / 60)} dakika daha bekleniyor...`);
      await new Promise(resolve => setTimeout(resolve, Math.min(waitTime, 60000))); // Max 1 dakika bekle
      lastSlowdownTime = 0;
      requestCount = 0;
      hourStartTime = Date.now();
    } else {
      lastSlowdownTime = 0;
      requestCount = 0;
      hourStartTime = Date.now();
    }
  }
  
  // Eğer API yavaşlatma durumundaysa bekle
  if (isPaused) {
    const waitTime = 60 * 60 * 1000; // 1 saat
    console.log(`⏸️ API yavaşlatma durumunda. ${Math.ceil(waitTime / 1000 / 60)} dakika bekleniyor...`);
    await new Promise(resolve => setTimeout(resolve, Math.min(waitTime, 300000))); // Max 5 dakika bekle
    isPaused = false;
    requestCount = 0;
    hourStartTime = Date.now();
    lastSlowdownTime = Date.now();
  }
  
  // Günlük limit kontrolü
  const daysSinceStart = (now - dayStartTime) / (1000 * 60 * 60 * 24);
  if (daysSinceStart >= 1) {
    dayRequestCount = 0;
    dayStartTime = now;
    console.log('🔄 Günlük limit sıfırlandı');
  }
  
  // Günlük limit aşıldı mı?
  if (dayRequestCount >= MAX_REQUESTS_PER_DAY) {
    const waitTime = (24 * 60 * 60 * 1000) - (now - dayStartTime);
    console.log(`⏸️ Günlük limit aşıldı (${dayRequestCount}/${MAX_REQUESTS_PER_DAY}). ${Math.ceil(waitTime / 1000 / 60 / 60)} saat bekleniyor...`);
    // Günlük limit aşıldıysa durdur
    return null;
  }
  
  // Saatlik limit kontrolü
  const hoursSinceStart = (now - hourStartTime) / (1000 * 60 * 60);
  if (hoursSinceStart >= 1) {
    requestCount = 0;
    hourStartTime = now;
    isPaused = false;
  }
  
  // Saatlik limit aşıldı mı? (Sadece yavaşlat, durdurma)
  if (requestCount >= MAX_REQUESTS_PER_HOUR) {
    const waitTime = (60 * 60 * 1000) - (now - hourStartTime);
    console.log(`⏸️ Saatlik limit aşıldı (${requestCount}/${MAX_REQUESTS_PER_HOUR}). ${Math.ceil(waitTime / 1000 / 60)} dakika bekleniyor...`);
    await new Promise(resolve => setTimeout(resolve, Math.min(waitTime, 300000))); // Max 5 dakika
    requestCount = 0;
    hourStartTime = Date.now();
  }
  
  // İstekler arası bekleme
  const timeSinceLastRequest = now - lastRequestTime;
  if (timeSinceLastRequest < REQUEST_INTERVAL) {
    const waitTime = REQUEST_INTERVAL - timeSinceLastRequest;
    await new Promise(resolve => setTimeout(resolve, waitTime));
  }
  
  lastRequestTime = Date.now();
  requestCount++;
  dayRequestCount++;
  
  try {
    const apiUrl = `${MYMEMORY_URL}?q=${encodeURIComponent(text)}&langpair=${sourceLang}|${targetLang}`;
    const response = await axios.get(apiUrl, {
      timeout: 10000,
      validateStatus: function (status) {
        return status < 600;
      }
    });
    
    const data = response.data;
    
    // 429 hatası kontrolü
    if (response.status === 429 || data.responseStatus === 429) {
      isPaused = true;
      lastSlowdownTime = Date.now();
      console.log(`⏸️ ⚠️ API quota exceeded! 1 saat bekleniyor...`);
      return null;
    }
    
    if (data.responseData && data.responseData.translatedText) {
      let translatedText = data.responseData.translatedText.trim();
      
      // Hata mesajı kontrolü
      if (translatedText.includes('MYMEMORY WARNING') || translatedText.includes('QUOTA')) {
        isPaused = true;
        lastSlowdownTime = Date.now();
        console.log(`⏸️ ⚠️ API quota exceeded in response!`);
        return null;
      }
      
      return translatedText;
    }
    
    return null;
  } catch (error) {
    if (error.response?.status === 429 || error.response?.data?.responseStatus === 429) {
      isPaused = true;
      lastSlowdownTime = Date.now();
      console.log(`⏸️ ⚠️ API rate limit hatası!`);
      return null;
    }
    console.error('❌ Translation API error:', error.message);
    return null;
  }
}

// Metni çevir ve veritabanına kaydet
async function translateAndSave(text, sourceLang, targetLang) {
  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    return null;
  }

  const trimmedText = text.trim();

  // Aynı dil ise çevirme
  if (sourceLang === targetLang) {
    return trimmedText;
  }

  // Önce veritabanından kontrol et
  try {
    const existing = await query(
      `SELECT translated_text FROM ${schema}.translations 
       WHERE source_text = $1 AND source_lang = $2 AND target_lang = $3 
       LIMIT 1`,
      [trimmedText, sourceLang, targetLang]
    );

    if (existing.rows.length > 0) {
      return existing.rows[0].translated_text;
    }
  } catch (dbError) {
    console.error('❌ Veritabanı sorgu hatası:', dbError.message);
  }

  // Cache kontrolü
  const cacheKey = `${sourceLang}_${targetLang}_${trimmedText}`;
  if (translationCache.has(cacheKey)) {
    return translationCache.get(cacheKey);
  }

  try {
    console.log(`🔄 Çevriliyor: "${trimmedText.substring(0, 50)}..." (${sourceLang} -> ${targetLang})`);
    
    const translated = await rateLimitedRequest(trimmedText, sourceLang, targetLang);
    
    if (!translated || translated === trimmedText) {
      console.log(`⚠️ Çeviri yapılamadı: ${trimmedText.substring(0, 30)}...`);
      return null;
    }
    
    // Veritabanına kaydet
    try {
      await query(
        `INSERT INTO ${schema}.translations (source_text, source_lang, target_lang, translated_text)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (source_text, source_lang, target_lang) 
         DO UPDATE SET translated_text = EXCLUDED.translated_text, updated_at = CURRENT_TIMESTAMP`,
        [trimmedText, sourceLang, targetLang, translated]
      );
      console.log(`✅ Çeviri kaydedildi: "${translated.substring(0, 50)}..."`);
    } catch (dbError) {
      console.error('❌ Çeviri kaydetme hatası:', dbError.message);
    }
    
    // Cache'e ekle
    translationCache.set(cacheKey, translated);
    
    return translated;
  } catch (error) {
    console.error(`❌ Çeviri hatası:`, error.message);
    return null;
  }
}

// Kategorileri çevir
async function translateCategories() {
  try {
    console.log('📋 Kategoriler çevriliyor...');
    
    const categories = await query(
      `SELECT id, name FROM ${schema}.categories WHERE name IS NOT NULL`
    );

    const languages = ['en', 'fr', 'es'];
    let processed = 0;
    let skipped = 0;
    
    for (const category of categories.rows) {
      for (const lang of languages) {
        // Rate limit kontrolü
        if (requestCount >= MAX_REQUESTS_PER_HOUR || isPaused) {
          console.log(`⏸️ Rate limit nedeniyle durduruluyor.`);
          return { processed, skipped };
        }
        
        // Çeviri var mı kontrol et
        let existing = { rows: [] };
        try {
          existing = await query(
            `SELECT id FROM ${schema}.translations 
             WHERE source_text = $1 AND source_lang = 'tr' AND target_lang = $2 
             LIMIT 1`,
            [category.name, lang]
          );
        } catch (dbError) {
          console.error('❌ Veritabanı sorgu hatası:', dbError.message);
          // Tablo yoksa veya kolon yoksa, çeviriyi yap
        }

        if (existing.rows.length === 0) {
          const translated = await translateAndSave(category.name, 'tr', lang);
          if (translated) {
            processed++;
          } else {
            skipped++;
          }
        } else {
          skipped++;
        }
      }
    }
    
    console.log(`✅ Kategoriler: ${processed} çevrildi, ${skipped} atlandı`);
    return { processed, skipped };
  } catch (error) {
    console.error('❌ Kategori çevirisi hatası:', error);
    return { processed: 0, skipped: 0 };
  }
}

// Alt kategorileri çevir
async function translateSubcategories() {
  try {
    console.log('📋 Alt kategoriler çevriliyor...');
    
    const subcategories = await query(
      `SELECT id, name FROM ${schema}.subcategories WHERE name IS NOT NULL`
    );

    const languages = ['en', 'fr', 'es'];
    let processed = 0;
    let skipped = 0;
    
    for (const subcat of subcategories.rows) {
      for (const lang of languages) {
        // Günlük limit kontrolü
        if (dayRequestCount >= MAX_REQUESTS_PER_DAY) {
          console.log(`⏸️ Günlük limit aşıldı, durduruluyor.`);
          return { processed, skipped };
        }
        
        // Çeviri var mı kontrol et
        const existing = await query(
          `SELECT id FROM ${schema}.translations 
           WHERE source_text = $1 AND source_lang = 'tr' AND target_lang = $2 
           LIMIT 1`,
          [subcat.name, lang]
        );

        if (existing.rows.length === 0) {
          const translated = await translateAndSave(subcat.name, 'tr', lang);
          if (translated && translated.trim().length > 0 && translated !== subcat.name) {
            processed++;
          } else {
            skipped++;
          }
        } else {
          skipped++;
        }
      }
    }
    
    console.log(`✅ Alt kategoriler: ${processed} çevrildi, ${skipped} atlandı`);
    return { processed, skipped };
  } catch (error) {
    console.error('❌ Alt kategori çevirisi hatası:', error);
    return { processed: 0, skipped: 0 };
  }
}

// İlanları çevir (sadece eksik olanlar)
async function translateListings() {
  try {
    console.log('📋 İlanlar çevriliyor...');
    
    // Son 50 ilanı al (tüm ilanları çevirmek çok uzun sürer)
    const listings = await query(
      `SELECT id, title, description FROM ${schema}.listings 
       WHERE title IS NOT NULL 
       ORDER BY created_at DESC 
       LIMIT 50`
    );

    const languages = ['en', 'fr', 'es'];
    let processed = 0;
    let skipped = 0;
    
    for (const listing of listings.rows) {
      for (const lang of languages) {
        // Günlük limit kontrolü
        if (dayRequestCount >= MAX_REQUESTS_PER_DAY) {
          console.log(`⏸️ Günlük limit aşıldı, durduruluyor.`);
          return { processed, skipped };
        }
        
        // Title çevirisi
        if (listing.title) {
          let titleExisting = { rows: [] };
          try {
            titleExisting = await query(
              `SELECT id FROM ${schema}.translations 
               WHERE source_text = $1 AND source_lang = 'tr' AND target_lang = $2 
               LIMIT 1`,
              [listing.title, lang]
            );
          } catch (dbError) {
            console.error('❌ Veritabanı sorgu hatası:', dbError.message);
            // Tablo yoksa veya kolon yoksa, çeviriyi yap
          }

          if (titleExisting.rows.length === 0) {
            const translated = await translateAndSave(listing.title, 'tr', lang);
            if (translated) {
              processed++;
            } else {
              skipped++;
            }
          } else {
            skipped++;
          }
        }

        // Description çevirisi (kısa olanlar için)
        if (listing.description && listing.description.length < 500) {
          let descExisting = { rows: [] };
          try {
            descExisting = await query(
              `SELECT id FROM ${schema}.translations 
               WHERE source_text = $1 AND source_lang = 'tr' AND target_lang = $2 
               LIMIT 1`,
              [listing.description, lang]
            );
          } catch (dbError) {
            console.error('❌ Veritabanı sorgu hatası:', dbError.message);
            // Tablo yoksa veya kolon yoksa, çeviriyi yap
          }

          if (descExisting.rows.length === 0) {
            const translated = await translateAndSave(listing.description, 'tr', lang);
            if (translated && translated.trim().length > 0 && translated !== listing.description) {
              processed++;
            } else {
              skipped++;
            }
          } else {
            skipped++;
          }
        }
      }
    }
    
    console.log(`✅ İlanlar: ${processed} çevrildi, ${skipped} atlandı`);
    return { processed, skipped };
  } catch (error) {
    console.error('❌ İlan çevirisi hatası:', error);
    return { processed: 0, skipped: 0 };
  }
}

// Ana çeviri botu fonksiyonu
export async function runTranslationBot() {
  try {
    console.log('🤖 Çeviri botu başlatılıyor...');
    console.log(`📊 Rate limit: ${MAX_REQUESTS_PER_HOUR} istek/saat, ${REQUEST_INTERVAL/1000}s bekleme`);
    
    // Rate limit sayaçlarını sıfırla (quota durumunu resetle)
    requestCount = 0;
    dayRequestCount = 0;
    hourStartTime = Date.now();
    dayStartTime = Date.now();
    isPaused = false;
    lastSlowdownTime = 0;
    translationCache.clear();
    console.log('✅ Rate limit durumu sıfırlandı');

    // Kategorileri çevir
    const categoriesResult = await translateCategories();
    
    // Günlük limit kontrolü
    if (dayRequestCount >= MAX_REQUESTS_PER_DAY) {
      console.log(`⏸️ Günlük limit aşıldı, alt kategoriler atlanıyor.`);
    } else {
      // Alt kategorileri çevir
      await translateSubcategories();
    }
    
    // Günlük limit kontrolü
    if (dayRequestCount >= MAX_REQUESTS_PER_DAY) {
      console.log(`⏸️ Günlük limit aşıldı, ilanlar atlanıyor.`);
    } else {
      // İlanları çevir
      await translateListings();
    }
    
    const totalProcessed = categoriesResult.processed;
    console.log('✅ Çeviri botu tamamlandı!');
    console.log(`📊 Saatlik istek: ${requestCount}/${MAX_REQUESTS_PER_HOUR}`);
    console.log(`📊 Günlük istek: ${dayRequestCount}/${MAX_REQUESTS_PER_DAY}`);
    return { 
      success: true, 
      message: 'Çeviri botu başarıyla tamamlandı', 
      requestsUsed: requestCount,
      dailyRequestsUsed: dayRequestCount,
      processed: totalProcessed
    };
  } catch (error) {
    console.error('❌ Çeviri botu hatası:', error);
    return { success: false, error: error.message };
  }
}
