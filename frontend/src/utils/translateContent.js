// Backend'den gelen içerikleri çevirmek için helper fonksiyonlar
import { translateText } from '../services/translateApi';

// Alt kategori statik çevirileri (TÜM alt kategoriler için)
const SUBCATEGORY_TRANSLATIONS = {
  'en': {
    // Konut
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
    'Airbnb': 'Airbnb',
    
    // Araba
    'Binek': 'Sedan',
    'Ticari': 'Commercial',
    'Motosiklet': 'Motorcycle',
    'Pickup': 'Pickup Truck',
    'Minibüs': 'Minivan',
    'Otobüs': 'Bus',
    'Tır': 'Semi Truck',
    'Kamyon': 'Truck',
    'Karavan': 'RV',
    'ATV': 'ATV',
    
    // Beyaz Eşya
    'Buzdolabı': 'Refrigerator',
    'Çamaşır Makinesi': 'Washing Machine',
    'Bulaşık Makinesi': 'Dishwasher',
    'Fırın': 'Oven',
    'Mikrodalga': 'Microwave',
    'Klima': 'Air Conditioner',
    'Dondurucu': 'Freezer',
    'Kurutma Makinesi': 'Dryer',
    'Davlumbaz': 'Range Hood',
    'Ankastre Set': 'Built-in Set',
    'Su Isıtıcısı': 'Water Heater',
    'Elektrikli Süpürge': 'Vacuum Cleaner',
    'Ütü': 'Iron',
    'Kahve Makinesi': 'Coffee Maker',
    'Tost Makinesi': 'Toaster',
    'Blender': 'Blender',
    'Mikser': 'Mixer',
    'Mutfak Robotu': 'Food Processor',
    
    // Elektronik
    'Telefon': 'Phone',
    'Bilgisayar': 'Computer',
    'Tablet': 'Tablet',
    'TV': 'TV',
    'Kamera': 'Camera',
    'Kulaklık': 'Headphones',
    'Laptop': 'Laptop',
    'Monitör': 'Monitor',
    'Yazıcı': 'Printer',
    'Oyun Konsolu': 'Gaming Console',
    'Ses Sistemi': 'Sound System',
    'Projeksiyon': 'Projector',
    'Klavye': 'Keyboard',
    'Mouse': 'Mouse',
    'Webcam': 'Webcam',
    'Powerbank': 'Power Bank',
    'Şarj Aleti': 'Charger',
    'Akıllı Saat': 'Smart Watch',
    'Drone': 'Drone',
    'VR Gözlük': 'VR Headset',
    'Akıllı Ev Cihazı': 'Smart Home Device',
    
    // Giyim
    'Erkek': 'Men',
    'Kadın': 'Women',
    'Çocuk': 'Kids',
    'Ayakkabı': 'Shoes',
    'Çanta': 'Bag',
    'Aksesuar': 'Accessories',
    'Gömlek': 'Shirt',
    'Pantolon': 'Pants',
    'Etek': 'Skirt',
    'Elbise': 'Dress',
    'Ceket': 'Jacket',
    'Mont': 'Coat',
    'Kazak': 'Sweater',
    'Hırka': 'Cardigan',
    'Tişört': 'T-Shirt',
    'Şort': 'Shorts',
    'Mayo': 'Swimsuit',
    'İç Çamaşırı': 'Underwear',
    'Çorap': 'Socks',
    'Eldiven': 'Gloves',
    'Şapka': 'Hat',
    'Atkı': 'Scarf',
    'Kemer': 'Belt',
    'Gözlük': 'Glasses',
    'Saat': 'Watch',
    'Takı': 'Jewelry',
    'Sırt Çantası': 'Backpack',
    'Bebek Giyim': 'Baby Clothes',
    'Spor Giyim': 'Sportswear',
    'Formal Giyim': 'Formal Wear',
    'Günlük Giyim': 'Casual Wear',
    
    // Mobilya
    'Koltuk': 'Armchair',
    'Masa': 'Table',
    'Yatak': 'Bed',
    'Dolap': 'Closet',
    'Sandalye': 'Chair',
    'Sehpa': 'Coffee Table',
    'Kanepe': 'Sofa',
    'Koltuk Takımı': 'Sofa Set',
    'Yemek Masası': 'Dining Table',
    'Çalışma Masası': 'Desk',
    'Yatak Odası Takımı': 'Bedroom Set',
    'Gardırop': 'Wardrobe',
    'Kitaplık': 'Bookshelf',
    'Raf': 'Shelf',
    'TV Ünitesi': 'TV Stand',
    'Vestiyer': 'Coat Rack',
    'Ayna': 'Mirror',
    'Komodin': 'Nightstand',
    'Başlık': 'Headboard',
    'Yatak Örtüsü': 'Bedspread',
    'Yastık': 'Pillow',
    'Battaniye': 'Blanket',
    'Perde': 'Curtain',
    'Halı': 'Carpet',
    'Kilim': 'Rug',
    'Bahçe Mobilyası': 'Garden Furniture',
    'Ofis Mobilyası': 'Office Furniture',
    'Çocuk Odası': 'Kids Room',
    'Bebek Beşiği': 'Crib',
    'Mama Sandalyesi': 'High Chair',
    'Bar Stool': 'Bar Stool',
    'Oturma Grubu': 'Seating Set',
    
    // Eleman Arayanlar
    'Garson': 'Waiter',
    'Servis Elemanı': 'Server',
    'Barmen': 'Bartender',
    'Barista': 'Barista',
    'Aşçı': 'Cook',
    'Sous Chef': 'Sous Chef',
    'Şef': 'Chef',
    'Pastacı': 'Pastry Chef',
    'Bulaşıkçı': 'Dishwasher',
    'Host/Hostes': 'Host/Hostess',
    'Kasiyer (Restoran)': 'Cashier (Restaurant)',
    'Oto Tamir': 'Auto Repair',
    'Oto Elektrik': 'Auto Electric',
    'Kaporta': 'Bodywork',
    'Oto Boya': 'Auto Paint',
    'Oto Cam': 'Auto Glass',
    'Lastikçi': 'Tire Shop',
    'Oto Yıkama': 'Car Wash',
    'Oto Detay': 'Car Detailing',
    'Motor Tamiri': 'Engine Repair',
    'Şanzıman Tamiri': 'Transmission Repair',
    'Fren Tamiri': 'Brake Repair',
    'Klima Tamiri': 'AC Repair',
    'Elektrikçi (Oto)': 'Auto Electrician',
    'Mekanik': 'Mechanic',
    'Oto Servis Danışmanı': 'Auto Service Advisor',
    'Oto Parça Satış': 'Auto Parts Sales',
    'Oto Galeri Satış': 'Auto Dealer',
    'Oto Sigorta Uzmanı': 'Auto Insurance Specialist',
    'Satış Temsilcisi': 'Sales Representative',
    'Kasiyer': 'Cashier',
    'Mağaza Yöneticisi': 'Store Manager',
    'Stok Görevlisi': 'Stock Clerk',
    'Görsel Düzenleme': 'Visual Merchandiser',
    'Müşteri Temsilcisi': 'Customer Service Representative',
    'Danışman': 'Consultant',
    'Sekreter': 'Secretary',
    'Resepsiyonist': 'Receptionist',
    'Ofis Asistanı': 'Office Assistant',
    'Veri Girişi': 'Data Entry',
    'Muhasebeci': 'Accountant',
    'Finans Uzmanı': 'Finance Specialist',
    'İnsan Kaynakları Uzmanı': 'HR Specialist',
    'Yazılım Geliştirici': 'Software Developer',
    'Web Tasarımcı': 'Web Designer',
    'IT Destek': 'IT Support',
    'Sistem Yöneticisi': 'System Administrator',
    'Veri Analisti': 'Data Analyst',
    'Proje Yöneticisi': 'Project Manager',
    'Hemşire': 'Nurse',
    'Doktor': 'Doctor',
    'Eczacı': 'Pharmacist',
    'Fizyoterapist': 'Physiotherapist',
    'Diş Hekimi': 'Dentist',
    'Tıbbi Sekreter': 'Medical Secretary',
    'Sağlık Teknisyeni': 'Health Technician',
    'Öğretmen': 'Teacher',
    'Eğitmen': 'Instructor',
    'Özel Ders Öğretmeni': 'Private Tutor',
    'Okul Müdürü': 'School Principal',
    'Eğitim Koordinatörü': 'Education Coordinator',
    'İnşaat İşçisi': 'Construction Worker',
    'Usta': 'Master Craftsman',
    'Elektrikçi': 'Electrician',
    'Tesisatçı': 'Plumber',
    'Boyacı': 'Painter',
    'Marangoz': 'Carpenter',
    'Mühendis': 'Engineer',
    'Mimar': 'Architect',
    'Proje Müdürü': 'Project Manager',
    'Çatı Ustası': 'Roofer',
    'Duvar Ustası': 'Mason',
    'Fayans Ustası': 'Tile Installer',
    'Sıva Ustası': 'Plasterer',
    'Alçı Ustası': 'Drywall Installer',
    'Isıtma Soğutma Teknisyeni': 'HVAC Technician',
    'HVAC Teknisyeni': 'HVAC Technician',
    'Şoför': 'Driver',
    'Kurye': 'Courier',
    'Depo Görevlisi': 'Warehouse Worker',
    'Forklift Operatörü': 'Forklift Operator',
    'Lojistik Uzmanı': 'Logistics Specialist',
    'Nakliye Koordinatörü': 'Shipping Coordinator',
    'Kargo Görevlisi': 'Shipping Clerk',
    'Teslimat Şoförü': 'Delivery Driver',
    'Üretim İşçisi': 'Production Worker',
    'Kalite Kontrol': 'Quality Control',
    'Makine Operatörü': 'Machine Operator',
    'Montaj İşçisi': 'Assembly Worker',
    'Paketleme İşçisi': 'Packaging Worker',
    'Kaynakçı': 'Welder',
    'CNC Operatörü': 'CNC Operator',
    'Temizlik Görevlisi': 'Janitor',
    'Güvenlik Görevlisi': 'Security Guard',
    'Bakım Onarım': 'Maintenance',
    'Bahçıvan': 'Gardener',
    'Kapıcı': 'Concierge',
    'Kar Temizleme': 'Snow Removal',
    'Çim Bakımı': 'Lawn Care',
    'Peyzaj İşçisi': 'Landscaper',
    'Avukat': 'Lawyer',
    'Hukuk Müşaviri': 'Legal Advisor',
    'Mali Müşavir': 'Financial Advisor',
    'Denetçi': 'Auditor',
    'Sigorta Uzmanı': 'Insurance Specialist',
    'Pazarlama Uzmanı': 'Marketing Specialist',
    'Sosyal Medya Uzmanı': 'Social Media Specialist',
    'İçerik Editörü': 'Content Editor',
    'Grafik Tasarımcı': 'Graphic Designer',
    'Fotoğrafçı': 'Photographer',
    'Video Editörü': 'Video Editor',
    'Kar Temizleme Operatörü': 'Snow Removal Operator',
    'Buz Temizleme': 'Ice Removal',
    'Kış Bakımı': 'Winter Maintenance',
    'Tuzlama Operatörü': 'Salting Operator',
    'Çiftçi': 'Farmer',
    'Tarım İşçisi': 'Farm Worker',
    'Hayvan Bakıcısı': 'Animal Caretaker',
    'Sütçü': 'Dairyman',
    'Ahır İşçisi': 'Barn Worker',
    'Tarla İşçisi': 'Field Worker',
    'Hasat İşçisi': 'Harvester',
    'Ormancı': 'Forester',
    'Ağaç Kesim İşçisi': 'Lumberjack',
    'Odun İşçisi': 'Wood Worker',
    'Orman Teknisyeni': 'Forest Technician',
    'Maden İşçisi': 'Miner',
    'Maden Teknisyeni': 'Mining Technician',
    'Petrol ve Gaz İşçisi': 'Oil and Gas Worker',
    'Sondaj Operatörü': 'Drilling Operator',
    'Balıkçı': 'Fisherman',
    'Balık İşleme İşçisi': 'Fish Processor',
    'Denizci': 'Sailor',
    'Gemi Mürettebatı': 'Ship Crew',
    'Rehber': 'Guide',
    'Doğa Rehberi': 'Nature Guide',
    'Kamp Danışmanı': 'Camp Counselor',
    'Kayak Eğitmeni': 'Ski Instructor',
    'Snowboard Eğitmeni': 'Snowboard Instructor',
    'Balık Avı Rehberi': 'Fishing Guide',
    'Çevirmen': 'Translator',
    'Tercüman': 'Interpreter',
    'İmmigrasyon Danışmanı': 'Immigration Consultant',
    'Settlement Worker': 'Settlement Worker',
    'Sosyal Hizmet Uzmanı': 'Social Worker',
    'Çocuk Bakıcısı': 'Child Caregiver',
    'Yaşlı Bakıcısı': 'Elderly Caregiver',
    'Ev İşçisi': 'Housekeeper',
    'Nanny': 'Nanny',
    'Aile Bakıcısı': 'Family Caregiver',
    'Tim Hortons Çalışanı': 'Tim Hortons Employee',
    'Canadian Tire Çalışanı': 'Canadian Tire Employee',
    'Loblaws Çalışanı': 'Loblaws Employee',
    'Shoppers Drug Mart Çalışanı': 'Shoppers Drug Mart Employee',
    'Walmart Çalışanı': 'Walmart Employee',
    'Çağrı Merkezi': 'Call Center',
    'Telefon Operatörü': 'Phone Operator',
    'Müşteri Hizmetleri': 'Customer Service',
    'Freelance': 'Freelance',
    'Stajyer': 'Intern',
    'Part-Time': 'Part-Time',
    'Full-Time': 'Full-Time',
    
    // İş Arayanlar
    'Genel': 'General',
    'Entry Level': 'Entry Level',
    'Yeni Mezun': 'Recent Graduate',
    'Kariyer Değişikliği': 'Career Change',
    'Restoran': 'Restaurant',
    'Otel': 'Hotel',
    'Oto Satış': 'Auto Sales',
    'Oto Servis': 'Auto Service',
    'Satış': 'Sales',
    'Mağaza': 'Store',
    'Ofis': 'Office',
    'Muhasebe': 'Accounting',
    'Yazılım': 'Software',
    'IT': 'IT',
    'Web Tasarım': 'Web Design',
    'Veri Analizi': 'Data Analysis',
    'Sağlık': 'Healthcare',
    'Eğitim': 'Education',
    'Tutor': 'Tutor',
    'İnşaat': 'Construction',
    'Depo': 'Warehouse',
    'Lojistik': 'Logistics',
    'Üretim': 'Manufacturing',
    'Fabrika': 'Factory',
    'Montaj': 'Assembly',
    'Temizlik': 'Cleaning',
    'Güvenlik': 'Security',
    'Bakım': 'Maintenance',
    'Tuzlama': 'Salting',
    'Tarım': 'Agriculture',
    'Çiftlik': 'Farm',
    'Hasat': 'Harvest',
    'Orman': 'Forest',
    'Ağaç Kesim': 'Logging',
    'Maden': 'Mining',
    'Petrol ve Gaz': 'Oil and Gas',
    'Balık İşleme': 'Fish Processing',
    'Turizm': 'Tourism',
    'Bakıcı': 'Caregiver',
    'Yaşlı Bakımı': 'Elderly Care',
    'Tim Hortons': 'Tim Hortons',
    'Canadian Tire': 'Canadian Tire',
    'Loblaws': 'Loblaws',
    'Walmart': 'Walmart',
    'Work From Home': 'Work From Home',
    
    // İşletme
    'Cafe': 'Cafe',
    'Spa': 'Spa',
    'Güzellik Salonu': 'Beauty Salon',
    'Berber': 'Barbershop',
    'Fitness': 'Fitness',
    'Oyun Salonu': 'Game Room',
    'Sinema': 'Cinema',
    'Tiyatro': 'Theater',
    'Bar': 'Bar',
    'Pastane': 'Bakery',
    'Butik': 'Boutique',
    'Market': 'Market',
    'Süpermarket': 'Supermarket',
    'Bakkal': 'Grocery Store',
    'Galeri': 'Gallery',
    'Pansiyon': 'Pension',
    'Hostel': 'Hostel',
    'Motel': 'Motel',
    'Resort': 'Resort',
    'Stok Alanı': 'Storage Area',
    'Kurs': 'Course',
    'Okul': 'School',
    'Akademi': 'Academy',
    'Özel Ders': 'Private Lesson',
    'Klinik': 'Clinic',
    'Hastane': 'Hospital',
    'Eczane': 'Pharmacy',
    'Diş Kliniği': 'Dental Clinic',
    'Spor Salonu': 'Gym',
    'Yüzme Havuzu': 'Swimming Pool',
    'Tenis Kortu': 'Tennis Court',
    'Kuaför': 'Hairdresser',
    'Masaj Salonu': 'Massage Salon',
    'Araç Servisi': 'Vehicle Service',
    'Kargo': 'Cargo',
    'Nakliye': 'Shipping',
    'Taşımacılık': 'Transportation',
    'IT Hizmetleri': 'IT Services',
    'Dijital Ajans': 'Digital Agency',
    'Mimarlık': 'Architecture',
    'Mühendislik': 'Engineering',
    'Danışmanlık': 'Consulting',
    'Hukuk': 'Law',
    'Finans': 'Finance',
    'Sigorta': 'Insurance',
    'Emlak': 'Real Estate',
    'Medya': 'Media',
    'Reklam': 'Advertising',
    'Pazarlama': 'Marketing',
    'PR Ajansı': 'PR Agency',
    'Acenta': 'Agency',
    'Rehberlik': 'Guidance',
    'Elektrik': 'Electricity',
    'Su': 'Water',
    'Elektronik Tamir': 'Electronics Repair'
  }
};

