import { query, getSchema, initDatabase } from '../database.js';

async function migrateTable() {
  try {
    await initDatabase();
    const schema = getSchema();
    console.log(`📊 Schema: ${schema}`);
    
    // Eski tabloyu kontrol et
    const oldTableCheck = await query(
      `SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = $1 AND table_name = 'translations'
      )`,
      [schema]
    );
    
    if (oldTableCheck.rows[0].exists) {
      // Eski tablo yapısını kontrol et
      const cols = await query(
        `SELECT column_name 
         FROM information_schema.columns 
         WHERE table_schema = $1 AND table_name = 'translations'`,
        [schema]
      );
      
      const columnNames = cols.rows.map(r => r.column_name);
      console.log('📋 Mevcut kolonlar:', columnNames.join(', '));
      
      // Eski yapıda mı kontrol et (entity_type varsa eski yapı)
      if (columnNames.includes('entity_type')) {
        console.log('🔄 Eski tablo yapısı tespit edildi. Yeni yapıya geçiliyor...');
        
        // Eski tabloyu yedekle (opsiyonel - veri kaybı olabilir)
        console.log('⚠️ Eski tablo siliniyor (veri kaybı olabilir)...');
        await query(`DROP TABLE IF EXISTS ${schema}.translations CASCADE`);
        console.log('✅ Eski tablo silindi');
      }
    }
    
    // Yeni tabloyu oluştur
    console.log('📝 Yeni translations tablosu oluşturuluyor...');
    await query(`
      CREATE TABLE IF NOT EXISTS ${schema}.translations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        source_text TEXT NOT NULL,
        source_lang VARCHAR(10) NOT NULL,
        target_lang VARCHAR(10) NOT NULL,
        translated_text TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(source_text, source_lang, target_lang)
      )
    `);
    
    // Index'leri oluştur
    try {
      await query(`
        CREATE INDEX IF NOT EXISTS idx_translations_langs ON ${schema}.translations(source_lang, target_lang);
        CREATE INDEX IF NOT EXISTS idx_translations_created ON ${schema}.translations(created_at);
      `);
    } catch (indexError) {
      console.log('ℹ️ Bazı index\'ler oluşturulamadı, UNIQUE constraint index kullanılacak');
    }
    
    console.log('✅ Yeni translations tablosu hazır!');
    
    // Kontrol et
    const newCols = await query(
      `SELECT column_name 
       FROM information_schema.columns 
       WHERE table_schema = $1 AND table_name = 'translations'
       ORDER BY ordinal_position`,
      [schema]
    );
    console.log('\n📋 Yeni kolonlar:');
    newCols.rows.forEach(r => {
      console.log(`  - ${r.column_name}`);
    });
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Hata:', error.message);
    console.error(error);
    process.exit(1);
  }
}

migrateTable();

