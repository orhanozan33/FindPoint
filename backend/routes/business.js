import express from 'express';
import { query, getSchema } from '../database.js';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { getIO } from '../socket.js';
import { createNotification } from './notifications.js';
import { authenticateToken } from '../middleware/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();
const schema = getSchema();
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Multer konfigürasyonu - işletme dosyaları için
const businessStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../uploads/business');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `business-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const businessUpload = multer({
  storage: businessStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Sadece resim ve PDF dosyaları yüklenebilir'));
  }
});

// Tüm sektörleri getir
router.get('/sectors', async (req, res) => {
  try {
    const result = await query(
      `SELECT * FROM ${schema}.business_sectors ORDER BY name ASC`,
      []
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching sectors:', error);
    res.status(500).json({ error: 'Sektörler getirilirken hata oluştu' });
  }
});

// Kullanıcının işletme açma yetkisi var mı kontrol et
router.get('/permission', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'Token gerekli' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const userId = decoded.userId;

    const result = await query(
      `SELECT * FROM ${schema}.business_permissions 
       WHERE user_id = $1 AND is_active = true 
       AND (expires_at IS NULL OR expires_at > NOW())`,
      [userId]
    );

    res.json({ hasPermission: result.rows.length > 0, permission: result.rows[0] || null });
  } catch (error) {
    console.error('Error checking permission:', error);
    res.status(500).json({ error: 'Yetki kontrolü yapılırken hata oluştu' });
  }
});

