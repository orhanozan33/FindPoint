import express from 'express';
import { query, getSchema } from '../../database.js';
import { requireAdmin } from '../../middleware/auth.js';

const router = express.Router();
const schema = getSchema();

// Belirli bir kategoriye ait alt kategorileri listele
router.get('/category/:categoryId', requireAdmin, async (req, res) => {
  try {
    const { categoryId } = req.params;
    const result = await query(
      `SELECT s.*, c.name as category_name, c.slug as category_slug
       FROM ${schema}.subcategories s
       JOIN ${schema}.categories c ON s.category_id = c.id
       WHERE s.category_id = $1
       ORDER BY s.group_name ASC, s.sort_order ASC, s.name ASC`,
      [categoryId]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching subcategories:', error);
    res.status(500).json({ error: 'Alt kategoriler yüklenirken hata oluştu' });
  }
});

// Tüm alt kategorileri listele (grup halinde)
router.get('/', requireAdmin, async (req, res) => {
  try {
    const result = await query(
      `SELECT s.*, c.name as category_name, c.slug as category_slug, c.icon as category_icon
       FROM ${schema}.subcategories s
       JOIN ${schema}.categories c ON s.category_id = c.id
       ORDER BY c.sort_order ASC, s.group_name ASC, s.sort_order ASC, s.name ASC`
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching all subcategories:', error);
    res.status(500).json({ error: 'Alt kategoriler yüklenirken hata oluştu' });
  }
});

// Alt kategori oluştur
router.post('/', requireAdmin, async (req, res) => {
  try {
    const { category_id, name, slug, group_name } = req.body;

    if (!category_id || !name || !slug) {
      return res.status(400).json({ error: 'Kategori ID, isim ve slug gerekli' });
    }

    // Kategori var mı kontrol et
    const categoryCheck = await query(
      `SELECT id FROM ${schema}.categories WHERE id = $1`,
      [category_id]
    );

    if (categoryCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Kategori bulunamadı' });
    }

    // Aynı kategoride en yüksek sort_order'i bul
    const maxOrderResult = await query(
      `SELECT COALESCE(MAX(sort_order), 0) as max_order 
       FROM ${schema}.subcategories 
       WHERE category_id = $1`,
      [category_id]
    );
    const nextOrder = (maxOrderResult.rows[0].max_order || 0) + 1;

    const result = await query(
      `INSERT INTO ${schema}.subcategories (category_id, name, slug, group_name, sort_order)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [category_id, name, slug, group_name || null, nextOrder]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Bu alt kategori zaten var' });
    }
    console.error('Error creating subcategory:', error);
    res.status(500).json({ error: 'Alt kategori oluşturulurken hata oluştu' });
  }
});

// Alt kategori güncelle
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, slug, group_name, is_active } = req.body;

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
    if (group_name !== undefined) {
      updates.push(`group_name = $${paramIndex++}`);
      params.push(group_name);
    }
    if (is_active !== undefined) {
      updates.push(`is_active = $${paramIndex++}`);
      params.push(is_active);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'Güncellenecek alan yok' });
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    params.push(id);
    const sql = `UPDATE ${schema}.subcategories SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
    const result = await query(sql, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Alt kategori bulunamadı' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Bu alt kategori slug\'u zaten kullanılıyor' });
    }
    console.error('Error updating subcategory:', error);
    res.status(500).json({ error: 'Alt kategori güncellenirken hata oluştu' });
  }
});

// Alt kategori sıralamasını güncelle
router.post('/:id/move', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { direction } = req.body; // 'up' veya 'down'

    if (!direction || !['up', 'down'].includes(direction)) {
      return res.status(400).json({ error: 'Geçersiz yön. "up" veya "down" olmalı' });
    }

    // Mevcut alt kategoriyi bul
    const currentResult = await query(
      `SELECT category_id, sort_order, group_name 
       FROM ${schema}.subcategories 
       WHERE id = $1`,
      [id]
    );

    if (currentResult.rows.length === 0) {
      return res.status(404).json({ error: 'Alt kategori bulunamadı' });
    }

    const { category_id, sort_order, group_name } = currentResult.rows[0];

    // Aynı grup içinde sıralama yap
    let targetOrder;
    if (direction === 'up') {
      const prevResult = await query(
        `SELECT id, sort_order 
         FROM ${schema}.subcategories 
         WHERE category_id = $1 
           AND (group_name = $2 OR (group_name IS NULL AND $2 IS NULL))
           AND sort_order < $3 
         ORDER BY sort_order DESC 
         LIMIT 1`,
        [category_id, group_name, sort_order]
      );
      if (prevResult.rows.length === 0) {
        return res.status(400).json({ error: 'Zaten en üstte' });
      }
      targetOrder = prevResult.rows[0].sort_order;
      const targetId = prevResult.rows[0].id;

      await query(`UPDATE ${schema}.subcategories SET sort_order = $1 WHERE id = $2`, [targetOrder, id]);
      await query(`UPDATE ${schema}.subcategories SET sort_order = $1 WHERE id = $2`, [sort_order, targetId]);
    } else {
      const nextResult = await query(
        `SELECT id, sort_order 
         FROM ${schema}.subcategories 
         WHERE category_id = $1 
           AND (group_name = $2 OR (group_name IS NULL AND $2 IS NULL))
           AND sort_order > $3 
         ORDER BY sort_order ASC 
         LIMIT 1`,
        [category_id, group_name, sort_order]
      );
      if (nextResult.rows.length === 0) {
        return res.status(400).json({ error: 'Zaten en altta' });
      }
      targetOrder = nextResult.rows[0].sort_order;
      const targetId = nextResult.rows[0].id;

      await query(`UPDATE ${schema}.subcategories SET sort_order = $1 WHERE id = $2`, [targetOrder, id]);
      await query(`UPDATE ${schema}.subcategories SET sort_order = $1 WHERE id = $2`, [sort_order, targetId]);
    }

    res.json({ message: 'Sıralama güncellendi' });
  } catch (error) {
    console.error('Error moving subcategory:', error);
    res.status(500).json({ error: 'Sıralama güncellenirken hata oluştu' });
  }
});

