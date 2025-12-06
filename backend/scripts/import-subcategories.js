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

const schema = process.env.DB_SCHEMA || 'uygulama';

// Mevcut alt kategoriler (SearchSidebar.jsx'ten alındı)
const SUBCATEGORIES = {
  'konut': [
    'Daire', 'Ev', 'Villa', 'Stüdyo', 'Ofis', 'Dükkan', 
    'Depo', 'Arsa', 'Çiftlik', 'Bahçeli Ev', 'Penthouse', 'Loft',
    'Kiralık Oda', 'Oda Arkadaşı', 'Airbnb'
  ],
  'araba': [
    'Binek', 'Ticari', 'Motosiklet', 'Kamyon', 'Karavan', 'ATV', 
    'SUV', 'Pickup', 'Spor Araba', 'Klasik Araba', 'Elektrikli Araba', 
    'Hibrit', 'Minibüs', 'Otobüs', 'Traktör'
  ],
  'beyaz-esya': [
    'Buzdolabı', 'Çamaşır Makinesi', 'Bulaşık Makinesi', 'Fırın', 
    'Mikrodalga', 'Klima', 'Dondurucu', 'Kurutma Makinesi', 
    'Davlumbaz', 'Ankastre Set',
    'Su Isıtıcısı', 'Elektrikli Süpürge', 'Ütü', 'Kahve Makinesi',
    'Tost Makinesi', 'Blender', 'Mikser', 'Mutfak Robotu'
  ],
  'elektronik': [
    'Telefon', 'Bilgisayar', 'Tablet', 'TV', 'Kamera', 'Kulaklık',
    'Laptop', 'Masaüstü Bilgisayar', 'Monitör', 'Yazıcı', 'Tarayıcı',
    'Oyun Konsolu', 'Oyun Kumandası', 'Hoparlör', 'Ses Sistemi',
    'Projeksiyon', 'Tablet Kalemi', 'Klavye', 'Mouse', 'Webcam',
    'Powerbank', 'Şarj Aleti', 'Kablo', 'Adaptör', 'Akıllı Saat',
    'Fitness Band', 'Drone', 'VR Gözlük', 'Akıllı Ev Cihazı'
  ],
  'giyim': [
    'Erkek', 'Kadın', 'Çocuk', 'Ayakkabı', 'Çanta', 'Aksesuar',
    'Gömlek', 'Pantolon', 'Etek', 'Elbise', 'Ceket', 'Mont',
    'Kazak', 'Hırka', 'Tişört', 'Şort', 'Mayo', 'İç Çamaşırı',
    'Çorap', 'Eldiven', 'Şapka', 'Atkı', 'Kemer', 'Gözlük',
    'Saat', 'Takı', 'Çanta', 'Sırt Çantası', 'Bebek Giyim',
    'Spor Giyim', 'Formal Giyim', 'Günlük Giyim'
  ],
  'mobilya': [
    'Koltuk', 'Masa', 'Yatak', 'Dolap', 'Sandalye', 'Sehpa',
    'Kanepe', 'Koltuk Takımı', 'Yemek Masası', 'Çalışma Masası',
    'Yatak Odası Takımı', 'Gardırop', 'Kitaplık', 'Raf',
    'TV Ünitesi', 'Vestiyer', 'Ayna', 'Komodin', 'Başlık',
    'Yatak Örtüsü', 'Yastık', 'Battaniye', 'Perde', 'Halı',
    'Kilim', 'Bahçe Mobilyası', 'Ofis Mobilyası', 'Çocuk Odası',
    'Bebek Beşiği', 'Mama Sandalyesi', 'Bar Stool', 'Oturma Grubu'
  ],
  'isletme': [
    'Restoran', 'Cafe', 'Otel', 'Spa', 'Güzellik Salonu', 'Berber', 'Fitness', 'Oyun Salonu', 'Sinema', 'Tiyatro',
    'Bar', 'Pastane', 'Fırın', 'Butik', 'Mağaza', 'Market', 'Süpermarket', 'Bakkal', 'Galeri',
    'Pansiyon', 'Hostel', 'Motel', 'Resort', 'Stok Alanı',
    'Eğitim', 'Kurs', 'Okul', 'Akademi', 'Özel Ders',
    'Sağlık', 'Klinik', 'Hastane', 'Eczane', 'Diş Kliniği',
    'Spor Salonu', 'Yüzme Havuzu', 'Tenis Kortu',
    'Kuaför', 'Masaj Salonu',
    'Oto Tamir', 'Servis', 'Oto Yıkama', 'Lastikçi',
    'Kargo', 'Nakliye', 'Taşımacılık', 'Lojistik',
    'Teknoloji', 'Yazılım', 'IT Hizmetleri', 'Dijital Ajans',
    'İnşaat', 'Mimarlık', 'Mühendislik', 'Danışmanlık',
    'Hukuk', 'Muhasebe', 'Finans', 'Sigorta', 'Emlak',
    'Medya', 'Reklam', 'Pazarlama', 'PR Ajansı',
    'Turizm', 'Acenta', 'Rehberlik',
    'Elektrik', 'Su', 'Tamirci'
  ],
  'eleman-arayanlar': [
    // Restoran ve Otelcilik
    'Garson', 'Servis Elemanı', 'Barmen', 'Barista', 'Aşçı', 'Sous Chef', 'Şef', 'Pastacı', 'Bulaşıkçı', 'Host/Hostes', 'Kasiyer (Restoran)',
    // Otomotiv ve Tamir
    'Oto Tamir', 'Oto Elektrik', 'Kaporta', 'Oto Boya', 'Oto Cam', 'Lastikçi', 'Oto Yıkama', 'Oto Detay', 'Motor Tamiri', 'Şanzıman Tamiri', 'Fren Tamiri', 'Klima Tamiri', 'Elektrikçi (Oto)', 'Mekanik', 'Oto Servis Danışmanı', 'Oto Parça Satış', 'Oto Galeri Satış', 'Oto Sigorta Uzmanı',
    // Perakende ve Satış
    'Satış Temsilcisi', 'Kasiyer', 'Mağaza Yöneticisi', 'Stok Görevlisi', 'Görsel Düzenleme', 'Müşteri Temsilcisi', 'Danışman',
    // Ofis ve İdari
    'Sekreter', 'Resepsiyonist', 'Ofis Asistanı', 'Veri Girişi', 'Muhasebeci', 'Finans Uzmanı', 'İnsan Kaynakları Uzmanı',
    // Teknoloji
    'Yazılım Geliştirici', 'Web Tasarımcı', 'IT Destek', 'Sistem Yöneticisi', 'Veri Analisti', 'Proje Yöneticisi',
    // Sağlık
    'Hemşire', 'Doktor', 'Eczacı', 'Fizyoterapist', 'Diş Hekimi', 'Tıbbi Sekreter', 'Sağlık Teknisyeni',
    // Eğitim
    'Öğretmen', 'Eğitmen', 'Özel Ders Öğretmeni', 'Okul Müdürü', 'Eğitim Koordinatörü',
    // İnşaat ve Mühendislik
    'İnşaat İşçisi', 'Usta', 'Elektrikçi', 'Tesisatçı', 'Boyacı', 'Marangoz', 'Mühendis', 'Mimar', 'Proje Müdürü', 'Çatı Ustası', 'Duvar Ustası', 'Fayans Ustası', 'Sıva Ustası', 'Alçı Ustası', 'Isıtma Soğutma Teknisyeni', 'HVAC Teknisyeni',
    // Lojistik ve Taşımacılık
    'Şoför', 'Kurye', 'Depo Görevlisi', 'Forklift Operatörü', 'Lojistik Uzmanı', 'Nakliye Koordinatörü', 'Kargo Görevlisi', 'Teslimat Şoförü',
    // Üretim
    'Üretim İşçisi', 'Kalite Kontrol', 'Makine Operatörü', 'Montaj İşçisi', 'Paketleme İşçisi', 'Kaynakçı', 'CNC Operatörü',
    // Temizlik ve Bakım
    'Temizlik Görevlisi', 'Güvenlik Görevlisi', 'Bakım Onarım', 'Bahçıvan', 'Kapıcı', 'Kar Temizleme', 'Çim Bakımı', 'Peyzaj İşçisi',
    // Hukuk ve Finans
    'Avukat', 'Hukuk Müşaviri', 'Mali Müşavir', 'Denetçi', 'Sigorta Uzmanı',
    // Pazarlama ve Medya
    'Pazarlama Uzmanı', 'Sosyal Medya Uzmanı', 'İçerik Editörü', 'Grafik Tasarımcı', 'Fotoğrafçı', 'Video Editörü',
    // Kanada Özel - Kış İşleri
    'Kar Temizleme Operatörü', 'Buz Temizleme', 'Kış Bakımı', 'Tuzlama Operatörü',
    // Kanada Özel - Tarım ve Hayvancılık
    'Çiftçi', 'Tarım İşçisi', 'Hayvan Bakıcısı', 'Sütçü', 'Ahır İşçisi', 'Tarla İşçisi', 'Hasat İşçisi',
    // Kanada Özel - Ormancılık
    'Ormancı', 'Ağaç Kesim İşçisi', 'Odun İşçisi', 'Orman Teknisyeni',
    // Kanada Özel - Madencilik
    'Maden İşçisi', 'Maden Teknisyeni', 'Petrol ve Gaz İşçisi', 'Sondaj Operatörü',
    // Kanada Özel - Balıkçılık
    'Balıkçı', 'Balık İşleme İşçisi', 'Denizci', 'Gemi Mürettebatı',
    // Kanada Özel - Turizm ve Doğa
    'Rehber', 'Doğa Rehberi', 'Kamp Danışmanı', 'Kayak Eğitmeni', 'Snowboard Eğitmeni', 'Balık Avı Rehberi',
    // Kanada Özel - İmmigrasyon ve Çeviri
    'Çevirmen', 'Tercüman', 'İmmigrasyon Danışmanı', 'Settlement Worker',
    // Kanada Özel - Sosyal Hizmetler
    'Sosyal Hizmet Uzmanı', 'Çocuk Bakıcısı', 'Yaşlı Bakıcısı', 'Ev İşçisi', 'Nanny', 'Aile Bakıcısı',
    // Kanada Özel - Perakende Zincirleri
    'Tim Hortons Çalışanı', 'Canadian Tire Çalışanı', 'Loblaws Çalışanı', 'Shoppers Drug Mart Çalışanı', 'Walmart Çalışanı',
    // Diğer
    'Çağrı Merkezi', 'Telefon Operatörü', 'Müşteri Hizmetleri', 'Danışman', 'Freelance', 'Stajyer', 'Part-Time', 'Full-Time'
  ],
  'is-arayanlar': [
    // Genel İş Arama
    'Genel', 'Entry Level', 'Yeni Mezun', 'Kariyer Değişikliği', 'Part-Time', 'Full-Time',
    // Restoran ve Otelcilik
    'Restoran', 'Garson', 'Aşçı', 'Barista', 'Host/Hostes', 'Otel',
    // Otomotiv
    'Oto Tamir', 'Mekanik', 'Oto Satış', 'Oto Servis',
    // Perakende ve Satış
    'Satış', 'Kasiyer', 'Mağaza', 'Müşteri Hizmetleri',
    // Ofis ve İdari
    'Ofis', 'Sekreter', 'Resepsiyonist', 'Veri Girişi', 'Muhasebe',
    // Teknoloji
    'Yazılım', 'IT', 'Web Tasarım', 'Veri Analizi',
    // Sağlık
    'Sağlık', 'Hemşire', 'Tıbbi Sekreter', 'Sağlık Teknisyeni',
    // Eğitim
    'Eğitim', 'Öğretmen', 'Eğitmen', 'Tutor',
    // İnşaat ve Mühendislik
    'İnşaat', 'Usta', 'Elektrikçi', 'Tesisatçı', 'Mühendis',
    // Lojistik ve Taşımacılık
    'Şoför', 'Kurye', 'Depo', 'Lojistik',
    // Üretim
    'Üretim', 'Fabrika', 'Montaj', 'Kalite Kontrol',
    // Temizlik ve Bakım
    'Temizlik', 'Güvenlik', 'Bakım', 'Bahçıvan',
    // Kanada Özel - Kış İşleri
    'Kar Temizleme', 'Kış Bakımı', 'Tuzlama',
    // Kanada Özel - Tarım
    'Tarım', 'Çiftlik', 'Hasat',
    // Kanada Özel - Ormancılık
    'Orman', 'Ağaç Kesim',
    // Kanada Özel - Madencilik
    'Maden', 'Petrol ve Gaz',
    // Kanada Özel - Balıkçılık
    'Balıkçı', 'Balık İşleme',
    // Kanada Özel - Turizm
    'Turizm', 'Rehber', 'Kayak Eğitmeni',
    // Kanada Özel - İmmigrasyon
    'Çevirmen', 'Tercüman', 'Settlement Worker',
    // Kanada Özel - Sosyal Hizmetler
    'Bakıcı', 'Nanny', 'Yaşlı Bakımı',
    // Kanada Özel - Perakende Zincirleri
    'Tim Hortons', 'Canadian Tire', 'Loblaws', 'Walmart',
    // Diğer
    'Çağrı Merkezi', 'Freelance', 'Stajyer', 'Work From Home'
  ]
};

