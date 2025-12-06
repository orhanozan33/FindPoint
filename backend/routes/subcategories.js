import express from 'express';
import { query, getSchema } from '../database.js';

const router = express.Router();
const schema = getSchema();

// Belirli bir kategoriye ait alt kategorileri listele (public endpoint)
router.get('/category/:categorySlug', async (req, res) => {
  try {
    const { categorySlug } = req.params;
    
    // Kategori ID'sini al
    const categoryResult = await query(
      `SELECT id FROM ${schema}.categories WHERE slug = $1`,
      [categorySlug]
    );

    if (categoryResult.rows.length === 0) {
      return res.status(404).json({ error: 'Kategori bulunamadı' });
    }

    const categoryId = categoryResult.rows[0].id;

    // Alt kategorileri çek (sadece aktif olanlar, sort_order'a göre sıralı)
    const result = await query(
      `SELECT name, slug, group_name, sort_order
       FROM ${schema}.subcategories
       WHERE category_id = $1 AND is_active = true
       ORDER BY 
         COALESCE(group_name, '') ASC,
         sort_order ASC,
         name ASC`,
      [categoryId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching subcategories:', error);
    res.status(500).json({ error: 'Alt kategoriler yüklenirken hata oluştu' });
  }
});

// Tüm kategoriler için alt kategorileri listele (public endpoint)
router.get('/', async (req, res) => {
  try {
    const result = await query(
      `SELECT 
         s.name, 
         s.slug, 
         s.group_name, 
         s.sort_order,
         c.slug as category_slug
       FROM ${schema}.subcategories s
       JOIN ${schema}.categories c ON s.category_id = c.id
       WHERE s.is_active = true
       ORDER BY 
         c.sort_order ASC,
         c.name ASC,
         COALESCE(s.group_name, '') ASC,
         s.sort_order ASC,
         s.name ASC`
    );

    // Kategori slug'ına göre grupla
    const grouped = {};
    result.rows.forEach(sub => {
      if (!grouped[sub.category_slug]) {
        grouped[sub.category_slug] = [];
      }
      grouped[sub.category_slug].push({
        name: sub.name,
        slug: sub.slug,
        group_name: sub.group_name,
        sort_order: sub.sort_order
      });
    });

    res.json(grouped);
  } catch (error) {
    console.error('Error fetching all subcategories:', error);
    res.status(500).json({ error: 'Alt kategoriler yüklenirken hata oluştu' });
  }
});

export default router;

