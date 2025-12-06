import express from 'express';
import { query, getSchema } from '../database.js';
import axios from 'axios';

const router = express.Router();
const schema = getSchema();

// Çeviri getir veya oluştur
router.post('/translate', async (req, res) => {
  try {
    const { text, sourceLang, targetLang } = req.body;

    // Input validation
    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'text gerekli ve string olmalı' });
    }
    
    if (!sourceLang || typeof sourceLang !== 'string') {
      return res.status(400).json({ error: 'sourceLang gerekli' });
    }
    
    if (!targetLang || typeof targetLang !== 'string') {
      return res.status(400).json({ error: 'targetLang gerekli' });
    }

    const trimmedText = text.trim();

    // Aynı dilse çeviri yapma
    if (sourceLang === targetLang) {
      return res.json({ translatedText: trimmedText, fromCache: false });
    }

    // Önce veritabanından kontrol et
    let existingTranslation = null;
    try {
      existingTranslation = await query(
        `SELECT translated_text, created_at 
         FROM ${schema}.translations 
         WHERE source_text = $1 AND source_lang = $2 AND target_lang = $3 
         LIMIT 1`,
        [trimmedText, sourceLang, targetLang]
      );

      if (existingTranslation && existingTranslation.rows.length > 0) {
        console.log('✅ Çeviri veritabanından alındı');
        return res.json({ 
          translatedText: existingTranslation.rows[0].translated_text,
          fromCache: true 
        });
      }
    } catch (dbError) {
      console.error('❌ Veritabanı sorgu hatası:', dbError);
      console.error('❌ DB Error details:', dbError.message, dbError.code);
      // Veritabanı hatası olsa bile devam et, API'den çevir
    }

    // Veritabanında yoksa MyMemory API'den çevir
    const apiUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(trimmedText)}&langpair=${sourceLang}|${targetLang}`;
    
    let response;
    let data;
    
    try {
      response = await axios.get(apiUrl, {
        headers: {
          'Accept': 'application/json',
        },
        timeout: 10000, // 10 saniye timeout
        validateStatus: function (status) {
          // 429 ve diğer status kodlarını da yakalamak için
          return status < 600; // Tüm status kodlarını kabul et
        }
      });
      data = response.data;
    } catch (fetchError) {
      console.error('❌ MyMemory API fetch error:', fetchError.message);
      
      // Axios error response varsa onu kullan
      if (fetchError.response) {
        data = fetchError.response.data;
        const status = fetchError.response.status;
        
        // 429 hatası özel işleme
        if (status === 429 || (data && data.responseStatus === 429)) {
          console.error('❌ Translation API quota exceeded (from catch)');
          return res.status(429).json({ 
            error: 'Translation quota exceeded',
            translatedText: trimmedText, // Fallback olarak orijinal metni döndür
            message: data?.responseDetails || data?.responseData?.translatedText || 'Translation service quota exceeded. Please try again later.'
          });
        }
      }
      
      // Diğer hatalar için orijinal metni döndür
      console.error('❌ Error details:', fetchError.response?.data || fetchError.message);
      return res.json({ 
        translatedText: trimmedText,
        fromCache: false,
        error: 'Translation service unavailable'
      });
    }

    // 429 hatası kontrolü (response başarılı ama status 429)
    if (response.status === 429 || (data && data.responseStatus === 429)) {
      // Sessizce logla (çok fazla log basmamak için)
      // console.error('❌ Translation API quota exceeded');
      
      // Veritabanından bir daha kontrol et (belki başka bir istek kaydetmiş olabilir)
      try {
        const lastCheck = await query(
          `SELECT translated_text FROM ${schema}.translations 
           WHERE source_text = $1 AND source_lang = $2 AND target_lang = $3 
           LIMIT 1`,
          [trimmedText, sourceLang, targetLang]
        );
        
        if (lastCheck.rows.length > 0) {
          // Veritabanında varsa onu döndür
          return res.json({ 
            translatedText: lastCheck.rows[0].translated_text,
            fromCache: true 
          });
        }
      } catch (dbError) {
        // Veritabanı hatası olsa bile devam et
      }
      
      return res.status(429).json({ 
        error: 'Translation quota exceeded',
        translatedText: trimmedText, // Fallback olarak orijinal metni döndür
        message: data?.responseDetails || data?.responseData?.translatedText || 'Translation service quota exceeded. Please try again later.'
      });
    }

    if (response.status !== 200 || (data && data.responseStatus !== 200)) {
      console.error('❌ Translation API error:', response.status, data);
      // Hata durumunda orijinal metni döndür
      return res.json({ 
        translatedText: trimmedText,
        fromCache: false,
        error: 'Translation failed',
        message: data?.responseDetails || 'Translation service error'
      });
    }

    if (data.responseData && data.responseData.translatedText) {
      let translatedText = data.responseData.translatedText.trim();

      // Hata mesajı kontrolü
      if (translatedText.includes('MYMEMORY WARNING') || translatedText.includes('QUOTA')) {
        console.error('❌ Translation quota exceeded (in response text)');
        return res.status(429).json({ 
          error: 'Translation quota exceeded',
          translatedText: trimmedText, // Fallback olarak orijinal metni döndür
          message: translatedText
        });
      }

      // Çeviriyi veritabanına kaydet
      try {
        await query(
          `INSERT INTO ${schema}.translations (source_text, source_lang, target_lang, translated_text)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (source_text, source_lang, target_lang) 
           DO UPDATE SET translated_text = EXCLUDED.translated_text, updated_at = CURRENT_TIMESTAMP`,
          [trimmedText, sourceLang, targetLang, translatedText]
        );
        console.log('✅ Çeviri veritabanına kaydedildi');
      } catch (dbError) {
        console.error('❌ Çeviri kaydetme hatası:', dbError);
        console.error('❌ DB Error details:', dbError.message, dbError.code);
        // Veritabanı hatası olsa bile çeviriyi döndür
      }

      return res.json({ 
        translatedText,
        fromCache: false 
      });
    }

    return res.status(500).json({ 
      error: 'Translation failed',
      message: 'Invalid response from translation service'
    });

  } catch (error) {
    console.error('❌ Translation error:', error);
    console.error('❌ Error message:', error.message);
    console.error('❌ Error code:', error.code);
    console.error('❌ Error stack:', error.stack);
    
    // Hata durumunda bile orijinal metni döndür (kullanıcı deneyimini bozmamak için)
    const originalText = req.body?.text?.trim() || '';
    res.status(500).json({ 
      error: 'Internal server error', 
      message: error.message,
      translatedText: originalText, // Fallback olarak orijinal metni döndür
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Çeviri getir (sadece veritabanından)
router.get('/get', async (req, res) => {
  try {
    const { text, sourceText, sourceLang, targetLang } = req.query;

    // Debug logging - her zaman göster
    console.log('🔍 GET /translations/get - Query params:', { 
      text, 
      sourceText, 
      sourceLang, 
      targetLang,
      rawQuery: req.query,
      url: req.url
    });

    // sourceText öncelikli, text fallback (backwards compatibility)
    const sourceTextParam = sourceText || text;

    // Trim whitespace and check for empty strings
    const trimmedSourceText = typeof sourceTextParam === 'string' ? sourceTextParam.trim() : sourceTextParam;
    const trimmedSourceLang = typeof sourceLang === 'string' ? sourceLang.trim() : sourceLang;
    const trimmedTargetLang = typeof targetLang === 'string' ? targetLang.trim() : targetLang;

    console.log('🔍 After trim:', { 
      trimmedSourceText, 
      trimmedSourceLang, 
      trimmedTargetLang 
    });

    if (!trimmedSourceText || trimmedSourceText.length === 0 || !trimmedSourceLang || trimmedSourceLang.length === 0 || !trimmedTargetLang || trimmedTargetLang.length === 0) {
      console.error('❌ GET /translations/get - Missing or empty parameters:', { 
        sourceText: trimmedSourceText, 
        sourceLang: trimmedSourceLang, 
        targetLang: trimmedTargetLang,
        originalParams: { text, sourceText, sourceLang, targetLang }
      });
      return res.status(400).json({ 
        error: 'sourceText (veya text), sourceLang ve targetLang gerekli ve boş olamaz',
        received: { sourceText: trimmedSourceText, sourceLang: trimmedSourceLang, targetLang: trimmedTargetLang }
      });
    }

    const result = await query(
      `SELECT translated_text, created_at 
       FROM ${schema}.translations 
       WHERE source_text = $1 AND source_lang = $2 AND target_lang = $3 
       LIMIT 1`,
      [trimmedSourceText, trimmedSourceLang, trimmedTargetLang]
    );

    if (result.rows.length > 0) {
      return res.json({ 
        translatedText: result.rows[0].translated_text,
        fromCache: true 
      });
    }

    // Çeviri bulunamadı - 404 yerine 200 döndür (frontend'in sessizce devam edebilmesi için)
    return res.json({ 
      translatedText: null,
      fromCache: false 
    });

  } catch (error) {
    console.error('❌ Get translation error:', error);
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// Toplu çeviri getir
router.post('/batch', async (req, res) => {
  try {
    const { texts, sourceLang, targetLang } = req.body;

    if (!texts || !Array.isArray(texts) || !sourceLang || !targetLang) {
      return res.status(400).json({ error: 'texts (array), sourceLang ve targetLang gerekli' });
    }

    // Aynı dilse çeviri yapma
    if (sourceLang === targetLang) {
      return res.json({ 
        translations: texts.map(text => ({ text, translatedText: text, fromCache: false }))
      });
    }

    // Veritabanından toplu sorgu
    const placeholders = texts.map((_, i) => `($${i * 3 + 1}, $${i * 3 + 2}, $${i * 3 + 3})`).join(', ');
    const params = texts.flatMap(text => [text, sourceLang, targetLang]);

    const result = await query(
      `SELECT source_text, translated_text 
       FROM ${schema}.translations 
       WHERE (source_text, source_lang, target_lang) IN (VALUES ${placeholders})`,
      params
    );

    // Sonuçları map'le
    const translationMap = {};
    result.rows.forEach(row => {
      translationMap[row.source_text] = row.translated_text;
    });

    // Eksik çevirileri bul
    const missing = texts.filter(text => !translationMap[text]);

    const translations = texts.map(text => ({
      text,
      translatedText: translationMap[text] || text,
      fromCache: !!translationMap[text]
    }));

    return res.json({ 
      translations,
      missingCount: missing.length
    });

  } catch (error) {
    console.error('❌ Batch translation error:', error);
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// Toplu çeviri kaydet (kullanıcı sayfada gezerken görünen metinleri çevir ve kaydet)
router.post('/batch-save', async (req, res) => {
  try {
    const { texts, sourceLang, targetLang } = req.body;

    console.log(`🔍 POST /translations/batch-save - İstek alındı:`, {
      textsCount: texts?.length || 0,
      sourceLang,
      targetLang
    });

    if (!texts || !Array.isArray(texts) || texts.length === 0) {
      console.warn('❌ Batch-save: texts array boş veya geçersiz');
      return res.status(400).json({ error: 'texts (array) gerekli' });
    }
    
    if (!sourceLang || typeof sourceLang !== 'string') {
      console.warn('❌ Batch-save: sourceLang eksik');
      return res.status(400).json({ error: 'sourceLang gerekli' });
    }
    
    if (!targetLang || typeof targetLang !== 'string') {
      console.warn('❌ Batch-save: targetLang eksik');
      return res.status(400).json({ error: 'targetLang gerekli' });
    }

    // Aynı dilse çeviri yapma
    if (sourceLang === targetLang) {
      console.log(`ℹ️ Batch-save: Aynı dil (${sourceLang}), çeviri atlanıyor`);
      return res.json({ saved: 0, skipped: texts.length, message: 'Aynı dil, çeviri gerekmez' });
    }

    let saved = 0;
    let skipped = 0;
    const errors = [];

    // Her metin için çeviri kontrolü ve kayıt
    for (const text of texts) {
      if (!text || typeof text !== 'string' || !text.trim()) {
        skipped++;
        continue;
      }

      const trimmedText = text.trim();

      try {
        // Önce veritabanında var mı kontrol et
        const existing = await query(
          `SELECT id FROM ${schema}.translations 
           WHERE source_text = $1 AND source_lang = $2 AND target_lang = $3 
           LIMIT 1`,
          [trimmedText, sourceLang, targetLang]
        );

        if (existing.rows.length > 0) {
          skipped++;
          continue;
        }

        // Çeviriyi yap ve kaydet
        const apiUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(trimmedText)}&langpair=${sourceLang}|${targetLang}`;
        
        try {
          const response = await axios.get(apiUrl, {
            timeout: 10000,
            validateStatus: function (status) {
              return status < 600;
            }
          });

          const data = response.data;

          // 429 hatası kontrolü
          if (response.status === 429 || data.responseStatus === 429) {
            console.warn(`⚠️ API quota exceeded, çeviri atlanıyor: ${trimmedText.substring(0, 30)}...`);
            skipped++;
            continue;
          }

          if (data.responseData && data.responseData.translatedText) {
            let translatedText = data.responseData.translatedText.trim();

            // Hata mesajı kontrolü
            if (translatedText.includes('MYMEMORY WARNING') || translatedText.includes('QUOTA')) {
              console.log(`⏸️ API quota mesajı, çeviri atlanıyor: ${trimmedText.substring(0, 30)}...`);
              skipped++;
              continue;
            }

            // Veritabanına kaydet
            await query(
              `INSERT INTO ${schema}.translations (source_text, source_lang, target_lang, translated_text)
               VALUES ($1, $2, $3, $4)
               ON CONFLICT (source_text, source_lang, target_lang) 
               DO UPDATE SET translated_text = EXCLUDED.translated_text, updated_at = CURRENT_TIMESTAMP`,
              [trimmedText, sourceLang, targetLang, translatedText]
            );

            saved++;
          } else {
            skipped++;
          }
        } catch (apiError) {
          console.error(`❌ API hatası (${trimmedText.substring(0, 30)}...):`, apiError.message);
          errors.push(trimmedText);
          skipped++;
        }
      } catch (dbError) {
        console.error(`❌ Veritabanı hatası (${trimmedText.substring(0, 30)}...):`, dbError.message);
        errors.push(trimmedText);
        skipped++;
      }
    }

    console.log(`✅ Toplu çeviri kaydı: ${saved} kaydedildi, ${skipped} atlandı, ${texts.length} toplam`);
    if (saved === 0 && skipped > 0) {
      console.log(`ℹ️ Tüm çeviriler zaten veritabanında mevcut (${skipped} skipped)`);
    }
    if (errors.length > 0) {
      console.warn(`⚠️ ${errors.length} çeviri hatası oluştu`);
    }
    
    return res.json({
      success: true,
      saved,
      skipped,
      total: texts.length,
      errors: errors.length > 0 ? errors.slice(0, 5) : [] // İlk 5 hatayı göster
    });

  } catch (error) {
    console.error('❌ Toplu çeviri kayıt hatası:', error);
    res.status(500).json({ 
      error: 'Internal server error', 
      message: error.message
    });
  }
});

export default router;