// Grup isimleri (yorumlardan çıkarıldı)
const GROUP_NAMES = {
  'eleman-arayanlar': {
    'Garson': 'Restoran ve Otelcilik',
    'Oto Tamir': 'Otomotiv ve Tamir',
    'Satış Temsilcisi': 'Perakende ve Satış',
    'Sekreter': 'Ofis ve İdari',
    'Yazılım Geliştirici': 'Teknoloji',
    'Hemşire': 'Sağlık',
    'Öğretmen': 'Eğitim',
    'İnşaat İşçisi': 'İnşaat ve Mühendislik',
    'Şoför': 'Lojistik ve Taşımacılık',
    'Üretim İşçisi': 'Üretim',
    'Temizlik Görevlisi': 'Temizlik ve Bakım',
    'Avukat': 'Hukuk ve Finans',
    'Pazarlama Uzmanı': 'Pazarlama ve Medya',
    'Kar Temizleme Operatörü': 'Kanada Özel - Kış İşleri',
    'Çiftçi': 'Kanada Özel - Tarım ve Hayvancılık',
    'Ormancı': 'Kanada Özel - Ormancılık',
    'Maden İşçisi': 'Kanada Özel - Madencilik',
    'Balıkçı': 'Kanada Özel - Balıkçılık',
    'Rehber': 'Kanada Özel - Turizm ve Doğa',
    'Çevirmen': 'Kanada Özel - İmmigrasyon ve Çeviri',
    'Sosyal Hizmet Uzmanı': 'Kanada Özel - Sosyal Hizmetler',
    'Tim Hortons Çalışanı': 'Kanada Özel - Perakende Zincirleri',
    'Çağrı Merkezi': 'Diğer'
  },
  'is-arayanlar': {
    'Genel': 'Genel İş Arama',
    'Restoran': 'Restoran ve Otelcilik',
    'Oto Tamir': 'Otomotiv',
    'Satış': 'Perakende ve Satış',
    'Ofis': 'Ofis ve İdari',
    'Yazılım': 'Teknoloji',
    'Sağlık': 'Sağlık',
    'Eğitim': 'Eğitim',
    'İnşaat': 'İnşaat ve Mühendislik',
    'Şoför': 'Lojistik ve Taşımacılık',
    'Üretim': 'Üretim',
    'Temizlik': 'Temizlik ve Bakım',
    'Kar Temizleme': 'Kanada Özel - Kış İşleri',
    'Tarım': 'Kanada Özel - Tarım',
    'Orman': 'Kanada Özel - Ormancılık',
    'Maden': 'Kanada Özel - Madencilik',
    'Balıkçı': 'Kanada Özel - Balıkçılık',
    'Turizm': 'Kanada Özel - Turizm',
    'Çevirmen': 'Kanada Özel - İmmigrasyon',
    'Bakıcı': 'Kanada Özel - Sosyal Hizmetler',
    'Tim Hortons': 'Kanada Özel - Perakende Zincirleri',
    'Çağrı Merkezi': 'Diğer'
  }
};

