import express from 'express';
import { query, getSchema } from '../database.js';
import jwt from 'jsonwebtoken';
import { getIO } from '../socket.js';
import { createNotification } from './notifications.js';

const router = express.Router();
const schema = getSchema();
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Middleware: Token doğrulama
const authenticateToken = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: 'Token gerekli' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Geçersiz token' });
  }
};

// Sipariş oluştur
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { listingId, orderData, notes, totalAmount, address, phone } = req.body;
    const customerId = req.user.userId || req.user.id;

    if (!listingId) {
      return res.status(400).json({ error: 'İlan ID gerekli' });
    }

    // İlan bilgilerini al
    const listingResult = await query(
      `SELECT l.*, u.id as owner_id
       FROM ${schema}.listings l
       LEFT JOIN ${schema}.users u ON l.user_id = u.id
       WHERE l.id = $1`,
      [listingId]
    );

    if (listingResult.rows.length === 0) {
      return res.status(404).json({ error: 'İlan bulunamadı' });
    }

    const listing = listingResult.rows[0];
    const businessOwnerId = listing.owner_id;

    if (customerId === businessOwnerId) {
      return res.status(400).json({ error: 'Kendi işletmenize sipariş veremezsiniz' });
    }

    // Sipariş oluştur
    const orderResult = await query(
      `INSERT INTO ${schema}.orders (
        listing_id, customer_id, business_owner_id, order_data, status, total_amount, notes, address, phone
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *`,
      [
        listingId,
        customerId,
        businessOwnerId,
        JSON.stringify(orderData || {}),
        'pending',
        totalAmount || 0,
        notes || null,
        address || null,
        phone || null
      ]
    );

    const order = orderResult.rows[0];

    // İşletme sahibine veritabanına bildirim kaydet
    try {
      await createNotification(
        businessOwnerId,
        'new_order',
        'Yeni Sipariş',
        `${listing.title} için yeni bir sipariş alındı. Toplam: $${(totalAmount || 0).toFixed(2)} CAD`,
        'info',
        listingId
      );
    } catch (notifError) {
      console.error('Bildirim oluşturma hatası:', notifError);
    }

    // Socket.io ile bildirim gönder
    const io = getIO();
    if (io) {
      io.to(`user_${businessOwnerId}`).emit('new-order', {
        orderId: order.id,
        listingId: listingId,
        listingTitle: listing.title,
        customerId: customerId,
        orderData: orderData,
        address: address || null,
        phone: phone || null,
        notes: notes || null,
        totalAmount: totalAmount || 0,
        createdAt: order.created_at
      });
    }

    res.status(201).json(order);
  } catch (error) {
    console.error('Sipariş oluşturma hatası:', error);
    res.status(500).json({ error: 'Sipariş oluşturulamadı' });
  }
});

// Kullanıcının siparişlerini getir (hem müşteri hem işletme sahibi olarak)
router.get('/my-orders', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId || req.user.id;
    const { status, role } = req.query; // role: 'customer' veya 'business'

    let whereClause = '';
    const params = [userId];

    // Role filtresi varsa uygula
    if (role === 'customer') {
      whereClause = 'WHERE o.customer_id = $1';
    } else if (role === 'business') {
      whereClause = 'WHERE o.business_owner_id = $1';
    } else {
      // Hem müşteri hem işletme sahibi siparişlerini getir
      whereClause = 'WHERE (o.customer_id = $1 OR o.business_owner_id = $1)';
    }

    let sql = `
      SELECT 
        o.*,
        l.title as listing_title,
        l.images as listing_images,
        l.image as listing_image,
        u.display_name as customer_name,
        u.photo_url as customer_photo,
        u.phone as customer_phone,
        owner.display_name as business_owner_name,
        owner.photo_url as business_owner_photo
      FROM ${schema}.orders o
      LEFT JOIN ${schema}.listings l ON o.listing_id = l.id
      LEFT JOIN ${schema}.users u ON o.customer_id = u.id
      LEFT JOIN ${schema}.users owner ON o.business_owner_id = owner.id
      ${whereClause}
    `;
    
    // order_data JSONB olarak geliyor, parse etmeye gerek yok ama frontend'de string olarak gelebilir

    if (status) {
      sql += ` AND o.status = $${params.length + 1}`;
      params.push(status);
    }

    sql += ` ORDER BY o.created_at DESC`;

    const result = await query(sql, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Siparişleri getirme hatası:', error);
    res.status(500).json({ error: 'Siparişler getirilemedi' });
  }
});

