import { query, getSchema, initDatabase } from '../database.js';
import axios from 'axios';

const schema = getSchema();

// Kategori çevirileri (manuel)
const categoryTranslations = {
  'Konut': 'Housing',
  'Araba': 'Car',
  'Beyaz Eşya': 'White Goods',
  'Elektronik': 'Electronics',
  'Giyim': 'Clothing',
  'Mobilya': 'Furniture',
  'İşletme': 'Business',
  'İş Arayanlar': 'Job Seekers',
  'Personel Arayanlar': 'Employers',
  'Hizmet': 'Service',
  'Diğer': 'Other'
};

async function translateCategories() {
  try {
    await initDatabase();
    console.log('🔄 Kategoriler manuel olarak çevriliyor...');
    
    // Tüm kategorileri getir
    const categories = await query(
      `SELECT id, name FROM ${schema}.categories WHERE name IS NOT NULL`
    );
    
    console.log(`📋 ${categories.rows.length} kategori bulundu`);
    
    let saved = 0;
    let skipped = 0;
    
    for (const category of categories.rows) {
      const turkishName = category.name;
      const englishName = categoryTranslations[turkishName];
      
      if (!englishName) {
        console.log(`⚠️ "${turkishName}" için çeviri bulunamadı, API'den çeviriliyor...`);
        
        // API'den çevir
        try {
          const apiUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(turkishName)}&langpair=tr|en`;
          const response = await axios.get(apiUrl, { timeout: 5000 });
          
          if (response.data && response.data.responseData && response.data.responseData.translatedText) {
            const translated = response.data.responseData.translatedText.trim();
            
            if (translated && !translated.includes('MYMEMORY WARNING') && !translated.includes('QUOTA')) {
              // Veritabanına kaydet
              await query(
                `INSERT INTO ${schema}.translations (source_text, source_lang, target_lang, translated_text)
                 VALUES ($1, $2, $3, $4)
                 ON CONFLICT (source_text, source_lang, target_lang) 
                 DO UPDATE SET translated_text = EXCLUDED.translated_text, updated_at = CURRENT_TIMESTAMP`,
                [turkishName, 'tr', 'en', translated]
              );
              console.log(`✅ "${turkishName}" -> "${translated}"`);
              saved++;
            } else {
              console.log(`⚠️ "${turkishName}" çevrilemedi (quota veya hata)`);
              skipped++;
            }
          }
        } catch (error) {
          console.log(`⚠️ "${turkishName}" API hatası: ${error.message}`);
          skipped++;
        }
      } else {
        // Manuel çeviriyi kaydet
        await query(
          `INSERT INTO ${schema}.translations (source_text, source_lang, target_lang, translated_text)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (source_text, source_lang, target_lang) 
           DO UPDATE SET translated_text = EXCLUDED.translated_text, updated_at = CURRENT_TIMESTAMP`,
          [turkishName, 'tr', 'en', englishName]
        );
        console.log(`✅ "${turkishName}" -> "${englishName}"`);
        saved++;
      }
    }
    
    console.log(`\n✅ Tamamlandı: ${saved} kaydedildi, ${skipped} atlandı`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Hata:', error.message);
    process.exit(1);
  }
}

translateCategories();