const getGroupName = (categorySlug, subcategoryName) => {
  const groups = GROUP_NAMES[categorySlug];
  if (!groups) return null;
  
  // İlk eşleşmeyi bul
  for (const [key, groupName] of Object.entries(groups)) {
    if (subcategoryName.startsWith(key) || subcategoryName === key) {
      return groupName;
    }
  }
  return null;
};

const importSubcategories = async () => {
  try {
    console.log('🚀 Alt kategoriler veritabanına aktarılıyor...\n');

    // Kategorileri al
    const categoriesResult = await pool.query(
      `SELECT id, slug FROM ${schema}.categories`
    );
    const categories = {};
    categoriesResult.rows.forEach(cat => {
      categories[cat.slug] = cat.id;
    });

    let totalImported = 0;
    let totalSkipped = 0;

    // Her kategori için alt kategorileri ekle
    for (const [categorySlug, subcategoryList] of Object.entries(SUBCATEGORIES)) {
      const categoryId = categories[categorySlug];
      
      if (!categoryId) {
        console.log(`⚠️  Kategori bulunamadı: ${categorySlug}`);
        continue;
      }

      console.log(`📦 ${categorySlug} kategorisi için alt kategoriler ekleniyor...`);

      let sortOrder = 1;
      let currentGroup = null;

      for (const subcategoryName of subcategoryList) {
        // Slug oluştur
        const slug = subcategoryName.toLowerCase()
          .replace(/\s+/g, '-')
          .replace(/[^a-z0-9-]/g, '')
          .replace(/-+/g, '-')
          .replace(/^-|-$/g, '');

        // Grup adını belirle
        const groupName = getGroupName(categorySlug, subcategoryName);
        
        // Eğer grup değiştiyse, sort_order'i sıfırla (grup içinde sıralama)
        if (groupName && groupName !== currentGroup) {
          currentGroup = groupName;
          sortOrder = 1;
        }

        // Zaten var mı kontrol et
        const existingCheck = await pool.query(
          `SELECT id FROM ${schema}.subcategories 
           WHERE category_id = $1 AND slug = $2`,
          [categoryId, slug]
        );

        if (existingCheck.rows.length > 0) {
          totalSkipped++;
          continue;
        }

        // Alt kategoriyi ekle
        try {
          await pool.query(
            `INSERT INTO ${schema}.subcategories 
             (category_id, name, slug, group_name, sort_order, is_active)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [categoryId, subcategoryName, slug, groupName, sortOrder, true]
          );
          totalImported++;
          sortOrder++;
        } catch (error) {
          if (error.code !== '23505') { // Unique constraint violation
            console.error(`❌ Hata: ${subcategoryName} - ${error.message}`);
          } else {
            totalSkipped++;
          }
        }
      }

      console.log(`✅ ${categorySlug} tamamlandı\n`);
    }

    console.log(`\n✨ İşlem tamamlandı!`);
    console.log(`📊 Toplam eklenen: ${totalImported}`);
    console.log(`⏭️  Toplam atlanan: ${totalSkipped}`);

    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Hata:', error);
    await pool.end();
    process.exit(1);
  }
};

importSubcategories();

