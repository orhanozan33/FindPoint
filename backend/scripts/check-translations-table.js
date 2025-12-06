import { query, getSchema, initDatabase } from '../database.js';

async function checkTable() {
  try {
    await initDatabase();
    const schema = getSchema();
    console.log(`📊 Schema: ${schema}`);
    
    const result = await query(
      `SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = $1 AND table_name = 'translations'
      )`,
      [schema]
    );
    
    const exists = result.rows[0].exists;
    console.log(`✅ Translations tablosu var mı? ${exists}`);
    
    if (exists) {
      const cols = await query(
        `SELECT column_name, data_type 
         FROM information_schema.columns 
         WHERE table_schema = $1 AND table_name = 'translations'
         ORDER BY ordinal_position`,
        [schema]
      );
      console.log('\n📋 Kolonlar:');
      cols.rows.forEach(r => {
        console.log(`  - ${r.column_name}: ${r.data_type}`);
      });
    } else {
      console.log('❌ Tablo yok! Oluşturuluyor...');
      await initDatabase();
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Hata:', error.message);
    process.exit(1);
  }
}

checkTable();