// İşletme ilanı oluştur
router.post('/', businessUpload.fields([
  { name: 'menu', maxCount: 10 },
  { name: 'images', maxCount: 20 },
  { name: 'menuItemImage_0', maxCount: 1 },
  { name: 'menuItemImage_1', maxCount: 1 },
  { name: 'menuItemImage_2', maxCount: 1 },
  { name: 'menuItemImage_3', maxCount: 1 },
  { name: 'menuItemImage_4', maxCount: 1 },
  { name: 'menuItemImage_5', maxCount: 1 },
  { name: 'menuItemImage_6', maxCount: 1 },
  { name: 'menuItemImage_7', maxCount: 1 },
  { name: 'menuItemImage_8', maxCount: 1 },
  { name: 'menuItemImage_9', maxCount: 1 }
]), async (req, res) => {
  try {
    console.log('İşletme ilanı oluşturma isteği alındı');
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      console.error('Token bulunamadı');
      return res.status(401).json({ error: 'Token gerekli' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (jwtError) {
      console.error('JWT doğrulama hatası:', jwtError);
      return res.status(401).json({ error: 'Geçersiz token' });
    }
    const userId = decoded.userId;
    console.log('Kullanıcı ID:', userId);

    // Yetki kontrolü kaldırıldı - tüm kullanıcılar ilan oluşturabilir, admin onayı bekler
    // const permissionCheck = await query(
    //   `SELECT * FROM ${schema}.business_permissions 
    //    WHERE user_id = $1 AND is_active = true 
    //    AND (expires_at IS NULL OR expires_at > NOW())`,
    //   [userId]
    // );

    // if (permissionCheck.rows.length === 0) {
    //   return res.status(403).json({ error: 'İşletme açma yetkiniz yok. Lütfen admin ile iletişime geçin.' });
    // }

    console.log('Request body keys:', Object.keys(req.body));
    console.log('Request files keys:', Object.keys(req.files || {}));

    const {
      sector,
      businessName,
      businessType,
      subcategory,
      businessData,
      title,
      description,
      price,
      latitude,
      longitude,
      address,
      city,
      province,
      postalCode
    } = req.body;

    console.log('İşletme adı:', businessName);
    console.log('Sektör:', sector);
    console.log('Alt kategori:', subcategory);

    // Önce normal listing oluştur
    // Price değerini numeric'e çevir (boş string veya null ise 0)
    const priceValue = price && price !== '' ? parseFloat(price) : 0;
    if (isNaN(priceValue)) {
      console.warn('Geçersiz price değeri, 0 olarak ayarlandı:', price);
    }
    
    console.log('Price değeri:', priceValue, '(orijinal:', price, ')');
    
    const listingResult = await query(
      `INSERT INTO ${schema}.listings (
        user_id, category_id, title, description, price,
        latitude, longitude, address, city, province, postal_code,
        status, subcategory
      ) VALUES (
        $1, (SELECT id FROM ${schema}.categories WHERE slug = 'isletme'), 
        $2, $3, $4, $5, $6, $7, $8, $9, $10, 'pending', $11
      ) RETURNING id`,
      [userId, title || businessName, description || '', priceValue, latitude || null, longitude || null, address || '', city || '', province || '', postalCode || '', subcategory || sector || '']
    );

    const listingId = listingResult.rows[0].id;

    // Dosya URL'lerini hazırla
    const menuFiles = req.files?.menu || [];
    const imageFiles = req.files?.images || [];
    const menuUrls = menuFiles.map(file => `/uploads/business/${file.filename}`);
    const imageUrls = imageFiles.map(file => `/uploads/business/${file.filename}`);

    // Business listing oluştur
    let businessDataParsed;
    try {
      businessDataParsed = typeof businessData === 'string' ? JSON.parse(businessData) : (businessData || {});
    } catch (parseError) {
      console.error('Business data parse hatası:', parseError);
      businessDataParsed = {};
    }
    businessDataParsed.menu = menuUrls;
    businessDataParsed.images = imageUrls;

    // Menü ürün resimlerini işle
    const menuItemImages = [];
    if (req.files) {
      Object.keys(req.files).forEach(key => {
        if (key.startsWith('menuItemImage_')) {
          const files = Array.isArray(req.files[key]) ? req.files[key] : [req.files[key]];
          files.forEach(file => {
            menuItemImages.push({
              index: parseInt(key.replace('menuItemImage_', '')),
              url: `/uploads/business/${file.filename}`
            });
          });
        }
      });
    }
    
    // Menü ürün resimlerini businessData'ya ekle
    if (businessDataParsed.menuItems && Array.isArray(businessDataParsed.menuItems)) {
      businessDataParsed.menuItems.forEach((item, index) => {
        const imageData = menuItemImages.find(img => img.index === index);
        if (imageData) {
          // Hem image hem de imageUrl field'larını set et (frontend uyumluluğu için)
          item.image = imageData.url;
          item.imageUrl = imageData.url;
        }
      });
    }

    console.log('İşletme ilanı veritabanına ekleniyor...', {
      listingId,
      userId,
      sector,
      businessName,
      businessType
    });

    const businessResult = await query(
      `INSERT INTO ${schema}.business_listings (
        listing_id, user_id, sector, business_name, business_type, business_data
      ) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [listingId, userId, sector, businessName, businessType, JSON.stringify(businessDataParsed)]
    );

    console.log('✅ İşletme ilanı başarıyla oluşturuldu:', {
      businessListingId: businessResult.rows[0].id,
      listingId,
      businessName,
      is_approved: businessResult.rows[0].is_approved
    });

    // Admin kullanıcılarını bul ve bildirim gönder
    try {
      const adminUsers = await query(
        `SELECT id FROM ${schema}.users WHERE role = 'admin'`,
        []
      );

      const io = getIO();
      
      for (const admin of adminUsers.rows) {
        // Bildirim tablosuna kayıt ekle
        await createNotification(
          admin.id,
          'business_listing_pending',
          'Yeni İşletme İlanı',
          `${businessName} adlı işletme ilanı onay bekliyor.`,
          'info',
          listingId
        );

        // Socket.io ile bildirim gönder
        if (io) {
          io.to(`user_${admin.id}`).emit('new-notification', {
            type: 'business_listing_pending',
            title: 'Yeni İşletme İlanı',
            message: `${businessName} adlı işletme ilanı onay bekliyor.`,
            listingId: listingId,
            businessListingId: businessResult.rows[0].id
          });
        }
      }
    } catch (notificationError) {
      console.error('Bildirim gönderme hatası:', notificationError);
      // Bildirim hatası kritik değil, devam et
    }

    // Oluşturulan ilanı doğrula
    const verifyResult = await query(
      `SELECT COUNT(*) as count FROM ${schema}.business_listings WHERE id = $1`,
      [businessResult.rows[0].id]
    );
    console.log('✅ İşletme ilanı doğrulandı, veritabanında kayıt sayısı:', verifyResult.rows[0].count);
    
    // Tüm işletme ilanlarını say
    const allBusinessesCheck = await query(
      `SELECT COUNT(*) as count FROM ${schema}.business_listings`,
      []
    );
    console.log('📊 Toplam işletme ilanı sayısı:', allBusinessesCheck.rows[0].count);
    
    // Kullanıcının işletme ilanlarını say
    const userBusinessesCheck = await query(
      `SELECT COUNT(*) as count FROM ${schema}.business_listings WHERE user_id = $1`,
      [userId]
    );
    console.log(`📊 Kullanıcı ${userId} için işletme ilanı sayısı:`, userBusinessesCheck.rows[0].count);

    res.json({
      success: true,
      businessListing: businessResult.rows[0],
      listingId: listingId
    });
  } catch (error) {
    console.error('❌ İşletme ilanı oluşturma hatası:', error);
    console.error('Error stack:', error.stack);
    console.error('Error message:', error.message);
    res.status(500).json({ 
      error: 'İşletme ilanı oluşturulurken hata oluştu',
      details: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// İşletme ilanını güncelle
router.put('/:id', businessUpload.fields([
  { name: 'menu', maxCount: 10 },
  { name: 'images', maxCount: 20 },
  ...Array.from({ length: 50 }, (_, i) => ({ name: `menuItemImage_${i}`, maxCount: 1 }))
]), async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'Token gerekli' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const userId = decoded.userId;
    const { id } = req.params;

    console.log('🔍 Güncelleme isteği - business_id:', id);
    console.log('🔍 Güncelleme isteği - user_id:', userId);

    // İşletme ilanının sahibi kontrolü
    const businessCheck = await query(
      `SELECT * FROM ${schema}.business_listings WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    console.log('🔍 Business check sonucu:', businessCheck.rows.length);

    if (businessCheck.rows.length === 0) {
      // Daha detaylı hata mesajı için alternatif sorgular
      const businessExists = await query(
        `SELECT * FROM ${schema}.business_listings WHERE id = $1`,
        [id]
      );
      const userBusinesses = await query(
        `SELECT id, listing_id FROM ${schema}.business_listings WHERE user_id = $1 LIMIT 5`,
        [userId]
      );
      console.log('🔍 Business ID var mı?', businessExists.rows.length > 0);
      console.log('🔍 Kullanıcının business_listings:', userBusinesses.rows.map(r => ({ id: r.id, listing_id: r.listing_id })));
      return res.status(404).json({ error: 'İşletme ilanı bulunamadı veya yetkiniz yok' });
    }

    const businessListing = businessCheck.rows[0];
    const listingId = businessListing.listing_id;

    const {
      sector,
      businessName,
      businessType,
      subcategory,
      businessData,
      title,
      description,
      price,
      latitude,
      longitude,
      address,
      city,
      province,
      postalCode
    } = req.body;

    // Price değerini numeric'e çevir
    const priceValue = price && price !== '' ? parseFloat(price) : 0;
    if (isNaN(priceValue)) {
      priceValue = 0;
    }

    // Listing'i güncelle
    await query(
      `UPDATE ${schema}.listings 
       SET title = $1, description = $2, price = $3,
           latitude = $4, longitude = $5, address = $6, 
           city = $7, province = $8, postal_code = $9, subcategory = $10
       WHERE id = $11`,
      [title || businessName, description || '', priceValue, latitude || null, longitude || null, 
       address || '', city || '', province || '', postalCode || '', subcategory || sector || '', listingId]
    );

    // Dosya URL'lerini hazırla
    const menuFiles = req.files?.menu || [];
    const imageFiles = req.files?.images || [];
    const menuUrls = menuFiles.map(file => `/uploads/business/${file.filename}`);
    const imageUrls = imageFiles.map(file => `/uploads/business/${file.filename}`);

    // Business data'yı parse et
    let businessDataParsed;
    try {
      businessDataParsed = typeof businessData === 'string' ? JSON.parse(businessData) : (businessData || {});
    } catch (parseError) {
      console.error('Business data parse hatası:', parseError);
      businessDataParsed = {};
    }

    // Mevcut business_data'yı al
    let existingBusinessData = {};
    if (businessListing.business_data) {
      try {
        existingBusinessData = typeof businessListing.business_data === 'string' 
          ? JSON.parse(businessListing.business_data) 
          : businessListing.business_data;
      } catch (e) {
        console.error('Existing business data parse error:', e);
      }
    }

    // Silinen menü dosyalarını kaldır
    let finalMenuFiles = existingBusinessData.menu || [];
    let removedMenuFiles = null;
    
    // FormData'dan removedMenuFiles'ı al (JSON string olarak gelir)
    if (req.body && req.body.removedMenuFiles) {
      removedMenuFiles = req.body.removedMenuFiles;
    }
    
    if (removedMenuFiles) {
      try {
        const removedUrls = typeof removedMenuFiles === 'string' ? JSON.parse(removedMenuFiles) : removedMenuFiles;
        if (Array.isArray(removedUrls)) {
          finalMenuFiles = finalMenuFiles.filter(url => !removedUrls.includes(url));
          console.log('🗑️ Silinen menü dosyaları:', removedUrls);
        }
      } catch (e) {
        console.error('Removed menu files parse error:', e);
      }
    }
    
    // Yeni menü dosyalarını ekle
    if (menuUrls.length > 0) {
      finalMenuFiles = [...finalMenuFiles, ...menuUrls];
    }

    // Silinen resimleri kaldır
    let finalImages = existingBusinessData.images || [];
    let removedImages = null;
    
    // FormData'dan removedImages'ı al (JSON string olarak gelir)
    if (req.body && req.body.removedImages) {
      removedImages = req.body.removedImages;
    }
    
    if (removedImages) {
      try {
        const removedUrls = typeof removedImages === 'string' ? JSON.parse(removedImages) : removedImages;
        if (Array.isArray(removedUrls)) {
          finalImages = finalImages.filter(url => !removedUrls.includes(url));
          console.log('🗑️ Silinen resimler:', removedUrls);
        }
      } catch (e) {
        console.error('Removed images parse error:', e);
    }
    }
    
    // Yeni resimleri ekle
    if (imageUrls.length > 0) {
      finalImages = [...finalImages, ...imageUrls];
    }

    // Mevcut business_data'daki tüm alanları koru ve yeni alanları ekle
    const mergedBusinessData = {
      ...existingBusinessData,
      ...businessDataParsed,
      // Dosyalar için güncellenmiş listeleri kullan
      menu: finalMenuFiles,
      images: finalImages
    };

    // businessDataParsed'ı merged data ile değiştir
    businessDataParsed = mergedBusinessData;

    // Menü ürün resimlerini işle
    const menuItemImages = [];
    if (req.files) {
      Object.keys(req.files).forEach(key => {
        if (key.startsWith('menuItemImage_')) {
          const files = Array.isArray(req.files[key]) ? req.files[key] : [req.files[key]];
          files.forEach(file => {
            menuItemImages.push({
              index: parseInt(key.replace('menuItemImage_', '')),
              url: `/uploads/business/${file.filename}`
            });
          });
        }
      });
    }
    
    // Menü ürün resimlerini businessData'ya ekle
    if (businessDataParsed.menuItems && Array.isArray(businessDataParsed.menuItems)) {
      businessDataParsed.menuItems.forEach((item, index) => {
        const imageData = menuItemImages.find(img => img.index === index);
        if (imageData) {
          item.image = imageData.url;
          item.imageUrl = imageData.url;
        }
      });
    }

    // Business listing'i güncelle
    await query(
      `UPDATE ${schema}.business_listings 
       SET sector = $1, business_name = $2, business_type = $3, business_data = $4
       WHERE id = $5`,
      [sector || businessListing.sector, businessName || businessListing.business_name, 
       businessType || businessListing.business_type, JSON.stringify(businessDataParsed), id]
    );

    // Güncellenmiş listing'i getir
    const updatedBusiness = await query(
      `SELECT 
        bl.*,
        l.title, l.description, l.price, l.address, l.city, l.province,
        l.images, l.image, l.status as listing_status, l.subcategory,
        u.email, u.first_name, u.last_name, u.phone, u.photo_url
      FROM ${schema}.business_listings bl
      LEFT JOIN ${schema}.listings l ON bl.listing_id = l.id
      LEFT JOIN ${schema}.users u ON bl.user_id = u.id
      WHERE bl.id = $1`,
      [id]
    );

    res.json({ 
      success: true, 
      message: 'İşletme ilanı güncellendi',
      businessListing: updatedBusiness.rows[0]
    });
  } catch (error) {
    console.error('İşletme ilanı güncelleme hatası:', error);
    res.status(500).json({ error: 'İşletme ilanı güncellenirken hata oluştu', details: error.message });
  }
});

// Tüm işletme ilanlarını getir (admin için - debug)
router.get('/all', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'Token gerekli' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Admin kontrolü
    const userCheck = await query(
      `SELECT role FROM ${schema}.users WHERE id = $1`,
      [decoded.userId]
    );

    if (userCheck.rows.length === 0 || userCheck.rows[0].role !== 'admin') {
      return res.status(403).json({ error: 'Yetkiniz yok' });
    }

    console.log('Fetching ALL business listings (debug)...');
    
    // Tüm işletme ilanlarını getir (onay durumundan bağımsız)
    const result = await query(
      `SELECT 
        bl.*,
        l.title, l.description, l.price, l.address, l.city, l.province,
        l.images, l.image, l.status as listing_status,
        u.email, u.first_name, u.last_name, u.phone, u.photo_url,
        bs.name as sector_name, bs.icon as sector_icon
      FROM ${schema}.business_listings bl
      LEFT JOIN ${schema}.listings l ON bl.listing_id = l.id
      LEFT JOIN ${schema}.users u ON bl.user_id = u.id
      LEFT JOIN ${schema}.business_sectors bs ON bl.sector = bs.slug
      ORDER BY bl.created_at DESC`,
      []
    );

    console.log(`[ALL] Found ${result.rows.length} total business listings`);
    if (result.rows.length > 0) {
      console.log('[ALL] Sample listing:', {
        id: result.rows[0].id,
        business_name: result.rows[0].business_name,
        is_approved: result.rows[0].is_approved,
        listing_id: result.rows[0].listing_id,
        listing_status: result.rows[0].listing_status
      });
    }
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching all listings:', error);
    res.status(500).json({ error: 'İlanlar getirilirken hata oluştu' });
  }
});

// Bekleyen işletme ilanlarını getir (admin için)
router.get('/pending', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'Token gerekli' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Admin kontrolü
    const userCheck = await query(
      `SELECT role FROM ${schema}.users WHERE id = $1`,
      [decoded.userId]
    );

    if (userCheck.rows.length === 0 || userCheck.rows[0].role !== 'admin') {
      return res.status(403).json({ error: 'Yetkiniz yok' });
    }

    console.log('Fetching pending business listings...');
    
    // Önce tüm işletme ilanlarını kontrol et
    const pendingAllCheck = await query(
      `SELECT COUNT(*) as total FROM ${schema}.business_listings`,
      []
    );
    console.log(`[PENDING] Total business listings in database: ${pendingAllCheck.rows[0].total}`);
    
    // Onay durumlarını kontrol et
    const pendingStatusCheck = await query(
      `SELECT is_approved, COUNT(*) as count 
       FROM ${schema}.business_listings 
       GROUP BY is_approved`,
      []
    );
    console.log('[PENDING] Business listings by approval status:', pendingStatusCheck.rows);
    
    // Listing durumlarını kontrol et
    const pendingListingStatusCheck = await query(
      `SELECT l.status, COUNT(*) as count 
       FROM ${schema}.business_listings bl
       JOIN ${schema}.listings l ON bl.listing_id = l.id
       GROUP BY l.status`,
      []
    );
    console.log('[PENDING] Business listings by listing status:', pendingListingStatusCheck.rows);

    const result = await query(
      `SELECT 
        bl.*,
        l.title, l.description, l.price, l.address, l.city, l.province,
        l.images, l.image, l.status as listing_status,
        u.email, u.first_name, u.last_name, u.phone, u.photo_url,
        bs.name as sector_name, bs.icon as sector_icon
      FROM ${schema}.business_listings bl
      LEFT JOIN ${schema}.listings l ON bl.listing_id = l.id
      LEFT JOIN ${schema}.users u ON bl.user_id = u.id
      LEFT JOIN ${schema}.business_sectors bs ON bl.sector = bs.slug
      WHERE (bl.is_approved = false OR bl.is_approved IS NULL)
      ORDER BY bl.created_at DESC`,
      []
    );

    console.log(`[PENDING] Found ${result.rows.length} pending business listings`);
    if (result.rows.length > 0) {
      console.log('[PENDING] Sample pending listing:', {
        id: result.rows[0].id,
        business_name: result.rows[0].business_name,
        is_approved: result.rows[0].is_approved,
        listing_status: result.rows[0].listing_status
      });
    }
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching pending listings:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      error: 'Bekleyen ilanlar getirilirken hata oluştu',
      details: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// İşletme ilanını onay sürecine al (admin)
router.put('/:id/send-to-approval', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'Token gerekli' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Admin kontrolü
    const userCheck = await query(
      `SELECT role FROM ${schema}.users WHERE id = $1`,
      [decoded.userId]
    );

    if (userCheck.rows.length === 0 || userCheck.rows[0].role !== 'admin') {
      return res.status(403).json({ error: 'Yetkiniz yok' });
    }

    const { id } = req.params;

    // Önce listing_id'yi al
    const businessListing = await query(
      `SELECT listing_id FROM ${schema}.business_listings WHERE id = $1`,
      [id]
    );

    if (businessListing.rows.length === 0) {
      return res.status(404).json({ error: 'İşletme ilanı bulunamadı' });
    }

    // İşletme ilanını onay bekleyen duruma çevir (tüm onay bilgilerini temizle)
    await query(
      `UPDATE ${schema}.business_listings 
       SET is_approved = false, approved_by = NULL, approved_at = NULL,
           payment_status = NULL, payment_amount = NULL, payment_date = NULL,
           expires_at = NULL, rejection_reason = NULL
       WHERE id = $1`,
      [id]
    );

    // Listing status'unu pending yap
    await query(
      `UPDATE ${schema}.listings SET status = 'pending' WHERE id = $1`,
      [businessListing.rows[0].listing_id]
    );

    console.log(`Business listing ${id} sent back to approval process. Listing ${businessListing.rows[0].listing_id} status set to pending.`);
    res.json({ success: true, message: 'İşletme ilanı onay sürecine alındı' });
  } catch (error) {
    console.error('Error sending to approval:', error);
    res.status(500).json({ error: 'İşlem sırasında hata oluştu' });
  }
});