// Sipariş durumunu güncelle
router.patch('/:id/status', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const userId = req.user.userId || req.user.id;

    const validStatuses = ['pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Geçersiz durum' });
    }

    // Siparişin işletme sahibine ait olduğunu kontrol et ve sipariş bilgilerini al
    const orderCheck = await query(
      `SELECT o.*, l.title as listing_title
       FROM ${schema}.orders o
       LEFT JOIN ${schema}.listings l ON o.listing_id = l.id
       WHERE o.id = $1`,
      [id]
    );

    if (orderCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Sipariş bulunamadı' });
    }

    const order = orderCheck.rows[0];

    if (order.business_owner_id !== userId) {
      return res.status(403).json({ error: 'Bu siparişi güncelleyemezsiniz' });
    }

    const result = await query(
      `UPDATE ${schema}.orders 
       SET status = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2 
       RETURNING *`,
      [status, id]
    );

    const updatedOrder = result.rows[0];

    // Durum mesajlarını belirle
    const statusMessages = {
      'pending': 'Siparişiniz bekleniyor',
      'confirmed': 'Siparişiniz onaylandı',
      'preparing': 'Siparişiniz hazırlanıyor',
      'ready': 'Siparişiniz hazır',
      'completed': 'Siparişiniz tamamlandı',
      'cancelled': 'Siparişiniz iptal edildi'
    };

    const statusTitles = {
      'pending': 'Sipariş Beklemede',
      'confirmed': 'Sipariş Onaylandı',
      'preparing': 'Sipariş Hazırlanıyor',
      'ready': 'Sipariş Hazır',
      'completed': 'Sipariş Tamamlandı',
      'cancelled': 'Sipariş İptal Edildi'
    };

    const message = statusMessages[status] || 'Sipariş durumunuz güncellendi';
    const title = statusTitles[status] || 'Sipariş Durumu';
    const severity = status === 'cancelled' ? 'error' : status === 'completed' ? 'success' : 'info';

    // Veritabanına bildirim kaydet
    try {
      await createNotification(
        order.customer_id,
        'order_status_update',
        title,
        `${order.listing_title || 'Siparişiniz'} için: ${message}`,
        severity,
        order.listing_id
      );
    } catch (notifError) {
      console.error('Bildirim oluşturma hatası:', notifError);
    }

    // Socket.io ile müşteriye bildirim gönder
    const io = getIO();
    if (io) {
      io.to(`user_${order.customer_id}`).emit('order-status-updated', {
        orderId: updatedOrder.id,
        status: status,
        title: title,
        message: message
      });
    }

    res.json(updatedOrder);
  } catch (error) {
    console.error('Sipariş durumu güncelleme hatası:', error);
    res.status(500).json({ error: 'Sipariş durumu güncellenemedi' });
  }
});

// İlan tıklanma/görüntülenme kaydı
router.post('/analytics', async (req, res) => {
  try {
    const { listingId, eventType, userId } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'];

    if (!listingId || !eventType) {
      return res.status(400).json({ error: 'İlan ID ve event tipi gerekli' });
    }

    const validEventTypes = ['view', 'click'];
    if (!validEventTypes.includes(eventType)) {
      return res.status(400).json({ error: 'Geçersiz event tipi' });
    }

    // Analytics kaydı oluştur
    await query(
      `INSERT INTO ${schema}.listing_analytics (
        listing_id, event_type, user_id, ip_address, user_agent
      )
      VALUES ($1, $2, $3, $4, $5)`,
      [listingId, eventType, userId || null, ipAddress, userAgent]
    );

    // İlanın views veya clicks sayısını güncelle
    if (eventType === 'view') {
      await query(
        `UPDATE ${schema}.listings 
         SET views = COALESCE(views, 0) + 1 
         WHERE id = $1`,
        [listingId]
      );
    } else if (eventType === 'click') {
      await query(
        `UPDATE ${schema}.listings 
         SET clicks = COALESCE(clicks, 0) + 1 
         WHERE id = $1`,
        [listingId]
      );
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Analytics kayıt hatası:', error);
    res.status(500).json({ error: 'Analytics kaydedilemedi' });
  }
});

// İlan istatistiklerini getir
router.get('/analytics/:listingId', authenticateToken, async (req, res) => {
  try {
    const { listingId } = req.params;
    const userId = req.user.userId || req.user.id;

    // İlanın sahibi olduğunu kontrol et
    const listingCheck = await query(
      `SELECT user_id FROM ${schema}.listings WHERE id = $1`,
      [listingId]
    );

    if (listingCheck.rows.length === 0) {
      return res.status(404).json({ error: 'İlan bulunamadı' });
    }

    if (listingCheck.rows[0].user_id !== userId) {
      return res.status(403).json({ error: 'Bu ilanın istatistiklerini görüntüleyemezsiniz' });
    }

    // İlan bilgilerini al (views, clicks)
    const listingResult = await query(
      `SELECT views, clicks FROM ${schema}.listings WHERE id = $1`,
      [listingId]
    );

    // Son 30 günün analitik verilerini al
    const analyticsResult = await query(
      `SELECT 
        event_type,
        DATE(created_at) as date,
        COUNT(*) as count
       FROM ${schema}.listing_analytics
       WHERE listing_id = $1 
         AND created_at >= NOW() - INTERVAL '30 days'
       GROUP BY event_type, DATE(created_at)
       ORDER BY date DESC, event_type`,
      [listingId]
    );

    res.json({
      listing: {
        views: listingResult.rows[0]?.views || 0,
        clicks: listingResult.rows[0]?.clicks || 0
      },
      analytics: analyticsResult.rows
    });
  } catch (error) {
    console.error('İstatistik getirme hatası:', error);
    res.status(500).json({ error: 'İstatistikler getirilemedi' });
  }
});

export default router;

