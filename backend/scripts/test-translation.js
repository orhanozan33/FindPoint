import { query, getSchema, initDatabase } from '../database.js';
import axios from 'axios';

async function testTranslation() {
  try {
    await initDatabase();
    const schema = getSchema();
    
    const testText = 'Konut';
    const sourceLang = 'tr';
    const targetLang = 'en';
    
    console.log(`🧪 Test çevirisi: "${testText}" (${sourceLang} -> ${targetLang})`);
    
    // 1. Veritabanında var mı kontrol et
    const existing = await query(
      `SELECT translated_text FROM ${schema}.translations 
       WHERE source_text = $1 AND source_lang = $2 AND target_lang = $3 
       LIMIT 1`,
      [testText, sourceLang, targetLang]
    );
    
    if (existing.rows.length > 0) {
      console.log('✅ Veritabanında bulundu:', existing.rows[0].translated_text);
      return;
    }
    
    // 2. API'den çevir
    console.log('🔄 API\'den çeviriliyor...');
    const apiUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(testText)}&langpair=${sourceLang}|${targetLang}`;
    
    const response = await axios.get(apiUrl, {
      timeout: 10000,
      validateStatus: (status) => status < 600
    });
    
    console.log('📥 API Response Status:', response.status);
    console.log('📥 API Response Data:', JSON.stringify(response.data, null, 2));
    
    if (response.data && response.data.responseData && response.data.responseData.translatedText) {
      const translated = response.data.responseData.translatedText.trim();
      console.log('✅ Çeviri alındı:', translated);
      
      // Veritabanına kaydet
      await query(
        `INSERT INTO ${schema}.translations (source_text, source_lang, target_lang, translated_text)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (source_text, source_lang, target_lang) 
         DO UPDATE SET translated_text = EXCLUDED.translated_text, updated_at = CURRENT_TIMESTAMP`,
        [testText, sourceLang, targetLang, translated]
      );
      
      console.log('✅ Veritabanına kaydedildi');
    } else {
      console.error('❌ Çeviri alınamadı');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Hata:', error.message);
    if (error.response) {
      console.error('Response:', error.response.data);
    }
    process.exit(1);
  }
}

testTranslation();

