import express from 'express';
import { query, getSchema } from '../../database.js';
import { requireAdmin } from '../../middleware/auth.js';

const router = express.Router();
const schema = getSchema();

// Tüm ilanları listele (admin)
router.get('/', requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 50, search = '', status = '', category = '' } = req.query;
    const offset = (page - 1) * limit;

    let sql = `
      SELECT 
        l.*,
        c.name as category_name,
        c.slug as category_slug,
        c.icon as category_icon,
        u.email as user_email,
        u.display_name as user_display_name
      FROM ${schema}.listings l
      LEFT JOIN ${schema}.categories c ON l.category_id = c.id
      LEFT JOIN ${schema}.users u ON l.user_id = u.id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (search) {
      sql += ` AND (l.title ILIKE $${paramIndex} OR l.description ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (status) {
      sql += ` AND l.status = $${paramIndex++}`;
      params.push(status);
    }

    if (category) {
      sql += ` AND c.slug = $${paramIndex++}`;
      params.push(category);
    }

    sql += ` ORDER BY l.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await query(sql, params);
    const countResult = await query(
      `SELECT COUNT(*) as total FROM ${schema}.listings l WHERE 1=1${search ? ` AND (l.title ILIKE '%${search}%' OR l.description ILIKE '%${search}%')` : ''}${status ? ` AND l.status = '${status}'` : ''}${category ? ` AND EXISTS (SELECT 1 FROM ${schema}.categories c WHERE c.id = l.category_id AND c.slug = '${category}')` : ''}`
    );

    res.json({
      listings: result.rows,
      total: parseInt(countResult.rows[0].total),
      page: parseInt(page),
      limit: parseInt(limit),
    });
  } catch (error) {
    console.error('Error fetching listings:', error);
    res.status(500).json({ error: 'İlanlar yüklenirken hata oluştu' });
  }
});

// İlan durumunu güncelle
router.put('/:id/status', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['active', 'inactive', 'sold', 'pending'].includes(status)) {
      return res.status(400).json({ error: 'Geçersiz durum' });
    }

    const result = await query(
      `UPDATE ${schema}.listings SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *`,
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'İlan bulunamadı' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating listing status:', error);
    res.status(500).json({ error: 'İlan durumu güncellenirken hata oluştu' });
  }
});

// İlan sil
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await query(
      `DELETE FROM ${schema}.listings WHERE id = $1 RETURNING id`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'İlan bulunamadı' });
    }

    res.json({ message: 'İlan silindi', id: result.rows[0].id });
  } catch (error) {
    console.error('Error deleting listing:', error);
    res.status(500).json({ error: 'İlan silinirken hata oluştu' });
  }
});

export default router;













