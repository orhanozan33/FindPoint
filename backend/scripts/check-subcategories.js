import pkg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pkg;

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'postgres',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

const schema = process.env.DB_SCHEMA || 'uygulama';

const checkSubcategories = async () => {
  try {
    // Alt kategori sayısı
    const countResult = await pool.query(
      `SELECT COUNT(*) as count FROM ${schema}.subcategories`
    );
    console.log('📊 Toplam alt kategori sayısı:', countResult.rows[0].count);

    // Kategori bazında alt kategoriler
    const categoryResult = await pool.query(
      `SELECT c.name, c.slug, COUNT(s.id) as subcategory_count
       FROM ${schema}.categories c
       LEFT JOIN ${schema}.subcategories s ON c.id = s.category_id
       GROUP BY c.id, c.name, c.slug
       ORDER BY c.name`
    );

    console.log('\n📦 Kategori bazında alt kategoriler:');
    categoryResult.rows.forEach(row => {
      console.log(`  ${row.name} (${row.slug}): ${row.subcategory_count} alt kategori`);
    });

    // İlk 10 alt kategoriyi göster
    const sampleResult = await pool.query(
      `SELECT s.name, s.slug, c.name as category_name, s.group_name, s.is_active
       FROM ${schema}.subcategories s
       JOIN ${schema}.categories c ON s.category_id = c.id
       ORDER BY c.name, s.group_name, s.sort_order
       LIMIT 10`
    );

    console.log('\n📋 Örnek alt kategoriler:');
    sampleResult.rows.forEach(row => {
      console.log(`  - ${row.name} (${row.slug}) - ${row.category_name} - Grup: ${row.group_name || 'Yok'} - Aktif: ${row.is_active}`);
    });

    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Hata:', error);
    await pool.end();
    process.exit(1);
  }
};

checkSubcategories();