// İşletme ilanını onayla/reddet (admin)
router.put('/:id/approve', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'Token gerekli' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Admin kontrolü
    const userCheck = await query(
      `SELECT role FROM ${schema}.users WHERE id = $1`,
      [decoded.userId]
    );

    if (userCheck.rows.length === 0 || userCheck.rows[0].role !== 'admin') {
      return res.status(403).json({ error: 'Yetkiniz yok' });
    }

    const { id } = req.params;
    const { approved, rejectionReason, paymentAmount, expiresAt } = req.body;

    if (approved) {
      // Onayla
      await query(
        `UPDATE ${schema}.business_listings 
         SET is_approved = true, approved_by = $1, approved_at = NOW(),
             payment_status = 'paid', payment_amount = $2, payment_date = NOW(),
             expires_at = $3
         WHERE id = $4`,
        [decoded.userId, paymentAmount, expiresAt, id]
      );

      // Listing status'unu active yap
      const businessListing = await query(
        `SELECT listing_id FROM ${schema}.business_listings WHERE id = $1`,
        [id]
      );

      if (businessListing.rows.length > 0) {
        await query(
          `UPDATE ${schema}.listings SET status = 'active' WHERE id = $1`,
          [businessListing.rows[0].listing_id]
        );
      }
    } else {
      // Reddet
      await query(
        `UPDATE ${schema}.business_listings 
         SET is_approved = false, approved_by = $1, rejection_reason = $2
         WHERE id = $3`,
        [decoded.userId, rejectionReason, id]
      );

      // Listing status'unu rejected yap
      const businessListing = await query(
        `SELECT listing_id FROM ${schema}.business_listings WHERE id = $1`,
        [id]
      );

      if (businessListing.rows.length > 0) {
        await query(
          `UPDATE ${schema}.listings SET status = 'rejected' WHERE id = $1`,
          [businessListing.rows[0].listing_id]
        );
      }
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Error approving/rejecting listing:', error);
    res.status(500).json({ error: 'İşlem sırasında hata oluştu' });
  }
});

