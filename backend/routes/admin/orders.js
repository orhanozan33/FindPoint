import express from 'express';
import { query, getSchema } from '../../database.js';
import { requireAdmin } from '../../middleware/auth.js';

const router = express.Router();
const schema = getSchema();

// Tüm siparişleri listele (admin)
router.get('/', requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 50, status = '', search = '' } = req.query;
    const offset = (page - 1) * limit;

    let sql = `
      SELECT 
        o.*,
        l.title as listing_title,
        l.images as listing_images,
        l.image as listing_image,
        u_customer.display_name as customer_name,
        u_customer.email as customer_email,
        u_owner.display_name as business_owner_name,
        u_owner.email as business_owner_email
      FROM ${schema}.orders o
      LEFT JOIN ${schema}.listings l ON o.listing_id = l.id
      LEFT JOIN ${schema}.users u_customer ON o.customer_id = u_customer.id
      LEFT JOIN ${schema}.users u_owner ON o.business_owner_id = u_owner.id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (status) {
      sql += ` AND o.status = $${paramIndex++}`;
      params.push(status);
    }

    if (search) {
      sql += ` AND (l.title ILIKE $${paramIndex} OR u_customer.display_name ILIKE $${paramIndex} OR u_owner.display_name ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    sql += ` ORDER BY o.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await query(sql, params);
    const countResult = await query(
      `SELECT COUNT(*) as total FROM ${schema}.orders o
       LEFT JOIN ${schema}.listings l ON o.listing_id = l.id
       LEFT JOIN ${schema}.users u_customer ON o.customer_id = u_customer.id
       LEFT JOIN ${schema}.users u_owner ON o.business_owner_id = u_owner.id
       WHERE 1=1${status ? ` AND o.status = '${status}'` : ''}${search ? ` AND (l.title ILIKE '%${search}%' OR u_customer.display_name ILIKE '%${search}%' OR u_owner.display_name ILIKE '%${search}%')` : ''}`
    );

    res.json({
      orders: result.rows,
      total: parseInt(countResult.rows[0].total),
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    console.error('Siparişleri getirme hatası:', error);
    res.status(500).json({ error: 'Siparişler getirilemedi' });
  }
});

// Sipariş istatistikleri (admin)
router.get('/stats', requireAdmin, async (req, res) => {
  try {
    const statsResult = await query(`
      SELECT 
        COUNT(*) as total_orders,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_orders,
        COUNT(CASE WHEN status = 'confirmed' THEN 1 END) as confirmed_orders,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_orders,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_orders,
        SUM(total_amount) as total_revenue,
        AVG(total_amount) as avg_order_value
      FROM ${schema}.orders
    `);

    const dailyStatsResult = await query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as order_count,
        SUM(total_amount) as daily_revenue
      FROM ${schema}.orders
      WHERE created_at >= NOW() - INTERVAL '30 days'
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `);

    res.json({
      overall: statsResult.rows[0],
      daily: dailyStatsResult.rows
    });
  } catch (error) {
    console.error('İstatistik getirme hatası:', error);
    res.status(500).json({ error: 'İstatistikler getirilemedi' });
  }
});

export default router;

