import { query, getSchema, initDatabase } from '../database.js';

const schema = getSchema();

// Manuel çeviriler (kategoriler ve yaygın metinler)
const manualTranslations = [
  // Kategoriler
  { tr: 'Konut', en: 'Housing' },
  { tr: 'Araba', en: 'Car' },
  { tr: 'Beyaz Eşya', en: 'White Goods' },
  { tr: 'Elektronik', en: 'Electronics' },
  { tr: 'Giyim', en: 'Clothing' },
  { tr: 'Mobilya', en: 'Furniture' },
  { tr: 'İşletme', en: 'Business' },
  { tr: 'İş Arayanlar', en: 'Job Seekers' },
  { tr: 'Personel Arayanlar', en: 'Employers' },
  { tr: 'Hizmet', en: 'Service' },
  { tr: 'Diğer', en: 'Other' },
  
  // Yaygın metinler
  { tr: 'Tüm Kategoriler', en: 'All Categories' },
  { tr: 'Tüm Eyaletler', en: 'All Provinces' },
  { tr: 'İlan Ekle', en: 'Add Listing' },
  { tr: 'Ürün veya açıklama', en: 'Product or description' },
];

async function addManualTranslations() {
  try {
    await initDatabase();
    console.log('🔄 Manuel çeviriler ekleniyor...');
    
    let saved = 0;
    let skipped = 0;
    
    for (const translation of manualTranslations) {
      try {
        // Önce kontrol et - zaten var mı?
        const existing = await query(
          `SELECT id FROM ${schema}.translations 
           WHERE source_text = $1 AND source_lang = 'tr' AND target_lang = 'en' 
           LIMIT 1`,
          [translation.tr]
        );
        
        if (existing.rows.length > 0) {
          // Güncelle
          await query(
            `UPDATE ${schema}.translations 
             SET translated_text = $1, updated_at = CURRENT_TIMESTAMP
             WHERE source_text = $2 AND source_lang = 'tr' AND target_lang = 'en'`,
            [translation.en, translation.tr]
          );
          console.log(`🔄 Güncellendi: "${translation.tr}" -> "${translation.en}"`);
          saved++;
        } else {
          // Yeni ekle
          await query(
            `INSERT INTO ${schema}.translations (source_text, source_lang, target_lang, translated_text)
             VALUES ($1, $2, $3, $4)`,
            [translation.tr, 'tr', 'en', translation.en]
          );
          console.log(`✅ Eklendi: "${translation.tr}" -> "${translation.en}"`);
          saved++;
        }
      } catch (error) {
        console.error(`❌ Hata ("${translation.tr}"):`, error.message);
        skipped++;
      }
    }
    
    console.log(`\n✅ Tamamlandı: ${saved} kaydedildi/güncellendi, ${skipped} hata`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Hata:', error.message);
    process.exit(1);
  }
}

addManualTranslations();

