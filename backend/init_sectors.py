import asyncio
import asyncpg
import os
from dotenv import load_dotenv

load_dotenv()

DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'port': int(os.getenv('DB_PORT', 5432)),
    'database': os.getenv('DB_NAME', 'marketplace'),
    'user': os.getenv('DB_USER', 'postgres'),
    'password': os.getenv('DB_PASSWORD', '333333'),
}

SCHEMA = os.getenv('DB_SCHEMA', 'uygulama')

async def init_sectors():
    conn = await asyncpg.connect(**DB_CONFIG)
    
    # 90+ İşletme sektörü
    sectors = [
        ('Restoran', 'restoran', '🍽️'),
        ('Cafe', 'cafe', '☕'),
        ('Elektronik Tamir', 'elektronik-tamir', '🔧'),
        ('Güzellik Salonu', 'guzellik-salonu', '💅'),
        ('Fitness', 'fitness', '💪'),
        ('Otel', 'otel', '🏨'),
        ('Spa', 'spa', '🧖'),
        ('Berber', 'berber', '✂️'),
        ('Oyun Salonu', 'oyun-salonu', '🎮'),
        ('Sinema', 'sinema', '🎬'),
        ('Tiyatro', 'tiyatro', '🎭'),
        ('Bar', 'bar', '🍺'),
        ('Pastane', 'pastane', '🍰'),
        ('Fırın', 'firin', '🥖'),
        ('Butik', 'butik', '👗'),
        ('Mağaza', 'magaza', '🏪'),
        ('Market', 'market', '🛒'),
        ('Süpermarket', 'supermarket', '🛒'),
        ('Bakkal', 'bakkal', '🏬'),
        ('Galeri', 'galeri', '🖼️'),
        ('Pansiyon', 'pansiyon', '🏠'),
        ('Hostel', 'hostel', '🛏️'),
        ('Motel', 'motel', '🛣️'),
        ('Resort', 'resort', '🏖️'),
        ('Stok Alanı', 'stok-alani', '📦'),
        ('Eğitim', 'egitim', '📚'),
        ('Kurs', 'kurs', '📖'),
        ('Okul', 'okul', '🏫'),
        ('Akademi', 'akademi', '🎓'),
        ('Özel Ders', 'ozel-ders', '✏️'),
        ('Sağlık', 'saglik', '🏥'),
        ('Klinik', 'klinik', '🏥'),
        ('Hastane', 'hastane', '🏥'),
        ('Eczane', 'eczane', '💊'),
        ('Diş Kliniği', 'dis-klinigi', '🦷'),
        ('Spor Salonu', 'spor-salonu', '🏋️'),
        ('Yüzme Havuzu', 'yuzme-havuzu', '🏊'),
        ('Tenis Kortu', 'tenis-kortu', '🎾'),
        ('Kuaför', 'kuafor', '💇'),
        ('Masaj Salonu', 'masaj-salonu', '💆'),
        ('Oto Tamir', 'oto-tamir', '🔧'),
        ('Araç Servisi', 'arac-servisi', '🚗'),
        ('Oto Yıkama', 'oto-yikama', '🚿'),
        ('Lastikçi', 'lastikci', '🛞'),
        ('Kargo', 'kargo', '📦'),
        ('Nakliye', 'nakliye', '🚚'),
        ('Taşımacılık', 'tasimacilik', '🚛'),
        ('Lojistik', 'lojistik', '📋'),
        ('Teknoloji', 'teknoloji', '💻'),
        ('Yazılım', 'yazilim', '💾'),
        ('IT Hizmetleri', 'it-hizmetleri', '🖥️'),
        ('Dijital Ajans', 'dijital-ajans', '🎨'),
        ('İnşaat', 'insaat', '🏗️'),
        ('Mimarlık', 'mimarlik', '📐'),
        ('Mühendislik', 'muhendislik', '⚙️'),
        ('Danışmanlık', 'danismanlik', '💼'),
        ('Hukuk', 'hukuk', '⚖️'),
        ('Muhasebe', 'muhasebe', '📊'),
        ('Finans', 'finans', '💰'),
        ('Sigorta', 'sigorta', '🛡️'),
        ('Emlak', 'emlak', '🏘️'),
        ('Medya', 'medya', '📺'),
        ('Reklam', 'reklam', '📢'),
        ('Pazarlama', 'pazarlama', '📈'),
        ('PR Ajansı', 'pr-ajansi', '📰'),
        ('Turizm', 'turizm', '✈️'),
        ('Acenta', 'acenta', '🎫'),
        ('Rehberlik', 'rehberlik', '🗺️'),
        ('Elektrik', 'elektrik', '⚡'),
        ('Su Tesisatı', 'su-tesisati', '💧'),
    ]
    
    for name, slug, icon in sectors:
        await conn.execute(f'''
            INSERT INTO {SCHEMA}.business_sectors (name, slug, icon, form_fields)
            VALUES ($1, $2, $3, '[]'::jsonb)
            ON CONFLICT (slug) DO NOTHING
        ''', name, slug, icon)
    
    print(f'✅ {len(sectors)} işletme sektörü eklendi')
    
    # Alt kategorileri ekle
    subcategories = [
        # Konut alt kategorileri
        (1, 'Daire', 'daire', 'Konut Tipi', 1),
        (1, 'Müstakil Ev', 'mustakil-ev', 'Konut Tipi', 2),
        (1, 'Villa', 'villa', 'Konut Tipi', 3),
        (1, 'Residence', 'residence', 'Konut Tipi', 4),
        (1, 'Dublex', 'dublex', 'Konut Tipi', 5),
        (1, 'Triplex', 'triplex', 'Konut Tipi', 6),
        
        # Araba alt kategorileri  
        (2, 'Sedan', 'sedan', 'Araç Tipi', 1),
        (2, 'Hatchback', 'hatchback', 'Araç Tipi', 2),
        (2, 'SUV', 'suv', 'Araç Tipi', 3),
        (2, 'Station Wagon', 'station-wagon', 'Araç Tipi', 4),
        (2, 'Coupe', 'coupe', 'Araç Tipi', 5),
        (2, 'Cabrio', 'cabrio', 'Araç Tipi', 6),
        (2, 'Pickup', 'pickup', 'Araç Tipi', 7),
        (2, 'Panelvan', 'panelvan', 'Araç Tipi', 8),
        
        # Elektronik alt kategorileri
        (4, 'Telefon', 'telefon', 'Cihaz Tipi', 1),
        (4, 'Tablet', 'tablet', 'Cihaz Tipi', 2),
        (4, 'Laptop', 'laptop', 'Cihaz Tipi', 3),
        (4, 'Bilgisayar', 'bilgisayar', 'Cihaz Tipi', 4),
        (4, 'TV', 'tv', 'Cihaz Tipi', 5),
        (4, 'Monitör', 'monitor', 'Cihaz Tipi', 6),
        (4, 'Kulaklık', 'kulaklik', 'Cihaz Tipi', 7),
        (4, 'Kamera', 'kamera', 'Cihaz Tipi', 8),
    ]
    
    for cat_id, name, slug, group, order in subcategories:
        await conn.execute(f'''
            INSERT INTO {SCHEMA}.subcategories (category_id, name, slug, group_name, sort_order)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (category_id, slug) DO NOTHING
        ''', cat_id, name, slug, group, order)
    
    print(f'✅ {len(subcategories)} alt kategori eklendi')
    
    await conn.close()
    print('✅ Sektörler ve alt kategoriler hazır')

if __name__ == '__main__':
    asyncio.run(init_sectors())
