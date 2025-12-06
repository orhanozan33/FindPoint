import express from 'express';
import { query, getSchema } from '../database.js';
import jwt from 'jsonwebtoken';
import { getIO } from '../socket.js';
import { enrichListingsWithTranslations, enrichCategoriesWithTranslations, enrichListingWithTranslations } from '../utils/translations.js';

const router = express.Router();
const schema = getSchema();
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Tüm ilanları getir
router.get('/', async (req, res) => {
  try {
    const { category, status, includeSold, minPrice, maxPrice, city, lat, lng, radius, search, subcategory, bedrooms, bathrooms, parking, laundry, petFriendly, furnished, utilities, brand, model, year, fuel, transmission, electronicsBrand, electronicsModel, ram, storage, screenSize, color, condition, userId, language } = req.query;
    
    // Debug: Arama parametresi kontrolü
    console.log('🔍 Arama parametresi:', search);
    console.log('🔍 Status parametresi:', status);
    
    // Token'dan userId'yi al (eğer query'de yoksa)
    let filterUserId = userId;
    if (!filterUserId) {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (token) {
        try {
          const decoded = jwt.verify(token, JWT_SECRET);
          filterUserId = decoded.userId;
        } catch (error) {
          // Token geçersizse devam et
        }
      }
    }

    let sql = `
      SELECT 
        l.*,
        l.subcategory as subcategory,
        c.name as category_name,
        c.slug as category_slug,
        c.icon as category_icon,
        c.color as category_color,
        u.display_name as user_display_name,
        u.phone as user_phone,
        u.photo_url as user_photo_url,
        ld.details,
        bl.id as business_id,
        bl.business_name,
        bl.business_type,
        bl.business_data,
        bl.is_approved as business_is_approved
      FROM ${schema}.listings l
      LEFT JOIN ${schema}.categories c ON l.category_id = c.id
      LEFT JOIN ${schema}.users u ON l.user_id = u.id
      LEFT JOIN ${schema}.listing_details ld ON l.id = ld.listing_id
      LEFT JOIN ${schema}.business_listings bl ON l.id = bl.listing_id
      WHERE 1=1
    `;

    const params = [];
    let paramIndex = 1;

    // userId filtresi (kullanıcının kendi ilanları için)
    if (req.query.userId === 'me') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (token) {
        try {
          const decoded = jwt.verify(token, JWT_SECRET);
          sql += ` AND l.user_id = $${paramIndex++}`;
          params.push(decoded.userId);
          // Kullanıcının kendi ilanları için işletme ilanlarını filtrele (sadece normal ilanlar)
          sql += ` AND bl.id IS NULL`;
        } catch (error) {
          // Token geçersizse devam et
        }
      }
    }

    if (category) {
      if (category === 'isletme') {
        // İşletme kategorisi seçildiğinde sadece işletme ilanlarını göster
        sql += ` AND c.slug = $${paramIndex++} AND bl.id IS NOT NULL`;
        params.push(category);
        console.log(`🔍 İşletme kategorisi filtresi uygulandı`);
      } else {
        // Diğer kategoriler için normal ilanları göster (işletme ilanlarını filtrele)
        sql += ` AND c.slug = $${paramIndex++} AND bl.id IS NULL`;
        params.push(category);
        console.log(`🔍 Kategori filtresi uygulandı: ${category}`);
      }
    } else {
      // Kategori seçilmediğinde (Tümü - Ana Sayfa), belirli kategorileri filtrele
      // Personel Arayanlar, İş Arayanlar ve İşletme kategorileri ana sayfada gösterilmez
      // Sadece kullanıcı bu kategorileri seçtiğinde gösterilir
      // NOT: Arama yapıldığında da bu filtreleme geçerli olmalı (eğer kategori seçilmemişse)
      // c.slug NULL kontrolü ekle - daha kesin filtreleme
      sql += ` AND bl.id IS NULL AND c.slug IS NOT NULL AND c.slug NOT IN ('eleman-arayanlar', 'is-arayanlar', 'isletme')`;
      console.log(`🔍 Kategori seçilmedi, Personel Arayanlar, İş Arayanlar ve İşletme kategorileri filtrelendi`);
    }

    // userId='me' olduğunda status filtresini ignore et (kullanıcının kendi ilanları için tüm status'ler)
    if (req.query.userId === 'me') {
      // Kullanıcının kendi ilanları için tüm status'leri göster
      // Status filtresi uygulanmaz
    } else if (status) {
      sql += ` AND l.status = $${paramIndex++}`;
      params.push(status);
    } else if (search) {
      // Arama yapıldığında tüm ilanları göster (sold dahil)
      // Status filtresi uygulanmaz
    } else {
      // Normal liste görünümü için sadece aktif ve rezerve ilanları göster, satılan ilanları gösterme
      // Rezerve ilanları da göster (reserved_until NULL olsa bile)
      // İşletme ilanları için: is_approved = true olanları göster
      sql += ` AND (
        (l.status = 'active' OR (l.status = 'reserved' AND (l.reserved_until IS NULL OR l.reserved_until > NOW())))
        OR (bl.is_approved = true AND l.status = 'active')
      )`;
    }

    if (minPrice) {
      sql += ` AND l.price >= $${paramIndex++}`;
      params.push(parseFloat(minPrice));
    }

    if (maxPrice) {
      sql += ` AND l.price <= $${paramIndex++}`;
      params.push(parseFloat(maxPrice));
    }

    if (req.query.province) {
      sql += ` AND LOWER(l.province) = LOWER($${paramIndex++})`;
      params.push(req.query.province);
    }
    if (city) {
      sql += ` AND LOWER(l.city) = LOWER($${paramIndex++})`;
      params.push(city);
    }

    if (search && search.trim()) {
      // Arama sorgusu rezerve ilanları da içermeli, bu yüzden status filtresinden sonra uygulanıyor
      // Arama terimini normalize et (boşlukları temizle, küçük harfe çevir)
      const searchTerm = search.trim().toLowerCase();
      
      // Kategori eşleştirme: Arama terimine göre kategori slug'unu belirle
      const categoryMapping = {
        'araba': 'araba',
        'araç': 'araba',
        'otomobil': 'araba',
        'arac': 'araba',
        'konut': 'konut',
        'ev': 'konut',
        'daire': 'konut',
        'apartman': 'konut',
        'elektronik': 'elektronik',
        'elektronik eşya': 'elektronik',
        'beyaz eşya': 'beyaz-esya',
        'beyazesya': 'beyaz-esya',
        'beyaz eşyalar': 'beyaz-esya',
        'giyim': 'giyim',
        'kıyafet': 'giyim',
        'kiyafet': 'giyim',
        'gömlek': 'giyim',
        'pantolon': 'giyim',
        'mobilya': 'mobilya',
        'mobilyalar': 'mobilya',
        'koltuk': 'mobilya',
        'masa': 'mobilya',
        'işletme': 'isletme',
        'iş yeri': 'isletme',
        'is yeri': 'isletme',
        'işyeri': 'isletme',
      };
      
      // Arama terimine göre kategori slug'unu bul
      const matchedCategorySlug = categoryMapping[searchTerm];
      
      // Eğer kategori eşleşmesi varsa, o kategorideki tüm ilanları getir
      // Ayrıca normal arama da yap (title, description, vb.)
      // NOT: Eğer kategori seçilmemişse, ana sayfa filtresi (eleman-arayanlar, is-arayanlar, isletme) hala geçerli
      if (matchedCategorySlug) {
        sql += ` AND (
          c.slug = $${paramIndex} OR
          LOWER(l.title) LIKE $${paramIndex + 1} OR
          LOWER(l.description) LIKE $${paramIndex + 1} OR
          LOWER(COALESCE(l.subcategory, '')) LIKE $${paramIndex + 1} OR
          LOWER(COALESCE(c.name, '')) LIKE $${paramIndex + 1} OR
          LOWER(COALESCE(c.slug, '')) LIKE $${paramIndex + 1} OR
          (ld.details IS NOT NULL AND LOWER(ld.details::text) LIKE $${paramIndex + 1})
        )`;
        params.push(matchedCategorySlug);
        params.push(`%${searchTerm}%`);
        paramIndex += 2;
      } else {
        // Normal arama (kategori eşleşmesi yoksa)
        // NOT: Eğer kategori seçilmemişse, ana sayfa filtresi (eleman-arayanlar, is-arayanlar, isletme) hala geçerli
        sql += ` AND (
          LOWER(l.title) LIKE $${paramIndex} OR
          LOWER(l.description) LIKE $${paramIndex} OR
          LOWER(COALESCE(l.subcategory, '')) LIKE $${paramIndex} OR
          LOWER(COALESCE(c.name, '')) LIKE $${paramIndex} OR
          LOWER(COALESCE(c.slug, '')) LIKE $${paramIndex} OR
          (ld.details IS NOT NULL AND LOWER(ld.details::text) LIKE $${paramIndex})
        )`;
        params.push(`%${searchTerm}%`);
        paramIndex += 1;
      }
    }
    
    // Debug için SQL ve params logla
    console.log('🔍 Arama SQL:', sql);
    console.log('🔍 Arama Params:', params);

    if (subcategory) {
      sql += ` AND LOWER(l.subcategory) = LOWER($${paramIndex++})`;
      params.push(subcategory);
    }

    if (bedrooms) {
      if (bedrooms === '5') {
        sql += ` AND l.bedrooms >= $${paramIndex++}`;
        params.push(5);
      } else {
        sql += ` AND l.bedrooms = $${paramIndex++}`;
        params.push(parseInt(bedrooms));
      }
    }

    if (bathrooms) {
      if (bathrooms === '4') {
        sql += ` AND l.bathrooms >= $${paramIndex++}`;
        params.push(4);
      } else {
        sql += ` AND l.bathrooms = $${paramIndex++}`;
        params.push(parseInt(bathrooms));
      }
    }

    if (parking) {
      sql += ` AND COALESCE(l.details->>'parking', '') = $${paramIndex++}`;
      params.push(parking);
    }

    if (laundry) {
      sql += ` AND COALESCE(l.details->>'laundry', '') = $${paramIndex++}`;
      params.push(laundry);
    }

    if (petFriendly) {
      sql += ` AND COALESCE(l.details->>'petFriendly', '') = $${paramIndex++}`;
      params.push(petFriendly);
    }

    if (furnished) {
      sql += ` AND COALESCE(l.details->>'furnished', '') = $${paramIndex++}`;
      params.push(furnished);
    }

    if (utilities) {
      sql += ` AND COALESCE(l.details->>'utilities', '') = $${paramIndex++}`;
      params.push(utilities);
    }

    if (brand) {
      sql += ` AND COALESCE(l.details->>'brand', '') = $${paramIndex++}`;
      params.push(brand);
    }

    if (model) {
      sql += ` AND COALESCE(l.details->>'model', '') = $${paramIndex++}`;
      params.push(model);
    }

    if (year) {
      const yearNum = parseInt(year);
      if (!isNaN(yearNum)) {
        sql += ` AND l.year = $${paramIndex++}`;
        params.push(yearNum);
      }
    }

    if (fuel) {
      sql += ` AND COALESCE(l.details->>'fuel', '') = $${paramIndex++}`;
      params.push(String(fuel)); // String olarak garanti et
    }

    if (transmission) {
      sql += ` AND COALESCE(l.details->>'transmission', '') = $${paramIndex++}`;
      params.push(transmission);
    }

    if (electronicsBrand) {
      sql += ` AND COALESCE(l.details->>'electronicsBrand', '') = $${paramIndex++}`;
      params.push(electronicsBrand);
    }

    if (electronicsModel) {
      sql += ` AND COALESCE(l.details->>'electronicsModel', '') = $${paramIndex++}`;
      params.push(electronicsModel);
    }

    if (ram) {
      sql += ` AND COALESCE(l.details->>'ram', '') = $${paramIndex++}`;
      params.push(ram);
    }

    if (storage) {
      sql += ` AND COALESCE(l.details->>'storage', '') = $${paramIndex++}`;
      params.push(storage);
    }

    if (screenSize) {
      sql += ` AND COALESCE(l.details->>'screenSize', '') = $${paramIndex++}`;
      params.push(screenSize);
    }

    if (color) {
      sql += ` AND COALESCE(l.details->>'color', '') = $${paramIndex++}`;
      params.push(color);
    }

    if (condition) {
      sql += ` AND COALESCE(l.details->>'condition', '') = $${paramIndex++}`;
      params.push(condition);
    }

    // Konum bazlı filtreleme (radius) - İşletme ilanları için uygulanmaz
    if (lat && lng && radius) {
      const latNum = parseFloat(lat);
      const lngNum = parseFloat(lng);
      const radiusKm = parseFloat(radius);
      
      // Haversine formülü ile mesafe hesaplama
      // İşletme ilanları için radius filtresini uygulama (bl.id IS NULL kontrolü ile)
      sql += ` AND (
        bl.id IS NOT NULL
        OR (
          6371 * acos(
            cos(radians($${paramIndex})) * 
            cos(radians(l.latitude)) * 
            cos(radians(l.longitude) - radians($${paramIndex + 1})) + 
            sin(radians($${paramIndex})) * 
            sin(radians(l.latitude))
          ) <= $${paramIndex + 2}
        )
      )`;
      params.push(latNum, lngNum, radiusKm);
      paramIndex += 3;
    }

    sql += ` ORDER BY l.created_at DESC`;

    // Debug: İşletme ilanlarını kontrol et (gerçek sorguyla aynı koşulları kullan)
    if (category === 'isletme') {
      const debugCheck = await query(
        `SELECT 
          bl.id as business_id,
          bl.is_approved,
          bl.business_name,
          l.id as listing_id,
          l.status as listing_status,
          c.slug as category_slug
        FROM ${schema}.listings l
        LEFT JOIN ${schema}.categories c ON l.category_id = c.id
        LEFT JOIN ${schema}.business_listings bl ON l.id = bl.listing_id
        WHERE c.slug = $1
          AND (
            (l.status = 'active' OR (l.status = 'reserved' AND (l.reserved_until IS NULL OR l.reserved_until > NOW())))
            OR (bl.is_approved = true AND l.status = 'active')
          )
        LIMIT 5`,
        [category]
      );
      console.log('🔍 Debug - Gerçek sorgu ile onaylanmış işletme ilanları:', debugCheck.rows.length);
      if (debugCheck.rows.length > 0) {
        console.log('🔍 Debug - Örnek işletme ilanı:', debugCheck.rows[0]);
      } else {
        // Neden bulunamadığını kontrol et
        const debugCheck2 = await query(
          `SELECT 
            bl.id as business_id,
            bl.is_approved,
            bl.business_name,
            l.id as listing_id,
            l.status as listing_status,
            c.slug as category_slug,
            c.id as category_id,
            l.category_id as listing_category_id
          FROM ${schema}.listings l
          LEFT JOIN ${schema}.categories c ON l.category_id = c.id
          LEFT JOIN ${schema}.business_listings bl ON l.id = bl.listing_id
          WHERE bl.is_approved = true
          LIMIT 5`,
          []
        );
        console.log('🔍 Debug - Tüm onaylanmış işletme ilanları (kategori filtresi olmadan):', debugCheck2.rows.length);
        if (debugCheck2.rows.length > 0) {
          console.log('🔍 Debug - Örnek (kategori filtresi olmadan):', debugCheck2.rows[0]);
        }
      }
    }

    // Debug: SQL sorgusunu logla (hata ayıklama için)
    console.log('🔍 SQL sorgusu:', sql.substring(0, 300) + '...');
    console.log('🔍 SQL parametre sayısı:', params.length);
    console.log('🔍 İlk 5 parametre:', params.slice(0, 5));
    
    const result = await query(sql, params);
    
    // Debug: Sonuç sayısı ve status dağılımı
    console.log('📊 Toplam ilan sayısı:', result.rows.length);
    if (category === 'isletme' && result.rows.length === 0) {
      console.log('⚠️ Ana sorgu 0 sonuç döndürdü ama debug sorgusu 1 sonuç buldu!');
      // İlk satırı kontrol et
      if (result.rows.length === 0) {
        console.log('⚠️ result.rows boş!');
      }
    }
    const statusCounts = result.rows.reduce((acc, listing) => {
      acc[listing.status] = (acc[listing.status] || 0) + 1;
      return acc;
    }, {});
    console.log('📊 Status dağılımı:', statusCounts);
    
    // İşletme ilanlarını say
    const businessListings = result.rows.filter(listing => listing.business_is_approved === true);
    console.log('📊 Onaylanmış işletme ilanı sayısı:', businessListings.length);
    if (businessListings.length > 0) {
      console.log('📊 İşletme ilanları örnek:', businessListings.slice(0, 2).map(l => ({
        id: l.id,
        business_name: l.business_name,
        is_approved: l.business_is_approved,
        status: l.status,
        category_slug: l.category_slug
      })));
    }
    
    const listings = result.rows.map(listing => {
      // İşletme ilanı için business_data'yı details'e ekle
      let details = listing.details || {};
      if (listing.business_data) {
        try {
          let businessData;
          if (typeof listing.business_data === 'string') {
            try {
              businessData = JSON.parse(listing.business_data);
            } catch (parseError) {
              console.error('Business data JSON parse error:', parseError);
              console.error('Business data string:', listing.business_data);
              businessData = {};
            }
          } else {
            businessData = listing.business_data;
          }
          details = {
            ...details,
            businessData: businessData || {},
            business_name: listing.business_name,
            business_type: listing.business_type,
            business_is_approved: listing.business_is_approved
          };
        } catch (e) {
          console.error('Business data parse error:', e);
          console.error('Error stack:', e.stack);
          // Hata olsa bile devam et, boş businessData ile
          details = {
            ...details,
            businessData: {},
            business_name: listing.business_name,
            business_type: listing.business_type,
            business_is_approved: listing.business_is_approved
          };
        }
      }
      
      return {
        id: listing.id,
        userId: listing.user_id,
        category: listing.category_slug || listing.category_name?.toLowerCase(),
        category_slug: listing.category_slug, // category_slug ekle
        categoryName: listing.category_name,
        categoryIcon: listing.category_icon,
        categoryColor: listing.category_color,
        title: listing.business_name || listing.title, // İşletme ilanı için business_name kullan
        description: listing.description,
        price: parseFloat(listing.price),
        position: listing.latitude && listing.longitude 
          ? [parseFloat(listing.latitude), parseFloat(listing.longitude)] 
          : null,
        latitude: listing.latitude ? parseFloat(listing.latitude) : null,
        longitude: listing.longitude ? parseFloat(listing.longitude) : null,
        address: listing.address,
        city: listing.city,
        province: listing.province,
        postalCode: listing.postal_code,
        subcategory: listing.subcategory || null, // subcategory ekle
        image: listing.image,
        images: (() => {
          try {
            if (Array.isArray(listing.images)) return listing.images;
            if (listing.images) {
              const parsed = typeof listing.images === 'string' ? JSON.parse(listing.images) : listing.images;
              return Array.isArray(parsed) ? parsed : [];
            }
            return [];
          } catch (e) {
            console.error('Images parse error:', e);
            return [];
          }
        })(),
        videos: (() => {
          try {
            if (Array.isArray(listing.videos)) return listing.videos;
            if (listing.videos) {
              const parsed = typeof listing.videos === 'string' ? JSON.parse(listing.videos) : listing.videos;
              return Array.isArray(parsed) ? parsed : [];
            }
            return [];
          } catch (e) {
            console.error('Videos parse error:', e);
            return [];
          }
        })(),
        status: listing.status,
        reserved_until: listing.reserved_until,
        reserved_by: listing.reserved_by,
        views: listing.views,
        listingType: listing.listing_type,
        propertyType: listing.property_type,
        bedrooms: listing.bedrooms,
        bathrooms: listing.bathrooms,
        sqft: listing.sqft,
        mileage: listing.mileage,
        year: listing.year,
        showPhone: listing.show_phone,
        userPhone: listing.user_phone,
        userDisplayName: listing.user_display_name,
        userPhotoURL: listing.user_photo_url,
        details: details,
        subcategory: listing.subcategory, // Alt kategori
        business_id: listing.business_id, // business_listings tablosundaki id
        business_name: listing.business_name, // İşletme adı
        business_type: listing.business_type, // İşletme tipi
        createdAt: listing.created_at,
        created_at: listing.created_at,
        updatedAt: listing.updated_at
      };
    });

    // Çeviri desteği ekle (hata durumunda orijinal listings'i döndür)
    if (listings && listings.length > 0) {
      try {
        const targetLang = language || 'en';
        const enrichedListings = await enrichListingsWithTranslations(listings, targetLang);
        // Eğer enrichedListings boş veya undefined ise orijinal listings'i döndür
        if (enrichedListings && enrichedListings.length > 0) {
          res.json(enrichedListings);
        } else {
          console.warn('⚠️ Çeviri sonucu boş, orijinal listings döndürülüyor');
          res.json(listings);
        }
      } catch (translationError) {
        console.error('❌ Çeviri hatası (orijinal listings döndürülüyor):', translationError);
        // Çeviri hatası olsa bile orijinal listings'i döndür
        res.json(listings);
      }
    } else {
      // Listings zaten boşsa direkt döndür
      res.json(listings || []);
    }
  } catch (error) {
    console.error('❌ Error fetching listings:', error);
    console.error('❌ Error stack:', error.stack);
    console.error('❌ Error message:', error.message);
    res.status(500).json({ 
      error: 'İlanlar yüklenirken hata oluştu',
      message: error.message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Tek ilan getir
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { language } = req.query;

    const result = await query(`
      SELECT 
        l.*,
        l.subcategory as subcategory,
        c.name as category_name,
        c.slug as category_slug,
        c.icon as category_icon,
        c.color as category_color,
        u.display_name as user_display_name,
        u.phone as user_phone,
        u.photo_url as user_photo_url,
        ld.details,
        bl.id as business_id,
        bl.business_name,
        bl.business_type,
        bl.is_approved as business_is_approved
      FROM ${schema}.listings l
      LEFT JOIN ${schema}.categories c ON l.category_id = c.id
      LEFT JOIN ${schema}.users u ON l.user_id = u.id
      LEFT JOIN ${schema}.listing_details ld ON l.id = ld.listing_id
      LEFT JOIN ${schema}.business_listings bl ON l.id = bl.listing_id
      WHERE l.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'İlan bulunamadı' });
    }

    const listing = result.rows[0];

    // Görüntülenme sayısını artır
    await query(`
      UPDATE ${schema}.listings 
      SET views = views + 1 
      WHERE id = $1
    `, [id]);

    const listingObj = {
      id: listing.id,
      userId: listing.user_id,
      category: listing.category_slug || listing.category_name?.toLowerCase(),
      category_slug: listing.category_slug, // category_slug ekle
      categoryName: listing.category_name,
      categoryIcon: listing.category_icon,
      categoryColor: listing.category_color,
      title: listing.title,
      description: listing.description,
      price: parseFloat(listing.price),
      subcategory: listing.subcategory || null, // subcategory ekle
      position: listing.latitude && listing.longitude 
        ? [parseFloat(listing.latitude), parseFloat(listing.longitude)] 
        : null,
      latitude: listing.latitude ? parseFloat(listing.latitude) : null,
      longitude: listing.longitude ? parseFloat(listing.longitude) : null,
      address: listing.address,
      city: listing.city,
      province: listing.province,
      postalCode: listing.postal_code,
      image: listing.image,
      images: Array.isArray(listing.images) ? listing.images : (listing.images ? JSON.parse(listing.images) : []),
      videos: Array.isArray(listing.videos) ? listing.videos : (listing.videos ? JSON.parse(listing.videos) : []),
      status: listing.status,
      reserved_until: listing.reserved_until,
      reserved_by: listing.reserved_by,
      views: listing.views + 1,
      listingType: listing.listing_type,
      propertyType: listing.property_type,
      bedrooms: listing.bedrooms,
      bathrooms: listing.bathrooms,
      sqft: listing.sqft,
      mileage: listing.mileage,
      year: listing.year,
      showPhone: listing.show_phone,
      userPhone: listing.user_phone,
      userDisplayName: listing.user_display_name,
      userPhotoURL: listing.user_photo_url,
      details: listing.details || {},
      subcategory: listing.subcategory || null,
      business_id: listing.business_id,
      business_name: listing.business_name,
      business_type: listing.business_type,
      category_name: listing.category_name,
      createdAt: listing.created_at,
      created_at: listing.created_at,
      updatedAt: listing.updated_at
    };

    // Çeviri desteği ekle
    try {
      const targetLang = language || 'en';
      const enrichedListing = await enrichListingWithTranslations(listingObj, targetLang);
      res.json(enrichedListing);
    } catch (translationError) {
      console.error('❌ Çeviri hatası (orijinal listing döndürülüyor):', translationError);
      res.json(listingObj);
    }
  } catch (error) {
    console.error('Error fetching listing:', error);
    res.status(500).json({ error: error.message });
  }
});

// Yeni ilan oluştur
router.post('/', async (req, res) => {
  try {
    const listingData = req.body;

    // Token'dan userId'yi al
    let userId = null;
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        userId = decoded.userId;
      } catch (error) {
        console.error('Token verification error:', error);
      }
    }

    // Kategori ID'sini kontrol et
    let categoryId = listingData.categoryId;
    
    // Eğer categoryId yoksa, slug ile bul
    if (!categoryId && listingData.category) {
      const categoryResult = await query(`
        SELECT id FROM ${schema}.categories WHERE slug = $1
      `, [listingData.category]);

      if (categoryResult.rows.length === 0) {
        return res.status(400).json({ error: 'Geçersiz kategori' });
      }

      categoryId = categoryResult.rows[0].id;
    }

    if (!categoryId) {
      return res.status(400).json({ error: 'Kategori ID gerekli' });
    }

    const result = await query(`
      INSERT INTO ${schema}.listings (
        user_id, category_id, title, description, price,
        latitude, longitude, address, city, province, postal_code,
        image, images, videos, status, listing_type, property_type,
        subcategory, bedrooms, bathrooms, sqft, mileage, year, show_phone
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24
      ) RETURNING *
    `, [
      userId || listingData.userId || null,
      categoryId,
      listingData.title,
      listingData.description || '',
      listingData.price || 0,
      listingData.latitude || listingData.position?.[0] || null,
      listingData.longitude || listingData.position?.[1] || null,
      listingData.address || '',
      listingData.city || '',
      listingData.province || '',
      listingData.postal_code || listingData.postalCode || '',
      listingData.image || (listingData.images && listingData.images.length > 0 ? listingData.images[0] : ''),
      JSON.stringify(listingData.images || []),
      JSON.stringify(listingData.videos || []),
      listingData.status || 'active',
      listingData.listingType || null,
      listingData.propertyType || null,
      listingData.subcategory || null,
      listingData.bedrooms || listingData.details?.bedrooms || null,
      listingData.bathrooms || listingData.details?.bathrooms || null,
      listingData.sqft || null,
      listingData.mileage || null,
      listingData.year || listingData.details?.year || null,
      listingData.showPhone !== undefined ? listingData.showPhone : true
    ]);

    const listing = result.rows[0];

    // Details kaydet
    if (listingData.details && Object.keys(listingData.details).length > 0) {
      await query(`
        INSERT INTO ${schema}.listing_details (listing_id, details)
        VALUES ($1, $2)
        ON CONFLICT (listing_id) 
        DO UPDATE SET details = $2, updated_at = CURRENT_TIMESTAMP
      `, [listing.id, JSON.stringify(listingData.details)]);
    }

    const responseData = {
      id: listing.id,
      userId: listing.user_id,
      category: listingData.category,
      title: listing.title,
      description: listing.description,
      price: parseFloat(listing.price),
      position: listing.latitude && listing.longitude 
        ? [parseFloat(listing.latitude), parseFloat(listing.longitude)] 
        : null,
      address: listing.address,
      city: listing.city,
      image: listing.image,
      images: Array.isArray(listing.images) ? listing.images : JSON.parse(listing.images || '[]'),
      status: listing.status,
      createdAt: listing.created_at
    };
    
    // Socket.io ile yeni ilan event'i gönder
    try {
      const io = getIO();
      io.emit('new-listing', responseData);
      console.log('📋 Yeni ilan socket event gönderildi:', listing.id);
    } catch (socketError) {
      console.error('Socket.io event gönderme hatası:', socketError);
    }
    
    res.status(201).json(responseData);
  } catch (error) {
    console.error('Error creating listing:', error);
    res.status(500).json({ error: error.message || 'İlan oluşturulurken hata oluştu' });
  }
});

// İlan güncelle
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const listingData = req.body;

    // Token'dan userId'yi al
    let userId = null;
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        userId = decoded.userId;
      } catch (error) {
        return res.status(401).json({ error: 'Geçersiz token' });
      }
    }

    // İlanın sahibi kontrolü
    const existingListing = await query(`
      SELECT user_id FROM ${schema}.listings WHERE id = $1
    `, [id]);

    if (existingListing.rows.length === 0) {
      return res.status(404).json({ error: 'İlan bulunamadı' });
    }

    if (existingListing.rows[0].user_id !== userId) {
      return res.status(403).json({ error: 'Bu ilanı düzenleme yetkiniz yok' });
    }

    // Kategori ID'sini kontrol et
    let categoryId = listingData.categoryId;
    if (!categoryId && listingData.category) {
      const categoryResult = await query(`
        SELECT id FROM ${schema}.categories WHERE slug = $1
      `, [listingData.category]);
      if (categoryResult.rows.length > 0) {
        categoryId = categoryResult.rows[0].id;
      }
    }

    // İlanı güncelle
    await query(`
      UPDATE ${schema}.listings SET
        category_id = COALESCE($1, category_id),
        title = COALESCE($2, title),
        description = COALESCE($3, description),
        price = COALESCE($4, price),
        latitude = COALESCE($5, latitude),
        longitude = COALESCE($6, longitude),
        address = COALESCE($7, address),
        city = COALESCE($8, city),
        province = COALESCE($9, province),
        postal_code = COALESCE($10, postal_code),
        image = COALESCE($11, image),
        images = COALESCE($12, images),
        subcategory = COALESCE($13, subcategory),
        bedrooms = COALESCE($14, bedrooms),
        bathrooms = COALESCE($15, bathrooms),
        year = COALESCE($16, year),
        show_phone = COALESCE($17, show_phone),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $18
    `, [
      categoryId,
      listingData.title,
      listingData.description,
      listingData.price,
      listingData.latitude || listingData.position?.[0],
      listingData.longitude || listingData.position?.[1],
      listingData.address,
      listingData.city,
      listingData.province,
      listingData.postal_code || listingData.postalCode,
      listingData.image || (listingData.images && listingData.images.length > 0 ? listingData.images[0] : null),
      listingData.images ? JSON.stringify(listingData.images) : null,
      listingData.subcategory,
      listingData.bedrooms || listingData.details?.bedrooms ? parseInt(listingData.bedrooms || listingData.details?.bedrooms) : null,
      listingData.bathrooms || listingData.details?.bathrooms ? parseInt(listingData.bathrooms || listingData.details?.bathrooms) : null,
      listingData.year || listingData.details?.year ? parseInt(listingData.year || listingData.details?.year) : null,
      listingData.showPhone !== undefined ? listingData.showPhone : true,
      id
    ]);

    // Details güncelle
    if (listingData.details && Object.keys(listingData.details).length > 0) {
      await query(`
        INSERT INTO ${schema}.listing_details (listing_id, details)
        VALUES ($1, $2)
        ON CONFLICT (listing_id) 
        DO UPDATE SET details = $2, updated_at = CURRENT_TIMESTAMP
      `, [id, JSON.stringify(listingData.details)]);
    }

    // Socket.io ile ilan güncelleme event'i gönder
    try {
      const io = getIO();
      // Güncellenmiş ilanı getir
      const updatedListingResult = await query(`
        SELECT l.*, c.slug as category_slug
        FROM ${schema}.listings l
        LEFT JOIN ${schema}.categories c ON l.category_id = c.id
        WHERE l.id = $1
      `, [id]);
      
      if (updatedListingResult.rows.length > 0) {
        const updatedListing = updatedListingResult.rows[0];
        const listingData = {
          id: updatedListing.id,
          userId: updatedListing.user_id,
          category: updatedListing.category_slug,
          title: updatedListing.title,
          description: updatedListing.description,
          price: parseFloat(updatedListing.price),
          position: updatedListing.latitude && updatedListing.longitude 
            ? [parseFloat(updatedListing.latitude), parseFloat(updatedListing.longitude)] 
            : null,
          address: updatedListing.address,
          city: updatedListing.city,
          image: updatedListing.image,
          images: Array.isArray(updatedListing.images) ? updatedListing.images : JSON.parse(updatedListing.images || '[]'),
          status: updatedListing.status,
          createdAt: updatedListing.created_at
        };
        io.emit('listing-updated', listingData);
        console.log('📋 İlan güncelleme socket event gönderildi:', id);
      }
    } catch (socketError) {
      console.error('Socket.io event gönderme hatası:', socketError);
    }

    res.json({ message: 'İlan güncellendi', id });
  } catch (error) {
    console.error('Error updating listing:', error);
    console.error('Error stack:', error.stack);
    console.error('Request body:', req.body);
    res.status(500).json({ 
      error: error.message || 'İlan güncellenirken hata oluştu',
      details: error.stack,
      requestData: req.body
    });
  }
});

// İlan sil
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Token'dan userId'yi al
    let userId = null;
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        userId = decoded.userId;
      } catch (error) {
        return res.status(401).json({ error: 'Geçersiz token' });
      }
    }

    // İlanın sahibi kontrolü
    const existingListing = await query(`
      SELECT user_id FROM ${schema}.listings WHERE id = $1
    `, [id]);

    if (existingListing.rows.length === 0) {
      return res.status(404).json({ error: 'İlan bulunamadı' });
    }

    if (existingListing.rows[0].user_id !== userId) {
      return res.status(403).json({ error: 'Bu ilanı silme yetkiniz yok' });
    }

    // İlanı sil (cascade ile listing_details da silinir)
    await query(`
      DELETE FROM ${schema}.listings WHERE id = $1
    `, [id]);

    // Socket.io ile ilan silme event'i gönder
    try {
      const io = getIO();
      io.emit('listing-deleted', id);
      console.log('📋 İlan silme socket event gönderildi:', id);
    } catch (socketError) {
      console.error('Socket.io event gönderme hatası:', socketError);
    }

    res.json({ message: 'İlan silindi' });
  } catch (error) {
    console.error('Error deleting listing:', error);
    res.status(500).json({ error: error.message || 'İlan silinirken hata oluştu' });
  }
});

// Kategorileri getir
router.get('/categories/all', async (req, res) => {
  try {
    const { language } = req.query;
    const result = await query(`
      SELECT * FROM ${schema}.categories ORDER BY sort_order ASC, name ASC
    `);

    const categories = result.rows.map(cat => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      icon: cat.icon,
      color: cat.color
    }));

    // Çeviri desteği ekle
    const targetLang = language || 'en';
    try {
      const enrichedCategories = await enrichCategoriesWithTranslations(categories, targetLang);
      res.json(enrichedCategories);
    } catch (translationError) {
      console.error('❌ Kategori çeviri hatası (orijinal kategoriler döndürülüyor):', translationError);
      // Çeviri hatası olsa bile orijinal kategorileri döndür
      res.json(categories);
    }
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Kategoriler yüklenirken hata oluştu' });
  }
});

export default router;