// Alt kategori sıralamasını direkt güncelle (sürükle-bırak için)
router.post('/:id/reorder', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { new_index, category_id, group_name } = req.body;

    if (new_index === undefined || new_index === null) {
      return res.status(400).json({ error: 'Yeni index gerekli' });
    }

    // Mevcut alt kategoriyi bul
    const currentResult = await query(
      `SELECT category_id, sort_order, group_name 
       FROM ${schema}.subcategories 
       WHERE id = $1`,
      [id]
    );

    if (currentResult.rows.length === 0) {
      return res.status(404).json({ error: 'Alt kategori bulunamadı' });
    }

    const { category_id: currentCategoryId, group_name: currentGroup } = currentResult.rows[0];
    const targetCategoryId = category_id || currentCategoryId;
    // group_name null, undefined, veya boş string olabilir
    const targetGroup = (group_name !== undefined && group_name !== null && group_name !== '') 
      ? group_name 
      : (currentGroup !== null && currentGroup !== undefined && currentGroup !== '' ? currentGroup : null);

    // Aynı grup içindeki tüm alt kategorileri al (mevcut sıralamaya göre)
    // NULL değerleri için özel kontrol
    let allSubsResult;
    if (targetGroup === null || targetGroup === undefined || targetGroup === '') {
      allSubsResult = await query(
        `SELECT id, sort_order 
         FROM ${schema}.subcategories 
         WHERE category_id = $1 
           AND (group_name IS NULL OR group_name = '')
         ORDER BY sort_order ASC`,
        [targetCategoryId]
      );
    } else {
      allSubsResult = await query(
        `SELECT id, sort_order 
         FROM ${schema}.subcategories 
         WHERE category_id = $1 
           AND group_name = $2
         ORDER BY sort_order ASC`,
        [targetCategoryId, targetGroup]
      );
    }

    const allSubs = allSubsResult.rows;
    const draggedIdInt = parseInt(id);
    const draggedSubIndex = allSubs.findIndex(s => s.id === draggedIdInt);

    console.log('🔍 Reorder Debug:', {
      draggedId: id,
      draggedIdInt,
      targetCategoryId,
      targetGroup,
      allSubsCount: allSubs.length,
      allSubsIds: allSubs.map(s => s.id),
      draggedSubIndex
    });

    if (draggedSubIndex === -1) {
      return res.status(404).json({ 
        error: 'Alt kategori grupta bulunamadı',
        details: {
          draggedId: id,
          targetCategoryId,
          targetGroup,
          availableIds: allSubs.map(s => s.id)
        }
      });
    }

    // Sürüklenen öğeyi listeden çıkar
    const draggedSub = allSubs.splice(draggedSubIndex, 1)[0];
    
    // Yeni pozisyona ekle (index sınırlarını kontrol et)
    const targetIndex = Math.max(0, Math.min(new_index, allSubs.length));
    allSubs.splice(targetIndex, 0, draggedSub);

    // Tüm alt kategorilerin sort_order'larını yeniden hesapla (1'den başlayarak)
    for (let i = 0; i < allSubs.length; i++) {
      await query(
        `UPDATE ${schema}.subcategories 
         SET sort_order = $1, updated_at = CURRENT_TIMESTAMP 
         WHERE id = $2`,
        [i + 1, allSubs[i].id]
      );
    }

    const result = await query(
      `SELECT * FROM ${schema}.subcategories WHERE id = $1`,
      [id]
    );

    res.json({ message: 'Sıralama güncellendi', subcategory: result.rows[0] });
  } catch (error) {
    console.error('Error reordering subcategory:', error);
    res.status(500).json({ error: 'Sıralama güncellenirken hata oluştu' });
  }
});