// Kullanıcının işletme ilanlarını getir
router.get('/my-businesses', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'Token gerekli' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const userId = decoded.userId;

    console.log(`[MY-BUSINESSES] Fetching businesses for user ${userId}...`);
    
    // Önce tüm işletme ilanlarını say
    const allCheck = await query(
      `SELECT COUNT(*) as count FROM ${schema}.business_listings`,
      []
    );
    console.log(`[MY-BUSINESSES] Total business listings in database: ${allCheck.rows[0].count}`);
    
    // Kullanıcının işletme ilanlarını say
    const userCheck = await query(
      `SELECT COUNT(*) as count FROM ${schema}.business_listings WHERE user_id = $1`,
      [userId]
    );
    console.log(`[MY-BUSINESSES] Business listings for user ${userId}: ${userCheck.rows[0].count}`);

    const result = await query(
      `SELECT 
        bl.*,
        l.title, l.description, l.price, l.address, l.city, l.province,
        l.images, l.image, l.status as listing_status, l.views,
        bs.name as sector_name, bs.icon as sector_icon,
        CASE 
          WHEN bl.business_data IS NOT NULL THEN bl.business_data
          ELSE '{}'::jsonb
        END as business_data
      FROM ${schema}.business_listings bl
      LEFT JOIN ${schema}.listings l ON bl.listing_id = l.id
      LEFT JOIN ${schema}.business_sectors bs ON bl.sector = bs.slug
      WHERE bl.user_id = $1
      ORDER BY bl.created_at DESC`,
      [userId]
    );

    console.log(`[MY-BUSINESSES] Found ${result.rows.length} business listings for user ${userId}`);
    if (result.rows.length > 0) {
      console.log(`[MY-BUSINESSES] Sample listing:`, {
        id: result.rows[0].id,
        business_name: result.rows[0].business_name,
        is_approved: result.rows[0].is_approved,
        listing_status: result.rows[0].listing_status,
        has_listing: !!result.rows[0].listing_id
      });
    }

    // business_data JSONB'yi parse et
    const formattedRows = result.rows.map(row => {
      let businessData = {};
      if (row.business_data) {
        try {
          businessData = typeof row.business_data === 'string' 
            ? JSON.parse(row.business_data) 
            : row.business_data;
        } catch (e) {
          console.error('Business data parse error:', e);
          businessData = {};
        }
      }
      
      // menuItems'ı menu olarak da ekle (frontend uyumluluğu için)
      if (businessData.menuItems && Array.isArray(businessData.menuItems)) {
        businessData.menu = businessData.menuItems;
      }
      
      return {
        ...row,
        business_data: businessData,
        details: {
          businessData: businessData
        }
      };
    });

    console.log(`Found ${formattedRows.length} business listings for user ${userId}`);
    res.json(formattedRows);
  } catch (error) {
    console.error('Error fetching user businesses:', error);
    res.status(500).json({ error: 'İşletmeler getirilirken hata oluştu' });
  }
});

