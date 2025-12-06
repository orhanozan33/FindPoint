import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, TurkishLira, X } from 'lucide-react';
import { getSubcategoriesByCategory } from '../../services/subcategoriesApi.js';
import { useLanguage } from '../../contexts/LanguageContext';
import { t } from '../../utils/translations';
import { translateCategories, translateSubcategoryName, translateCategoryName } from '../../utils/translateContent';

// Kanada eyaletleri ve şehirleri
const CANADIAN_PROVINCES = {
  'Alberta': ['Calgary', 'Edmonton', 'Red Deer', 'Lethbridge'],
  'British Columbia': ['Vancouver', 'Victoria', 'Surrey', 'Burnaby', 'Richmond'],
  'Manitoba': ['Winnipeg', 'Brandon'],
  'New Brunswick': ['Moncton', 'Saint John', 'Fredericton'],
  'Newfoundland and Labrador': ['St. John\'s'],
  'Northwest Territories': ['Yellowknife'],
  'Nova Scotia': ['Halifax', 'Dartmouth'],
  'Nunavut': ['Iqaluit'],
  'Ontario': ['Toronto', 'Ottawa', 'Mississauga', 'Brampton', 'Hamilton', 'London', 'Windsor'],
  'Prince Edward Island': ['Charlottetown'],
  'Quebec': ['Montreal', 'Quebec City', 'Laval', 'Gatineau'],
  'Saskatchewan': ['Saskatoon', 'Regina'],
  'Yukon': ['Whitehorse']
};

// Alt kategoriler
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