// Alt kategoriyi başka bir kategoriye taşı
router.post('/:id/transfer', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { target_category_id } = req.body;

    if (!target_category_id) {
      return res.status(400).json({ error: 'Hedef kategori ID gerekli' });
    }

    // Alt kategoriyi bul
    const subcategoryResult = await query(
      `SELECT * FROM ${schema}.subcategories WHERE id = $1`,
      [id]
    );

    if (subcategoryResult.rows.length === 0) {
      return res.status(404).json({ error: 'Alt kategori bulunamadı' });
    }

    // Hedef kategoriyi kontrol et
    const categoryCheck = await query(
      `SELECT id FROM ${schema}.categories WHERE id = $1`,
      [target_category_id]
    );

    if (categoryCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Hedef kategori bulunamadı' });
    }

    // Hedef kategoride en yüksek sort_order'i bul
    const maxOrderResult = await query(
      `SELECT COALESCE(MAX(sort_order), 0) as max_order 
       FROM ${schema}.subcategories 
       WHERE category_id = $1`,
      [target_category_id]
    );
    const nextOrder = (maxOrderResult.rows[0].max_order || 0) + 1;

    // Alt kategoriyi taşı
    const result = await query(
      `UPDATE ${schema}.subcategories 
       SET category_id = $1, sort_order = $2, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $3 
       RETURNING *`,
      [target_category_id, nextOrder, id]
    );

    res.json({ message: 'Alt kategori taşındı', subcategory: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Hedef kategoride bu slug zaten var' });
    }
    console.error('Error transferring subcategory:', error);
    res.status(500).json({ error: 'Alt kategori taşınırken hata oluştu' });
  }
});

// Alt kategori sil
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Alt kategoriye ait ilan var mı kontrol et
    const listingCheck = await query(
      `SELECT COUNT(*) as count FROM ${schema}.listings WHERE subcategory = (
        SELECT slug FROM ${schema}.subcategories WHERE id = $1
      )`,
      [id]
    );

    if (parseInt(listingCheck.rows[0].count) > 0) {
      return res.status(400).json({ error: 'Bu alt kategoriye ait ilanlar var, önce ilanları silin veya başka bir alt kategoriye taşıyın' });
    }

    const result = await query(
      `DELETE FROM ${schema}.subcategories WHERE id = $1 RETURNING id`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Alt kategori bulunamadı' });
    }

    res.json({ message: 'Alt kategori silindi', id: result.rows[0].id });
  } catch (error) {
    console.error('Error deleting subcategory:', error);
    res.status(500).json({ error: 'Alt kategori silinirken hata oluştu' });
  }
});

export default router;

