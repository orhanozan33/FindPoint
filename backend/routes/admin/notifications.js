import express from 'express';
import { query, getSchema } from '../../database.js';
import { requireAdmin } from '../../middleware/auth.js';

const router = express.Router();
const schema = getSchema();

// Bildirimler tablosunu oluştur
const initNotificationsTable = async () => {
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS ${schema}.notifications (
        id SERIAL PRIMARY KEY,
        type VARCHAR(50) NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT,
        severity VARCHAR(20) DEFAULT 'info',
        read BOOLEAN DEFAULT false,
        user_id UUID REFERENCES ${schema}.users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    await query(`
      CREATE INDEX IF NOT EXISTS idx_notifications_user ON ${schema}.notifications(user_id);
      CREATE INDEX IF NOT EXISTS idx_notifications_read ON ${schema}.notifications(read);
      CREATE INDEX IF NOT EXISTS idx_notifications_created ON ${schema}.notifications(created_at DESC);
    `);
  } catch (error) {
    console.error('Error initializing notifications table:', error);
  }
};

// Tüm bildirimleri getir
router.get('/', requireAdmin, async (req, res) => {
  try {
    await initNotificationsTable();
    
    const { limit = 50, offset = 0, unreadOnly = false } = req.query;
    
    let sql = `
      SELECT n.*, u.display_name, u.email
      FROM ${schema}.notifications n
      LEFT JOIN ${schema}.users u ON n.user_id = u.id
    `;
    
    const params = [];
    let paramIndex = 1;
    
    if (unreadOnly === 'true') {
      sql += ` WHERE n.read = false`;
    }
    
    sql += ` ORDER BY n.created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(parseInt(limit), parseInt(offset));
    
    const result = await query(sql, params);
    
    // Toplam sayı
    const countSql = unreadOnly === 'true' 
      ? `SELECT COUNT(*) as count FROM ${schema}.notifications WHERE read = false`
      : `SELECT COUNT(*) as count FROM ${schema}.notifications`;
    const countResult = await query(countSql);
    
    res.json({
      notifications: result.rows,
      total: parseInt(countResult.rows[0].count)
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ error: 'Bildirimler yüklenirken hata oluştu' });
  }
});

// Okunmamış bildirim sayısı
router.get('/unread-count', requireAdmin, async (req, res) => {
  try {
    await initNotificationsTable();
    
    const result = await query(`
      SELECT COUNT(*) as count FROM ${schema}.notifications WHERE read = false
    `);
    
    res.json({ count: parseInt(result.rows[0].count) });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({ error: 'Okunmamış bildirim sayısı alınırken hata oluştu' });
  }
});

// Bildirim oluştur
router.post('/', requireAdmin, async (req, res) => {
  try {
    await initNotificationsTable();
    
    const { type, title, message, severity = 'info', userId } = req.body;
    
    if (!type || !title) {
      return res.status(400).json({ error: 'Tip ve başlık gerekli' });
    }
    
    const result = await query(`
      INSERT INTO ${schema}.notifications (type, title, message, severity, user_id)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `, [type, title, message, severity, userId || null]);
    
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating notification:', error);
    res.status(500).json({ error: 'Bildirim oluşturulurken hata oluştu' });
  }
});

// Bildirimi okundu olarak işaretle
router.put('/:id/read', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await query(`
      UPDATE ${schema}.notifications 
      SET read = true 
      WHERE id = $1
      RETURNING *
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Bildirim bulunamadı' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ error: 'Bildirim güncellenirken hata oluştu' });
  }
});

// Tüm bildirimleri okundu olarak işaretle
router.put('/mark-all-read', requireAdmin, async (req, res) => {
  try {
    await query(`
      UPDATE ${schema}.notifications 
      SET read = true 
      WHERE read = false
    `);
    
    res.json({ message: 'Tüm bildirimler okundu olarak işaretlendi' });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ error: 'Bildirimler güncellenirken hata oluştu' });
  }
});

// Bildirim sil
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await query(`
      DELETE FROM ${schema}.notifications 
      WHERE id = $1
      RETURNING id
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Bildirim bulunamadı' });
    }
    
    res.json({ message: 'Bildirim silindi', id: result.rows[0].id });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ error: 'Bildirim silinirken hata oluştu' });
  }
});

export default router;













