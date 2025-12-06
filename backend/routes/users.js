import express from 'express';
import { query, getSchema } from '../database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const schema = getSchema();

// Kullanıcı profil detaylarını getir
router.get('/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;

    // Kullanıcı bilgilerini al
    const userResult = await query(
      `SELECT id, email, display_name, first_name, last_name, phone, address, 
              province, city, postal_code, photo_url, created_at
       FROM ${schema}.users 
       WHERE id = $1`,
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    }

    const user = userResult.rows[0];

    // Puan istatistiklerini al (tablo yoksa varsayılan değerler)
    let stats = { total_ratings: 0, total_score: 0, average_rating: 0 };
    try {
      // Önce tüm puanları kontrol et
      const allRatingsCheck = await query(
        `SELECT rating, rated_user_id, rater_user_id 
         FROM ${schema}.user_ratings 
         WHERE rated_user_id = $1 
         LIMIT 5`,
        [userId]
      );
      console.log(`🔍 Kullanıcı ${userId} için bulunan puanlar:`, allRatingsCheck.rows);
      
      const ratingStatsResult = await query(
        `SELECT 
          COUNT(*)::INTEGER as total_ratings,
          COALESCE(SUM(rating)::INTEGER, 0) as total_score,
          COALESCE(AVG(rating)::NUMERIC(10,2), 0)::FLOAT as average_rating
         FROM ${schema}.user_ratings
         WHERE rated_user_id = $1 AND rating IS NOT NULL`,
        [userId]
      );
      if (ratingStatsResult.rows.length > 0) {
        stats = ratingStatsResult.rows[0];
        console.log(`📊 Kullanıcı ${userId} için puan istatistikleri:`, stats);
        console.log(`📊 Raw stats:`, JSON.stringify(stats, null, 2));
      } else {
        console.log(`⚠️ Kullanıcı ${userId} için puan bulunamadı`);
      }
    } catch (ratingError) {
      console.error('Puan istatistikleri alınırken hata (tablo yok olabilir):', ratingError.message);
      console.error('Hata detayları:', ratingError);
      // Tablo yoksa varsayılan değerler kullanılacak
    }

    // Kullanıcının verdiği puanı kontrol et (varsa)
    let userRating = null;
    let comments = [];
    
    try {
      if (currentUserId !== userId) {
        const userRatingResult = await query(
          `SELECT rating, comment, created_at, updated_at
           FROM ${schema}.user_ratings
           WHERE rated_user_id = $1 AND rater_user_id = $2`,
          [userId, currentUserId]
        );

        if (userRatingResult.rows.length > 0) {
          userRating = userRatingResult.rows[0];
        }
      }

      // Tüm yorumları al (son 50)
      const commentsResult = await query(
        `SELECT 
          ur.id, ur.rating, ur.comment, ur.created_at, ur.updated_at,
          u.id as rater_id, u.display_name as rater_name, u.photo_url as rater_photo
         FROM ${schema}.user_ratings ur
         JOIN ${schema}.users u ON ur.rater_user_id = u.id
         WHERE ur.rated_user_id = $1 AND ur.comment IS NOT NULL AND ur.comment != ''
         ORDER BY ur.created_at DESC
         LIMIT 50`,
        [userId]
      );
      
      comments = commentsResult.rows.map(row => ({
        id: row.id,
        rating: row.rating,
        comment: row.comment,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        rater: {
          id: row.rater_id,
          name: row.rater_name,
          photo: row.rater_photo
        }
      }));
    } catch (ratingError) {
      console.error('Puan/yorum bilgileri alınırken hata (tablo yok olabilir):', ratingError.message);
      // Tablo yoksa boş değerler kullanılacak
    }

    const responseData = {
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        firstName: user.first_name,
        lastName: user.last_name,
        fullName: `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.display_name,
        phone: user.phone,
        address: user.address,
        province: user.province,
        city: user.city,
        postalCode: user.postal_code,
        photoUrl: user.photo_url,
        createdAt: user.created_at
      },
      stats: {
        totalRatings: parseInt(stats.total_ratings) || 0,
        totalScore: parseInt(stats.total_score) || 0,
        averageRating: stats.average_rating ? parseFloat(stats.average_rating) : 0
      },
      userRating,
      comments
    };
    
    console.log(`📤 Kullanıcı ${userId} profil verisi gönderiliyor:`, JSON.stringify(responseData.stats, null, 2));
    
    res.json(responseData);
  } catch (error) {
    console.error('Kullanıcı profil hatası:', error);
    console.error('Error stack:', error.stack);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail
    });
    res.status(500).json({ 
      error: 'Kullanıcı profili getirilirken hata oluştu',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Puan ver ve yorum yap
router.post('/:userId/rate', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;
    const { rating, comment } = req.body;

    if (currentUserId === userId) {
      return res.status(400).json({ error: 'Kendinize puan veremezsiniz' });
    }

    if (!rating || rating < 1 || rating > 10) {
      return res.status(400).json({ error: 'Puan 1-10 arasında olmalıdır' });
    }

    // Kullanıcının var olup olmadığını kontrol et
    const userCheck = await query(
      `SELECT id FROM ${schema}.users WHERE id = $1`,
      [userId]
    );

    if (userCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    }

    // Puanı kaydet veya güncelle
    console.log('Puan veriliyor:', { userId, currentUserId, rating, comment });
    const result = await query(
      `INSERT INTO ${schema}.user_ratings (rated_user_id, rater_user_id, rating, comment)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (rated_user_id, rater_user_id)
       DO UPDATE SET 
         rating = EXCLUDED.rating,
         comment = EXCLUDED.comment,
         updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [userId, currentUserId, rating, comment || null]
    );

    console.log('Puan kaydedildi:', result.rows[0]);
    res.json({ success: true, rating: result.rows[0] });
  } catch (error) {
    console.error('Puan verme hatası:', error);
    console.error('Error stack:', error.stack);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail
    });
    res.status(500).json({ 
      error: 'Puan verilirken hata oluştu',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

export default router;