// Aktif işletme ilanlarını getir
router.get('/active', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'Token gerekli' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Admin kontrolü
    const userCheck = await query(
      `SELECT role FROM ${schema}.users WHERE id = $1`,
      [decoded.userId]
    );

    if (userCheck.rows.length === 0 || userCheck.rows[0].role !== 'admin') {
      return res.status(403).json({ error: 'Yetkiniz yok' });
    }

    console.log('Fetching active business listings...');
    const result = await query(
      `SELECT 
        bl.*,
        l.title, l.description, l.price, l.address, l.city, l.province,
        l.images, l.image, l.status as listing_status, l.views, l.clicks,
        u.email, u.first_name, u.last_name, u.phone, u.photo_url,
        bs.name as sector_name, bs.icon as sector_icon
      FROM ${schema}.business_listings bl
      JOIN ${schema}.listings l ON bl.listing_id = l.id
      JOIN ${schema}.users u ON bl.user_id = u.id
      LEFT JOIN ${schema}.business_sectors bs ON bl.sector = bs.slug
      WHERE bl.is_approved = true
      ORDER BY bl.created_at DESC`,
      []
    );

    console.log(`[ACTIVE] Found ${result.rows.length} active business listings`);
    if (result.rows.length > 0) {
      console.log('[ACTIVE] Sample active listing:', {
        id: result.rows[0].id,
        business_name: result.rows[0].business_name,
        is_approved: result.rows[0].is_approved,
        listing_status: result.rows[0].listing_status
      });
    }
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching active business listings:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      error: 'Aktif işletme ilanları getirilirken hata oluştu',
      details: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// İşletme detayını getir
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT 
        bl.*,
        l.*,
        u.email, u.first_name, u.last_name, u.phone, u.photo_url,
        bs.name as sector_name, bs.icon as sector_icon, bs.form_fields
      FROM ${schema}.business_listings bl
      JOIN ${schema}.listings l ON bl.listing_id = l.id
      JOIN ${schema}.users u ON bl.user_id = u.id
      LEFT JOIN ${schema}.business_sectors bs ON bl.sector = bs.slug
      WHERE bl.id = $1 OR bl.listing_id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'İşletme bulunamadı' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching business details:', error);
    res.status(500).json({ error: 'İşletme detayı getirilirken hata oluştu' });
  }
});