// Ana kategori statik çevirileri (tüm varyasyonları içerir)
const CATEGORY_TRANSLATIONS = {
  'en': {
    'Konut': 'Housing',
    'Araba': 'Car',
    'Beyaz Eşya': 'Appliances',
    'Beyaz eşya': 'Appliances',
    'Beyaz eşyalarda': 'Appliances',
    'Elektronik': 'Electronics',
    'Giyim': 'Clothing',
    'Mobilya': 'Furniture',
    'Eleman Arayanlar': 'Employers',
    'İş Arayanlar': 'Job Seekers',
    'İşletme': 'Business'
  }
};

// Kategori ismini çevir
export const translateCategoryName = async (categoryName, targetLang) => {
  if (!categoryName) return categoryName;
  
  // Önce statik çeviriye bak (hızlı)
  if (targetLang === 'en' && CATEGORY_TRANSLATIONS['en'] && CATEGORY_TRANSLATIONS['en'][categoryName]) {
    return CATEGORY_TRANSLATIONS['en'][categoryName];
  }
  
  // Statik çeviri yoksa API'den çevir
  try {
    const translated = await translateText(categoryName, targetLang);
    return translated;
  } catch (error) {
    console.warn('Kategori çeviri hatası:', error);
    // Hata durumunda statik çeviriye bak
    if (targetLang === 'en' && CATEGORY_TRANSLATIONS['en'] && CATEGORY_TRANSLATIONS['en'][categoryName]) {
      return CATEGORY_TRANSLATIONS['en'][categoryName];
    }
    // Statik çeviri de yoksa orijinal metni döndür
    return categoryName;
  }
};

