import { query, getSchema, initDatabase } from '../database.js';

const schema = getSchema();

// Tüm alt kategoriler (hardcoded frontend'den)
const allSubcategories = [
  // Konut
  'Daire', 'Ev', 'Villa', 'Stüdyo', 'Ofis', 'Dükkan', 'Depo', 'Arsa', 'Çiftlik', 'Bahçeli Ev', 'Penthouse', 'Loft', 'Kiralık Oda', 'Oda Arkadaşı', 'Airbnb',
  // Araba
  'Binek', 'Ticari', 'Motosiklet', 'Kamyon', 'Karavan', 'ATV', 'SUV', 'Pickup', 'Spor Araba', 'Klasik Araba', 'Elektrikli Araba', 'Hibrit', 'Minibüs', 'Otobüs', 'Traktör',
  // Beyaz Eşya
  'Buzdolabı', 'Çamaşır Makinesi', 'Bulaşık Makinesi', 'Fırın', 'Mikrodalga', 'Klima', 'Dondurucu', 'Kurutma Makinesi', 'Davlumbaz', 'Ankastre Set', 'Su Isıtıcısı', 'Elektrikli Süpürge', 'Ütü', 'Kahve Makinesi', 'Tost Makinesi', 'Blender', 'Mikser', 'Mutfak Robotu',
  // Elektronik
  'Telefon', 'Bilgisayar', 'Tablet', 'TV', 'Kamera', 'Kulaklık', 'Laptop', 'Masaüstü Bilgisayar', 'Monitör', 'Yazıcı', 'Tarayıcı', 'Oyun Konsolu', 'Oyun Kumandası', 'Hoparlör', 'Ses Sistemi', 'Projeksiyon', 'Tablet Kalemi', 'Klavye', 'Mouse', 'Webcam', 'Powerbank', 'Şarj Aleti', 'Kablo', 'Adaptör', 'Akıllı Saat', 'Fitness Band', 'Drone', 'VR Gözlük', 'Akıllı Ev Cihazı',
  // Giyim
  'Erkek', 'Kadın', 'Çocuk', 'Ayakkabı', 'Çanta', 'Aksesuar', 'Gömlek', 'Pantolon', 'Etek', 'Elbise', 'Ceket', 'Mont', 'Kazak', 'Hırka', 'Tişört', 'Şort', 'Mayo', 'İç Çamaşırı', 'Çorap', 'Eldiven', 'Şapka', 'Atkı', 'Kemer', 'Gözlük', 'Saat', 'Takı', 'Sırt Çantası', 'Bebek Giyim', 'Spor Giyim', 'Formal Giyim', 'Günlük Giyim',
  // Mobilya
  'Koltuk', 'Masa', 'Yatak', 'Dolap', 'Sandalye', 'Sehpa', 'Kanepe', 'Koltuk Takımı', 'Yemek Masası', 'Çalışma Masası', 'Yatak Odası Takımı', 'Gardırop', 'Kitaplık', 'Raf', 'TV Ünitesi', 'Vestiyer', 'Ayna', 'Komodin', 'Başlık', 'Yatak Örtüsü', 'Yastık', 'Battaniye', 'Perde', 'Halı', 'Kilim', 'Bahçe Mobilyası', 'Ofis Mobilyası', 'Çocuk Odası', 'Bebek Beşiği', 'Mama Sandalyesi', 'Bar Stool', 'Oturma Grubu'
];

// Basit çeviriler (en yaygın olanlar)
const translations = {
  'Binek': 'Passenger Car',
  'Ticari': 'Commercial',
  'Motosiklet': 'Motorcycle',
  'Kamyon': 'Truck',
  'Karavan': 'Caravan',
  'SUV': 'SUV',
  'Pickup': 'Pickup',
  'Spor Araba': 'Sports Car',
  'Klasik Araba': 'Classic Car',
  'Elektrikli Araba': 'Electric Car',
  'Hibrit': 'Hybrid',
  'Minibüs': 'Minibus',
  'Otobüs': 'Bus',
  'Traktör': 'Tractor',
  'Daire': 'Apartment',
  'Ev': 'House',
  'Villa': 'Villa',
  'Stüdyo': 'Studio',
  'Ofis': 'Office',
  'Dükkan': 'Shop',
  'Depo': 'Warehouse',
  'Arsa': 'Land',
  'Çiftlik': 'Farm',
  'Bahçeli Ev': 'House with Garden',
  'Penthouse': 'Penthouse',
  'Loft': 'Loft',
  'Kiralık Oda': 'Room for Rent',
  'Oda Arkadaşı': 'Roommate',
  'Buzdolabı': 'Refrigerator',
  'Çamaşır Makinesi': 'Washing Machine',
  'Bulaşık Makinesi': 'Dishwasher',
  'Fırın': 'Oven',
  'Mikrodalga': 'Microwave',
  'Klima': 'Air Conditioner',
  'Dondurucu': 'Freezer',
  'Kurutma Makinesi': 'Dryer',
  'Telefon': 'Phone',
  'Bilgisayar': 'Computer',
  'Tablet': 'Tablet',
  'TV': 'TV',
  'Kamera': 'Camera',
  'Kulaklık': 'Headphones',
  'Laptop': 'Laptop',
  'Erkek': 'Men',
  'Kadın': 'Women',
  'Çocuk': 'Children',
  'Ayakkabı': 'Shoes',
  'Çanta': 'Bag',
  'Aksesuar': 'Accessories',
  'Koltuk': 'Sofa',
  'Masa': 'Table',
  'Yatak': 'Bed',
  'Dolap': 'Cabinet',
  'Sandalye': 'Chair'
};

async function addSubcategoryTranslations() {
  try {
    await initDatabase();
    console.log('🔄 Alt kategoriler çeviriliyor ve kaydediliyor...');
    
    let saved = 0;
    let skipped = 0;
    
    for (const subcat of allSubcategories) {
      try {
        // Manuel çeviri varsa onu kullan
        const englishName = translations[subcat] || subcat; // Fallback: orijinal isim
        
        // Önce kontrol et
        const existing = await query(
          `SELECT id FROM ${schema}.translations 
           WHERE source_text = $1 AND source_lang = 'tr' AND target_lang = 'en' 
           LIMIT 1`,
          [subcat]
        );
        
        if (existing.rows.length === 0) {
          // Kaydet
          await query(
            `INSERT INTO ${schema}.translations (source_text, source_lang, target_lang, translated_text)
             VALUES ($1, $2, $3, $4)`,
            [subcat, 'tr', 'en', englishName]
          );
          console.log(`✅ "${subcat}" -> "${englishName}"`);
          saved++;
        } else {
          skipped++;
        }
      } catch (error) {
        console.error(`❌ Hata ("${subcat}"):`, error.message);
        skipped++;
      }
    }
    
    console.log(`\n✅ Tamamlandı: ${saved} kaydedildi, ${skipped} atlandı`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Hata:', error.message);
    process.exit(1);
  }
}

addSubcategoryTranslations();