const SearchSidebar = ({ filters, onChange, loading, categories, selectedCategory, onCategoryChange, onClose }) => {
  const { language } = useLanguage();
  const [localFilters, setLocalFilters] = useState(filters || {});
  const [translatedCategories, setTranslatedCategories] = useState(categories || []);
  const [fallbackCategoryNames, setFallbackCategoryNames] = useState({
    'konut': 'Konut',
    'araba': 'Araba',
    'beyaz-esya': 'Beyaz Eşya',
    'elektronik': 'Elektronik',
    'giyim': 'Giyim',
    'mobilya': 'Mobilya'
  });
  
  // Kategorileri çevir
  useEffect(() => {
    const translate = async () => {
      if (categories && categories.length > 0) {
        const translated = await translateCategories(categories, language);
        setTranslatedCategories(translated);
      }
      
    };
    translate();
  }, [categories, language]);
  const [selectedProvince, setSelectedProvince] = useState(filters?.province || '');
  const [availableCities, setAvailableCities] = useState([]);
  const [selectedSubcategory, setSelectedSubcategory] = useState(filters?.subcategory || '');
  const [subcategorySearch, setSubcategorySearch] = useState('');
  const [dbSubcategories, setDbSubcategories] = useState([]); // Veritabanından çekilen alt kategoriler
  const [translatedSubcategories, setTranslatedSubcategories] = useState([]); // Çevrilmiş alt kategoriler
  const searchTimeoutRef = useRef(null);

  // Alt kategorileri çevir
  useEffect(() => {
    const translateSubcategories = async () => {
      if (selectedCategory && SUBCATEGORIES[selectedCategory]) {
        const subcats = SUBCATEGORIES[selectedCategory];
        if (language !== 'tr') {
          const translated = await Promise.all(
            subcats.map(subcat => translateSubcategoryName(subcat, language))
          );
          setTranslatedSubcategories(translated);
        } else {
          setTranslatedSubcategories(subcats);
        }
      } else {
        setTranslatedSubcategories([]);
      }
    };
    translateSubcategories();
  }, [selectedCategory, language]);

  useEffect(() => {
    setLocalFilters(filters || {});
    setSelectedProvince(filters?.province || '');
    setSelectedSubcategory(filters?.subcategory || '');
  }, [filters]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (selectedProvince && CANADIAN_PROVINCES[selectedProvince]) {
      setAvailableCities(CANADIAN_PROVINCES[selectedProvince]);
      // Eğer seçili şehir bu eyalette yoksa temizle
      if (localFilters.city && !CANADIAN_PROVINCES[selectedProvince].includes(localFilters.city)) {
        const next = { ...localFilters, city: '' };
        setLocalFilters(next);
      }
    } else {
      setAvailableCities([]);
    }
  }, [selectedProvince, localFilters.city]);

  const updateField = (field, value) => {
    // Arama sorgusu için case-insensitive normalize et (backend zaten LOWER kullanıyor ama frontend'de de normalize edelim)
    const normalizedValue = field === 'query' ? value.trim() : value;
    const next = { ...localFilters, [field]: normalizedValue };
    setLocalFilters(next);
    
    // Arama sorgusu için otomatik arama (debounce ile)
    if (field === 'query') {
      // Önceki timeout'u temizle
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
      
      // 500ms sonra otomatik arama yap
      searchTimeoutRef.current = setTimeout(() => {
        if (onChange) {
          onChange({
            ...next,
            query: normalizedValue || '',
            minPrice: localFilters.minPrice || '',
            maxPrice: localFilters.maxPrice || '',
            province: selectedProvince || '',
            city: localFilters.city || '',
            subcategory: selectedSubcategory || '',
          });
        }
      }, 500);
    }
  };

  const handleProvinceChange = (province) => {
    setSelectedProvince(province);
    updateField('province', province);
    updateField('city', ''); // Şehri temizle
  };

  const applyFilters = (e) => {
    e.preventDefault();
    if (onChange) {
      onChange({
        ...localFilters,
        query: localFilters.query || '',
        minPrice: localFilters.minPrice || '',
        maxPrice: localFilters.maxPrice || '',
        province: selectedProvince || '',
        city: localFilters.city || '',
        subcategory: selectedSubcategory || '',
      });
    }
  };

  const clearFilters = () => {
    const cleared = {
      query: '',
      minPrice: '',
      maxPrice: '',
      province: '',
      city: '',
      subcategory: '',
    };
    setLocalFilters(cleared);
    setSelectedProvince('');
    setSelectedSubcategory('');
    setAvailableCities([]);
    if (onChange) onChange(cleared);
  };

  return (
    <aside className={`
      w-full max-w-[76.5vw] sm:max-w-none md:w-48 lg:w-52 
      bg-white md:bg-gray-200 
      border-r border-gray-300 md:border-gray-400 
      md:sticky md:top-[88px] md:h-[calc(100vh-96px)] 
      md:overflow-y-auto 
      shadow-2xl md:shadow-sm md:shadow-none 
      fixed md:relative 
      left-0 top-[21vh] md:top-auto 
      h-[70vh] md:h-auto 
      z-40 md:z-auto 
      overflow-y-auto
      md:transition-none
      transform transition-transform duration-300 ease-in-out
      ${onClose ? 'translate-x-0' : 'translate-x-0'}
    `}>
      {/* Mobile close / title - Modern Design */}
      <div className="md:hidden sticky top-0 z-10 bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-400 px-3 py-3 shadow-lg">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center">
              <Search className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">{t('search', language)} {t('filter', language)}</h2>
              <p className="text-[10px] text-white/80">{t('filter', language)}</p>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex items-center justify-center w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 backdrop-blur-sm transition-all"
              aria-label="Menüyü kapat"
            >
              <X className="w-4 h-4 text-white" />
            </button>
          )}
        </div>
      </div>

      <form onSubmit={applyFilters} className="p-3 md:p-3 space-y-3 md:space-y-3 bg-white md:bg-transparent">
        <div className="hidden md:flex items-center gap-2 mb-1">
          <Search className="w-3 h-3 text-blue-600" />
          <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">
            {t('search', language)}
          </span>
        </div>

        {/* Metin arama - Modern Design */}
        <div>
          <label className="block text-xs font-semibold text-gray-800 mb-1.5 md:text-[10px] md:text-gray-600 md:mb-1">
            {t('productOrDescription', language)}
          </label>
          <div className="relative">
            <div className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10">
              <Search className="w-3.5 h-3.5 md:w-3 md:h-3 text-blue-600 md:text-gray-400" />
            </div>
            <input
              type="text"
              value={localFilters.query || ''}
              onChange={(e) => updateField('query', e.target.value)}
              onKeyDown={(e) => {
                // Enter'a basıldığında hemen arama yap
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (searchTimeoutRef.current) {
                    clearTimeout(searchTimeoutRef.current);
                  }
                  applyFilters(e);
                }
              }}
              placeholder={t('productBrandOrDescription', language) + '...'}
              className="w-full pl-9 pr-3 py-2 md:pl-7 md:pr-2 md:py-1.5 text-xs md:text-xs border-2 border-gray-200 md:border-gray-300 rounded-lg md:rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 placeholder:text-gray-400 bg-gray-50 focus:bg-white transition-all shadow-sm focus:shadow-md"
            />
          </div>
        </div>

        {/* Kategoriler - Seçmeli Bar - Modern Design */}
        <div>
          <label className="block text-xs font-semibold text-gray-800 mb-1.5 md:text-[10px] md:text-gray-600 md:mb-1">
            {t('category', language)}
          </label>
          <div className="relative">
            <select
              value={selectedCategory || ''}
              onChange={(e) => {
                const newCategory = e.target.value || null;
                setSelectedSubcategory(''); // Alt kategoriyi temizle
                updateField('subcategory', '');
                if (onCategoryChange) onCategoryChange(newCategory);
              }}
              className="w-full pl-3 pr-9 py-2 md:pl-2 md:pr-8 md:py-1.5 text-xs md:text-xs border-2 border-gray-200 md:border-gray-300 rounded-lg md:rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-gray-50 md:bg-white focus:bg-white appearance-none cursor-pointer transition-all shadow-sm focus:shadow-md"
            >
              <option value="">{t('allCategories')}</option>
              {translatedCategories && translatedCategories.length > 0 ? (
                translatedCategories.map((category) => (
                  <option key={category.id} value={category.slug}>
                    {category.icon} {category.name}
                  </option>
                ))
              ) : null}
            </select>
            <div className="absolute right-2.5 md:right-2 top-1/2 -translate-y-1/2 pointer-events-none">
              <svg className="w-4 h-4 md:w-3 md:h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>
        </div>

        {/* Alt Kategoriler */}
        {selectedCategory && SUBCATEGORIES[selectedCategory] && (
          <div>
            <label className="block text-[10px] font-medium text-gray-600 mb-1">
              {t('subcategory', language)}
            </label>
            {/* Arama Kutusu */}
            <div className="relative mb-2">
              <input
                type="text"
                value={subcategorySearch}
                onChange={(e) => setSubcategorySearch(e.target.value)}
                placeholder={`${t('search', language)} ${t('subcategory', language).toLowerCase()}...`}
                className="w-full pl-7 pr-7 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white"
              />
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400" />
              {subcategorySearch && (
                <button
                  onClick={() => setSubcategorySearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <div className="relative">
              <select
                value={selectedSubcategory || ''}
                onChange={(e) => {
                  const subcat = e.target.value || '';
                  setSelectedSubcategory(subcat);
                  updateField('subcategory', subcat);
                  setSubcategorySearch(''); // Seçimden sonra aramayı temizle
                }}
                className="w-full pl-2 pr-8 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white appearance-none cursor-pointer"
              >
                <option value="">{t('allSubcategories', language)}</option>
                {(() => {
                  // Çevrilmiş alt kategorileri kullan (hem backend hem statik veriler çevrildi)
                  const allSubcategories = translatedSubcategories.length > 0
                    ? translatedSubcategories
                    : (dbSubcategories.length > 0 
                      ? dbSubcategories 
                      : (SUBCATEGORIES[selectedCategory] || []));
                  
                  // Arama filtresi uygula (case-insensitive)
                  const filteredSubcategories = subcategorySearch
                    ? allSubcategories.filter(subcat => {
                        const name = typeof subcat === 'string' ? subcat : (subcat?.name || '');
                        return name.toLowerCase().includes(subcategorySearch.toLowerCase());
                      })
                    : allSubcategories;
                  
                  return filteredSubcategories.map((subcat) => {
                    const name = typeof subcat === 'string' ? subcat : (subcat?.name || '');
                    const value = typeof subcat === 'string' ? subcat : (subcat?.slug || subcat?.name || '');
                    return (
                      <option key={value} value={value}>
                        {name}
                      </option>
                    );
                  });
                })()}
              </select>
              <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>
        )}

        {/* Eyalet */}
        <div>
          <label className="block text-[10px] font-medium text-gray-600 mb-1">
            {t('province', language)}
          </label>
          <div className="relative">
            <MapPin className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none z-10" />
            <select
              value={selectedProvince}
              onChange={(e) => handleProvinceChange(e.target.value)}
              className="w-full pl-7 pr-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white appearance-none cursor-pointer"
            >
              <option value="">{t('allProvinces')}</option>
              {Object.keys(CANADIAN_PROVINCES).map((province) => (
                <option key={province} value={province}>
                  {province}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Şehir */}
        {selectedProvince && availableCities.length > 0 && (
          <div>
            <label className="block text-[10px] font-medium text-gray-600 mb-1">
              Şehir
            </label>
            <div className="relative">
              <MapPin className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none z-10" />
              <select
                value={localFilters.city || ''}
                onChange={(e) => updateField('city', e.target.value)}
                className="w-full pl-7 pr-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white appearance-none cursor-pointer"
              >
                <option value="">Tüm Şehirler</option>
                {availableCities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Fiyat aralığı */}
        <div>
          <label className="block text-[10px] font-medium text-gray-600 mb-1">
            {t('price', language)} ($ CAD)
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <div className="relative">
              <TurkishLira className="absolute left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400" />
              <input
                type="number"
                min="0"
                value={localFilters.minPrice || ''}
                onChange={(e) => updateField('minPrice', e.target.value)}
                placeholder="Min"
                className="w-full pl-6 pr-1.5 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 placeholder:text-gray-400"
              />
            </div>
            <div className="relative">
              <TurkishLira className="absolute left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400" />
              <input
                type="number"
                min="0"
                value={localFilters.maxPrice || ''}
                onChange={(e) => updateField('maxPrice', e.target.value)}
                placeholder="Max"
                className="w-full pl-6 pr-1.5 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 placeholder:text-gray-400"
              />
            </div>
          </div>
        </div>

        {/* Butonlar - Modern Design */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-1 md:pt-1">
          <button
            type="button"
            onClick={clearFilters}
            className="flex items-center justify-center gap-1.5 px-3 py-2 md:px-3 md:py-1.5 text-xs md:text-[10px] text-gray-600 md:text-gray-500 hover:text-gray-800 md:hover:text-gray-700 border-2 border-gray-200 md:border-0 rounded-lg md:rounded bg-white md:bg-transparent hover:bg-gray-50 transition-all font-medium"
          >
            <X className="w-3.5 h-3.5 md:w-2.5 md:h-2.5" />
            <span>{t('clear', language)}</span>
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center justify-center gap-1.5 px-4 py-2 md:px-2 md:py-1 bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-400 text-white text-xs md:text-[10px] font-semibold md:font-semibold rounded-lg md:rounded hover:from-blue-700 hover:via-sky-600 hover:to-cyan-500 transition-all shadow-md hover:shadow-lg transform hover:scale-105 md:hover:scale-100 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            <Search className="w-4 h-4 md:w-2.5 md:h-2.5" />
            <span>{t('search', language)}</span>
          </button>
        </div>
      </form>
    </aside>
  );
};

export default SearchSidebar;