// İlan başlığını çevir
export const translateListingTitle = async (title, targetLang) => {
  if (!title) return title;
  return await translateText(title, targetLang);
};

// İlan açıklamasını çevir
export const translateListingDescription = async (description, targetLang) => {
  if (!description) return description;
  return await translateText(description, targetLang);
};

// Alt kategori ismini çevir
export const translateSubcategoryName = async (subcategoryName, targetLang) => {
  if (!subcategoryName || targetLang === 'tr') return subcategoryName;
  
  // Önce statik çeviriye bak (hızlı)
  if (SUBCATEGORY_TRANSLATIONS[targetLang] && SUBCATEGORY_TRANSLATIONS[targetLang][subcategoryName]) {
    return SUBCATEGORY_TRANSLATIONS[targetLang][subcategoryName];
  }
  
  // Statik çeviri yoksa API'den çevir
  try {
    const translated = await translateText(subcategoryName, targetLang);
    // Eğer çeviri başarısız olursa (orijinal metin dönerse), en azından statik çeviriye kaydet
    if (translated === subcategoryName && SUBCATEGORY_TRANSLATIONS['en'] && SUBCATEGORY_TRANSLATIONS['en'][subcategoryName]) {
      return SUBCATEGORY_TRANSLATIONS['en'][subcategoryName];
    }
    return translated;
  } catch (error) {
    console.warn('Alt kategori çeviri hatası:', error);
    // Hata durumunda statik çeviriye bak
    if (SUBCATEGORY_TRANSLATIONS[targetLang] && SUBCATEGORY_TRANSLATIONS[targetLang][subcategoryName]) {
      return SUBCATEGORY_TRANSLATIONS[targetLang][subcategoryName];
    }
    // Statik çeviri de yoksa orijinal metni döndür
    return subcategoryName;
  }
};

// Kategori objesini çevir
export const translateCategory = async (category, targetLang) => {
  if (!category) return category;
  
  const translated = { ...category };
  if (category.name) {
    translated.name = await translateCategoryName(category.name, targetLang);
  }
  return translated;
};

// İlan objesini çevir
export const translateListing = async (listing, targetLang) => {
  if (!listing) return listing;
  
  const translated = { ...listing };
  if (listing.title) {
    translated.title = await translateListingTitle(listing.title, targetLang);
  }
  if (listing.description) {
    translated.description = await translateListingDescription(listing.description, targetLang);
  }
  return translated;
};

// Kategori listesini çevir
export const translateCategories = async (categories, targetLang) => {
  if (!categories || !Array.isArray(categories)) return categories;
  
  return await Promise.all(
    categories.map(category => translateCategory(category, targetLang))
  );
};

// İlan listesini çevir
export const translateListings = async (listings, targetLang) => {
  if (!listings || !Array.isArray(listings)) return listings;
  
  return await Promise.all(
    listings.map(listing => translateListing(listing, targetLang))
  );
};

