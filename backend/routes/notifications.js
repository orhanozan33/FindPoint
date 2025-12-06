import express from 'express';
import { query, getSchema } from '../database.js';
import { authenticateToken } from '../middleware/auth.js';
import { getIO } from '../socket.js';

const router = express.Router();
const schema = getSchema();

// Bildirimler tablosunu oluştur
let tableInitialized = false;
const initNotificationsTable = async () => {
  // Eğer tablo zaten initialize edildiyse tekrar etme
  if (tableInitialized) {
    return;
  }
  
  try {
    console.log(`📋 Notifications tablosu kontrol ediliyor, schema: ${schema}`);
    
    // Önce tablonun var olup olmadığını kontrol et
    const tableCheck = await query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = $1 
        AND table_name = 'notifications'
      )
    `, [schema]);
    
    const tableExists = tableCheck.rows[0]?.exists || false;
    
    if (!tableExists) {
      console.log(`📋 Notifications tablosu oluşturuluyor...`);
      await query(`
        CREATE TABLE ${schema}.notifications (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          type VARCHAR(50) NOT NULL,
          title VARCHAR(255) NOT NULL,
          message TEXT,
          severity VARCHAR(20) DEFAULT 'info',
          read BOOLEAN DEFAULT false,
          user_id UUID REFERENCES ${schema}.users(id) ON DELETE CASCADE,
          listing_id UUID REFERENCES ${schema}.listings(id) ON DELETE SET NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log(`✅ Notifications tablosu oluşturuldu: ${schema}.notifications`);
    } else {
      console.log(`✅ Notifications tablosu zaten mevcut: ${schema}.notifications`);
      
      // listing_id kolonunun var olup olmadığını kontrol et ve yoksa ekle
      const columnCheck = await query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_schema = $1 
        AND table_name = 'notifications' 
        AND column_name = 'listing_id'
      `, [schema]);
      
      if (columnCheck.rows.length === 0) {
        console.log(`📋 listing_id kolonu ekleniyor...`);
        try {
          await query(`
            ALTER TABLE ${schema}.notifications 
            ADD COLUMN listing_id UUID REFERENCES ${schema}.listings(id) ON DELETE SET NULL
          `);
          console.log(`✅ listing_id kolonu eklendi`);
        } catch (alterError) {
          console.warn(`⚠️ listing_id kolonu eklenirken hata (muhtemelen zaten var):`, alterError.message);
        }
      }
    }
    
    // Index'leri oluştur (IF NOT EXISTS ile güvenli)
    try {
      await query(`
        CREATE INDEX IF NOT EXISTS idx_notifications_user ON ${schema}.notifications(user_id);
        CREATE INDEX IF NOT EXISTS idx_notifications_read ON ${schema}.notifications(read);
        CREATE INDEX IF NOT EXISTS idx_notifications_created ON ${schema}.notifications(created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_notifications_listing ON ${schema}.notifications(listing_id);
      `);
      console.log(`✅ Notifications index'leri hazır`);
    } catch (indexError) {
      console.warn('⚠️ Index oluşturma hatası (muhtemelen zaten var):', indexError.message);
      // Index hatası kritik değil, devam et
    }
    
    tableInitialized = true;
  } catch (error) {
    console.error('❌ Error initializing notifications table:', error);
    console.error('Error details:', error.message, error.stack);
    // Hata olsa bile devam et, belki tablo zaten var
    tableInitialized = true; // Tekrar denemeyi engelle
  }
};

