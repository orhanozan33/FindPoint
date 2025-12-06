import express from 'express';
import { query, getSchema } from '../../database.js';
import { requireAdmin } from '../../middleware/auth.js';

const router = express.Router();
const schema = getSchema();

// Tüm tabloları listele
router.get('/tables', requireAdmin, async (req, res) => {
  try {
    const result = await query(`
      SELECT table_name, 
             (SELECT COUNT(*) FROM information_schema.columns 
              WHERE table_schema = $1 AND table_name = t.table_name) as column_count
      FROM information_schema.tables t
      WHERE table_schema = $1
      ORDER BY table_name
    `, [schema]);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching tables:', error);
    res.status(500).json({ error: 'Tablolar yüklenirken hata oluştu' });
  }
});

// Tablo yapısını getir
router.get('/tables/:tableName', requireAdmin, async (req, res) => {
  try {
    const { tableName } = req.params;
    
    // Tablo adını doğrula (sadece alfanumerik ve alt çizgi)
    if (!/^[a-zA-Z0-9_]+$/.test(tableName)) {
      return res.status(400).json({ error: 'Geçersiz tablo adı' });
    }
    
    // Tablo sütunlarını getir
    const columns = await query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_schema = $1 AND table_name = $2
      ORDER BY ordinal_position
    `, [schema, tableName]);
    
    // Tablo verilerini getir (ilk 100 kayıt) - güvenli şekilde
    const data = await query(`
      SELECT * FROM ${schema}."${tableName}" LIMIT 100
    `);
    
    res.json({
      columns: columns.rows,
      data: data.rows,
      count: data.rows.length
    });
  } catch (error) {
    console.error('Error fetching table data:', error);
    res.status(500).json({ error: 'Tablo verileri yüklenirken hata oluştu' });
  }
});

// SQL sorgusu çalıştır (sadece SELECT)
router.post('/query', requireAdmin, async (req, res) => {
  try {
    const { sql } = req.body;
    
    if (!sql || typeof sql !== 'string') {
      return res.status(400).json({ error: 'SQL sorgusu gerekli' });
    }
    
    // Sadece SELECT sorgularına izin ver
    const trimmedSql = sql.trim().toUpperCase();
    if (!trimmedSql.startsWith('SELECT')) {
      return res.status(400).json({ error: 'Sadece SELECT sorgularına izin verilir' });
    }
    
    // Tehlikeli komutları kontrol et
    const dangerousKeywords = ['DROP', 'DELETE', 'UPDATE', 'INSERT', 'ALTER', 'CREATE', 'TRUNCATE', 'EXEC', 'EXECUTE'];
    const upperSql = sql.toUpperCase();
    for (const keyword of dangerousKeywords) {
      if (upperSql.includes(keyword)) {
        return res.status(400).json({ error: `Güvenlik nedeniyle ${keyword} komutlarına izin verilmez` });
      }
    }
    
    // Schema prefix ekle (güvenli şekilde)
    const sqlWithSchema = sql.replace(/\bFROM\s+([a-zA-Z0-9_]+)/gi, `FROM ${schema}."$1"`);
    
    const result = await query(sqlWithSchema);
    
    res.json({
      rows: result.rows,
      rowCount: result.rowCount,
      columns: result.fields?.map(f => f.name) || []
    });
  } catch (error) {
    console.error('Error executing query:', error);
    res.status(500).json({ error: error.message || 'Sorgu çalıştırılırken hata oluştu' });
  }
});

// Veritabanı istatistikleri
router.get('/stats', requireAdmin, async (req, res) => {
  try {
    const tables = await query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = $1
    `, [schema]);
    
    const stats = {};
    
    for (const table of tables.rows) {
      const tableName = table.table_name;
      const countResult = await query(`SELECT COUNT(*) as count FROM ${schema}.${tableName}`);
      stats[tableName] = parseInt(countResult.rows[0].count);
    }
    
    res.json(stats);
  } catch (error) {
    console.error('Error fetching database stats:', error);
    res.status(500).json({ error: 'İstatistikler yüklenirken hata oluştu' });
  }
});

export default router;