// Rezervasyon oluştur
router.post('/reservation', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'Token gerekli' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (jwtError) {
      return res.status(401).json({ error: 'Geçersiz token' });
    }

    const { listingId, businessListingId, date, time, firstName, lastName, phone } = req.body;

    if (!listingId || !date || !time || !firstName || !lastName || !phone) {
      return res.status(400).json({ error: 'Tüm alanlar doldurulmalıdır' });
    }

    // Listing bilgilerini al
    const listingResult = await query(
      `SELECT l.*, bl.user_id as business_owner_id, bl.business_name 
       FROM ${schema}.listings l
       LEFT JOIN ${schema}.business_listings bl ON l.id = bl.listing_id
       WHERE l.id = $1`,
      [listingId]
    );

    if (listingResult.rows.length === 0) {
      return res.status(404).json({ error: 'İlan bulunamadı' });
    }

    const listing = listingResult.rows[0];
    const businessOwnerId = listing.business_owner_id || listing.user_id;

    // Rezervasyon tablosunu kontrol et ve oluştur
    const reservationTableCheck = await query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = $1 
        AND table_name = 'reservations'
      )
    `, [schema]);

    if (!reservationTableCheck.rows[0]?.exists) {
      await query(`
        CREATE TABLE ${schema}.reservations (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          listing_id UUID REFERENCES ${schema}.listings(id) ON DELETE CASCADE,
          user_id UUID REFERENCES ${schema}.users(id) ON DELETE CASCADE,
          business_owner_id UUID REFERENCES ${schema}.users(id) ON DELETE CASCADE,
          reservation_date DATE NOT NULL,
          reservation_time TIME NOT NULL,
          first_name VARCHAR(255) NOT NULL,
          last_name VARCHAR(255) NOT NULL,
          phone VARCHAR(50) NOT NULL,
          status VARCHAR(20) DEFAULT 'pending',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
    }

    // Rezervasyonu kaydet
    const reservationResult = await query(
      `INSERT INTO ${schema}.reservations (
        listing_id, user_id, business_owner_id, reservation_date, reservation_time,
        first_name, last_name, phone, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending')
      RETURNING *`,
      [listingId, decoded.userId, businessOwnerId, date, time, firstName, lastName, phone]
    );

    const reservation = reservationResult.rows[0];

    // İşletme sahibine bildirim gönder
    try {
      await createNotification(
        businessOwnerId,
        'business_reservation',
        'Yeni Rezervasyon Talebi',
        `${firstName} ${lastName} adlı müşteri ${date} tarihinde ${time} saatinde rezervasyon talebinde bulundu. Telefon: ${phone}`,
        'info',
        listingId
      );

      // Socket.io ile bildirim gönder
      const io = getIO();
      if (io) {
        io.to(`user_${businessOwnerId}`).emit('new-notification', {
          type: 'business_reservation',
          title: 'Yeni Rezervasyon Talebi',
          message: `${firstName} ${lastName} adlı müşteri ${date} tarihinde ${time} saatinde rezervasyon talebinde bulundu.`,
          listingId: listingId,
          reservationId: reservation.id
        });
      }
    } catch (notificationError) {
      console.error('Bildirim gönderme hatası:', notificationError);
      // Bildirim hatası kritik değil, devam et
    }

    res.json({
      success: true,
      reservation: reservation,
      message: 'Rezervasyon talebiniz başarıyla gönderildi'
    });
  } catch (error) {
    console.error('Rezervasyon oluşturma hatası:', error);
    res.status(500).json({ error: 'Rezervasyon oluşturulurken hata oluştu', details: error.message });
  }
});

