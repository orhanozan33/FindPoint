import pkg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pkg;

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'postgres',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

// Schema'yı ayarla
const schema = process.env.DB_SCHEMA || 'uygulama';

// Veritabanı bağlantısını test et
pool.on('connect', () => {
  console.log('✅ PostgreSQL veritabanına bağlandı');
});

pool.on('error', (err) => {
  console.error('❌ PostgreSQL bağlantı hatası:', err);
});

// Schema'yı oluştur ve tabloları hazırla
export const initDatabase = async () => {
  try {
    // Schema oluştur (yoksa)
    await pool.query(`CREATE SCHEMA IF NOT EXISTS ${schema}`);
    console.log(`✅ Schema '${schema}' hazır`);

    // Tabloları oluştur
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ${schema}.categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        slug VARCHAR(100) NOT NULL UNIQUE,
        icon VARCHAR(50),
        color VARCHAR(20),
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Alt kategoriler tablosu
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ${schema}.subcategories (
        id SERIAL PRIMARY KEY,
        category_id INTEGER REFERENCES ${schema}.categories(id) ON DELETE CASCADE,
        name VARCHAR(100) NOT NULL,
        slug VARCHAR(100) NOT NULL,
        group_name VARCHAR(100),
        sort_order INTEGER DEFAULT 0,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(category_id, slug)
      )
    `);
    
    // sort_order kolonunu ekle (eğer yoksa)
    try {
      const columnCheck = await pool.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_schema = $1 AND table_name = 'categories' AND column_name = 'sort_order'
      `, [schema]);
      
      if (columnCheck.rows.length === 0) {
        await pool.query(`ALTER TABLE ${schema}.categories ADD COLUMN sort_order INTEGER DEFAULT 0`);
        // Mevcut kategorilere sıralama numarası ver
        await pool.query(`
          UPDATE ${schema}.categories 
          SET sort_order = id 
          WHERE sort_order IS NULL OR sort_order = 0
        `);
      }
    } catch (error) {
      console.error('Error adding sort_order column:', error);
    }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS ${schema}.listings (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID,
        category_id INTEGER REFERENCES ${schema}.categories(id),
        title VARCHAR(255) NOT NULL,
        description TEXT,
        price DECIMAL(12, 2) NOT NULL,
        latitude DECIMAL(10, 8),
        longitude DECIMAL(11, 8),
        address TEXT,
        city VARCHAR(100),
        province VARCHAR(100),
        postal_code VARCHAR(20),
        image TEXT,
        images JSONB DEFAULT '[]'::jsonb,
        videos JSONB DEFAULT '[]'::jsonb,
        status VARCHAR(20) DEFAULT 'active',
        views INTEGER DEFAULT 0,
        listing_type VARCHAR(50),
        property_type VARCHAR(50),
        subcategory VARCHAR(100),
        bedrooms INTEGER,
        bathrooms INTEGER,
        sqft INTEGER,
        mileage INTEGER,
        year INTEGER,
        show_phone BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // subcategory kolonunu ekle (eğer yoksa)
    try {
      const subcategoryColumnCheck = await pool.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_schema = $1 AND table_name = 'listings' AND column_name = 'subcategory'
      `, [schema]);
      
      if (subcategoryColumnCheck.rows.length === 0) {
        await pool.query(`ALTER TABLE ${schema}.listings ADD COLUMN subcategory VARCHAR(100)`);
        console.log('✅ listings tablosuna subcategory kolonu eklendi.');
      }
    } catch (error) {
      console.error('Error adding subcategory column:', error);
    }

    // reserved_until ve reserved_by kolonlarını ekle (eğer yoksa)
    try {
      const reservedUntilCheck = await pool.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_schema = $1 AND table_name = 'listings' AND column_name = 'reserved_until'
      `, [schema]);
      
      if (reservedUntilCheck.rows.length === 0) {
        await pool.query(`ALTER TABLE ${schema}.listings ADD COLUMN reserved_until TIMESTAMP`);
        console.log('✅ listings tablosuna reserved_until kolonu eklendi.');
      }
    } catch (error) {
      console.error('Error adding reserved_until column:', error);
    }

    try {
      const reservedByCheck = await pool.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_schema = $1 AND table_name = 'listings' AND column_name = 'reserved_by'
      `, [schema]);
      
      if (reservedByCheck.rows.length === 0) {
        await pool.query(`ALTER TABLE ${schema}.listings ADD COLUMN reserved_by UUID REFERENCES ${schema}.users(id) ON DELETE SET NULL`);
        console.log('✅ listings tablosuna reserved_by kolonu eklendi.');
      }
    } catch (error) {
      console.error('Error adding reserved_by column:', error);
    }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS ${schema}.listing_details (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        listing_id UUID REFERENCES ${schema}.listings(id) ON DELETE CASCADE,
        details JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(listing_id)
      )
    `);

    // users tablosuna language kolonunu ekle (eğer yoksa)
    try {
      const languageColumnCheck = await pool.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_schema = $1 AND table_name = 'users' AND column_name = 'language'
      `, [schema]);
      
      if (languageColumnCheck.rows.length === 0) {
        await pool.query(`ALTER TABLE ${schema}.users ADD COLUMN language VARCHAR(10) DEFAULT 'en'`);
        console.log('✅ users tablosuna language kolonu eklendi.');
      }
    } catch (error) {
      console.error('Error adding language column:', error);
    }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS ${schema}.users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255),
        display_name VARCHAR(100),
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        phone VARCHAR(20),
        address TEXT,
        province VARCHAR(100),
        city VARCHAR(100),
        postal_code VARCHAR(20),
        photo_url TEXT,
        role VARCHAR(20) DEFAULT 'user',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // Add new columns if they don't exist
    try {
      const columnCheck = await pool.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_schema = $1 AND table_name = 'users'
      `, [schema]);
      
      const existingColumns = columnCheck.rows.map(r => r.column_name);
      
      if (!existingColumns.includes('first_name')) {
        await pool.query(`ALTER TABLE ${schema}.users ADD COLUMN first_name VARCHAR(100)`);
      }
      if (!existingColumns.includes('last_name')) {
        await pool.query(`ALTER TABLE ${schema}.users ADD COLUMN last_name VARCHAR(100)`);
      }
      if (!existingColumns.includes('address')) {
        await pool.query(`ALTER TABLE ${schema}.users ADD COLUMN address TEXT`);
      }
      if (!existingColumns.includes('province')) {
        await pool.query(`ALTER TABLE ${schema}.users ADD COLUMN province VARCHAR(100)`);
      }
      if (!existingColumns.includes('city')) {
        await pool.query(`ALTER TABLE ${schema}.users ADD COLUMN city VARCHAR(100)`);
      }
      if (!existingColumns.includes('postal_code')) {
        await pool.query(`ALTER TABLE ${schema}.users ADD COLUMN postal_code VARCHAR(20)`);
      }
    } catch (error) {
      console.error('Error adding columns:', error);
    }

    // Index'ler
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_listings_category ON ${schema}.listings(category_id);
      CREATE INDEX IF NOT EXISTS idx_listings_status ON ${schema}.listings(status);
      CREATE INDEX IF NOT EXISTS idx_listings_location ON ${schema}.listings(latitude, longitude);
      CREATE INDEX IF NOT EXISTS idx_listings_created ON ${schema}.listings(created_at DESC);
    `);

    // Varsayılan kategorileri ekle
    await pool.query(`
      INSERT INTO ${schema}.categories (name, slug, icon, color) 
      VALUES 
        ('Konut', 'konut', '🏠', '#3B82F6'),
        ('Araba', 'araba', '🚗', '#22C55E'),
        ('Beyaz Eşya', 'beyaz-esya', '🧊', '#06B6D4'),
        ('Elektronik', 'elektronik', '📱', '#8B5CF6'),
        ('Giyim', 'giyim', '👕', '#EC4899'),
        ('Mobilya', 'mobilya', '🪑', '#F97316'),
        ('İşletme', 'isletme', '🏢', '#10B981'),
        ('Personel Arayanlar', 'eleman-arayanlar', '💼', '#6366F1'),
        ('İş Arayanlar', 'is-arayanlar', '🔍', '#3B82F6')
      ON CONFLICT (slug) DO NOTHING
    `);
    
    // Personel Arayanlar kategorisinin adını güncelle
    await pool.query(`
      UPDATE ${schema}.categories
      SET name = 'Personel Arayanlar'
      WHERE slug = 'eleman-arayanlar'
    `);
    
    // Beyaz Eşya ikonunu güncelle
    await pool.query(`
      UPDATE ${schema}.categories 
      SET icon = '🏠' 
      WHERE slug = 'beyaz-esya' AND icon = '🧊'
    `);
    
    // Personel Arayanlar (is-ilanlari) kategorisini sil
    await pool.query(`
      DELETE FROM ${schema}.categories 
      WHERE slug = 'is-ilanlari'
    `);
    
    // İngilizce kategorileri sil
    await pool.query(`
      DELETE FROM ${schema}.categories 
      WHERE slug IN ('housing', 'vehicle', 'buysell')
    `);

    // Varsayılan kullanıcıları oluştur
    const bcrypt = (await import('bcryptjs')).default;
    
    // Admin kullanıcısı
    const adminEmail = 'orhanozan33@gmail.com';
    const adminPassword = '33333333';
    const adminCheck = await pool.query(
      `SELECT id FROM ${schema}.users WHERE email = $1`,
      [adminEmail]
    );
    if (adminCheck.rows.length === 0) {
      const adminPasswordHash = await bcrypt.hash(adminPassword, 10);
      await pool.query(
        `INSERT INTO ${schema}.users (email, password_hash, display_name, role)
         VALUES ($1, $2, $3, 'admin')
         ON CONFLICT (email) DO NOTHING`,
        [adminEmail, adminPasswordHash, 'Admin']
      );
      console.log('✅ Varsayılan admin kullanıcısı oluşturuldu');
    }

    // Normal kullanıcı
    const userEmail = 'emir@gmail.com';
    const userPassword = '33333333';
    const userCheck = await pool.query(
      `SELECT id FROM ${schema}.users WHERE email = $1`,
      [userEmail]
    );
    if (userCheck.rows.length === 0) {
      const userPasswordHash = await bcrypt.hash(userPassword, 10);
      await pool.query(
        `INSERT INTO ${schema}.users (email, password_hash, display_name, role)
         VALUES ($1, $2, $3, 'user')
         ON CONFLICT (email) DO NOTHING`,
        [userEmail, userPasswordHash, 'Emir']
      );
      console.log('✅ Varsayılan kullanıcı oluşturuldu');
    }

    // İşletme ilanları için özel tablo
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ${schema}.business_listings (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        listing_id UUID REFERENCES ${schema}.listings(id) ON DELETE CASCADE,
        user_id UUID REFERENCES ${schema}.users(id) ON DELETE CASCADE,
        sector VARCHAR(100) NOT NULL,
        business_name VARCHAR(255) NOT NULL,
        business_type VARCHAR(100),
        business_data JSONB DEFAULT '{}'::jsonb,
        is_approved BOOLEAN DEFAULT false,
        approved_by UUID REFERENCES ${schema}.users(id),
        approved_at TIMESTAMP,
        rejection_reason TEXT,
        payment_status VARCHAR(50) DEFAULT 'pending',
        payment_amount DECIMAL(10, 2),
        payment_date TIMESTAMP,
        expires_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(listing_id)
      )
    `);

    // İşletme yetkilendirme tablosu (hangi kullanıcılar işletme açabilir)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ${schema}.business_permissions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES ${schema}.users(id) ON DELETE CASCADE,
        granted_by UUID REFERENCES ${schema}.users(id),
        granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        expires_at TIMESTAMP,
        is_active BOOLEAN DEFAULT true,
        UNIQUE(user_id)
      )
    `);

    // İşletme sektörleri ve form alanları tanımları
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ${schema}.business_sectors (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        slug VARCHAR(100) NOT NULL UNIQUE,
        icon VARCHAR(50),
        form_fields JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Varsayılan işletme sektörlerini ekle
    await pool.query(`
      INSERT INTO ${schema}.business_sectors (name, slug, icon, form_fields) 
      VALUES 
        ('Restoran', 'restoran', '🍽️', '[
          {"name": "menu", "label": "Menü", "type": "file", "multiple": true, "required": false},
          {"name": "cuisine_type", "label": "Mutfak Türü", "type": "select", "options": ["Türk", "İtalyan", "Çin", "Japon", "Meksika", "Fransız", "Amerikan", "Diğer"], "required": true},
          {"name": "price_range", "label": "Fiyat Aralığı", "type": "select", "options": ["$", "$$", "$$$", "$$$$"], "required": true},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true},
          {"name": "delivery", "label": "Teslimat Var mı?", "type": "boolean", "required": false},
          {"name": "takeout", "label": "Paket Servis Var mı?", "type": "boolean", "required": false},
          {"name": "reservation", "label": "Rezervasyon Var mı?", "type": "boolean", "required": false}
        ]'::jsonb),
        ('Cafe', 'cafe', '☕', '[
          {"name": "menu", "label": "Menü", "type": "file", "multiple": true, "required": false},
          {"name": "coffee_types", "label": "Kahve Çeşitleri", "type": "multiselect", "options": ["Espresso", "Americano", "Cappuccino", "Latte", "Mocha", "Frappuccino", "Türk Kahvesi", "Filtre Kahve"], "required": false},
          {"name": "wifi", "label": "WiFi Var mı?", "type": "boolean", "required": false},
          {"name": "outdoor_seating", "label": "Açık Hava Oturma Alanı Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Elektronik Tamir', 'elektronik-tamir', '🔧', '[
          {"name": "service_types", "label": "Hizmet Türleri", "type": "multiselect", "options": ["Telefon Tamiri", "Tablet Tamiri", "Laptop Tamiri", "Bilgisayar Tamiri", "Monitör Tamiri", "Yazıcı Tamiri", "Kamera Tamiri", "Oyun Konsolu Tamiri", "TV Tamiri", "Ses Sistemi Tamiri", "Diğer"], "required": true},
          {"name": "emergency_service", "label": "Acil Servis Var mı?", "type": "boolean", "required": false},
          {"name": "warranty", "label": "Garanti Veriyor musunuz?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true},
          {"name": "experience_years", "label": "Deneyim Yılı", "type": "number", "required": false},
          {"name": "brands_serviced", "label": "Servis Verilen Markalar", "type": "multiselect", "options": ["Apple", "Samsung", "Huawei", "Xiaomi", "Sony", "LG", "HP", "Dell", "Lenovo", "Asus", "Acer", "MSI", "Tüm Markalar", "Diğer"], "required": false}
        ]'::jsonb),
        ('Güzellik Salonu', 'guzellik-salonu', '💅', '[
          {"name": "services", "label": "Hizmetler", "type": "multiselect", "options": ["Saç Kesimi", "Saç Boyama", "Makyaj", "Cilt Bakımı", "Kaş Tasarımı", "Kirpik Uygulaması", "Manikür", "Pedikür", "Epilasyon", "Masaj"], "required": true},
          {"name": "appointment_required", "label": "Randevu Gerekli mi?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Fitness', 'fitness', '💪', '[
          {"name": "facilities", "label": "Tesisler", "type": "multiselect", "options": ["Kardiyo Aletleri", "Ağırlık Aletleri", "Yoga Stüdyosu", "Pilates", "Havuz", "Sauna", "Buhar Odası", "Kişisel Antrenör", "Grup Dersleri"], "required": true},
          {"name": "membership_types", "label": "Üyelik Türleri", "type": "multiselect", "options": ["Aylık", "3 Aylık", "6 Aylık", "Yıllık", "Günlük"], "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Otel', 'otel', '🏨', '[
          {"name": "star_rating", "label": "Yıldız Sayısı", "type": "select", "options": ["1", "2", "3", "4", "5"], "required": true},
          {"name": "room_count", "label": "Oda Sayısı", "type": "number", "required": true},
          {"name": "amenities", "label": "Olanaklar", "type": "multiselect", "options": ["WiFi", "Kahvaltı", "Otopark", "Havuz", "Spa", "Fitness", "Restoran", "Bar", "Room Service", "Çamaşırhane"], "required": false},
          {"name": "check_in_time", "label": "Check-in Saati", "type": "time", "required": false},
          {"name": "check_out_time", "label": "Check-out Saati", "type": "time", "required": false}
        ]'::jsonb),
        ('Spa', 'spa', '🧖', '[
          {"name": "services", "label": "Hizmetler", "type": "multiselect", "options": ["Masaj", "Sauna", "Buhar Odası", "Jakuzi", "Cilt Bakımı", "Vücut Bakımı", "Yüz Bakımı", "Peeling", "Aromaterapi", "Refleksoloji"], "required": true},
          {"name": "appointment_required", "label": "Randevu Gerekli mi?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Berber', 'berber', '✂️', '[
          {"name": "services", "label": "Hizmetler", "type": "multiselect", "options": ["Saç Kesimi", "Sakal Tıraşı", "Saç Boyama", "Fön", "Masaj", "Cilt Bakımı"], "required": true},
          {"name": "appointment_required", "label": "Randevu Gerekli mi?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Oyun Salonu', 'oyun-salonu', '🎮', '[
          {"name": "game_types", "label": "Oyun Türleri", "type": "multiselect", "options": ["Bilardo", "Bowling", "Dart", "PlayStation", "Xbox", "Bilgisayar Oyunları", "Kart Oyunları", "Masa Oyunları", "VR Oyunlar"], "required": true},
          {"name": "age_restriction", "label": "Yaş Sınırı", "type": "select", "options": ["Yok", "18+", "21+"], "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Sinema', 'sinema', '🎬', '[
          {"name": "screen_count", "label": "Salon Sayısı", "type": "number", "required": true},
          {"name": "features", "label": "Özellikler", "type": "multiselect", "options": ["IMAX", "3D", "4DX", "Dolby Atmos", "VIP Salon", "Reklam Öncesi Gösterim", "Online Rezervasyon"], "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Tiyatro', 'tiyatro', '🎭', '[
          {"name": "capacity", "label": "Kapasite", "type": "number", "required": true},
          {"name": "show_types", "label": "Gösteri Türleri", "type": "multiselect", "options": ["Drama", "Komedi", "Müzikal", "Çocuk Oyunu", "Dans", "Konser"], "required": true},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Bar', 'bar', '🍺', '[
          {"name": "bar_type", "label": "Bar Türü", "type": "select", "options": ["Cocktail Bar", "Pub", "Wine Bar", "Sports Bar", "Karaoke Bar", "Diğer"], "required": true},
          {"name": "age_restriction", "label": "Yaş Sınırı", "type": "select", "options": ["18+", "19+", "21+"], "required": true},
          {"name": "live_music", "label": "Canlı Müzik Var mı?", "type": "boolean", "required": false},
          {"name": "dance_floor", "label": "Dans Pisti Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Pastane', 'pastane', '🍰', '[
          {"name": "product_types", "label": "Ürün Türleri", "type": "multiselect", "options": ["Pasta", "Kek", "Kurabiye", "Börek", "Çörek", "Ekmek", "Tatlı", "Dondurma"], "required": true},
          {"name": "custom_orders", "label": "Özel Sipariş Alıyor musunuz?", "type": "boolean", "required": false},
          {"name": "delivery", "label": "Teslimat Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Fırın', 'firin', '🥖', '[
          {"name": "product_types", "label": "Ürün Türleri", "type": "multiselect", "options": ["Ekmek", "Simit", "Poğaça", "Börek", "Çörek", "Kek", "Kurabiye"], "required": true},
          {"name": "gluten_free", "label": "Glutensiz Ürün Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Butik', 'butik', '👗', '[
          {"name": "product_categories", "label": "Ürün Kategorileri", "type": "multiselect", "options": ["Kadın Giyim", "Erkek Giyim", "Çocuk Giyim", "Aksesuar", "Ayakkabı", "Çanta"], "required": true},
          {"name": "price_range", "label": "Fiyat Aralığı", "type": "select", "options": ["Ekonomik", "Orta", "Lüks"], "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Mağaza', 'magaza', '🏪', '[
          {"name": "store_type", "label": "Mağaza Türü", "type": "select", "options": ["Genel", "Elektronik", "Giyim", "Ev Eşyası", "Oyuncak", "Kitap", "Spor", "Diğer"], "required": true},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Market', 'market', '🛒', '[
          {"name": "market_type", "label": "Market Türü", "type": "select", "options": ["Bakkal", "Mini Market", "Süpermarket", "Hypermarket"], "required": true},
          {"name": "delivery", "label": "Teslimat Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Süpermarket', 'supermarket', '🛒', '[
          {"name": "departments", "label": "Bölümler", "type": "multiselect", "options": ["Gıda", "İçecek", "Temizlik", "Kişisel Bakım", "Bebek Ürünleri", "Ev Eşyası", "Elektronik"], "required": false},
          {"name": "pharmacy", "label": "Eczane Bölümü Var mı?", "type": "boolean", "required": false},
          {"name": "bakery", "label": "Fırın Bölümü Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Bakkal', 'bakkal', '🏬', '[
          {"name": "product_categories", "label": "Ürün Kategorileri", "type": "multiselect", "options": ["Gıda", "İçecek", "Temizlik", "Sigara", "Gazete", "Dergi"], "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Galeri', 'galeri', '🖼️', '[
          {"name": "art_types", "label": "Sanat Türleri", "type": "multiselect", "options": ["Resim", "Heykel", "Fotoğraf", "Dijital Sanat", "Karma Medya", "Antika"], "required": true},
          {"name": "exhibitions", "label": "Sergi Düzenliyor musunuz?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Pansiyon', 'pansiyon', '🏠', '[
          {"name": "room_count", "label": "Oda Sayısı", "type": "number", "required": true},
          {"name": "amenities", "label": "Olanaklar", "type": "multiselect", "options": ["WiFi", "Kahvaltı", "Otopark", "Mutfak Kullanımı", "Çamaşırhane"], "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Hostel', 'hostel', '🛏️', '[
          {"name": "bed_count", "label": "Yatak Sayısı", "type": "number", "required": true},
          {"name": "room_types", "label": "Oda Türleri", "type": "multiselect", "options": ["Yatakhanesi", "Özel Oda", "Karışık"], "required": true},
          {"name": "amenities", "label": "Olanaklar", "type": "multiselect", "options": ["WiFi", "Kahvaltı", "Ortak Mutfak", "Çamaşırhane", "Kilitli Dolap"], "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Motel', 'motel', '🛣️', '[
          {"name": "room_count", "label": "Oda Sayısı", "type": "number", "required": true},
          {"name": "amenities", "label": "Olanaklar", "type": "multiselect", "options": ["WiFi", "Otopark", "24 Saat Resepsiyon", "Kahvaltı"], "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Resort', 'resort', '🏖️', '[
          {"name": "star_rating", "label": "Yıldız Sayısı", "type": "select", "options": ["3", "4", "5"], "required": true},
          {"name": "room_count", "label": "Oda Sayısı", "type": "number", "required": true},
          {"name": "amenities", "label": "Olanaklar", "type": "multiselect", "options": ["Havuz", "Spa", "Fitness", "Restoran", "Bar", "Plaj", "Otopark", "WiFi", "Room Service"], "required": false},
          {"name": "all_inclusive", "label": "Her Şey Dahil Var mı?", "type": "boolean", "required": false}
        ]'::jsonb),
        ('Stok Alanı', 'stok-alani', '📦', '[
          {"name": "area_sqm", "label": "Alan (m²)", "type": "number", "required": true},
          {"name": "storage_type", "label": "Depolama Türü", "type": "select", "options": ["Genel", "Soğuk Hava", "Dondurucu", "Tehlikeli Madde"], "required": true},
          {"name": "access_type", "label": "Erişim Türü", "type": "select", "options": ["24/7", "Çalışma Saatleri"], "required": true}
        ]'::jsonb),
        ('Eğitim', 'egitim', '📚', '[
          {"name": "education_levels", "label": "Eğitim Seviyeleri", "type": "multiselect", "options": ["Okul Öncesi", "İlkokul", "Ortaokul", "Lise", "Üniversite", "Yüksek Lisans"], "required": true},
          {"name": "programs", "label": "Programlar", "type": "multiselect", "options": ["Genel Eğitim", "Dil Eğitimi", "Sanat", "Spor", "Müzik", "Bilim"], "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Kurs', 'kurs', '📖', '[
          {"name": "course_types", "label": "Kurs Türleri", "type": "multiselect", "options": ["Dil", "Müzik", "Sanat", "Spor", "Bilgisayar", "Yazılım", "Tasarım", "Kişisel Gelişim"], "required": true},
          {"name": "age_groups", "label": "Yaş Grupları", "type": "multiselect", "options": ["Çocuk", "Genç", "Yetişkin", "Yaşlı"], "required": false},
          {"name": "certificate", "label": "Sertifika Veriyor musunuz?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Okul', 'okul', '🏫', '[
          {"name": "school_type", "label": "Okul Türü", "type": "select", "options": ["Özel", "Devlet", "Uluslararası"], "required": true},
          {"name": "education_levels", "label": "Eğitim Seviyeleri", "type": "multiselect", "options": ["Okul Öncesi", "İlkokul", "Ortaokul", "Lise"], "required": true},
          {"name": "student_capacity", "label": "Öğrenci Kapasitesi", "type": "number", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Akademi', 'akademi', '🎓', '[
          {"name": "academy_type", "label": "Akademi Türü", "type": "select", "options": ["Spor", "Sanat", "Müzik", "Dil", "Teknoloji", "İşletme"], "required": true},
          {"name": "programs", "label": "Programlar", "type": "multiselect", "options": ["Sertifika", "Diploma", "Lisans", "Yüksek Lisans"], "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Özel Ders', 'ozel-ders', '✏️', '[
          {"name": "subjects", "label": "Dersler", "type": "multiselect", "options": ["Matematik", "Fen Bilimleri", "Türkçe", "İngilizce", "Tarih", "Coğrafya", "Fizik", "Kimya", "Biyoloji", "Müzik", "Resim"], "required": true},
          {"name": "education_levels", "label": "Eğitim Seviyeleri", "type": "multiselect", "options": ["İlkokul", "Ortaokul", "Lise", "Üniversite"], "required": true},
          {"name": "online_lessons", "label": "Online Ders Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Sağlık', 'saglik', '🏥', '[
          {"name": "health_services", "label": "Sağlık Hizmetleri", "type": "multiselect", "options": ["Genel Muayene", "Acil Servis", "Ameliyat", "Tahlil", "Röntgen", "Ultrason", "MR", "CT"], "required": true},
          {"name": "insurance_accepted", "label": "Sigorta Kabul Ediyor musunuz?", "type": "boolean", "required": false},
          {"name": "emergency_service", "label": "Acil Servis Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Klinik', 'klinik', '🏥', '[
          {"name": "clinic_type", "label": "Klinik Türü", "type": "select", "options": ["Genel", "Özel", "Estetik", "Fizik Tedavi", "Psikoloji"], "required": true},
          {"name": "specialties", "label": "Uzmanlık Alanları", "type": "multiselect", "options": ["Aile Hekimi", "Dahiliye", "Kardiyoloji", "Ortopedi", "Nöroloji", "Psikiyatri"], "required": false},
          {"name": "insurance_accepted", "label": "Sigorta Kabul Ediyor musunuz?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Hastane', 'hastane', '🏥', '[
          {"name": "hospital_type", "label": "Hastane Türü", "type": "select", "options": ["Özel", "Devlet", "Üniversite"], "required": true},
          {"name": "departments", "label": "Bölümler", "type": "multiselect", "options": ["Acil Servis", "Ameliyathane", "Yoğun Bakım", "Kardiyoloji", "Onkoloji", "Ortopedi", "Nöroloji", "Pediatri"], "required": true},
          {"name": "bed_count", "label": "Yatak Sayısı", "type": "number", "required": false},
          {"name": "emergency_service", "label": "24/7 Acil Servis Var mı?", "type": "boolean", "required": false}
        ]'::jsonb),
        ('Eczane', 'eczane', '💊', '[
          {"name": "pharmacy_services", "label": "Eczane Hizmetleri", "type": "multiselect", "options": ["Reçeteli İlaç", "Reçetesiz İlaç", "Vitamin", "Kozmetik", "Bebek Ürünleri"], "required": false},
          {"name": "insurance_accepted", "label": "Sigorta Kabul Ediyor musunuz?", "type": "boolean", "required": false},
          {"name": "delivery", "label": "Teslimat Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Diş Kliniği', 'dis-klinigi', '🦷', '[
          {"name": "dental_services", "label": "Diş Hizmetleri", "type": "multiselect", "options": ["Temizlik", "Dolgu", "Kanal Tedavisi", "Protez", "İmplant", "Ortodonti", "Estetik", "Ağrı Tedavisi"], "required": true},
          {"name": "insurance_accepted", "label": "Sigorta Kabul Ediyor musunuz?", "type": "boolean", "required": false},
          {"name": "appointment_required", "label": "Randevu Gerekli mi?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Spor Salonu', 'spor-salonu', '🏋️', '[
          {"name": "facilities", "label": "Tesisler", "type": "multiselect", "options": ["Kardiyo Aletleri", "Ağırlık Aletleri", "CrossFit", "Yoga Stüdyosu", "Pilates", "Sauna", "Buhar Odası", "Kişisel Antrenör"], "required": true},
          {"name": "membership_types", "label": "Üyelik Türleri", "type": "multiselect", "options": ["Aylık", "3 Aylık", "6 Aylık", "Yıllık", "Günlük"], "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Yüzme Havuzu', 'yuzme-havuzu', '🏊', '[
          {"name": "pool_type", "label": "Havuz Türü", "type": "select", "options": ["Kapalı", "Açık", "Her İkisi"], "required": true},
          {"name": "pool_size", "label": "Havuz Boyutu (m)", "type": "text", "required": false},
          {"name": "lessons", "label": "Yüzme Dersi Veriyor musunuz?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Tenis Kortu', 'tenis-kortu', '🎾', '[
          {"name": "court_count", "label": "Kort Sayısı", "type": "number", "required": true},
          {"name": "court_type", "label": "Kort Türü", "type": "select", "options": ["Toprak", "Çim", "Sert", "Halı"], "required": true},
          {"name": "equipment_rental", "label": "Ekipman Kiralama Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Kuaför', 'kuaför', '💇', '[
          {"name": "services", "label": "Hizmetler", "type": "multiselect", "options": ["Saç Kesimi", "Saç Boyama", "Fön", "Makyaj", "Kaş Tasarımı", "Kirpik Uygulaması"], "required": true},
          {"name": "appointment_required", "label": "Randevu Gerekli mi?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Masaj Salonu', 'masaj-salonu', '💆', '[
          {"name": "massage_types", "label": "Masaj Türleri", "type": "multiselect", "options": ["Swedish", "Deep Tissue", "Hot Stone", "Aromaterapi", "Refleksoloji", "Thai", "Shiatsu", "Prenatal"], "required": true},
          {"name": "appointment_required", "label": "Randevu Gerekli mi?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Oto Tamir', 'oto-tamir', '🔧', '[
          {"name": "service_types", "label": "Hizmet Türleri", "type": "multiselect", "options": ["Motor Tamiri", "Fren", "Süspansiyon", "Elektrik", "Klima", "Boyama", "Kaporta", "Lastik"], "required": true},
          {"name": "emergency_service", "label": "Acil Servis Var mı?", "type": "boolean", "required": false},
          {"name": "warranty", "label": "Garanti Veriyor musunuz?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Araç Servisi', 'arac-servisi', '🚗', '[
          {"name": "service_types", "label": "Hizmet Türleri", "type": "multiselect", "options": ["Periyodik Bakım", "Yağ Değişimi", "Filtre Değişimi", "Klima Bakımı", "Elektrik Kontrolü"], "required": true},
          {"name": "brands_serviced", "label": "Servis Verilen Markalar", "type": "multiselect", "options": ["Tüm Markalar", "Audi", "BMW", "Mercedes", "Volkswagen", "Ford", "Toyota", "Honda", "Diğer"], "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Oto Yıkama', 'oto-yikama', '🚿', '[
          {"name": "wash_types", "label": "Yıkama Türleri", "type": "multiselect", "options": ["Manuel", "Otomatik", "Detaylı", "İç Temizlik", "Motor Temizliği", "Cila"], "required": true},
          {"name": "self_service", "label": "Self Servis Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Lastikçi', 'lastikci', '🛞', '[
          {"name": "services", "label": "Hizmetler", "type": "multiselect", "options": ["Lastik Satışı", "Lastik Değişimi", "Balans", "Rot Ayarı", "Lastik Tamiri"], "required": true},
          {"name": "tire_brands", "label": "Lastik Markaları", "type": "multiselect", "options": ["Michelin", "Bridgestone", "Continental", "Pirelli", "Goodyear", "Diğer"], "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Kargo', 'kargo', '📦', '[
          {"name": "service_types", "label": "Hizmet Türleri", "type": "multiselect", "options": ["İç Kargo", "Dış Kargo", "Express", "Havalimanı Teslimatı"], "required": true},
          {"name": "coverage_areas", "label": "Hizmet Bölgeleri", "type": "multiselect", "options": ["Yerel", "Ulusal", "Uluslararası"], "required": true},
          {"name": "tracking", "label": "Takip Sistemi Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Nakliye', 'nakliye', '🚚', '[
          {"name": "transport_types", "label": "Taşıma Türleri", "type": "multiselect", "options": ["Ev Taşıma", "Ofis Taşıma", "Eşya Taşıma", "Araç Taşıma"], "required": true},
          {"name": "vehicle_types", "label": "Araç Türleri", "type": "multiselect", "options": ["Kamyon", "Kamyonet", "Tır", "Vinç"], "required": false},
          {"name": "packing_service", "label": "Paketleme Hizmeti Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Taşımacılık', 'tasimacilik', '🚛', '[
          {"name": "transport_types", "label": "Taşıma Türleri", "type": "multiselect", "options": ["Kara", "Deniz", "Hava", "Demiryolu"], "required": true},
          {"name": "cargo_types", "label": "Kargo Türleri", "type": "multiselect", "options": ["Genel", "Soğuk Zincir", "Tehlikeli Madde", "Değerli Eşya"], "required": false},
          {"name": "insurance", "label": "Sigorta Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Lojistik', 'lojistik', '📋', '[
          {"name": "logistics_services", "label": "Lojistik Hizmetleri", "type": "multiselect", "options": ["Depolama", "Dağıtım", "Stok Yönetimi", "Sipariş İşleme", "Gümrük İşlemleri"], "required": true},
          {"name": "warehouse_size", "label": "Depo Alanı (m²)", "type": "number", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Teknoloji', 'teknoloji', '💻', '[
          {"name": "tech_services", "label": "Teknoloji Hizmetleri", "type": "multiselect", "options": ["Yazılım Geliştirme", "Web Tasarım", "Mobil Uygulama", "Sistem Yönetimi", "Bulut Çözümleri", "Siber Güvenlik"], "required": true},
          {"name": "consultation", "label": "Danışmanlık Hizmeti Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Yazılım', 'yazilim', '💾', '[
          {"name": "software_types", "label": "Yazılım Türleri", "type": "multiselect", "options": ["Web", "Mobil", "Masaüstü", "ERP", "CRM", "E-Ticaret"], "required": true},
          {"name": "programming_languages", "label": "Programlama Dilleri", "type": "multiselect", "options": ["JavaScript", "Python", "Java", "C#", "PHP", "Ruby", "Go", "Swift"], "required": false},
          {"name": "maintenance", "label": "Bakım Hizmeti Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('IT Hizmetleri', 'it-hizmetleri', '🖥️', '[
          {"name": "it_services", "label": "IT Hizmetleri", "type": "multiselect", "options": ["Teknik Destek", "Ağ Kurulumu", "Sunucu Yönetimi", "Veri Yedekleme", "Siber Güvenlik", "Bulut Hizmetleri"], "required": true},
          {"name": "response_time", "label": "Yanıt Süresi", "type": "select", "options": ["24 Saat", "4 Saat", "1 Saat", "Acil"], "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Dijital Ajans', 'dijital-ajans', '🎨', '[
          {"name": "services", "label": "Hizmetler", "type": "multiselect", "options": ["Web Tasarım", "Sosyal Medya", "SEO", "Google Ads", "İçerik Üretimi", "Marka Kimliği", "Video Prodüksiyon"], "required": true},
          {"name": "industries", "label": "Hizmet Verilen Sektörler", "type": "multiselect", "options": ["E-Ticaret", "Sağlık", "Eğitim", "Finans", "Teknoloji", "Gıda", "Diğer"], "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('İnşaat', 'insaat', '🏗️', '[
          {"name": "construction_types", "label": "İnşaat Türleri", "type": "multiselect", "options": ["Konut", "Ticari", "Endüstriyel", "Altyapı", "Restorasyon"], "required": true},
          {"name": "experience_years", "label": "Deneyim Yılı", "type": "number", "required": false},
          {"name": "license", "label": "Lisans Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Mimarlık', 'mimarlik', '📐', '[
          {"name": "architecture_types", "label": "Mimarlık Türleri", "type": "multiselect", "options": ["Konut", "Ticari", "Endüstriyel", "İç Mimarlık", "Peyzaj"], "required": true},
          {"name": "license", "label": "Lisans Var mı?", "type": "boolean", "required": false},
          {"name": "consultation", "label": "Danışmanlık Hizmeti Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Mühendislik', 'muhendislik', '⚙️', '[
          {"name": "engineering_types", "label": "Mühendislik Türleri", "type": "multiselect", "options": ["İnşaat", "Makine", "Elektrik", "Endüstriyel", "Yazılım", "Çevre"], "required": true},
          {"name": "license", "label": "Lisans Var mı?", "type": "boolean", "required": false},
          {"name": "consultation", "label": "Danışmanlık Hizmeti Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Danışmanlık', 'danismanlik', '💼', '[
          {"name": "consulting_types", "label": "Danışmanlık Türleri", "type": "multiselect", "options": ["İşletme", "Finans", "İnsan Kaynakları", "Pazarlama", "Teknoloji", "Hukuk", "Vergi"], "required": true},
          {"name": "consultation_methods", "label": "Danışmanlık Yöntemleri", "type": "multiselect", "options": ["Yüz Yüze", "Online", "Telefon"], "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Hukuk', 'hukuk', '⚖️', '[
          {"name": "law_areas", "label": "Hukuk Alanları", "type": "multiselect", "options": ["Aile Hukuku", "İş Hukuku", "Ticaret Hukuku", "Ceza Hukuku", "Gayrimenkul", "Fikri Mülkiyet", "Vergi Hukuku"], "required": true},
          {"name": "consultation_fee", "label": "Danışmanlık Ücreti", "type": "text", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Muhasebe', 'muhasebe', '📊', '[
          {"name": "accounting_services", "label": "Muhasebe Hizmetleri", "type": "multiselect", "options": ["Muhasebe", "Vergi Danışmanlığı", "Mali Müşavirlik", "Denetim", "Bordro", "Fatura"], "required": true},
          {"name": "license", "label": "Lisans Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Finans', 'finans', '💰', '[
          {"name": "financial_services", "label": "Finansal Hizmetler", "type": "multiselect", "options": ["Yatırım Danışmanlığı", "Sigorta", "Kredi", "Emlak Finansmanı", "Portföy Yönetimi"], "required": true},
          {"name": "license", "label": "Lisans Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Sigorta', 'sigorta', '🛡️', '[
          {"name": "insurance_types", "label": "Sigorta Türleri", "type": "multiselect", "options": ["Hayat", "Sağlık", "Araç", "Konut", "İş", "Seyahat"], "required": true},
          {"name": "license", "label": "Lisans Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Emlak', 'emlak', '🏘️', '[
          {"name": "real_estate_services", "label": "Emlak Hizmetleri", "type": "multiselect", "options": ["Satış", "Kiralama", "Yönetim", "Değerleme", "Danışmanlık"], "required": true},
          {"name": "property_types", "label": "Gayrimenkul Türleri", "type": "multiselect", "options": ["Konut", "Ticari", "Endüstriyel", "Arsa"], "required": false},
          {"name": "license", "label": "Lisans Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Medya', 'medya', '📺', '[
          {"name": "media_services", "label": "Medya Hizmetleri", "type": "multiselect", "options": ["TV Prodüksiyon", "Radyo", "Dijital Medya", "Haber", "Belgesel", "Reklam"], "required": true},
          {"name": "equipment_rental", "label": "Ekipman Kiralama Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Reklam', 'reklam', '📢', '[
          {"name": "advertising_types", "label": "Reklam Türleri", "type": "multiselect", "options": ["Print", "Dijital", "Outdoor", "Radyo", "TV", "Sosyal Medya"], "required": true},
          {"name": "creative_services", "label": "Yaratıcı Hizmetler", "type": "multiselect", "options": ["Tasarım", "Yazı", "Video", "Fotoğraf"], "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Pazarlama', 'pazarlama', '📈', '[
          {"name": "marketing_services", "label": "Pazarlama Hizmetleri", "type": "multiselect", "options": ["Strateji", "SEO", "Sosyal Medya", "E-posta", "İçerik", "Etkinlik", "Araştırma"], "required": true},
          {"name": "industries", "label": "Hizmet Verilen Sektörler", "type": "multiselect", "options": ["E-Ticaret", "Sağlık", "Eğitim", "Finans", "Teknoloji", "Gıda", "Diğer"], "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('PR Ajansı', 'pr-ajansi', '📰', '[
          {"name": "pr_services", "label": "PR Hizmetleri", "type": "multiselect", "options": ["Basın Bülteni", "Kriz Yönetimi", "Etkinlik", "Medya İlişkileri", "İtibar Yönetimi"], "required": true},
          {"name": "industries", "label": "Hizmet Verilen Sektörler", "type": "multiselect", "options": ["Teknoloji", "Sağlık", "Finans", "Eğitim", "Gıda", "Diğer"], "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Turizm', 'turizm', '✈️', '[
          {"name": "tourism_services", "label": "Turizm Hizmetleri", "type": "multiselect", "options": ["Tur Paketleri", "Uçak Bileti", "Otel Rezervasyonu", "Araç Kiralama", "Vize İşlemleri"], "required": true},
          {"name": "destinations", "label": "Hedef Ülkeler/Bölgeler", "type": "text", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Acenta', 'acenta', '🎫', '[
          {"name": "agency_services", "label": "Acenta Hizmetleri", "type": "multiselect", "options": ["Uçak Bileti", "Otel", "Tur", "Araç Kiralama", "Sigorta"], "required": true},
          {"name": "license", "label": "Lisans Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Rehberlik', 'rehberlik', '🗺️', '[
          {"name": "guide_services", "label": "Rehberlik Hizmetleri", "type": "multiselect", "options": ["Şehir Turu", "Müze", "Doğa", "Kültürel", "Yemek", "Alışveriş"], "required": true},
          {"name": "languages", "label": "Diller", "type": "multiselect", "options": ["Türkçe", "İngilizce", "Fransızca", "Almanca", "İspanyolca", "Diğer"], "required": false},
          {"name": "license", "label": "Lisans Var mı?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Elektrik', 'elektrik', '⚡', '[
          {"name": "electrical_services", "label": "Elektrik Hizmetleri", "type": "multiselect", "options": ["Kurulum", "Tamir", "Bakım", "Panel Değişimi", "Aydınlatma", "Güvenlik Sistemi", "Kamera Sistemi"], "required": true},
          {"name": "emergency_service", "label": "Acil Servis Var mı?", "type": "boolean", "required": false},
          {"name": "license", "label": "Lisans Var mı?", "type": "boolean", "required": false},
          {"name": "warranty", "label": "Garanti Veriyor musunuz?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb),
        ('Su', 'su', '💧', '[
          {"name": "plumbing_services", "label": "Su Tesisatı Hizmetleri", "type": "multiselect", "options": ["Kurulum", "Tamir", "Bakım", "Tıkanıklık Açma", "Su Kaçağı", "Klozet", "Lavabo", "Duş", "Kazan"], "required": true},
          {"name": "emergency_service", "label": "Acil Servis Var mı?", "type": "boolean", "required": false},
          {"name": "license", "label": "Lisans Var mı?", "type": "boolean", "required": false},
          {"name": "warranty", "label": "Garanti Veriyor musunuz?", "type": "boolean", "required": false},
          {"name": "opening_hours", "label": "Çalışma Saatleri", "type": "object", "fields": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], "required": true}
        ]'::jsonb)
      ON CONFLICT (slug) DO NOTHING
    `);

    // Mesajlar tablosu
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ${schema}.messages (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        conversation_id VARCHAR(255) NOT NULL,
        sender_id UUID REFERENCES ${schema}.users(id) ON DELETE CASCADE,
        receiver_id UUID REFERENCES ${schema}.users(id) ON DELETE CASCADE,
        listing_id UUID REFERENCES ${schema}.listings(id) ON DELETE CASCADE,
        message TEXT NOT NULL,
        read BOOLEAN DEFAULT FALSE,
        deleted_by UUID REFERENCES ${schema}.users(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // deleted_by kolonunu ekle (eğer yoksa)
    try {
      const deletedByCheck = await pool.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_schema = $1 AND table_name = 'messages' AND column_name = 'deleted_by'
      `, [schema]);
      
      if (deletedByCheck.rows.length === 0) {
        await pool.query(`ALTER TABLE ${schema}.messages ADD COLUMN deleted_by UUID REFERENCES ${schema}.users(id) ON DELETE SET NULL`);
        console.log('✅ messages tablosuna deleted_by kolonu eklendi.');
      }
    } catch (error) {
      console.error('Error adding deleted_by column:', error);
    }

    // Mesajlar için index'ler
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_messages_conversation ON ${schema}.messages(conversation_id);
      CREATE INDEX IF NOT EXISTS idx_messages_sender ON ${schema}.messages(sender_id);
      CREATE INDEX IF NOT EXISTS idx_messages_receiver ON ${schema}.messages(receiver_id);
      CREATE INDEX IF NOT EXISTS idx_messages_listing ON ${schema}.messages(listing_id);
      CREATE INDEX IF NOT EXISTS idx_messages_created ON ${schema}.messages(created_at);
    `);

    // Kullanıcı puanları tablosu
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ${schema}.user_ratings (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        rated_user_id UUID REFERENCES ${schema}.users(id) ON DELETE CASCADE,
        rater_user_id UUID REFERENCES ${schema}.users(id) ON DELETE CASCADE,
        rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 10),
        comment TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(rated_user_id, rater_user_id)
      )
    `);

    // Kullanıcı puanları için index'ler
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_user_ratings_rated ON ${schema}.user_ratings(rated_user_id);
      CREATE INDEX IF NOT EXISTS idx_user_ratings_rater ON ${schema}.user_ratings(rater_user_id);
      CREATE INDEX IF NOT EXISTS idx_user_ratings_created ON ${schema}.user_ratings(created_at);
    `);

    // Mevcut tabloda constraint'i güncelle (1-10 arası)
    try {
      // Önce mevcut constraint'i kontrol et
      const constraintCheck = await pool.query(`
        SELECT constraint_name 
        FROM information_schema.table_constraints 
        WHERE table_schema = $1 
        AND table_name = 'user_ratings' 
        AND constraint_type = 'CHECK'
      `, [schema]);

      if (constraintCheck.rows.length > 0) {
        // Mevcut constraint'i sil
        for (const row of constraintCheck.rows) {
          await pool.query(`
            ALTER TABLE ${schema}.user_ratings 
            DROP CONSTRAINT IF EXISTS ${row.constraint_name}
          `);
        }
        // Yeni constraint ekle (1-10)
        await pool.query(`
          ALTER TABLE ${schema}.user_ratings 
          ADD CONSTRAINT user_ratings_rating_check 
          CHECK (rating >= 1 AND rating <= 10)
        `);
        console.log('✅ user_ratings tablosu constraint güncellendi (1-10)');
      }
    } catch (error) {
      // Constraint zaten doğruysa veya tablo yoksa hata verme
      console.log('Constraint güncelleme kontrolü:', error.message);
    }

    // Index'ler
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_business_listings_user ON ${schema}.business_listings(user_id);
      CREATE INDEX IF NOT EXISTS idx_business_listings_approved ON ${schema}.business_listings(is_approved);
      CREATE INDEX IF NOT EXISTS idx_business_listings_sector ON ${schema}.business_listings(sector);
    `);

    // Siparişler tablosu
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ${schema}.orders (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        listing_id UUID REFERENCES ${schema}.listings(id) ON DELETE CASCADE,
        customer_id UUID REFERENCES ${schema}.users(id) ON DELETE CASCADE,
        business_owner_id UUID REFERENCES ${schema}.users(id) ON DELETE CASCADE,
        order_data JSONB DEFAULT '{}'::jsonb,
        status VARCHAR(50) DEFAULT 'pending',
        total_amount DECIMAL(12, 2),
        notes TEXT,
        address TEXT,
        phone VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Orders tablosuna address ve phone kolonlarını ekle (eğer yoksa)
    try {
      await pool.query(`
        ALTER TABLE ${schema}.orders 
        ADD COLUMN IF NOT EXISTS address TEXT,
        ADD COLUMN IF NOT EXISTS phone VARCHAR(50)
      `);
      console.log('✅ Orders tablosuna address ve phone kolonları eklendi');
    } catch (alterError) {
      // Kolonlar zaten varsa hata verme
      if (!alterError.message.includes('already exists') && !alterError.message.includes('duplicate')) {
        console.error('Orders tablosu güncelleme hatası:', alterError);
      }
    }

    // Siparişler için index'ler
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_orders_listing ON ${schema}.orders(listing_id);
      CREATE INDEX IF NOT EXISTS idx_orders_customer ON ${schema}.orders(customer_id);
      CREATE INDEX IF NOT EXISTS idx_orders_business_owner ON ${schema}.orders(business_owner_id);
      CREATE INDEX IF NOT EXISTS idx_orders_status ON ${schema}.orders(status);
      CREATE INDEX IF NOT EXISTS idx_orders_created ON ${schema}.orders(created_at DESC);
    `);

    // İlan analitik tablosu (tıklanma ve görüntülenme takibi)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ${schema}.listing_analytics (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        listing_id UUID REFERENCES ${schema}.listings(id) ON DELETE CASCADE,
        event_type VARCHAR(50) NOT NULL,
        user_id UUID REFERENCES ${schema}.users(id) ON DELETE SET NULL,
        ip_address VARCHAR(45),
        user_agent TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // İlan analitik için index'ler
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_listing_analytics_listing ON ${schema}.listing_analytics(listing_id);
      CREATE INDEX IF NOT EXISTS idx_listing_analytics_event ON ${schema}.listing_analytics(event_type);
      CREATE INDEX IF NOT EXISTS idx_listing_analytics_created ON ${schema}.listing_analytics(created_at);
    `);

    // listings tablosuna clicks kolonu ekle (eğer yoksa)
    try {
      const clicksCheck = await pool.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_schema = $1 AND table_name = 'listings' AND column_name = 'clicks'
      `, [schema]);
      
      if (clicksCheck.rows.length === 0) {
        await pool.query(`ALTER TABLE ${schema}.listings ADD COLUMN clicks INTEGER DEFAULT 0`);
        console.log('✅ listings tablosuna clicks kolonu eklendi.');
      }
    } catch (error) {
      console.error('Error adding clicks column:', error);
    }

    // Çeviriler tablosu
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ${schema}.translations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        source_text TEXT NOT NULL,
        source_lang VARCHAR(10) NOT NULL,
        target_lang VARCHAR(10) NOT NULL,
        translated_text TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(source_text, source_lang, target_lang)
      )
    `);

    // Çeviriler için index'ler
    // Not: UNIQUE constraint zaten (source_text, source_lang, target_lang) için index oluşturuyor
    // TEXT kolonları için ayrı index oluşturmaya gerek yok
    try {
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_translations_langs ON ${schema}.translations(source_lang, target_lang);
        CREATE INDEX IF NOT EXISTS idx_translations_created ON ${schema}.translations(created_at);
      `);
    } catch (indexError) {
      // Index oluşturma hatası kritik değil, UNIQUE constraint zaten index sağlıyor
      console.log('ℹ️ Bazı index\'ler oluşturulamadı, UNIQUE constraint index kullanılacak');
    }

    console.log('✅ Veritabanı tabloları hazır');
  } catch (error) {
    console.error('❌ Veritabanı başlatma hatası:', error);
    throw error;
  }
};

// Helper fonksiyonlar
export const query = (text, params) => pool.query(text, params);

export const getSchema = () => schema;

export default pool;

