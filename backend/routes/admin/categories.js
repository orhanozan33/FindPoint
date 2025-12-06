import express from 'express';
import { query, getSchema } from '../../database.js';
import { requireAdmin } from '../../middleware/auth.js';

const router = express.Router();
const schema = getSchema();

// Tüm kategorileri listele
router.get('/', requireAdmin, async (req, res) => {
  try {
    const result = await query(
      `SELECT * FROM ${schema}.categories ORDER BY sort_order ASC, name ASC`
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Kategoriler yüklenirken hata oluştu' });
  }
});

// Kategori oluştur
router.post('/', requireAdmin, async (req, res) => {
  try {
    const { name, slug, icon, color } = req.body;

    if (!name || !slug) {
      return res.status(400).json({ error: 'İsim ve slug gerekli' });
    }

    // En yüksek sort_order'i bul ve +1 ekle
    const maxOrderResult = await query(
      `SELECT COALESCE(MAX(sort_order), 0) as max_order FROM ${schema}.categories`
    );
    const nextOrder = (maxOrderResult.rows[0].max_order || 0) + 1;

    const result = await query(
      `INSERT INTO ${schema}.categories (name, slug, icon, color, sort_order)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [name, slug, icon || '', color || '#6B7280', nextOrder]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Bu kategori zaten var' });
    }
    console.error('Error creating category:', error);
    res.status(500).json({ error: 'Kategori oluşturulurken hata oluştu' });
  }
});

// Kategori güncelle
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, slug, icon, color } = req.body;

    const updates = [];
    const params = [];
    let paramIndex = 1;

    if (name !== undefined) {
      updates.push(`name = $${paramIndex++}`);
      params.push(name);
    }
    if (slug !== undefined) {
      updates.push(`slug = $${paramIndex++}`);
      params.push(slug);
    }
    if (icon !== undefined) {
      updates.push(`icon = $${paramIndex++}`);
      params.push(icon);
    }
    if (color !== undefined) {
      updates.push(`color = $${paramIndex++}`);
      params.push(color);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'Güncellenecek alan yok' });
    }

    params.push(id);
    const sql = `UPDATE ${schema}.categories SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
    const result = await query(sql, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Kategori bulunamadı' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating category:', error);
    res.status(500).json({ error: 'Kategori güncellenirken hata oluştu' });
  }
});

// Kategori sıralamasını güncelle
router.post('/:id/move', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { direction } = req.body; // 'up' veya 'down'

    if (!direction || !['up', 'down'].includes(direction)) {
      return res.status(400).json({ error: 'Geçersiz yön. "up" veya "down" olmalı' });
    }

    // Mevcut kategoriyi bul
    const currentResult = await query(
      `SELECT sort_order FROM ${schema}.categories WHERE id = $1`,
      [id]
    );

    if (currentResult.rows.length === 0) {
      return res.status(404).json({ error: 'Kategori bulunamadı' });
    }

    const currentOrder = currentResult.rows[0].sort_order;

    // Yönüne göre hedef sıralama numarasını belirle
    let targetOrder;
    if (direction === 'up') {
      // Yukarı: daha küçük sort_order'e sahip kategoriyi bul
      const prevResult = await query(
        `SELECT id, sort_order FROM ${schema}.categories 
         WHERE sort_order < $1 
         ORDER BY sort_order DESC 
         LIMIT 1`,
        [currentOrder]
      );
      if (prevResult.rows.length === 0) {
        return res.status(400).json({ error: 'Zaten en üstte' });
      }
      targetOrder = prevResult.rows[0].sort_order;
      const targetId = prevResult.rows[0].id;

      // İki kategoriyi swap et
      await query(`UPDATE ${schema}.categories SET sort_order = $1 WHERE id = $2`, [targetOrder, id]);
      await query(`UPDATE ${schema}.categories SET sort_order = $1 WHERE id = $2`, [currentOrder, targetId]);
    } else {
      // Aşağı: daha büyük sort_order'e sahip kategoriyi bul
      const nextResult = await query(
        `SELECT id, sort_order FROM ${schema}.categories 
         WHERE sort_order > $1 
         ORDER BY sort_order ASC 
         LIMIT 1`,
        [currentOrder]
      );
      if (nextResult.rows.length === 0) {
        return res.status(400).json({ error: 'Zaten en altta' });
      }
      targetOrder = nextResult.rows[0].sort_order;
      const targetId = nextResult.rows[0].id;

      // İki kategoriyi swap et
      await query(`UPDATE ${schema}.categories SET sort_order = $1 WHERE id = $2`, [targetOrder, id]);
      await query(`UPDATE ${schema}.categories SET sort_order = $1 WHERE id = $2`, [currentOrder, targetId]);
    }

    res.json({ message: 'Sıralama güncellendi' });
  } catch (error) {
    console.error('Error moving category:', error);
    res.status(500).json({ error: 'Sıralama güncellenirken hata oluştu' });
  }
});

// Kategori sil
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Kategoriye ait ilan var mı kontrol et
    const listingCheck = await query(
      `SELECT COUNT(*) as count FROM ${schema}.listings WHERE category_id = $1`,
      [id]
    );

    if (parseInt(listingCheck.rows[0].count) > 0) {
      return res.status(400).json({ error: 'Bu kategoriye ait ilanlar var, önce ilanları silin' });
    }

    const result = await query(
      `DELETE FROM ${schema}.categories WHERE id = $1 RETURNING id`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Kategori bulunamadı' });
    }

    res.json({ message: 'Kategori silindi', id: result.rows[0].id });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({ error: 'Kategori silinirken hata oluştu' });
  }
});

export default router;