// İşletme sahibinin rezervasyonlarını getir
router.get('/reservations', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    console.log('🔍 Rezervasyonlar getiriliyor, userId:', userId);

    // Rezervasyon tablosunu kontrol et
    const reservationTableCheck = await query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = $1 
        AND table_name = 'reservations'
      )
    `, [schema]);

    if (!reservationTableCheck.rows[0]?.exists) {
      console.log('⚠️ Rezervasyon tablosu bulunamadı');
      return res.json({ reservations: [] });
    }

    // İşletme sahibinin rezervasyonlarını getir (business_owner_id = userId)
    // VE kullanıcının yaptığı rezervasyonları getir (user_id = userId)
    const reservationsResult = await query(`
      SELECT 
        r.*,
        l.title as listing_title,
        l.image_url as listing_image,
        u.display_name as user_display_name,
        u.photo_url as user_photo_url,
        bl.business_name,
        owner.display_name as business_owner_name
      FROM ${schema}.reservations r
      LEFT JOIN ${schema}.listings l ON r.listing_id = l.id
      LEFT JOIN ${schema}.users u ON r.user_id = u.id
      LEFT JOIN ${schema}.business_listings bl ON r.listing_id = bl.listing_id
      LEFT JOIN ${schema}.users owner ON r.business_owner_id = owner.id
      WHERE r.business_owner_id::text = $1::text OR r.user_id::text = $1::text
      ORDER BY r.created_at DESC
    `, [userId]);

    console.log('✅ Bulunan rezervasyon sayısı:', reservationsResult.rows.length);
    res.json({ reservations: reservationsResult.rows });
  } catch (error) {
    console.error('Rezervasyonları getirme hatası:', error);
    res.status(500).json({ error: 'Rezervasyonlar getirilirken hata oluştu', details: error.message });
  }
});

// Rezervasyon onayla
router.patch('/reservations/:id/approve', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const reservationId = req.params.id;

    // Rezervasyonu bul ve kontrol et
    const reservationResult = await query(`
      SELECT r.*, l.title as listing_title
      FROM ${schema}.reservations r
      LEFT JOIN ${schema}.listings l ON r.listing_id = l.id
      WHERE r.id = $1 AND r.business_owner_id = $2
    `, [reservationId, userId]);

    if (reservationResult.rows.length === 0) {
      return res.status(404).json({ error: 'Rezervasyon bulunamadı veya yetkiniz yok' });
    }

    const reservation = reservationResult.rows[0];

    // Rezervasyonu onayla
    const updateResult = await query(`
      UPDATE ${schema}.reservations
      SET status = 'confirmed'
      WHERE id = $1
      RETURNING *
    `, [reservationId]);

    const updatedReservation = updateResult.rows[0];

    // Kullanıcıya bildirim gönder
    try {
      const { createNotification } = await import('./notifications.js');
      await createNotification(
        reservation.user_id,
        'reservation_confirmed',
        'Rezervasyonunuz Onaylandı',
        `${reservation.listing_title} için ${reservation.reservation_date} tarihinde ${reservation.reservation_time} saatindeki rezervasyonunuz onaylandı.`,
        'success',
        reservation.listing_id
      );

      // Socket.io ile bildirim gönder
      const io = getIO();
      if (io) {
        io.to(`user_${reservation.user_id}`).emit('new-notification', {
          type: 'reservation_confirmed',
          title: 'Rezervasyonunuz Onaylandı',
          message: `${reservation.listing_title} için ${reservation.reservation_date} tarihinde ${reservation.reservation_time} saatindeki rezervasyonunuz onaylandı.`,
          listingId: reservation.listing_id,
          reservationId: reservation.id
        });
      }
    } catch (notificationError) {
      console.error('Bildirim gönderme hatası:', notificationError);
      // Bildirim hatası kritik değil, devam et
    }

    res.json({
      success: true,
      reservation: updatedReservation,
      message: 'Rezervasyon başarıyla onaylandı'
    });
  } catch (error) {
    console.error('Rezervasyon onaylama hatası:', error);
    res.status(500).json({ error: 'Rezervasyon onaylanırken hata oluştu', details: error.message });
  }
});

export default router;





