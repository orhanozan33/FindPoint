import express from 'express';
import { query, getSchema } from '../../database.js';
import { requireAdmin } from '../../middleware/auth.js';

const router = express.Router();
const schema = getSchema();

// Tüm kullanıcıları listele
router.get('/', requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 50, search = '', role = '' } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    let sql = `SELECT id, email, display_name, first_name, last_name, phone, address, province, city, postal_code, photo_url, role, created_at, updated_at 
               FROM ${schema}.users WHERE 1=1`;
    const params = [];
    let paramIndex = 1;

    if (search) {
      sql += ` AND (email ILIKE $${paramIndex} OR display_name ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (role) {
      sql += ` AND role = $${paramIndex}`;
      params.push(role);
      paramIndex++;
    }

    sql += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limitNum, offset);

    const result = await query(sql, params);
    
    // COUNT sorgusu için ayrı parametreler
    let countSql = `SELECT COUNT(*) as total FROM ${schema}.users WHERE 1=1`;
    const countParams = [];
    let countParamIndex = 1;
    
    if (search) {
      countSql += ` AND (email ILIKE $${countParamIndex} OR display_name ILIKE $${countParamIndex})`;
      countParams.push(`%${search}%`);
      countParamIndex++;
    }
    
    if (role) {
      countSql += ` AND role = $${countParamIndex}`;
      countParams.push(role);
      countParamIndex++;
    }
    
    const countResult = await query(countSql, countParams);

    res.json({
      users: result.rows,
      total: parseInt(countResult.rows[0].total),
      page: pageNum,
      limit: limitNum,
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    console.error('Error stack:', error.stack);
    console.error('Request query:', req.query);
    res.status(500).json({ 
      error: 'Kullanıcılar yüklenirken hata oluştu',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Kullanıcı detayı
router.get('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await query(
      `SELECT id, email, display_name, first_name, last_name, phone, address, province, city, postal_code, photo_url, role, created_at, updated_at 
       FROM ${schema}.users WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Kullanıcı yüklenirken hata oluştu' });
  }
});

// Kullanıcı güncelle
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { display_name, phone, role, email } = req.body;

    const updates = [];
    const params = [];
    let paramIndex = 1;

    if (display_name !== undefined) {
      updates.push(`display_name = $${paramIndex++}`);
      params.push(display_name);
    }
    if (phone !== undefined) {
      updates.push(`phone = $${paramIndex++}`);
      params.push(phone);
    }
    if (role !== undefined) {
      updates.push(`role = $${paramIndex++}`);
      params.push(role);
    }
    if (email !== undefined) {
      updates.push(`email = $${paramIndex++}`);
      params.push(email.toLowerCase());
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    params.push(id);

    const sql = `UPDATE ${schema}.users SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
    const result = await query(sql, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Kullanıcı güncellenirken hata oluştu' });
  }
});

// Kullanıcı sil
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Kendi hesabını silmeyi engelle
    if (id === req.user.id) {
      return res.status(400).json({ error: 'Kendi hesabınızı silemezsiniz' });
    }

    const result = await query(
      `DELETE FROM ${schema}.users WHERE id = $1 RETURNING id`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    }

    res.json({ message: 'Kullanıcı silindi', id: result.rows[0].id });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Kullanıcı silinirken hata oluştu' });
  }
});

export default router;