// Bildirim oluştur helper fonksiyonu
export const createNotification = async (userId, type, title, message, severity = 'info', listingId = null) => {
  try {
    await initNotificationsTable();
    
    console.log('📬 Bildirim oluşturuluyor:', { userId, type, title, message, severity, listingId });
    
    const result = await query(`
      INSERT INTO ${schema}.notifications (type, title, message, severity, user_id, listing_id)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [type, title, message, severity, userId, listingId]);
    
    if (!result.rows || result.rows.length === 0) {
      console.error('❌ Bildirim oluşturulamadı: Veritabanı sonucu boş');
      return null;
    }
    
    const notification = result.rows[0];
    console.log('✅ Bildirim oluşturuldu:', notification.id);
    
    // Socket.io ile bildirim gönder
    try {
      const io = getIO();
      const room = `user_${userId}`;
      console.log(`📡 Socket.io emit ediliyor: room=${room}, notificationId=${notification.id}`);
      
      io.to(room).emit('new-notification', notification);
      console.log('✅ Socket.io emit başarılı');
    } catch (socketError) {
      console.error('❌ Socket.io emit hatası:', socketError);
      // Socket hatası olsa bile bildirim veritabanına kaydedildi, devam et
    }
    
    return notification;
  } catch (error) {
    console.error('❌ Error creating notification:', error);
    console.error('Error details:', error.message, error.stack);
    return null;
  }
};

// Kullanıcının bildirimlerini getir
router.get('/', authenticateToken, async (req, res) => {
  try {
    console.log('📬 Bildirimler endpoint\'i çağrıldı');
    
    // Tablo oluşturmayı dene, hata olsa bile devam et
    try {
      await initNotificationsTable();
    } catch (initError) {
      console.warn('⚠️ Tablo oluşturma hatası (devam ediliyor):', initError.message);
    }
    
    const userId = req.user.id;
    console.log(`📬 Bildirimler getiriliyor, userId: ${userId}, schema: ${schema}`);
    
    // Tablonun var olup olmadığını kontrol et
    const tableCheck = await query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = $1 
        AND table_name = 'notifications'
      )
    `, [schema]);
    
    const tableExists = tableCheck.rows[0]?.exists || false;
    
    if (!tableExists) {
      console.warn('⚠️ Notifications tablosu bulunamadı, boş array döndürülüyor');
      return res.json([]);
    }
    
    // listing_id kolonunun var olup olmadığını kontrol et
    const columnCheck = await query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = $1 
      AND table_name = 'notifications' 
      AND column_name = 'listing_id'
    `, [schema]);
    
    const hasListingId = columnCheck.rows.length > 0;
    
    let result;
    if (hasListingId) {
      // listing_id kolonu varsa JOIN yap - mesaj bildirimleri hariç
      result = await query(`
        SELECT n.*, l.title as listing_title
        FROM ${schema}.notifications n
        LEFT JOIN ${schema}.listings l ON n.listing_id = l.id
        WHERE n.user_id = $1 AND n.type != 'new_message'
        ORDER BY n.created_at DESC
        LIMIT 50
      `, [userId]);
    } else {
      // listing_id kolonu yoksa sadece notifications'ı getir - mesaj bildirimleri hariç
      result = await query(`
        SELECT n.*, NULL as listing_title
        FROM ${schema}.notifications n
        WHERE n.user_id = $1 AND n.type != 'new_message'
        ORDER BY n.created_at DESC
        LIMIT 50
      `, [userId]);
    }
    
    console.log(`✅ ${result.rows.length} bildirim getirildi`);
    
    res.json(result.rows.map(row => ({
      id: row.id,
      type: row.type,
      title: row.title,
      message: row.message,
      severity: row.severity,
      read: row.read,
      listingId: row.listing_id,
      listingTitle: row.listing_title,
      createdAt: row.created_at
    })));
  } catch (error) {
    console.error('❌ Bildirimler getirme hatası:', error);
    console.error('Error details:', error.message, error.stack);
    // Hata durumunda boş array döndür, uygulama çökmesin
    res.json([]);
  }
});

// Okunmamış bildirim sayısı
router.get('/unread-count', authenticateToken, async (req, res) => {
  try {
    // Tablo oluşturmayı dene, hata olsa bile devam et
    try {
      await initNotificationsTable();
    } catch (initError) {
      console.warn('⚠️ Tablo oluşturma hatası (devam ediliyor):', initError.message);
    }
    
    const userId = req.user.id;
    
    // Tablonun var olup olmadığını kontrol et
    const tableCheck = await query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = $1 
        AND table_name = 'notifications'
      )
    `, [schema]);
    
    const tableExists = tableCheck.rows[0]?.exists || false;
    
    if (!tableExists) {
      return res.json({ count: 0 });
    }
    
    const result = await query(`
      SELECT COUNT(*)::INTEGER as count 
      FROM ${schema}.notifications 
      WHERE user_id = $1 AND read = false AND type != 'new_message'
    `, [userId]);
    
    res.json({ count: parseInt(result.rows[0].count) || 0 });
  } catch (error) {
    console.error('❌ Okunmamış bildirim sayısı getirme hatası:', error);
    console.error('Error details:', error.message, error.stack);
    // Hata durumunda 0 döndür, uygulama çökmesin
    res.json({ count: 0 });
  }
});

// Bildirimi okundu olarak işaretle
router.put('/:id/read', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const result = await query(`
      UPDATE ${schema}.notifications 
      SET read = true 
      WHERE id = $1 AND user_id = $2
      RETURNING *
    `, [id, userId]);
    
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
router.put('/mark-all-read', authenticateToken, async (req, res) => {
  try {
    await initNotificationsTable();
    const userId = req.user.id;
    
    await query(`
      UPDATE ${schema}.notifications 
      SET read = true 
      WHERE user_id = $1 AND read = false AND type != 'new_message'
    `, [userId]);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ error: 'Bildirimler güncellenirken hata oluştu' });
  }
});

export default router;

