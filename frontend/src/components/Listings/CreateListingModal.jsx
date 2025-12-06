import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, MapPin, Eye, Save, Upload, Image as ImageIcon, Phone, Clock, Search, Globe, Mail, MessageCircle } from 'lucide-react';
import { getCategories, createListing, updateListing } from '../../services/api';
import { getCategoryEmoji, formatPrice } from '../../utils/helpers';
import { getBusinessSectors } from '../../services/businessApi';
import axios from 'axios';
import Alert from '../Alert';
import ListingCard from './ListingCard';
import { useLanguage } from '../../contexts/LanguageContext';
import { t } from '../../utils/translations';

// API URL helper function
const getApiUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return '/api';
  }
  return 'http://localhost:3000/api';
};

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
  'Ontario': ['Toronto', 'Ottawa', 'Mississauga', 'Brampton', 'Hamilton', 'London', 'Markham', 'Vaughan', 'Kitchener', 'Windsor'],
  'Prince Edward Island': ['Charlottetown'],
  'Quebec': ['Montreal', 'Quebec City', 'Laval', 'Gatineau', 'Longueuil'],
  'Saskatchewan': ['Saskatoon', 'Regina'],
  'Yukon': ['Whitehorse']
};

// Alt kategoriler
const SUBCATEGORIES = {
  'konut': ['Daire', 'Ev', 'Villa', 'Stüdyo', 'Ofis', 'Dükkan', 'Depo', 'Arsa', 'Çiftlik', 'Bahçeli Ev', 'Penthouse', 'Loft', 'Kiralık Oda', 'Oda Arkadaşı'],
  'araba': ['Binek', 'Ticari', 'Motosiklet', 'Kamyon', 'Karavan', 'ATV', 'Tır'],
  'elektronik': ['Telefon', 'Tablet', 'Laptop', 'Bilgisayar', 'Kamera', 'TV', 'Oyun Konsolu', 'Monitör', 'Yazıcı', 'Ses Sistemi', 'Projeksiyon', 'Klavye', 'Mouse', 'Webcam', 'Powerbank', 'Şarj Aleti', 'Akıllı Saat', 'Drone', 'VR Gözlük', 'Akıllı Ev Cihazı'],
  'beyaz-esya': ['Buzdolabı', 'Çamaşır Makinesi', 'Bulaşık Makinesi', 'Fırın', 'Mikrodalga', 'Klima', 'Dondurucu', 'Kurutma Makinesi', 'Davlumbaz', 'Ankastre Set', 'Su Isıtıcısı', 'Elektrikli Süpürge', 'Ütü', 'Kahve Makinesi', 'Tost Makinesi', 'Blender', 'Mikser', 'Mutfak Robotu'],
  'giyim': ['Erkek', 'Kadın', 'Çocuk', 'Ayakkabı', 'Çanta', 'Aksesuar', 'Gömlek', 'Pantolon', 'Etek', 'Elbise', 'Ceket', 'Mont', 'Kazak', 'Hırka', 'Tişört', 'Şort', 'Mayo', 'İç Çamaşırı', 'Çorap', 'Eldiven', 'Şapka', 'Atkı', 'Kemer', 'Gözlük', 'Saat', 'Takı', 'Sırt Çantası', 'Bebek Giyim', 'Spor Giyim', 'Formal Giyim', 'Günlük Giyim'],
  'mobilya': ['Koltuk', 'Masa', 'Yatak', 'Dolap', 'Sandalye', 'Sehpa', 'Kanepe', 'Koltuk Takımı', 'Yemek Masası', 'Çalışma Masası', 'Yatak Odası Takımı', 'Gardırop', 'Kitaplık', 'Raf', 'TV Ünitesi', 'Vestiyer', 'Ayna', 'Komodin', 'Başlık', 'Yatak Örtüsü', 'Yastık', 'Battaniye', 'Perde', 'Halı', 'Kilim', 'Bahçe Mobilyası', 'Ofis Mobilyası', 'Çocuk Odası', 'Bebek Beşiği', 'Mama Sandalyesi', 'Bar Stool', 'Oturma Grubu'],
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
  ]
};

// Alt kategori bazlı Marka-Model ilişkileri (CategoryDetails'ten kopyalandı)
const SUBCATEGORY_BRAND_MODELS = {
  'Binek': {
    'toyota': ['Corolla', 'Camry', 'RAV4', 'Highlander', 'Prius', 'Tacoma', 'Tundra', '4Runner', 'Sienna', 'Sequoia', 'Land Cruiser', 'Yaris', 'C-HR', 'Venza', 'Avalon'],
    'honda': ['Civic', 'Accord', 'CR-V', 'Pilot', 'Odyssey', 'Ridgeline', 'Passport', 'HR-V', 'Insight', 'Fit', 'Clarity'],
    'ford': ['F-150', 'F-250', 'F-350', 'Mustang', 'Explorer', 'Escape', 'Edge', 'Expedition', 'Ranger', 'Bronco', 'Maverick', 'Focus', 'Fusion', 'EcoSport'],
    'chevrolet': ['Silverado', 'Equinox', 'Tahoe', 'Suburban', 'Traverse', 'Malibu', 'Cruze', 'Trax', 'Blazer', 'Colorado', 'Camaro', 'Corvette', 'Bolt', 'Impala'],
    'bmw': ['3 Series', '5 Series', 'X3', 'X5', 'X1', 'X7', '7 Series', '4 Series', 'X4', 'X6', '2 Series', 'iX', 'i4'],
    'mercedes': ['C-Class', 'E-Class', 'S-Class', 'GLC', 'GLE', 'GLS', 'A-Class', 'CLA', 'GLA', 'GLB', 'G-Class', 'EQC', 'EQS'],
    'audi': ['A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'Q3', 'Q5', 'Q7', 'Q8', 'e-tron', 'TT', 'R8'],
    'volkswagen': ['Jetta', 'Passat', 'Tiguan', 'Atlas', 'Golf', 'Arteon', 'ID.4', 'Taos', 'Atlas Cross Sport'],
    'nissan': ['Altima', 'Sentra', 'Rogue', 'Pathfinder', 'Armada', 'Frontier', 'Titan', 'Murano', 'Kicks', 'Versa', 'Leaf', 'Maxima'],
    'hyundai': ['Elantra', 'Sonata', 'Tucson', 'Santa Fe', 'Palisade', 'Kona', 'Venue', 'Ioniq', 'Ioniq 5', 'Ioniq 6', 'Genesis'],
    'mazda': ['Mazda3', 'Mazda6', 'CX-5', 'CX-9', 'CX-30', 'CX-50', 'MX-5 Miata', 'CX-90'],
    'subaru': ['Outback', 'Forester', 'Crosstrek', 'Ascent', 'Legacy', 'Impreza', 'WRX', 'BRZ'],
    'lexus': ['ES', 'IS', 'LS', 'RX', 'NX', 'GX', 'LX', 'UX', 'RC'],
    'acura': ['TLX', 'MDX', 'RDX', 'ILX', 'NSX', 'Integra'],
    'infiniti': ['Q50', 'Q60', 'QX50', 'QX60', 'QX80', 'QX55'],
    'tesla': ['Model 3', 'Model Y', 'Model S', 'Model X', 'Cybertruck']
  },
  'Motosiklet': {
    'honda': ['CBR', 'CB', 'CRF', 'Gold Wing', 'Africa Twin', 'Rebel', 'Shadow', 'Valkyrie', 'Grom', 'Monkey', 'NC750X', 'CB650R'],
    'yamaha': ['YZF-R', 'MT', 'FZ', 'Ténéré', 'Super Ténéré', 'VMAX', 'Bolt', 'Star', 'V Star', 'FJR', 'YZ', 'WR'],
    'kawasaki': ['Ninja', 'Z', 'Versys', 'Vulcan', 'Concours', 'KLR', 'KLX', 'W800', 'Z900', 'Z650'],
    'suzuki': ['GSX-R', 'Hayabusa', 'V-Strom', 'Boulevard', 'DR-Z', 'RM-Z', 'SV', 'DR650', 'Burgman'],
    'ducati': ['Panigale', 'Monster', 'Multistrada', 'Diavel', 'Scrambler', 'Hypermotard', 'Streetfighter'],
    'harley-davidson': ['Sportster', 'Softail', 'Touring', 'CVO', 'Street', 'LiveWire', 'Road King', 'Electra Glide'],
    'triumph': ['Speed Triple', 'Tiger', 'Bonneville', 'Rocket', 'Street Triple', 'Scrambler', 'Thruxton', 'Tiger 1200'],
    'bmw': ['R 1250', 'S 1000', 'K 1600', 'F 850', 'G 310', 'HP4'],
    'ktm': ['Duke', 'RC', 'Adventure', 'Super Duke', 'EXC', 'SX', '390'],
    'aprilia': ['RSV4', 'Tuono', 'Shiver', 'Dorsoduro', 'Caponord'],
    'indian': ['Scout', 'Chief', 'Challenger', 'Roadmaster', 'FTR', 'Springfield']
  },
  'Ticari': {
    'ford': ['Transit', 'E-Series', 'F-650', 'F-750', 'F-550'],
    'mercedes': ['Sprinter', 'Vito', 'Actros', 'Atego', 'Unimog'],
    'iveco': ['Daily', 'Eurocargo', 'Stralis', 'Tector'],
    'volvo': ['FH', 'FM', 'FMX', 'VNL', 'VNR'],
    'scania': ['R Series', 'P Series', 'G Series', 'S Series'],
    'man': ['TGX', 'TGS', 'TGL', 'TGM'],
    'isuzu': ['NPR', 'NQR', 'FTR', 'FVR'],
    'mitsubishi': ['Fuso', 'Canter'],
    'hino': ['300 Series', '500 Series', '700 Series'],
    'freightliner': ['Cascadia', 'M2', 'Business Class'],
    'peterbilt': ['579', '389', '567'],
    'kenworth': ['T680', 'T880', 'W900']
  },
  'Tır': {
    'volvo': ['VNL', 'VNR', 'VNX', 'VHD'],
    'freightliner': ['Cascadia', 'Coronado', 'Century Class', 'Columbia'],
    'peterbilt': ['579', '389', '567', '379', '365'],
    'kenworth': ['T680', 'T880', 'W900', 'T800', 'T660'],
    'mack': ['Anthem', 'Pinnacle', 'Granite', 'TerraPro'],
    'international': ['LT Series', 'ProStar', 'HX Series', 'WorkStar'],
    'western-star': ['4700', '4900', '5700'],
    'isuzu': ['FTR', 'FVR', 'FVZ']
  },
  'Kamyon': {
    'ford': ['F-650', 'F-750', 'F-550', 'F-450'],
    'chevrolet': ['Silverado 4500HD', 'Silverado 5500HD', 'Silverado 6500HD'],
    'ram': ['4500', '5500', '6500'],
    'gmc': ['Sierra 4500HD', 'Sierra 5500HD', 'Sierra 6500HD'],
    'isuzu': ['NPR', 'NQR', 'FTR', 'FVR'],
    'mitsubishi': ['Fuso', 'Canter'],
    'hino': ['300 Series', '500 Series', '700 Series'],
    'ud-trucks': ['Condor', 'Quon', 'Kazet'],
    'volvo': ['VNR', 'VHD', 'VNX']
  },
  'Karavan': {
    'winnebago': ['Travato', 'Solis', 'Ekko', 'Revel'],
    'airstream': ['Flying Cloud', 'Bambi', 'Basecamp', 'Caravel'],
    'forest-river': ['Rockwood', 'Salem', 'Wildwood'],
    'grand-design': ['Reflection', 'Imagine', 'Momentum'],
    'jayco': ['Jay Flight', 'Eagle', 'North Point'],
    'keystone': ['Montana', 'Outback', 'Passport'],
    'fleetwood': ['Bounder', 'Discovery', 'Southwind']
  },
  'ATV': {
    'honda': ['TRX', 'Foreman', 'Rancher', 'Rubicon', 'Recon', 'FourTrax'],
    'yamaha': ['Grizzly', 'Kodiak', 'Raptor', 'Wolverine', 'YFZ'],
    'polaris': ['Sportsman', 'Scrambler', 'Outlaw', 'Ranger'],
    'can-am': ['Outlander', 'Renegade', 'Defender', 'Maverick'],
    'kawasaki': ['Brute Force', 'Prairie', 'Bayou', 'Mule'],
    'suzuki': ['KingQuad', 'Eiger', 'Ozark'],
    'arctic-cat': ['Prowler', 'Wildcat', 'Mud Pro', 'Alterra']
  }
};

// Elektronik alt kategori bazlı Marka-Model ilişkileri
const ELECTRONICS_BRAND_MODELS = {
  'Telefon': {
    'apple': ['iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15', 'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 14', 'iPhone 13', 'iPhone 12', 'iPhone SE'],
    'samsung': ['Galaxy S24 Ultra', 'Galaxy S24+', 'Galaxy S24', 'Galaxy S23 Ultra', 'Galaxy S23+', 'Galaxy S23', 'Galaxy Z Fold 5', 'Galaxy Z Flip 5', 'Galaxy A54', 'Galaxy A34'],
    'google': ['Pixel 8 Pro', 'Pixel 8', 'Pixel 7 Pro', 'Pixel 7', 'Pixel 6a'],
    'oneplus': ['OnePlus 12', 'OnePlus 11', 'OnePlus 10 Pro', 'OnePlus Nord'],
    'xiaomi': ['Mi 14', 'Mi 13', 'Redmi Note 13', 'Redmi 13'],
    'huawei': ['P60 Pro', 'P60', 'Mate 60 Pro', 'Nova 12'],
    'motorola': ['Edge 40', 'Moto G84', 'Razr 40'],
    'nothing': ['Phone 2', 'Phone 1']
  },
  'Laptop': {
    'apple': ['MacBook Pro 16"', 'MacBook Pro 14"', 'MacBook Air 15"', 'MacBook Air 13"'],
    'dell': ['XPS 15', 'XPS 13', 'Inspiron 15', 'Inspiron 14', 'Alienware m18', 'Alienware m16'],
    'hp': ['Spectre x360', 'Envy', 'Pavilion', 'Omen'],
    'lenovo': ['ThinkPad X1', 'ThinkPad T14', 'IdeaPad', 'Legion', 'Yoga'],
    'asus': ['ROG Zephyrus', 'VivoBook', 'ZenBook', 'TUF Gaming'],
    'acer': ['Predator', 'Nitro', 'Aspire', 'Swift'],
    'msi': ['Stealth', 'Raider', 'Katana'],
    'razer': ['Blade 18', 'Blade 16', 'Blade 15']
  },
  'Tablet': {
    'apple': ['iPad Pro 12.9"', 'iPad Pro 11"', 'iPad Air', 'iPad', 'iPad mini'],
    'samsung': ['Galaxy Tab S9 Ultra', 'Galaxy Tab S9+', 'Galaxy Tab S9', 'Galaxy Tab A9+', 'Galaxy Tab A9'],
    'microsoft': ['Surface Pro 9', 'Surface Pro 8', 'Surface Go 4'],
    'lenovo': ['Tab P12', 'Tab P11', 'Tab M10'],
    'amazon': ['Fire Max 11', 'Fire HD 10', 'Fire HD 8']
  },
  'TV': {
    'samsung': ['QLED 8K', 'QLED 4K', 'Crystal UHD', 'The Frame', 'The Serif'],
    'lg': ['OLED C3', 'OLED G3', 'NanoCell', 'UHD 4K'],
    'sony': ['Bravia XR A95L', 'Bravia XR A80L', 'Bravia X90L', 'Bravia X85L'],
    'tcl': ['QLED', '4K UHD', 'Roku TV'],
    'hisense': ['U8K', 'U7K', 'U6K'],
    'vizio': ['M-Series', 'V-Series', 'P-Series'],
    'philips': ['OLED', 'The One', '4K UHD']
  },
  'Oyun Konsolu': {
    'sony': ['PlayStation 5 (PS5)', 'PlayStation 4 (PS4)', 'PlayStation 4 Pro', 'PlayStation 3 (PS3)', 'PlayStation Portable (PSP)', 'PlayStation Vita'],
    'microsoft': ['Xbox Series X', 'Xbox Series S', 'Xbox One X', 'Xbox One S', 'Xbox 360', 'Xbox'],
    'nintendo': ['Nintendo Switch', 'Nintendo Switch Lite', 'Nintendo Wii', 'Nintendo Wii U', 'Nintendo DS', 'Nintendo 3DS', 'Game Boy'],
    'valve': ['Steam Deck'],
    'alienware': ['Alienware Steam Machine'],
    'razer': ['Razer Edge'],
    'asus': ['ROG Ally'],
    'lenovo': ['Legion Go']
  },
  'Monitör': {
    'samsung': ['Odyssey G9', 'Odyssey G7', 'Odyssey Ark', 'Smart Monitor M8', 'ViewFinity S9', 'ViewFinity S8'],
    'lg': ['UltraGear OLED', 'UltraFine Display Ergo', 'DualUp Monitor', 'UltraWide', '4K UHD'],
    'dell': ['UltraSharp U2723DE', 'Alienware AW3423DW', 'P Series', 'S Series', 'E Series'],
    'asus': ['ROG Swift OLED', 'TUF Gaming Monitor', 'ProArt Display', 'VivoBook Monitor', 'ZenScreen'],
    'acer': ['Predator X34', 'Nitro Gaming Monitor', 'ConceptD Monitor', 'B Series'],
    'hp': ['Omen Gaming Monitor', 'E-Series Monitor', 'Z Display', 'EliteDisplay'],
    'benq': ['Mobiuz Gaming Monitor', 'PhotoVue Photographer Monitor', 'DesignVue Designer Monitor', 'ZOWIE'],
    'msi': ['MAG Series', 'Optix Series', 'Prestige Series'],
    'viewsonic': ['XG Series', 'VG Series', 'VP Series'],
    'philips': ['Brilliance', 'Evnia Gaming Monitor', 'Professional Display']
  },
  'Yazıcı': {
    'hp': ['OfficeJet Pro', 'DeskJet', 'LaserJet', 'Smart Tank', 'Envy', 'LaserJet Pro'],
    'canon': ['PIXMA', 'imageCLASS', 'MAXIFY', 'PIXMA G', 'imageRUNNER'],
    'epson': ['EcoTank', 'WorkForce', 'SureColor', 'Expression', 'Artisan'],
    'brother': ['MFC Series', 'DCP Series', 'HL Series', 'MFC-L Series', 'DCP-L Series'],
    'xerox': ['VersaLink', 'Phaser', 'WorkCentre', 'AltaLink'],
    'samsung': ['Xpress', 'ProXpress', 'Smart MultiXpress'],
    'lexmark': ['MS Series', 'MX Series', 'CS Series'],
    'ricoh': ['SP Series', 'MP Series', 'IM Series']
  },
  'Ses Sistemi': {
    'sonos': ['Era 300', 'Era 100', 'Beam Gen 2', 'Arc', 'Sub Mini', 'Sub', 'One', 'Five', 'Move', 'Roam'],
    'bose': ['Soundbar 900', 'Soundbar 700', 'SoundLink Revolve+', 'Home Speaker 500', 'QuietComfort Earbuds II'],
    'jbl': ['Bar 1300', 'Bar 1000', 'PartyBox 710', 'PartyBox 310', 'Flip 6', 'Charge 5', 'Xtreme 3'],
    'samsung': ['HW-Q990C Soundbar', 'HW-Q930C Soundbar', 'MX-ST50B Sound Tower', 'HW-S800B Soundbar'],
    'lg': ['SC9 Soundbar', 'S95QR Soundbar', 'S80QY Soundbar'],
    'sony': ['HT-A7000 Soundbar', 'HT-A5000 Soundbar', 'SRS-XG500 Speaker', 'SRS-XB43 Speaker'],
    'yamaha': ['YAS-209 Soundbar', 'MusicCast BAR 400', 'SR-C20A Soundbar'],
    'denon': ['DHT-S517 Soundbar', 'Home 550 Soundbar'],
    'klipsch': ['Cinema 1200', 'Cinema 800', 'Reference R-41M'],
    'harman-kardon': ['Citation MultiBeam 1100', 'Citation 500', 'Onyx Studio 7']
  },
  'Projeksiyon': {
    'epson': ['EpiqVision Ultra', 'Home Cinema', 'PowerLite', 'EF-12', 'EF-11', 'LS800'],
    'benq': ['CinePrime', 'Gaming Projector', 'Smart Home Projector', 'HT3560', 'TK700STi'],
    'optoma': ['CinemaX P2', 'UHD55', 'HD146X', 'GT1080HDR', 'ZH406'],
    'lg': ['CineBeam HU810PW', 'CineBeam PF610P', 'CineBeam PF50QS', 'PH550G'],
    'sony': ['VPL-XW7000ES', 'VPL-VW325ES', 'VPL-FHZ75'],
    'xiaomi': ['Mi Smart Projector 2 Pro', 'Xiaomi Projector 2', 'Mi Smart Compact Projector'],
    'viewsonic': ['X1-4K', 'M1+', 'PG701WU'],
    'acer': ['Predator GD711', 'V6820i', 'H6810BD'],
    'casio': ['XJ-F210WN', 'XJ-F100WN'],
    'nec': ['NP-PX1005QL', 'NP-M402H']
  },
  'Klavye': {
    'logitech': ['MX Keys', 'G915', 'K380', 'MX Mechanical', 'G Pro X', 'K750'],
    'razer': ['BlackWidow V4 Pro', 'DeathStalker V2 Pro', 'Huntsman V2', 'BlackWidow V3'],
    'corsair': ['K100 RGB', 'K70 RGB TKL', 'K55 RGB Pro', 'K65 RGB Mini'],
    'steelseries': ['Apex Pro TKL', 'Apex 7', 'Apex 3', 'Apex Pro'],
    'hyperx': ['Alloy Origins', 'Alloy Elite 2', 'Alloy FPS Pro'],
    'keychron': ['Q1 Pro', 'K2 Pro', 'V1', 'K8 Pro'],
    'ducky': ['One 3', 'Shine 7', 'Mechanical Keyboard'],
    'das-keyboard': ['Prime 13', 'X50Q', '4 Professional'],
    'apple': ['Magic Keyboard', 'Magic Keyboard with Numeric Keypad'],
    'microsoft': ['Surface Keyboard', 'Ergonomic Keyboard']
  },
  'Mouse': {
    'logitech': ['MX Master 3S', 'G502 X PLUS', 'M720 Triathlon', 'MX Anywhere 3', 'G Pro X Superlight'],
    'razer': ['DeathAdder V3 Pro', 'Basilisk V3 Pro', 'Naga V2 Pro', 'Viper V2 Pro'],
    'corsair': ['Darkstar Wireless', 'M65 RGB Ultra', 'Scimitar RGB Elite', 'Sabre RGB Pro'],
    'steelseries': ['Aerox 9 Wireless', 'Rival 600', 'Prime Mini Wireless', 'Aerox 5'],
    'hyperx': ['Pulsefire Haste 2', 'Pulsefire Dart', 'Pulsefire Surge'],
    'glorious': ['Model O 2', 'Model D 2', 'Model I 2'],
    'apple': ['Magic Mouse', 'Magic Trackpad'],
    'microsoft': ['Surface Precision Mouse', 'Surface Arc Mouse'],
    'zowie': ['EC2-C', 'FK2-C', 'S2-C'],
    'finalmouse': ['Starlight-12', 'TenZ Pro']
  },
  'Webcam': {
    'logitech': ['C920s', 'StreamCam', 'Brio 4K', 'C930e', 'C922', 'C270', 'C310'],
    'razer': ['Kiyo Pro Ultra', 'Kiyo X', 'Kiyo'],
    'elgato': ['Facecam Pro', 'Facecam'],
    'obsbot': ['Tiny 2', 'Tail Air', 'Tiny'],
    'microsoft': ['Modern Webcam', 'LifeCam Studio', 'LifeCam HD-3000'],
    'corsair': ['Elgato Facecam'],
    'creative': ['Live! Cam Sync 1080p', 'Live! Cam HD 1080'],
    'a4tech': ['PK-910H', 'PK-720P'],
    'lenovo': ['500 FHD Webcam', '300 FHD Webcam']
  },
  'Powerbank': {
    'anker': ['PowerCore III Elite', 'PowerCore Slim', '537 Power Bank', 'PowerCore 26800', 'PowerCore 10000'],
    'samsung': ['25W Wireless Portable Battery', '10000mAh Battery Pack', 'Wireless Charger Battery Pack'],
    'xiaomi': ['Mi Power Bank 3 Pro', 'Redmi Power Bank', 'Mi Power Bank 20000mAh'],
    'baseus': ['Blade HD Edition', 'Adaman2 Power Bank', '100W Power Bank'],
    'belkin': ['BoostCharge Power Bank', '10K Wireless Power Bank'],
    'ravpower': ['RP-PB187', '20000mAh Power Bank'],
    'mophie': ['Powerstation Plus XL', 'Powerstation Wireless XL'],
    'aukey': ['20000mAh Power Bank', '10000mAh Power Bank'],
    'romoss': ['20000mAh Power Bank', '10000mAh Power Bank']
  },
  'Şarj Aleti': {
    'anker': ['Nano II 65W', '511 Charger (Nano 3)', '737 Charger (GaNPrime 120W)', 'PowerPort III'],
    'samsung': ['45W USB-C Power Adapter', '25W USB-C Power Adapter', '15W Wireless Charger'],
    'apple': ['20W USB-C Power Adapter', '35W Dual USB-C Port Power Adapter', 'MagSafe Charger'],
    'ugreen': ['Nexode 100W GaN Charger', 'Nexode 65W GaN Charger', 'Nexode 45W GaN Charger'],
    'belkin': ['BoostCharge Pro 65W GaN Wall Charger', 'BoostCharge 3-in-1 Wireless Charger'],
    'ravpower': ['90W GaN Charger', '61W GaN Charger'],
    'mophie': ['3-in-1 Wireless Charging Stand', 'Wireless Charging Pad'],
    'spigen': ['ArcField MagSafe', 'ArcStation Pro'],
    'nomad': ['Base Station', 'Base Station Stand']
  },
  'Akıllı Saat': {
    'apple': ['Apple Watch Ultra 2', 'Apple Watch Series 9', 'Apple Watch SE', 'Apple Watch Series 8'],
    'samsung': ['Galaxy Watch 6 Classic', 'Galaxy Watch 6', 'Galaxy Watch 5 Pro', 'Galaxy Watch 4'],
    'google': ['Pixel Watch 2', 'Pixel Watch'],
    'garmin': ['Fenix 7 Pro', 'Forerunner 265', 'Venu 3', 'Vivoactive 5', 'Instinct 2'],
    'huawei': ['Watch GT 4', 'Watch Ultimate', 'Watch GT 3 Pro'],
    'fitbit': ['Sense 2', 'Versa 4', 'Charge 6', 'Inspire 3'],
    'fossil': ['Gen 6', 'Gen 6 Wellness Edition'],
    'amazfit': ['GTR 4', 'GTS 4', 'T-Rex 2'],
    'oneplus': ['OnePlus Watch 2', 'OnePlus Watch'],
    'xiaomi': ['Mi Band 8', 'Mi Watch S3']
  },
  'Drone': {
    'dji': ['Mavic 3 Pro', 'Air 3', 'Mini 4 Pro', 'Avata', 'Phantom 4 Pro', 'Inspire 2'],
    'autel-robotics': ['EVO Nano+', 'EVO Lite+', 'EVO II Pro', 'X-Star Premium'],
    'skydio': ['Skydio 2+', 'X2'],
    'parrot': ['Anafi Ai', 'Anafi USA', 'Bebop 2'],
    'ryze': ['Tello', 'Tello EDU'],
    'holy-stone': ['HS720G', 'HS700D'],
    'potensic': ['ATOM SE', 'A20'],
    'eachine': ['EX5', 'EX4']
  },
  'VR Gözlük': {
    'meta': ['Quest 3', 'Quest 2', 'Quest Pro', 'Quest 3 Lite'],
    'sony': ['PlayStation VR2', 'PlayStation VR'],
    'htc': ['Vive Pro 2', 'Vive Cosmos Elite', 'Vive Flow'],
    'valve': ['Index'],
    'pico': ['Pico 4', 'Pico Neo 3'],
    'varjo': ['Aero', 'VR-3'],
    'hp': ['Reverb G2'],
    'oculus': ['Rift S', 'Go'],
    'pimax': ['8K X', '5K Super'],
    'xreal': ['Air 2', 'Air']
  },
  'Akıllı Ev Cihazı': {
    'google': ['Nest Hub Max', 'Nest Hub', 'Nest Mini', 'Nest Audio', 'Nest Thermostat'],
    'amazon': ['Echo Show 10', 'Echo Show 8', 'Echo Dot', 'Echo', 'Echo Studio'],
    'apple': ['HomePod mini', 'HomePod', 'HomePod 2'],
    'philips-hue': ['Hue Bridge', 'Hue Lightstrip', 'Hue Bulbs', 'Hue Play'],
    'ring': ['Video Doorbell Pro', 'Video Doorbell', 'Alarm Security Kit'],
    'nest': ['Nest Cam', 'Nest Doorbell', 'Nest Thermostat'],
    'wyze': ['Wyze Cam', 'Wyze Lock', 'Wyze Scale'],
    'eufy': ['Security Camera', 'Video Doorbell', 'Smart Lock'],
    'tp-link': ['Kasa Smart Camera', 'Tapo Smart Plug', 'Kasa Smart Switch'],
    'samsung': ['SmartThings Hub', 'SmartThings Sensor', 'SmartThings Outlet']
  }
};

// Beyaz Eşya alt kategori bazlı Marka-Model ilişkileri
const BEYAZ_ESYA_BRAND_MODELS = {
  'Buzdolabı': {
    'samsung': ['Family Hub', 'Bespoke', 'RF28R7351SG', 'RF23A9675AP', 'RF18A5101SR'],
    'lg': ['InstaView', 'Smart Wi-Fi', 'LFXS26973S', 'LRMVS3006S', 'LTCS24223S'],
    'whirlpool': ['WRF540CWHZ', 'WRB322DMBM', 'WRT518SZFM'],
    'ge': ['Profile PFE28KYNFS', 'GNE27JYMFS', 'GSS25IYNFS'],
    'frigidaire': ['FRSS2323AS', 'FFHT1425VV', 'FFTR2021TS'],
    'bosch': ['B36CL80SNS', 'B36CT80SNS'],
    'kitchenaid': ['KRFC300ESS', 'KRFC704FPS'],
    'maytag': ['MFF2558FRZ', 'MFF2258FEZ']
  },
  'Çamaşır Makinesi': {
    'samsung': ['FlexWash', 'AddWash', 'WF45T6000AW', 'WF45B6300AP', 'WF50A8800AV'],
    'lg': ['TurboWash', 'WM3900HWA', 'WM4000HWA', 'WM9000HVA'],
    'whirlpool': ['WTW5000DW', 'WED4815EW', 'WED4810EW'],
    'ge': ['GTW465ASNWS', 'GTW685BSLWS', 'GTW720BSNWS'],
    'maytag': ['MVWC465HW', 'MVWC565FW', 'MVWC766FW'],
    'bosch': ['WAT28400UC', 'WAT28401UC'],
    'speed-queen': ['TR7000WN', 'TR5000WN'],
    'electrolux': ['EFLS627UTT', 'EFLS617UTT']
  },
  'Bulaşık Makinesi': {
    'bosch': ['800 Series', '500 Series', '300 Series', 'SHPM88Z75N', 'SHP878ZD5N'],
    'kitchenaid': ['KDTE334GPS', 'KDFE104HPS', 'KDTM354ESS'],
    'whirlpool': ['WDT750SAHZ', 'WDF540PADM', 'WDF520PADM'],
    'ge': ['GDT580SMFSS', 'GDT655SSNSS', 'GDT695SMNSS'],
    'maytag': ['MDB4949SKZ', 'MDB4949SDM'],
    'samsung': ['DW80R9950UT', 'DW80R5061US'],
    'lg': ['LDF5545ST', 'LDF5545SS'],
    'miele': ['G7316SCUSS', 'G7106SCUSS']
  },
  'Fırın': {
    'ge': ['JGBS30EKHSS', 'JGBS66REKSS', 'JGB900SEKSS'],
    'whirlpool': ['WFE515S0ES', 'WFE515S0JS'],
    'kitchenaid': ['KEMS308HPS', 'KESF900ESS'],
    'samsung': ['NX60T8511SS', 'NX58K9500WS'],
    'lg': ['LDE4413ST', 'LDE4415ST'],
    'bosch': ['HBLP451UC', 'HBLP651UC'],
    'frigidaire': ['FGEW3046RF', 'FGEW3065UF'],
    'maytag': ['MGR6600FZ', 'MGR6600FZ']
  },
  'Mikrodalga': {
    'samsung': ['ME21K7010DS', 'ME19R7041FS', 'ME14M7021CG'],
    'lg': ['LMC2075ST', 'LMC1575ST', 'LMC0975ST'],
    'whirlpool': ['WMC30516HZ', 'WMC30516HS', 'WMC30516HB'],
    'ge': ['JES1147SHSS', 'JES1147WHWW', 'JES1147DMBB'],
    'panasonic': ['NN-SN966S', 'NN-SN651S', 'NN-SN651B'],
    'sharp': ['R-21LCFS', 'R-21LCFS-B', 'R-21LCFS-W'],
    'toshiba': ['EM131A5C-BS', 'EM925A5A-BS', 'EM925A5A-S'],
    'kitchenaid': ['KMCS1244SS', 'KMCS1244WH', 'KMCS1244BL']
  },
  'Klima': {
    'lg': ['LS243HEV', 'LS223HEV', 'LS183HEV', 'LS123HEV'],
    'samsung': ['WindFree', 'AR12TXHQBWKN', 'AR09TXHQBWKN'],
    'daikin': ['FTXS35LVMA', 'FTXS25LVMA', 'FTXS18LVMA'],
    'mitsubishi': ['MSZ-FH', 'MSZ-GL', 'MSZ-AP'],
    'fujitsu': ['AOU12RLS3H', 'AOU09RLS3H', 'AOU18RLS3H'],
    'carrier': ['Infinity 19VS', 'Infinity 16VS', 'Performance 16VS'],
    'trane': ['XV18', 'XV20i', 'XL18i'],
    'lennox': ['EL16XP1', 'EL18XP1', 'EL22XP1']
  },
  'Dondurucu': {
    'whirlpool': ['WZF34X17DW', 'WZF34X17DM', 'WZF34X17DB'],
    'frigidaire': ['FFFU2021QW', 'FFFU2021QM', 'FFFU2021QB'],
    'ge': ['FUF14DLWW', 'FUF14DLWM', 'FUF14DLWB'],
    'samsung': ['RF18A5101SR', 'RF18A5101SG', 'RF18A5101SW'],
    'lg': ['LTCS24223S', 'LTCS24223W', 'LTCS24223B'],
    'maytag': ['MFF2258FEZ', 'MFF2258FEW', 'MFF2258FEB'],
    'kitchenaid': ['KRFC300ESS', 'KRFC300EWH', 'KRFC300EBL'],
    'bosch': ['B36CL80SNS', 'B36CL80SNW', 'B36CL80SNB']
  },
  'Kurutma Makinesi': {
    'samsung': ['DV50T8520EV', 'DV50T8520EW', 'DV50T8520EB'],
    'lg': ['DLEX4000W', 'DLEX4000B', 'DLEX4000S'],
    'whirlpool': ['WED4815EW', 'WED4815EW', 'WED4815EW'],
    'ge': ['GTD72EBSJWS', 'GTD72EBSJWW', 'GTD72EBSJWB'],
    'maytag': ['MEDC465HW', 'MEDC465FW', 'MEDC465BW'],
    'bosch': ['WTG86401UC', 'WTG86400UC'],
    'electrolux': ['EFLS627UTT', 'EFLS617UTT'],
    'speed-queen': ['TR7000WN', 'TR5000WN']
  }
};

// Yıl listesi (1900'den günümüze)
const generateYearOptions = () => {
  const currentYear = new Date().getFullYear();
  const years = [];
  for (let year = currentYear + 1; year >= 1900; year--) {
    years.push(year);
  }
  return years;
};

const CreateListingModal = ({ isOpen, onClose, user, onSuccess, onOpenMapForLocation, onLocationSelected, editingListing }) => {
  const { language } = useLanguage();
  const [step, setStep] = useState(1); // 1: Kategori, 2: Alt Kategori, 3: Detaylar, 4: Önizleme
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedSubcategory, setSelectedSubcategory] = useState(null);
  const [subcategorySearch, setSubcategorySearch] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    province: '',
    city: '',
    postalCode: '',
    latitude: null,
    longitude: null,
    subcategory: '',
    // Kategoriye özel alanlar
    bedrooms: '',
    bathrooms: '',
    parking: '',
    laundry: '',
    petFriendly: '',
    furnished: '',
    utilities: '',
    brand: '',
    model: '',
    year: '',
    fuel: '',
    transmission: '',
    electronicsBrand: '',
    electronicsModel: '',
    ram: '',
    storage: '',
    screenSize: '',
    color: '',
    condition: '',
    beyazEsyaBrand: '',
    beyazEsyaModel: '',
    jobFields: {}
  });
  const [availableCities, setAvailableCities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [images, setImages] = useState([]);
  const [imageUrls, setImageUrls] = useState([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [showPhone, setShowPhone] = useState(true);
  const [businessSectors, setBusinessSectors] = useState([]);
  const [businessData, setBusinessData] = useState({});
  const [alertMessage, setAlertMessage] = useState(null);
  const [alertType, setAlertType] = useState('info');
  const [menuItems, setMenuItems] = useState([]);
  const [newMenuItem, setNewMenuItem] = useState({ name: '', description: '', price: '', category: 'Ana Yemekler', image: null, imageUrl: '' });
  const [menuItemImageFile, setMenuItemImageFile] = useState(null);

  // Menü verilerini businessData'ya kaydet
  useEffect(() => {
    if (Array.isArray(menuItems) && menuItems.length > 0) {
      setBusinessData(prev => ({ ...prev, menu: menuItems }));
    }
  }, [menuItems]);

  // Edit mode: editingListing geldiğinde formu doldur
  useEffect(() => {
    if (editingListing && isOpen) {
      loadCategories().then((loadedCategories) => {
        // Menü öğelerini yükle
        if (editingListing.details?.businessData?.menu) {
          const menu = editingListing.details.businessData.menu;
          setMenuItems(Array.isArray(menu) ? menu : []);
        } else {
          setMenuItems([]);
        }
        // İşletme verilerini yükle (kapak resmi dahil)
        if (editingListing.details?.businessData) {
          setBusinessData(editingListing.details.businessData);
        }
        // Kategoriyi bul - yüklenen kategorilerden
        const category = loadedCategories.find(c => 
          c.slug === editingListing.category_slug || 
          c.slug === editingListing.category ||
          c.id === editingListing.categoryId
        );
        if (category) {
          setSelectedCategory(category);
        }
        
        // Form verilerini doldur
        setFormData({
          title: editingListing.title || '',
          description: editingListing.description || '',
          price: editingListing.price?.toString() || '',
          province: editingListing.province || '',
          city: editingListing.city || '',
          postalCode: editingListing.postalCode || '',
          latitude: editingListing.latitude,
          longitude: editingListing.longitude,
          subcategory: editingListing.subcategory || '',
          bedrooms: editingListing.details?.bedrooms || '',
          bathrooms: editingListing.details?.bathrooms || '',
          parking: editingListing.details?.parking || '',
          laundry: editingListing.details?.laundry || '',
          petFriendly: editingListing.details?.petFriendly || '',
          furnished: editingListing.details?.furnished || '',
          utilities: editingListing.details?.utilities || '',
          brand: editingListing.details?.brand || '',
          model: editingListing.details?.model || '',
          year: editingListing.year?.toString() || editingListing.details?.year?.toString() || '',
          fuel: editingListing.details?.fuel || '',
          transmission: editingListing.details?.transmission || '',
          electronicsBrand: editingListing.details?.electronicsBrand || '',
          electronicsModel: editingListing.details?.electronicsModel || '',
          ram: editingListing.details?.ram || '',
          storage: editingListing.details?.storage || '',
          screenSize: editingListing.details?.screenSize || '',
          color: editingListing.details?.color || '',
          condition: editingListing.details?.condition || '',
          beyazEsyaBrand: editingListing.details?.beyazEsyaBrand || '',
          beyazEsyaModel: editingListing.details?.beyazEsyaModel || '',
          jobFields: editingListing.details?.jobFields || {},
          jobSeekerFields: editingListing.details?.jobSeekerFields || {}
        });
        
        setSelectedSubcategory(editingListing.subcategory || null);
        setShowPhone(editingListing.showPhone !== false);
        
        // Resimleri yükle
        if (editingListing.images && editingListing.images.length > 0) {
          setImageUrls(editingListing.images);
        } else if (editingListing.image) {
          setImageUrls([editingListing.image]);
        }
        
        // Step 3'e geç (detaylar)
        setStep(3);
      });
    }
  }, [editingListing, isOpen]);

  // Haritadan seçilen konumu form'a ekle
  useEffect(() => {
    if (onLocationSelected && onLocationSelected.lat && onLocationSelected.lng) {
      setFormData(prev => ({
        ...prev,
        latitude: onLocationSelected.lat,
        longitude: onLocationSelected.lng
      }));
      // Reverse geocoding ile adres bilgilerini al
      handleReverseGeocode(onLocationSelected.lat, onLocationSelected.lng);
    }
  }, [onLocationSelected]);

  const handleReverseGeocode = async (lat, lng) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'FindPoint App'
          }
        }
      );
      const data = await response.json();
      if (data.address) {
        setFormData(prev => ({
          ...prev,
          city: data.address.city || data.address.town || data.address.village || '',
          province: data.address.state || data.address.region || '',
          postalCode: data.address.postcode || ''
        }));
      }
    } catch (error) {
      console.error('Reverse geocoding hatası:', error);
    }
  };

  useEffect(() => {
    if (isOpen && !editingListing) {
      loadCategories();
      loadBusinessSectors();
      // Kullanıcının konumunu al
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            setFormData(prev => ({
              ...prev,
              latitude: position.coords.latitude,
              longitude: position.coords.longitude
            }));
          },
          (error) => {
            console.error('Geolocation error:', error);
          }
        );
      }
    } else if (!isOpen) {
      // Modal kapandığında formu sıfırla
      setStep(1);
      setSelectedCategory(null);
      setSelectedSubcategory(null);
      setFormData({
        title: '',
        description: '',
        price: '',
        province: '',
        city: '',
        postalCode: '',
        latitude: null,
        longitude: null,
        subcategory: '',
        bedrooms: '',
        bathrooms: '',
        parking: '',
        laundry: '',
        petFriendly: '',
        furnished: '',
        utilities: '',
        brand: '',
        model: '',
        year: '',
        fuel: '',
        transmission: '',
        electronicsBrand: '',
        electronicsModel: '',
        ram: '',
        storage: '',
        screenSize: '',
        color: '',
        condition: '',
        beyazEsyaBrand: '',
        beyazEsyaModel: '',
        jobFields: {},
        jobSeekerFields: {}
      });
      setImages([]);
      setImageUrls([]);
      setBusinessData({});
      setMenuItems([]);
      setImageUrls([]);
      setShowPhone(true);
      setBusinessData({});
      setMenuItems([]);
      setNewMenuItem({ name: '', description: '', price: '', category: 'Ana Yemekler', imageUrl: '' });
      setMenuItemImageFile(null);
    }
  }, [isOpen, editingListing]);

  useEffect(() => {
    if (formData.province && CANADIAN_PROVINCES[formData.province]) {
      setAvailableCities(CANADIAN_PROVINCES[formData.province]);
      if (!CANADIAN_PROVINCES[formData.province].includes(formData.city)) {
        setFormData(prev => ({ ...prev, city: '' }));
      }
    } else {
      setAvailableCities([]);
    }
  }, [formData.province]);

  const loadCategories = async () => {
    try {
      const data = await getCategories();
      console.log('📦 Yüklenen kategoriler:', data);
      console.log('📦 İş İlanları kategorisi:', data.find(c => c.slug === 'is-ilanlari' || c.name === 'İş İlanları'));
      setCategories(data);
      return data; // Kategorileri döndür
    } catch (error) {
      console.error('Error loading categories:', error);
      return [];
    }
  };

  const loadBusinessSectors = async () => {
    try {
      const sectors = await getBusinessSectors();
      setBusinessSectors(sectors);
    } catch (error) {
      console.error('Error loading business sectors:', error);
    }
  };

  const handleFindLocation = async () => {
    if (navigator.geolocation) {
      setLoading(true);
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          
          setFormData(prev => ({
            ...prev,
            latitude: lat,
            longitude: lng
          }));

          // Reverse geocoding ile posta kodunu al
          try {
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
              {
                headers: {
                  'User-Agent': 'FindPoint App'
                }
              }
            );
            const data = await response.json();
            
            if (data.address) {
              const postalCode = data.address.postcode || data.address.postal_code || '';
              if (postalCode) {
                setFormData(prev => ({
                  ...prev,
                  postalCode: postalCode.toUpperCase().replace(/\s+/g, '')
                }));
              }
            }
          } catch (error) {
            console.error('Reverse geocoding error:', error);
            // Posta kodu alınamazsa sadece konum kaydedilir
          }
          
          setLoading(false);
          setAlertMessage('Konum bulundu!');
          setAlertType('success');
        },
        (error) => {
          console.error('Geolocation error:', error);
          setLoading(false);
          setAlertMessage('Konum bulunamadı. Lütfen manuel olarak girin.');
          setAlertType('error');
        }
      );
    } else {
      setAlertMessage('Tarayıcınız konum servisini desteklemiyor.');
      setAlertType('error');
    }
  };

  const handleImageSelect = async (e) => {
    const files = Array.from(e.target.files);
    const remainingSlots = 10 - images.length;
    
    if (files.length > remainingSlots) {
      setAlertMessage(`Maksimum ${remainingSlots} fotoğraf daha ekleyebilirsiniz.`);
      setAlertType('info');
      return;
    }

    const newImages = [...images, ...files];
    setImages(newImages);

    // Önizleme için URL'ler oluştur
    const newUrls = files.map(file => URL.createObjectURL(file));
    setImageUrls(prev => [...prev, ...newUrls]);
  };

  const handleRemoveImage = (index) => {
    const newImages = images.filter((_, i) => i !== index);
    const newUrls = imageUrls.filter((_, i) => i !== index);
    
    // URL'i temizle
    URL.revokeObjectURL(imageUrls[index]);
    
    setImages(newImages);
    setImageUrls(newUrls);
  };

  const uploadImages = async () => {
    if (images.length === 0) return [];

    try {
      setUploadingImages(true);
      const formData = new FormData();
      images.forEach((image) => {
        formData.append('images', image);
      });

      const getBaseUrl = () => {
        if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
          return '';
        }
        return 'http://localhost:3000';
      };

      const token = localStorage.getItem('userToken');
      const response = await axios.post(`${getBaseUrl()}/api/upload/listing`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          ...(token && { Authorization: `Bearer ${token}` })
        }
      });

      return response.data.imageUrls || [];
    } catch (error) {
      console.error('Image upload error:', error);
      throw new Error('Fotoğraflar yüklenirken hata oluştu');
    } finally {
      setUploadingImages(false);
    }
  };

  const handleCategorySelect = (category) => {
    console.log('📌 Kategori seçildi:', category);
    console.log('📌 Kategori slug:', category.slug);
    setSelectedCategory(category);
    setStep(2);
  };

  const handleSubcategorySelect = (subcategory) => {
    setSelectedSubcategory(subcategory);
    setFormData(prev => ({ ...prev, subcategory }));
    // İşletme kategorisi için business data'yı sıfırla
    if (selectedCategory?.slug === 'isletme') {
      setBusinessData({});
      setMenuItems([]);
      setNewMenuItem({ name: '', description: '', price: '', category: 'Ana Yemekler', imageUrl: '' });
      setMenuItemImageFile(null);
    }
    setStep(3);
  };

  const handleNext = () => {
    if (step === 3) {
      // Önizleme oluştur
      generatePreview();
      setStep(4);
    }
  };

  const generatePreview = () => {
    const previewData = {
      category: selectedCategory?.name || '',
      subcategory: selectedSubcategory || '',
      title: formData.title || businessData.business_name || '',
      description: formData.description || businessData.about || '',
      price: formData.price || '0',
      location: `${formData.city}, ${formData.province}`,
      postalCode: formData.postalCode,
      menuItems: Array.isArray(menuItems) && menuItems.length > 0 ? menuItems : [],
      businessData: selectedCategory?.slug === 'isletme' ? businessData : null,
      ...formData
    };
    setPreview(previewData);
    setSelectedImageIndex(0);
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      
      const listingData = {
        categoryId: selectedCategory.id,
        title: formData.title,
        description: formData.description,
        price: parseFloat(formData.price),
        latitude: formData.latitude,
        longitude: formData.longitude,
        address: `${formData.city}, ${formData.province}`,
        city: formData.city,
        province: formData.province,
        postal_code: formData.postalCode,
        subcategory: formData.subcategory,
        showPhone: showPhone,
        year: formData.year ? parseInt(formData.year) : null,
        details: {
          bedrooms: formData.bedrooms || null,
          bathrooms: formData.bathrooms || null,
          parking: formData.parking || null,
          laundry: formData.laundry || null,
          petFriendly: formData.petFriendly || null,
          furnished: formData.furnished || null,
          utilities: formData.utilities || null,
          brand: formData.brand || null,
          model: formData.model || null,
          year: formData.year ? parseInt(formData.year) : null,
          fuel: formData.fuel || null,
          transmission: formData.transmission || null,
          electronicsBrand: formData.electronicsBrand || null,
          electronicsModel: formData.electronicsModel || null,
          ram: formData.ram || null,
          storage: formData.storage || null,
          screenSize: formData.screenSize || null,
          color: formData.color || null,
          condition: formData.condition || null,
          beyazEsyaBrand: formData.beyazEsyaBrand || null,
          beyazEsyaModel: formData.beyazEsyaModel || null,
          ...(selectedCategory?.slug === 'isletme' && businessData && Object.keys(businessData).length > 0 ? { 
            businessData: {
              ...businessData,
              // cover_image_file'ı gönderme, sadece URL'i gönder
              cover_image_file: undefined,
              // Menu item'ları hazırla (resimler yüklendikten sonra eklenecek)
              menu: menuItems
            }
          } : {}),
          ...(selectedCategory?.slug === 'eleman-arayanlar' && formData.jobFields && Object.keys(formData.jobFields).length > 0 ? { jobFields: formData.jobFields } : {}),
          ...(selectedCategory?.slug === 'is-arayanlar' && formData.jobSeekerFields && Object.keys(formData.jobSeekerFields).length > 0 ? { jobSeekerFields: formData.jobSeekerFields } : {})
        }
      };

      // Profil fotoğrafını yükle (İş Arayanlar kategorisi için)
      let uploadedProfilePhoto = null;
      if (selectedCategory?.slug === 'is-arayanlar' && formData.jobSeekerFields?.profile_photo_file) {
        setUploadingImages(true);
        const profileFormData = new FormData();
        profileFormData.append('images', formData.jobSeekerFields.profile_photo_file);

        try {
          const profileUploadResponse = await axios.post(`${getApiUrl()}/upload/listing`, profileFormData, {
            headers: {
              'Content-Type': 'multipart/form-data',
              'Authorization': `Bearer ${localStorage.getItem('userToken')}`
            }
          });

          uploadedProfilePhoto = profileUploadResponse.data.imageUrls?.[0] || profileUploadResponse.data.images?.[0] || '';
          if (uploadedProfilePhoto && listingData.details.jobSeekerFields) {
            listingData.details.jobSeekerFields.profile_photo = uploadedProfilePhoto;
          }
        } catch (error) {
          console.error('Profil fotoğrafı yükleme hatası:', error);
        }
        setUploadingImages(false);
      } else if (selectedCategory?.slug === 'is-arayanlar' && formData.jobSeekerFields?.profile_photo && !formData.jobSeekerFields?.profile_photo_file) {
        // Zaten yüklenmiş profil fotoğrafı varsa (edit modunda)
        if (listingData.details.jobSeekerFields) {
          listingData.details.jobSeekerFields.profile_photo = formData.jobSeekerFields.profile_photo;
        }
      }

      // Kapak resmini yükle (işletme kategorisi için)
      let uploadedCoverImage = null;
      if (selectedCategory?.slug === 'isletme' && businessData.cover_image_file) {
        setUploadingImages(true);
        const coverFormData = new FormData();
        coverFormData.append('images', businessData.cover_image_file);

        try {
          const coverUploadResponse = await axios.post(`${getApiUrl()}/upload/listing`, coverFormData, {
            headers: {
              'Content-Type': 'multipart/form-data',
              'Authorization': `Bearer ${localStorage.getItem('userToken')}`
            }
          });

          uploadedCoverImage = coverUploadResponse.data.imageUrls?.[0] || coverUploadResponse.data.images?.[0] || '';
          if (uploadedCoverImage) {
            listingData.details.businessData = { 
              ...listingData.details.businessData, 
              cover_image: uploadedCoverImage 
            };
          }
        } catch (error) {
          console.error('Kapak resmi yükleme hatası:', error);
        }
        setUploadingImages(false);
      } else if (selectedCategory?.slug === 'isletme' && businessData.cover_image && !businessData.cover_image_file) {
        // Zaten yüklenmiş kapak resmi varsa (edit modunda)
        listingData.details.businessData = { 
          ...listingData.details.businessData, 
          cover_image: businessData.cover_image 
        };
      }

      // Resimleri yükle (sadece yeni resimler varsa)
      if (images.length > 0) {
        setUploadingImages(true);
        const formDataUpload = new FormData();
        images.forEach((image) => {
          formDataUpload.append('images', image);
        });

        const uploadResponse = await axios.post(`${getApiUrl()}/upload/listing`, formDataUpload, {
          headers: {
            'Content-Type': 'multipart/form-data',
            'Authorization': `Bearer ${localStorage.getItem('userToken')}`
          }
        });

        // Backend'den imageUrls veya images olarak dönebilir
        const uploadedImages = uploadResponse.data.imageUrls || uploadResponse.data.images || [];
        listingData.images = uploadedImages;
        setUploadingImages(false);
      } else if (imageUrls.length > 0) {
        listingData.images = imageUrls;
      }

      // Menu item resimlerini yükle (işletme kategorisi için)
      if (selectedCategory?.slug === 'isletme' && Array.isArray(menuItems) && menuItems.length > 0) {
        setUploadingImages(true);
        const menuItemsWithImages = await Promise.all(menuItems.map(async (item) => {
          // Eğer imageUrl base64 data URL ise (data:image/...), resmi yükle
          if (item.imageUrl && item.imageUrl.startsWith('data:image/')) {
            try {
              // Base64'ü blob'a çevir
              const response = await fetch(item.imageUrl);
              const blob = await response.blob();
              const file = new File([blob], `menu-item-${item.id || Date.now()}.jpg`, { type: blob.type });
              
              const formDataUpload = new FormData();
              formDataUpload.append('images', file);
              
              const uploadResponse = await axios.post(`${getApiUrl()}/upload/listing`, formDataUpload, {
                headers: {
                  'Content-Type': 'multipart/form-data',
                  'Authorization': `Bearer ${localStorage.getItem('userToken')}`
                }
              });
              
              const uploadedImage = uploadResponse.data.imageUrls?.[0] || uploadResponse.data.images?.[0] || null;
              return {
                ...item,
                image: uploadedImage || item.imageUrl,
                imageUrl: uploadedImage || item.imageUrl
              };
            } catch (error) {
              console.error('Menu item resim yükleme hatası:', error);
              return {
                ...item,
                image: item.imageUrl,
                imageUrl: item.imageUrl
              };
            }
          } else if (item.imageUrl && !item.imageUrl.startsWith('http')) {
            // Relative path ise olduğu gibi bırak
            return {
              ...item,
              image: item.imageUrl,
              imageUrl: item.imageUrl
            };
          } else {
            // Zaten tam URL veya null
            return {
              ...item,
              image: item.imageUrl || null,
              imageUrl: item.imageUrl || null
            };
          }
        }));
        
        // Menu item'ları güncelle
        if (listingData.details.businessData) {
          listingData.details.businessData.menu = menuItemsWithImages;
        }
        setUploadingImages(false);
      }

      if (editingListing) {
        // Güncelleme modu
        await updateListing(editingListing.id, listingData);
        setAlertMessage('İlan başarıyla güncellendi!');
        setAlertType('success');
        // Alert gösterildikten sonra modal'ı kapat
        setTimeout(() => {
          if (onSuccess) {
            onSuccess();
          }
          onClose();
        }, 2000);
      } else {
        // Yeni ilan oluşturma
        await createListing(listingData);
        setAlertMessage('İlan başarıyla oluşturuldu!');
        setAlertType('success');
        // Alert gösterildikten sonra modal'ı kapat
        setTimeout(() => {
      if (onSuccess) {
        onSuccess();
      }
      onClose();
        }, 2000);
      }
    } catch (error) {
      console.error('Error saving listing:', error);
      console.error('Error response:', error.response);
      console.error('Error data:', error.response?.data);
      const errorMessage = error.response?.data?.error || error.message || (editingListing ? 'İlan güncellenirken hata oluştu' : 'İlan oluşturulurken hata oluştu');
      setAlertMessage(`${errorMessage}\n\nDetay: ${JSON.stringify(error.response?.data || error.message)}`);
      setAlertType('error');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-[100] flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[95vh] sm:max-h-[90vh] overflow-hidden flex flex-col m-2 sm:m-4">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {step > 1 && (
              <button
                onClick={() => setStep(step - 1)}
                className="text-gray-600 hover:text-gray-800"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            <h2 className="text-base sm:text-lg md:text-xl font-bold text-gray-800">
              {step === 1 && (t('selectCategory', language) || 'Select Category')}
              {step === 2 && (t('selectSubcategory', language) || 'Select Subcategory')}
              {step === 3 && t('listingDetails', language)}
              {step === 4 && (t('listingPreview', language) || 'Listing Preview')}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6">
          {step === 1 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {categories
                .filter((category) => category.slug !== 'isletme')
                .map((category) => (
                <button
                  key={category.id}
                  onClick={() => handleCategorySelect(category)}
                  className="flex flex-col items-center gap-2 p-4 border border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
                >
                  <span className="text-3xl">{category.icon || category.emoji || getCategoryEmoji(category.slug) || '📦'}</span>
                  <span className="text-sm font-medium text-gray-800">{category.name}</span>
                </button>
              ))}
            </div>
          )}

          {step === 2 && selectedCategory && (
            <div>
              <h3 className="text-lg font-semibold mb-4">{selectedCategory.name} - Alt Kategoriler</h3>
              {(() => {
                const allSubcategories = getSubcategoriesForCategory(selectedCategory.slug);
                // Arama filtresi uygula (case-insensitive)
                const subcategories = subcategorySearch
                  ? allSubcategories.filter(subcat => 
                      subcat.toLowerCase().includes(subcategorySearch.toLowerCase())
                    )
                  : allSubcategories;
                
                if (allSubcategories.length === 0) {
                  return (
                    <div className="text-center py-8 text-gray-500">
                      <p>{t('noSubcategoriesFound', language) || 'Bu kategori için alt kategori bulunamadı.'}</p>
                      <p className="text-sm mt-2">Kategori slug: {selectedCategory.slug}</p>
                    </div>
                  );
                }
                return (
                  <div>
                    {/* Arama Kutusu */}
                    <div className="relative mb-4">
                      <input
                        type="text"
                        value={subcategorySearch}
                        onChange={(e) => setSubcategorySearch(e.target.value)}
                        placeholder={t('searchSubcategory', language) || 'Alt kategori ara...'}
                        className="w-full px-3 py-2 pl-10 pr-8 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                      />
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      {subcategorySearch && (
                        <button
                          onClick={() => setSubcategorySearch('')}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    
                    {/* Alt Kategori Listesi */}
                    {subcategories.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {subcategories.map((subcat) => (
                  <button
                    key={subcat}
                            onClick={() => {
                              handleSubcategorySelect(subcat);
                              setSubcategorySearch(''); // Seçimden sonra aramayı temizle
                            }}
                    className={`p-3 border rounded-lg text-sm font-medium transition-colors ${
                      selectedSubcategory === subcat
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-200 hover:border-blue-300 hover:bg-blue-50'
                    }`}
                  >
                    {(() => {
                      // İşletme alt kategorilerini çevir
                      if (selectedCategory?.slug === 'isletme') {
                        const subcategoryTranslations = {
                          'Restoran': { en: 'Restaurant', fr: 'Restaurant', es: 'Restaurante', tr: 'Restoran' },
                          'Cafe': { en: 'Cafe', fr: 'Café', es: 'Café', tr: 'Cafe' },
                          'Otel': { en: 'Hotel', fr: 'Hôtel', es: 'Hotel', tr: 'Otel' },
                          'Spa': { en: 'Spa', fr: 'Spa', es: 'Spa', tr: 'Spa' },
                          'Güzellik Salonu': { en: 'Beauty Salon', fr: 'Salon de beauté', es: 'Salón de belleza', tr: 'Güzellik Salonu' },
                          'Berber': { en: 'Barber', fr: 'Barbier', es: 'Barbero', tr: 'Berber' },
                          'Fitness': { en: 'Fitness', fr: 'Fitness', es: 'Fitness', tr: 'Fitness' },
                          'Oyun Salonu': { en: 'Game Room', fr: 'Salle de jeux', es: 'Sala de juegos', tr: 'Oyun Salonu' },
                          'Sinema': { en: 'Cinema', fr: 'Cinéma', es: 'Cine', tr: 'Sinema' },
                          'Tiyatro': { en: 'Theater', fr: 'Théâtre', es: 'Teatro', tr: 'Tiyatro' },
                          'Bar': { en: 'Bar', fr: 'Bar', es: 'Bar', tr: 'Bar' },
                          'Pastane': { en: 'Bakery', fr: 'Boulangerie', es: 'Panadería', tr: 'Pastane' },
                          'Fırın': { en: 'Bakery', fr: 'Boulangerie', es: 'Panadería', tr: 'Fırın' },
                          'Butik': { en: 'Boutique', fr: 'Boutique', es: 'Boutique', tr: 'Butik' },
                          'Mağaza': { en: 'Store', fr: 'Magasin', es: 'Tienda', tr: 'Mağaza' },
                          'Market': { en: 'Market', fr: 'Marché', es: 'Mercado', tr: 'Market' },
                          'Süpermarket': { en: 'Supermarket', fr: 'Supermarché', es: 'Supermercado', tr: 'Süpermarket' },
                          'Bakkal': { en: 'Grocery Store', fr: 'Épicerie', es: 'Tienda de comestibles', tr: 'Bakkal' },
                          'Galeri': { en: 'Gallery', fr: 'Galerie', es: 'Galería', tr: 'Galeri' },
                          'Pansiyon': { en: 'Guesthouse', fr: 'Pension', es: 'Pensión', tr: 'Pansiyon' },
                          'Hostel': { en: 'Hostel', fr: 'Auberge', es: 'Hostal', tr: 'Hostel' },
                          'Motel': { en: 'Motel', fr: 'Motel', es: 'Motel', tr: 'Motel' },
                          'Resort': { en: 'Resort', fr: 'Résort', es: 'Resort', tr: 'Resort' },
                          'Stok Alanı': { en: 'Storage Area', fr: 'Zone de stockage', es: 'Área de almacenamiento', tr: 'Stok Alanı' },
                          'Eğitim': { en: 'Education', fr: 'Éducation', es: 'Educación', tr: 'Eğitim' },
                          'Kurs': { en: 'Course', fr: 'Cours', es: 'Curso', tr: 'Kurs' },
                          'Okul': { en: 'School', fr: 'École', es: 'Escuela', tr: 'Okul' },
                          'Akademi': { en: 'Academy', fr: 'Académie', es: 'Academia', tr: 'Akademi' },
                          'Özel Ders': { en: 'Private Lesson', fr: 'Cours particulier', es: 'Clase particular', tr: 'Özel Ders' },
                          'Sağlık': { en: 'Health', fr: 'Santé', es: 'Salud', tr: 'Sağlık' },
                          'Klinik': { en: 'Clinic', fr: 'Clinique', es: 'Clínica', tr: 'Klinik' },
                          'Hastane': { en: 'Hospital', fr: 'Hôpital', es: 'Hospital', tr: 'Hastane' },
                          'Eczane': { en: 'Pharmacy', fr: 'Pharmacie', es: 'Farmacia', tr: 'Eczane' },
                          'Diş Kliniği': { en: 'Dental Clinic', fr: 'Clinique dentaire', es: 'Clínica dental', tr: 'Diş Kliniği' },
                          'Spor Salonu': { en: 'Gym', fr: 'Salle de sport', es: 'Gimnasio', tr: 'Spor Salonu' },
                          'Yüzme Havuzu': { en: 'Swimming Pool', fr: 'Piscine', es: 'Piscina', tr: 'Yüzme Havuzu' },
                          'Tenis Kortu': { en: 'Tennis Court', fr: 'Court de tennis', es: 'Cancha de tenis', tr: 'Tenis Kortu' },
                          'Kuaför': { en: 'Hairdresser', fr: 'Coiffeur', es: 'Peluquería', tr: 'Kuaför' },
                          'Masaj Salonu': { en: 'Massage Salon', fr: 'Salon de massage', es: 'Salón de masajes', tr: 'Masaj Salonu' },
                          'Oto Tamir': { en: 'Auto Repair', fr: 'Réparation automobile', es: 'Reparación de autos', tr: 'Oto Tamir' },
                          'Servis': { en: 'Service', fr: 'Service', es: 'Servicio', tr: 'Servis' },
                          'Oto Yıkama': { en: 'Car Wash', fr: 'Lavage de voiture', es: 'Lavado de autos', tr: 'Oto Yıkama' },
                          'Lastikçi': { en: 'Tire Shop', fr: 'Magasin de pneus', es: 'Tienda de neumáticos', tr: 'Lastikçi' },
                          'Kargo': { en: 'Cargo', fr: 'Fret', es: 'Carga', tr: 'Kargo' },
                          'Nakliye': { en: 'Transportation', fr: 'Transport', es: 'Transporte', tr: 'Nakliye' },
                          'Taşımacılık': { en: 'Shipping', fr: 'Expédition', es: 'Envío', tr: 'Taşımacılık' },
                          'Lojistik': { en: 'Logistics', fr: 'Logistique', es: 'Logística', tr: 'Lojistik' }
                        };
                        return subcategoryTranslations[subcat]?.[language] || subcat;
                      }
                      return subcat;
                    })()}
                  </button>
                ))}
              </div>
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <p>{t('noResultsFound', language).replace('{search}', subcategorySearch)}</p>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              {/* Başlık alanı - Restoran/kafe için "Firma İsmi", diğerleri için "Başlık" */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {selectedCategory?.slug === 'isletme' && (selectedSubcategory?.toLowerCase().includes('restoran') || selectedSubcategory?.toLowerCase().includes('kafe'))
                    ? `${t('companyName', language)} *`
                    : `${t('listingTitle', language)} *`}
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => {
                    const value = e.target.value;
                    // Her kelimenin ilk harfini büyük yap
                    const capitalized = value.split(' ').map(word => 
                      word.length > 0 ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase() : ''
                    ).join(' ');
                    setFormData({ ...formData, title: capitalized });
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={selectedCategory?.slug === 'isletme' && (selectedSubcategory?.toLowerCase().includes('restoran') || selectedSubcategory?.toLowerCase().includes('kafe'))
                    ? t('companyNamePlaceholder', language)
                    : t('listingTitlePlaceholder', language)}
                  required
                />
              </div>

              {/* Restoran, Personel Arayanlar ve İş Arayanlar kategorilerinde Açıklama alanını gizle */}
              {!(selectedCategory?.slug === 'isletme' && (selectedSubcategory?.toLowerCase().includes('restoran') || selectedSubcategory?.toLowerCase().includes('kafe'))) && 
               !(selectedCategory?.slug === 'eleman-arayanlar') && 
               !(selectedCategory?.slug === 'is-arayanlar') && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('description', language)} *</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={t('listingDescriptionPlaceholder', language)}
                  required
                />
              </div>
              )}

              {/* Restoran, Personel Arayanlar ve İş Arayanlar kategorilerinde Fiyat alanını gizle */}
              {!(selectedCategory?.slug === 'isletme' && (selectedSubcategory?.toLowerCase().includes('restoran') || selectedSubcategory?.toLowerCase().includes('kafe'))) && 
               !(selectedCategory?.slug === 'eleman-arayanlar') && 
               !(selectedCategory?.slug === 'is-arayanlar') && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('priceCAD', language)} *</label>
                <input
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={t('pricePlaceholder', language)}
                  min="0"
                  step="0.01"
                  required
                />
              </div>
              )}

              {/* Fotoğraf Yükleme - Restoran alt kategorisinde gizle */}
              {!(selectedCategory?.slug === 'isletme' && (selectedSubcategory?.toLowerCase().includes('restoran') || selectedSubcategory?.toLowerCase().includes('kafe'))) && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('photosMax10', language)}
                </label>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageSelect}
                      disabled={images.length >= 10 || uploadingImages}
                      className="hidden"
                      id="image-upload"
                    />
                    <label
                      htmlFor="image-upload"
                      className={`flex items-center gap-2 px-4 py-2 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors ${
                        images.length >= 10 || uploadingImages ? 'opacity-50 cursor-not-allowed' : ''
                      }`}
                    >
                      <Upload className="w-5 h-5 text-gray-600" />
                      <span className="text-sm text-gray-700">
                        {uploadingImages ? t('uploading', language) : t('selectPhotos', language)}
                      </span>
                    </label>
                    {images.length > 0 && (
                      <span className="text-sm text-gray-500">
                        {t('photosCount', language).replace('{count}', images.length)}
                      </span>
                    )}
                  </div>

                  {/* Fotoğraf Önizlemeleri */}
                  {imageUrls.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                      {imageUrls.map((url, index) => (
                        <div key={index} className="relative group">
                          <img
                            src={url}
                            alt={`Preview ${index + 1}`}
                            className="w-full h-24 object-contain bg-gray-100 rounded-lg border border-gray-200"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(index)}
                            className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          <div className="absolute bottom-1 left-1 bg-black/50 text-white text-xs px-1 rounded">
                            {index + 1}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              )}

              {/* Kategoriye özel alanlar */}
              {renderCategorySpecificFields()}

              {/* Adres Bilgileri */}
              <div className="border-t pt-4 mt-4">
                <h3 className="text-lg font-semibold mb-4">{t('addressInfo', language)}</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('province', language)} *</label>
                    <select
                      value={formData.province}
                      onChange={(e) => setFormData({ ...formData, province: e.target.value, city: '' })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">{t('selectProvince', language)}</option>
                      {Object.keys(CANADIAN_PROVINCES).map((province) => (
                        <option key={province} value={province}>
                          {province}
                        </option>
                      ))}
                    </select>
                  </div>

                  {formData.province && availableCities.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t('city', language)} *</label>
                      <select
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      >
                        <option value="">{t('selectCity', language)}</option>
                        {availableCities.map((city) => (
                          <option key={city} value={city}>
                            {city}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('postalCode', language)}</label>
                    <input
                      type="text"
                      value={formData.postalCode}
                      onChange={(e) => setFormData({ ...formData, postalCode: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder={t('postalCodeOptional', language)}
                      maxLength="7"
                    />
                  </div>

                  <div className="flex items-end gap-2">
                    <button
                      type="button"
                      onClick={handleFindLocation}
                      disabled={loading}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                    >
                      <MapPin className="w-3 h-3" />
                      {loading ? t('findingLocation', language) : t('findLocation', language)}
                    </button>
                  </div>
                </div>

                {formData.latitude && formData.longitude && (
                  <div className="mt-2 text-xs text-green-600">
                    ✓ {t('locationFound', language).replace('{lat}', formData.latitude.toFixed(6)).replace('{lng}', formData.longitude.toFixed(6))}
                  </div>
                )}
              </div>

              {/* Telefon Gizleme Seçeneği */}
              <div className="mt-4 pt-4 border-t">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPhone(true)}
                    className={`flex items-center gap-1 px-2 py-1 text-xs rounded transition-colors ${
                      showPhone 
                        ? 'bg-green-200 border-2 border-green-400 text-green-800' 
                        : 'bg-gray-100 border-2 border-gray-300 text-gray-600'
                    }`}
                  >
                    <Phone className="w-3 h-3" />
                    {t('show', language)}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPhone(false)}
                    className={`flex items-center gap-1 px-2 py-1 text-xs rounded transition-colors ${
                      !showPhone 
                        ? 'bg-red-200 border-2 border-red-400 text-red-800' 
                        : 'bg-gray-100 border-2 border-gray-300 text-gray-600'
                    }`}
                  >
                    <Phone className="w-3 h-3" />
                    {t('hide', language)}
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  {showPhone ? t('phoneWillShow', language) : t('phoneWillHide', language)}
                </p>
              </div>
            </div>
          )}

          {step === 4 && preview && (
            <div className="flex-1 overflow-y-auto bg-gray-200">
              {/* Ana Sayfada Nasıl Görünecek - Kart Görünümü */}
              <div className="bg-white border-b border-gray-300 p-4">
                <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <Eye className="w-5 h-5 text-blue-600" />
                  Ana Sayfada Nasıl Görünecek:
                </h3>
                <div className="max-w-xs mx-auto">
                  <ListingCard
                    listing={{
                      id: 'preview',
                      title: preview.title,
                      price: preview.price || '0',
                      category: selectedCategory?.slug || '',
                      images: imageUrls.length > 0 ? imageUrls : undefined,
                      image: imageUrls.length > 0 ? imageUrls[0] : undefined,
                      address: preview.location,
                      city: formData.city || (preview.location ? preview.location.split(',')[0]?.trim() : ''),
                      province: formData.province || (preview.location ? preview.location.split(',')[1]?.trim() : ''),
                      bedrooms: preview.bedrooms,
                      bathrooms: preview.bathrooms,
                      parking: preview.parking,
                      laundry: preview.laundry,
                      petFriendly: preview.petFriendly,
                      furnished: preview.furnished,
                      utilities: preview.utilities,
                      year: preview.year,
                      mileage: preview.mileage,
                      brand: preview.brand,
                      model: preview.model,
                      status: 'active'
                    }}
                    onClick={() => {}}
                  />
                </div>
              </div>

              {/* Detay Sayfasında Nasıl Görünecek */}
              <div className="p-4">
                <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <Eye className="w-5 h-5 text-blue-600" />
                  Detay Sayfasında Nasıl Görünecek:
                </h3>
              </div>
              
              <div className={`${(selectedCategory?.slug === 'isletme' || selectedCategory?.slug === 'business') ? 'flex flex-col' : 'grid grid-cols-1 lg:grid-cols-2'} gap-3 sm:gap-4 lg:gap-6 p-3 sm:p-4 lg:p-6`}>
                {/* Sol Taraf - Fotoğraflar (İşletme kategorisinde gizle) */}
                {!(selectedCategory?.slug === 'isletme' || selectedCategory?.slug === 'business') && imageUrls.length > 0 && (
                  <div className="space-y-3">
                    {/* Büyük Resim */}
                    <div className="relative bg-gray-100 rounded-xl shadow-lg overflow-hidden">
                      <img
                        src={imageUrls[selectedImageIndex]}
                        alt={preview.title}
                        className="w-full h-64 sm:h-80 object-contain mx-auto"
                        onError={(e) => {
                          e.target.src = `https://placehold.co/600x400/3B82F6/white?text=${preview.title}`;
                        }}
                      />
                    </div>
                    
                    {/* Küçük Resimler - Tüm resimler sıralı */}
                    {imageUrls.length > 1 && (
                      <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 overflow-x-auto">
                        {imageUrls.map((img, idx) => (
                        <img
                            key={idx}
                            src={img}
                            alt={`${preview.title} ${idx + 1}`}
                            onClick={() => setSelectedImageIndex(idx)}
                            className={`w-full h-16 sm:h-20 object-contain bg-gray-100 rounded-lg border-2 transition-colors cursor-pointer ${
                              selectedImageIndex === idx
                                ? 'border-blue-500 ring-2 ring-blue-300'
                                : 'border-gray-200 hover:border-blue-400'
                            }`}
                            onError={(e) => {
                              e.target.src = `https://placehold.co/150x150/3B82F6/white?text=${idx + 1}`;
                            }}
                        />
                      ))}
                    </div>
                    )}
                  </div>
                )}
                
                {/* Sağ Taraf - Detaylar (İşletme kategorisinde tam genişlik) */}
                <div className={`${(selectedCategory?.slug === 'isletme' || selectedCategory?.slug === 'business') ? 'w-full' : ''} space-y-4`}>
                  <div>
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 flex-1">
                        {preview.title}
                      </h1>
                    </div>
                    {selectedCategory?.slug !== 'isletme' && (
                      <div className="text-2xl sm:text-3xl md:text-4xl font-bold text-blue-600 mb-4">
                        {formatPrice(preview.price || 0)}
                        {selectedCategory?.slug === 'konut' || selectedCategory?.slug === 'housing' ? <span className="text-lg font-normal text-gray-600">/ay</span> : null}
                      </div>
                    )}
                    
                    <div className="flex items-center gap-1 text-sm text-gray-600 mb-4">
                      <MapPin className="w-4 h-4" />
                      <span>{preview.location}</span>
                    </div>
                  </div>

                  {preview.description && (
                    <div className="bg-gray-50 rounded-xl p-4">
                      <h3 className="font-semibold text-gray-800 mb-2 text-sm">Açıklama</h3>
                      <p className="text-gray-700 whitespace-pre-wrap text-sm leading-relaxed">{preview.description}</p>
                    </div>
                  )}
                
                <div className="border-t pt-4 mt-4 space-y-2">
                  <div className="text-sm text-gray-500">
                    <p><span className="font-semibold text-gray-700">Kategori:</span> {preview.category} - {preview.subcategory}</p>
                    {preview.postalCode && <p><span className="font-semibold text-gray-700">Posta Kodu:</span> {preview.postalCode}</p>}
                  </div>

                  {/* Konut Detayları */}
                  {selectedCategory?.slug === 'konut' && (
                    <div className="mt-3 pt-3 border-t">
                      <h4 className="text-sm font-semibold text-gray-700 mb-2">Konut Özellikleri</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        {preview.bedrooms && <p><span className="text-gray-500">Yatak Odası:</span> <span className="font-medium">{preview.bedrooms}+</span></p>}
                        {preview.bathrooms && <p><span className="text-gray-500">Banyo:</span> <span className="font-medium">{preview.bathrooms}+</span></p>}
                        {preview.parking && <p><span className="text-gray-500">Otopark:</span> <span className="font-medium">{preview.parking}</span></p>}
                        {preview.laundry && <p><span className="text-gray-500">Çamaşır:</span> <span className="font-medium">{preview.laundry}</span></p>}
                        {preview.petFriendly && <p><span className="text-gray-500">Evcil Hayvan:</span> <span className="font-medium">{preview.petFriendly}</span></p>}
                        {preview.furnished && <p><span className="text-gray-500">Eşyalı:</span> <span className="font-medium">{preview.furnished}</span></p>}
                        {preview.utilities && <p><span className="text-gray-500">Faturalar Dahil:</span> <span className="font-medium">{preview.utilities}</span></p>}
                      </div>
                    </div>
                  )}

                  {/* Araba Detayları */}
                  {selectedCategory?.slug === 'araba' && (
                    <div className="mt-3 pt-3 border-t">
                      <h4 className="text-sm font-semibold text-gray-700 mb-2">Araç Özellikleri</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        {preview.brand && <p><span className="text-gray-500">Marka:</span> <span className="font-medium">{preview.brand}</span></p>}
                        {preview.model && <p><span className="text-gray-500">Model:</span> <span className="font-medium">{preview.model}</span></p>}
                        {preview.year && <p><span className="text-gray-500">Yıl:</span> <span className="font-medium">{preview.year}</span></p>}
                        {preview.fuel && <p><span className="text-gray-500">Yakıt:</span> <span className="font-medium">{preview.fuel}</span></p>}
                        {preview.transmission && <p><span className="text-gray-500">Vites:</span> <span className="font-medium">{preview.transmission}</span></p>}
                      </div>
                    </div>
                  )}

                  {/* Elektronik Detayları */}
                  {selectedCategory?.slug === 'elektronik' && (
                    <div className="mt-3 pt-3 border-t">
                      <h4 className="text-sm font-semibold text-gray-700 mb-2">Elektronik Özellikleri</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        {preview.electronicsBrand && <p><span className="text-gray-500">Marka:</span> <span className="font-medium">{preview.electronicsBrand}</span></p>}
                        {preview.electronicsModel && <p><span className="text-gray-500">Model:</span> <span className="font-medium">{preview.electronicsModel}</span></p>}
                        {preview.ram && <p><span className="text-gray-500">RAM:</span> <span className="font-medium">{preview.ram}</span></p>}
                        {preview.storage && <p><span className="text-gray-500">Depolama:</span> <span className="font-medium">{preview.storage}</span></p>}
                        {preview.screenSize && <p><span className="text-gray-500">Ekran:</span> <span className="font-medium">{preview.screenSize}</span></p>}
                        {preview.color && <p><span className="text-gray-500">Renk:</span> <span className="font-medium">{preview.color}</span></p>}
                        {preview.condition && <p><span className="text-gray-500">Durum:</span> <span className="font-medium">{preview.condition}</span></p>}
                      </div>
                    </div>
                  )}

                  {/* Beyaz Eşya Detayları */}
                  {selectedCategory?.slug === 'beyaz-esya' && (
                    <div className="mt-3 pt-3 border-t">
                      <h4 className="text-sm font-semibold text-gray-700 mb-2">Beyaz Eşya Özellikleri</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        {preview.beyazEsyaBrand && <p><span className="text-gray-500">Marka:</span> <span className="font-medium">{preview.beyazEsyaBrand}</span></p>}
                        {preview.beyazEsyaModel && <p><span className="text-gray-500">Model:</span> <span className="font-medium">{preview.beyazEsyaModel}</span></p>}
                      </div>
                    </div>
                  )}

                  {/* İş İlanları Detayları */}
                  {selectedCategory?.slug === 'is-ilanlari' && preview.jobFields && Object.keys(preview.jobFields).length > 0 && (
                    <div className="mt-3 pt-3 border-t">
                      <h4 className="text-sm font-semibold text-gray-700 mb-2">İş Detayları</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        {Object.entries(preview.jobFields).map(([key, value]) => {
                          if (!value) return null;
                          const label = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
                          return (
                            <p key={key}>
                              <span className="text-gray-500">{label}:</span>{' '}
                              <span className="font-medium">{value}</span>
                            </p>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* İşletme Dijital Menü */}
                  {selectedCategory?.slug === 'isletme' && preview.menuItems && preview.menuItems.length > 0 && (
                    <div className="mt-4">
                      <PreviewDigitalMenu menu={preview.menuItems} businessName={preview.title || businessData.business_name || 'İşletme'} />
                    </div>
                  )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
          <div className="text-sm text-gray-500">
            Adım {step} / 4
          </div>
          <div className="flex gap-2">
            {step < 4 && (
              <>
                <button
                  onClick={handleNext}
                  disabled={selectedCategory?.slug === 'isletme' ? false : !isStepValid(step)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {step === 3 ? 'Önizleme' : 'İleri'}
                </button>
                {step === 3 && editingListing && (
                  <button
                    onClick={handleSubmit}
                    disabled={loading || (selectedCategory?.slug === 'isletme' ? false : !isStepValid(step))}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    {loading ? 'Kaydediliyor...' : 'İlanı Güncelle'}
                  </button>
                )}
              </>
            )}
            {step === 4 && (
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                {loading ? 'Kaydediliyor...' : (editingListing ? 'İlanı Güncelle' : 'İlanı Yayınla')}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Alert Modal */}
      {alertMessage && (
        <Alert
          message={alertMessage}
          type={alertType}
          onClose={() => setAlertMessage(null)}
        />
      )}
    </div>
  );

  function isStepValid(currentStep) {
    if (currentStep === 1) return selectedCategory !== null;
    if (currentStep === 2) return selectedSubcategory !== null;
    if (currentStep === 3) {
      // İş Arayanlar ve Personel Arayanlar kategorileri için description ve price gerekli değil
      if (selectedCategory?.slug === 'is-arayanlar' || selectedCategory?.slug === 'eleman-arayanlar') {
        return formData.title && formData.province && formData.city;
      }
      // Restoran/Kafe alt kategorileri için de description ve price gerekli değil
      if (selectedCategory?.slug === 'isletme' && (selectedSubcategory?.toLowerCase().includes('restoran') || selectedSubcategory?.toLowerCase().includes('kafe'))) {
        return formData.title && formData.province && formData.city;
      }
      return formData.title && formData.description && formData.price && 
             formData.province && formData.city;
    }
    return true;
  }

  function getSubcategoriesForCategory(categorySlug) {
    console.log('🔍 Alt kategori aranıyor, slug:', categorySlug);
    console.log('📋 Mevcut kategoriler:', Object.keys(SUBCATEGORIES));
    const subcategories = SUBCATEGORIES[categorySlug] || [];
    console.log('✅ Bulunan alt kategoriler:', subcategories);
    return subcategories;
  }

  function renderCategorySpecificFields() {
    if (!selectedCategory) return null;

    const categorySlug = selectedCategory.slug;

    if (categorySlug === 'konut') {
      return (
        <div className="border-t pt-4 mt-4">
          <h3 className="text-lg font-semibold mb-4">{t('housingFeatures', language)}</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('bedrooms', language)}</label>
              <select
                value={formData.bedrooms}
                onChange={(e) => setFormData({ ...formData, bedrooms: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('select', language)}</option>
                {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n}+</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('bathrooms', language)}</label>
              <select
                value={formData.bathrooms}
                onChange={(e) => setFormData({ ...formData, bathrooms: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('select', language)}</option>
                {[1,2,3,4,5].map(n => <option key={n} value={n}>{n}+</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('parking', language)}</label>
              <select
                value={formData.parking}
                onChange={(e) => setFormData({ ...formData, parking: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('select', language)}</option>
                <option value="Var">{t('available', language)}</option>
                <option value="Yok">{t('notAvailable', language)}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('laundry', language)}</label>
              <select
                value={formData.laundry}
                onChange={(e) => setFormData({ ...formData, laundry: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('select', language)}</option>
                <option value="Var">{t('available', language)}</option>
                <option value="Yok">{t('notAvailable', language)}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('petFriendly', language)}</label>
              <select
                value={formData.petFriendly}
                onChange={(e) => setFormData({ ...formData, petFriendly: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('select', language)}</option>
                <option value="Evet">{t('yes', language)}</option>
                <option value="Hayır">{t('no', language)}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('furnished', language)}</label>
              <select
                value={formData.furnished}
                onChange={(e) => setFormData({ ...formData, furnished: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('select', language)}</option>
                <option value="Evet">{t('yes', language)}</option>
                <option value="Hayır">{t('no', language)}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('utilities', language)}</label>
              <select
                value={formData.utilities}
                onChange={(e) => setFormData({ ...formData, utilities: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('select', language)}</option>
                <option value="Evet">{t('yes', language)}</option>
                <option value="Hayır">{t('no', language)}</option>
              </select>
            </div>
          </div>
        </div>
      );
    }

    if (categorySlug === 'araba') {
      // Seçilen alt kategoriye göre markaları getir
      const getAvailableBrands = () => {
        if (!selectedSubcategory || !SUBCATEGORY_BRAND_MODELS[selectedSubcategory]) {
          return {};
        }
        return SUBCATEGORY_BRAND_MODELS[selectedSubcategory];
      };

      // Seçilen markaya göre modelleri getir
      const getAvailableModels = () => {
        const brands = getAvailableBrands();
        if (!formData.brand || !brands[formData.brand]) {
          return [];
        }
        return brands[formData.brand];
      };

      const availableBrands = getAvailableBrands();
      const availableModels = getAvailableModels();
      const yearOptions = generateYearOptions();

      return (
        <div className="border-t pt-4 mt-4">
          <h3 className="text-lg font-semibold mb-4">{t('vehicleFeatures', language)}</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('brand', language)}</label>
              <select
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value, model: '' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('select', language)}</option>
                {Object.keys(availableBrands).map((brand) => (
                  <option key={brand} value={brand}>
                    {brand.charAt(0).toUpperCase() + brand.slice(1).replace(/-/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('model', language)}</label>
              <select
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                disabled={!formData.brand}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">{t('select', language)}</option>
                {availableModels.map((model) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('year', language)}</label>
              <select
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('select', language)}</option>
                {yearOptions.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('fuel', language)}</label>
              <select
                value={formData.fuel}
                onChange={(e) => setFormData({ ...formData, fuel: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('select', language)}</option>
                <option value="Benzin">{t('gasoline', language)}</option>
                <option value="Dizel">{t('diesel', language)}</option>
                <option value="Elektrik">{t('electric', language)}</option>
                <option value="Hibrit">{t('hybrid', language)}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('transmission', language)}</label>
              <select
                value={formData.transmission}
                onChange={(e) => setFormData({ ...formData, transmission: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('select', language)}</option>
                <option value="Manuel">{t('manual', language)}</option>
                <option value="Otomatik">{t('automatic', language)}</option>
              </select>
            </div>
          </div>
        </div>
      );
    }

    if (categorySlug === 'elektronik') {
      // Seçilen alt kategoriye göre markaları getir
      const getAvailableElectronicsBrands = () => {
        if (!selectedSubcategory || !ELECTRONICS_BRAND_MODELS[selectedSubcategory]) {
          return {};
        }
        return ELECTRONICS_BRAND_MODELS[selectedSubcategory];
      };

      // Seçilen markaya göre modelleri getir
      const getAvailableElectronicsModels = () => {
        const brands = getAvailableElectronicsBrands();
        if (!formData.electronicsBrand || !brands[formData.electronicsBrand]) {
          return [];
        }
        return brands[formData.electronicsBrand];
      };

      const availableBrands = getAvailableElectronicsBrands();
      const availableModels = getAvailableElectronicsModels();

      return (
        <div className="border-t pt-4 mt-4">
          <h3 className="text-lg font-semibold mb-4">{t('electronicsFeatures', language) || 'Elektronik Özellikleri'}</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('brand', language)}</label>
              <select
                value={formData.electronicsBrand}
                onChange={(e) => setFormData({ ...formData, electronicsBrand: e.target.value, electronicsModel: '' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('select', language)}</option>
                {Object.keys(availableBrands).map((brand) => (
                  <option key={brand} value={brand}>
                    {brand.charAt(0).toUpperCase() + brand.slice(1).replace(/-/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('model', language)}</label>
              <select
                value={formData.electronicsModel}
                onChange={(e) => setFormData({ ...formData, electronicsModel: e.target.value })}
                disabled={!formData.electronicsBrand}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">{t('select', language)}</option>
                {availableModels.map((model) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('ram', language) || 'RAM'}</label>
              <select
                value={formData.ram}
                onChange={(e) => setFormData({ ...formData, ram: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('select', language)}</option>
                <option value="4 GB">4 GB</option>
                <option value="8 GB">8 GB</option>
                <option value="16 GB">16 GB</option>
                <option value="32 GB">32 GB</option>
                <option value="64 GB">64 GB</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('storage', language) || 'Depolama'}</label>
              <select
                value={formData.storage}
                onChange={(e) => setFormData({ ...formData, storage: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('select', language)}</option>
                <option value="64 GB">64 GB</option>
                <option value="128 GB">128 GB</option>
                <option value="256 GB">256 GB</option>
                <option value="512 GB">512 GB</option>
                <option value="1 TB">1 TB</option>
                <option value="2 TB">2 TB</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('screenSize', language) || 'Ekran Boyutu'}</label>
              <select
                value={formData.screenSize}
                onChange={(e) => setFormData({ ...formData, screenSize: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('select', language)}</option>
                <option value="13.3 inch">13.3 inch</option>
                <option value="14 inch">14 inch</option>
                <option value="15.6 inch">15.6 inch</option>
                <option value="17.3 inch">17.3 inch</option>
                <option value="21.5 inch">21.5 inch</option>
                <option value="24 inch">24 inch</option>
                <option value="27 inch">27 inch</option>
                <option value="32 inch">32 inch</option>
                <option value="43 inch">43 inch</option>
                <option value="55 inch">55 inch</option>
                <option value="65 inch">65 inch</option>
                <option value="75 inch">75 inch</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('color', language) || 'Renk'}</label>
              <select
                value={formData.color}
                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('select', language)}</option>
                <option value="Siyah">{t('black', language) || 'Siyah'}</option>
                <option value="Beyaz">{t('white', language) || 'Beyaz'}</option>
                <option value="Gri">{t('gray', language) || 'Gri'}</option>
                <option value="Gümüş">{t('silver', language) || 'Gümüş'}</option>
                <option value="Altın">{t('gold', language) || 'Altın'}</option>
                <option value="Mavi">{t('blue', language) || 'Mavi'}</option>
                <option value="Kırmızı">{t('red', language) || 'Kırmızı'}</option>
                <option value="Yeşil">{t('green', language) || 'Yeşil'}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('condition', language) || 'Durum'}</label>
              <select
                value={formData.condition}
                onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('select', language)}</option>
                <option value="Yeni">{t('new', language) || 'Yeni'}</option>
                <option value="Kullanılmış - İyi">{t('usedGood', language) || 'Kullanılmış - İyi'}</option>
                <option value="Kullanılmış - Orta">{t('usedFair', language) || 'Kullanılmış - Orta'}</option>
                <option value="Kullanılmış - Kötü">{t('usedPoor', language) || 'Kullanılmış - Kötü'}</option>
              </select>
            </div>
          </div>
        </div>
      );
    }

    if (categorySlug === 'beyaz-esya') {
      // Seçilen alt kategoriye göre markaları getir
      const getAvailableBeyazEsyaBrands = () => {
        if (!selectedSubcategory || !BEYAZ_ESYA_BRAND_MODELS[selectedSubcategory]) {
          return {};
        }
        return BEYAZ_ESYA_BRAND_MODELS[selectedSubcategory];
      };

      // Seçilen markaya göre modelleri getir
      const getAvailableBeyazEsyaModels = () => {
        const brands = getAvailableBeyazEsyaBrands();
        if (!formData.beyazEsyaBrand || !brands[formData.beyazEsyaBrand]) {
          return [];
        }
        return brands[formData.beyazEsyaBrand];
      };

      const availableBrands = getAvailableBeyazEsyaBrands();
      const availableModels = getAvailableBeyazEsyaModels();

      return (
        <div className="border-t pt-4 mt-4">
          <h3 className="text-lg font-semibold mb-4">{t('applianceFeatures', language) || 'Beyaz Eşya Özellikleri'}</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('brand', language)}</label>
              <select
                value={formData.beyazEsyaBrand}
                onChange={(e) => setFormData({ ...formData, beyazEsyaBrand: e.target.value, beyazEsyaModel: '' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('select', language)}</option>
                {Object.keys(availableBrands).map((brand) => (
                  <option key={brand} value={brand}>
                    {brand.charAt(0).toUpperCase() + brand.slice(1).replace(/-/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('model', language)}</label>
              <select
                value={formData.beyazEsyaModel}
                onChange={(e) => setFormData({ ...formData, beyazEsyaModel: e.target.value })}
                disabled={!formData.beyazEsyaBrand}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">{t('select', language)}</option>
                {availableModels.map((model) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      );
    }

    // İş İlanları kategorisi için alt kategori bazlı form alanları
    if (categorySlug === 'is-ilanlari' && selectedSubcategory) {
      const jobFields = formData.jobFields || {};

      // Çeviri helper fonksiyonu
      const translateOption = (opt) => {
        const translations = {
          'Tam Zamanlı': { en: 'Full-Time', fr: 'Temps plein', es: 'Tiempo completo', tr: 'Tam Zamanlı' },
          'Yarı Zamanlı': { en: 'Part-Time', fr: 'Temps partiel', es: 'Tiempo parcial', tr: 'Yarı Zamanlı' },
          'Sözleşmeli': { en: 'Contract', fr: 'Contrat', es: 'Contrato', tr: 'Sözleşmeli' },
          'Stajyer': { en: 'Intern', fr: 'Stagiaire', es: 'Practicante', tr: 'Stajyer' },
          'Freelance': { en: 'Freelance', fr: 'Freelance', es: 'Freelance', tr: 'Freelance' },
          'Vardiyalı': { en: 'Shift', fr: 'Quart', es: 'Turno', tr: 'Vardiyalı' },
          'Part-Time': { en: 'Part-Time', fr: 'Temps partiel', es: 'Tiempo parcial', tr: 'Part-Time' },
          'Gece': { en: 'Night', fr: 'Nuit', es: 'Noche', tr: 'Gece' },
          'Sezonluk': { en: 'Seasonal', fr: 'Saisonnier', es: 'Estacional', tr: 'Sezonluk' },
          'Proje Bazlı': { en: 'Project-Based', fr: 'Basé sur projet', es: 'Basado en proyecto', tr: 'Proje Bazlı' },
          'Gönüllü': { en: 'Volunteer', fr: 'Bénévole', es: 'Voluntario', tr: 'Gönüllü' },
          'Yeni Mezun': { en: 'New Graduate', fr: 'Nouveau diplômé', es: 'Recién graduado', tr: 'Yeni Mezun' },
          '1-3 Yıl': { en: '1-3 Years', fr: '1-3 ans', es: '1-3 años', tr: '1-3 Yıl' },
          '3-5 Yıl': { en: '3-5 Years', fr: '3-5 ans', es: '3-5 años', tr: '3-5 Yıl' },
          '5-10 Yıl': { en: '5-10 Years', fr: '5-10 ans', es: '5-10 años', tr: '5-10 Yıl' },
          '10+ Yıl': { en: '10+ Years', fr: '10+ ans', es: '10+ años', tr: '10+ Yıl' },
          'Yeni Başlayan': { en: 'Beginner', fr: 'Débutant', es: 'Principiante', tr: 'Yeni Başlayan' },
          '1-2 Yıl': { en: '1-2 Years', fr: '1-2 ans', es: '1-2 años', tr: '1-2 Yıl' },
          '2-5 Yıl': { en: '2-5 Years', fr: '2-5 ans', es: '2-5 años', tr: '2-5 Yıl' },
          '5+ Yıl': { en: '5+ Years', fr: '5+ ans', es: '5+ años', tr: '5+ Yıl' },
          '2+ Yıl': { en: '2+ Years', fr: '2+ ans', es: '2+ años', tr: '2+ Yıl' },
          '3+ Yıl': { en: '3+ Years', fr: '3+ ans', es: '3+ años', tr: '3+ Yıl' },
          '1+ Yıl': { en: '1+ Year', fr: '1+ an', es: '1+ año', tr: '1+ Yıl' },
          'Lise': { en: 'High School', fr: 'Lycée', es: 'Escuela secundaria', tr: 'Lise' },
          'Ön Lisans': { en: 'Associate Degree', fr: 'Diplôme d\'études collégiales', es: 'Título de asociado', tr: 'Ön Lisans' },
          'Lisans': { en: 'Bachelor\'s Degree', fr: 'Baccalauréat', es: 'Licenciatura', tr: 'Lisans' },
          'Yüksek Lisans': { en: 'Master\'s Degree', fr: 'Maîtrise', es: 'Maestría', tr: 'Yüksek Lisans' },
          'Doktora': { en: 'PhD', fr: 'Doctorat', es: 'Doctorado', tr: 'Doktora' },
          'Uzmanlık': { en: 'Specialization', fr: 'Spécialisation', es: 'Especialización', tr: 'Uzmanlık' },
          'MBA': { en: 'MBA', fr: 'MBA', es: 'MBA', tr: 'MBA' },
          'Okul Öncesi': { en: 'Preschool', fr: 'Préscolaire', es: 'Preescolar', tr: 'Okul Öncesi' },
          'İlkokul': { en: 'Elementary', fr: 'Primaire', es: 'Primaria', tr: 'İlkokul' },
          'Ortaokul': { en: 'Middle School', fr: 'Collège', es: 'Secundaria', tr: 'Ortaokul' },
          'Üniversite': { en: 'University', fr: 'Université', es: 'Universidad', tr: 'Üniversite' },
          'Özel Eğitim': { en: 'Special Education', fr: 'Éducation spéciale', es: 'Educación especial', tr: 'Özel Eğitim' },
          'Meslek Lisesi': { en: 'Vocational High School', fr: 'Lycée professionnel', es: 'Escuela profesional', tr: 'Meslek Lisesi' },
          'Ofis': { en: 'Office', fr: 'Bureau', es: 'Oficina', tr: 'Ofis' },
          'Uzaktan': { en: 'Remote', fr: 'À distance', es: 'Remoto', tr: 'Uzaktan' },
          'Hibrit': { en: 'Hybrid', fr: 'Hybride', es: 'Híbrido', tr: 'Hibrit' },
          'Saha': { en: 'Field', fr: 'Terrain', es: 'Campo', tr: 'Saha' },
          'Şantiye': { en: 'Construction Site', fr: 'Chantier', es: 'Obra', tr: 'Şantiye' },
          'Depo': { en: 'Warehouse', fr: 'Entrepôt', es: 'Almacén', tr: 'Depo' },
          'Mağaza': { en: 'Store', fr: 'Magasin', es: 'Tienda', tr: 'Mağaza' },
          'Call Center': { en: 'Call Center', fr: 'Centre d\'appels', es: 'Centro de llamadas', tr: 'Call Center' },
          'Fabrika': { en: 'Factory', fr: 'Usine', es: 'Fábrica', tr: 'Fabrika' },
          'Atölye': { en: 'Workshop', fr: 'Atelier', es: 'Taller', tr: 'Atölye' },
          'Laboratuvar': { en: 'Laboratory', fr: 'Laboratoire', es: 'Laboratorio', tr: 'Laboratuvar' },
          'Hastane': { en: 'Hospital', fr: 'Hôpital', es: 'Hospital', tr: 'Hastane' },
          'Klinik': { en: 'Clinic', fr: 'Clinique', es: 'Clínica', tr: 'Klinik' },
          'Okul': { en: 'School', fr: 'École', es: 'Escuela', tr: 'Okul' },
          'Otel': { en: 'Hotel', fr: 'Hôtel', es: 'Hotel', tr: 'Otel' },
          'Acenta': { en: 'Travel Agency', fr: 'Agence de voyage', es: 'Agencia de viajes', tr: 'Acenta' },
          'Şehir İçi': { en: 'Urban', fr: 'Urbain', es: 'Urbano', tr: 'Şehir İçi' },
          'Şehirler Arası': { en: 'Intercity', fr: 'Interurbain', es: 'Interurbano', tr: 'Şehirler Arası' },
          'Uluslararası': { en: 'International', fr: 'International', es: 'Internacional', tr: 'Uluslararası' },
          'Diğer': { en: 'Other', fr: 'Autre', es: 'Otro', tr: 'Diğer' },
          'Var': { en: 'Yes', fr: 'Oui', es: 'Sí', tr: 'Var' },
          'Yok': { en: 'No', fr: 'Non', es: 'No', tr: 'Yok' },
          'Evet': { en: 'Yes', fr: 'Oui', es: 'Sí', tr: 'Evet' },
          'Hayır': { en: 'No', fr: 'Non', es: 'No', tr: 'Hayır' },
          'Temel': { en: 'Basic', fr: 'Basique', es: 'Básico', tr: 'Temel' },
          'Orta': { en: 'Intermediate', fr: 'Intermédiaire', es: 'Intermedio', tr: 'Orta' },
          'İleri': { en: 'Advanced', fr: 'Avancé', es: 'Avanzado', tr: 'İleri' },
          'Uzman': { en: 'Expert', fr: 'Expert', es: 'Experto', tr: 'Uzman' },
          'Genel': { en: 'General', fr: 'Général', es: 'General', tr: 'Genel' },
          'Tümü': { en: 'All', fr: 'Tous', es: 'Todos', tr: 'Tümü' }
        };
        return translations[opt]?.[language] || opt;
      };

      const renderJobField = (label, name, type = 'text', options = null, required = false, multiple = false) => {
        const value = jobFields[name] || (multiple ? [] : '');

        if (type === 'select' && options) {
          if (multiple) {
            const selectedValues = Array.isArray(value) ? value : [];
            return (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t(label.toLowerCase().replace(/\s+/g, '_'), language) || label} {required && <span className="text-red-500">*</span>}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {options.map((opt) => (
                    <label key={opt} className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedValues.includes(opt)}
                        onChange={(e) => {
                          const newValues = e.target.checked
                            ? [...selectedValues, opt]
                            : selectedValues.filter(v => v !== opt);
                          setFormData(prev => ({
                            ...prev,
                            jobFields: { ...(prev.jobFields || {}), [name]: newValues }
                          }));
                        }}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{translateOption(opt)}</span>
                    </label>
                  ))}
                </div>
              </div>
            );
          }
          return (
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t(label.toLowerCase().replace(/\s+/g, '_'), language) || label} {required && <span className="text-red-500">*</span>}
              </label>
              <select
                value={value}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  jobFields: { ...(prev.jobFields || {}), [name]: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required={required}
              >
                <option value="">{t('select', language)}</option>
                {options.map((opt) => (
                  <option key={opt} value={opt}>{translateOption(opt)}</option>
                ))}
              </select>
            </div>
          );
        }

        if (type === 'textarea') {
          return (
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {label} {required && <span className="text-red-500">*</span>}
              </label>
              <textarea
                value={value}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  jobFields: { ...(prev.jobFields || {}), [name]: e.target.value }
                }))}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required={required}
              />
            </div>
          );
        }

        if (type === 'number') {
          return (
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t(label.toLowerCase().replace(/\s+/g, '_'), language) || label} {required && <span className="text-red-500">*</span>}
              </label>
              <input
                type="number"
                value={value}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  jobFields: { ...(prev.jobFields || {}), [name]: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required={required}
              />
            </div>
          );
        }

        return (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t(label.toLowerCase().replace(/\s+/g, '_'), language) || label} {required && <span className="text-red-500">*</span>}
            </label>
            <input
              type={type}
              value={value}
              onChange={(e) => setFormData(prev => ({
                ...prev,
                jobFields: { ...(prev.jobFields || {}), [name]: e.target.value }
              }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required={required}
            />
          </div>
        );
      };

      // Alt kategoriye göre form alanlarını render et
      const renderJobSpecificFields = () => {
        switch (selectedSubcategory) {
          case 'Muhasebe ve Finans':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Stajyer', 'Freelance'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lise', 'Ön Lisans', 'Lisans', 'Yüksek Lisans', 'Doktora'], true)}
                {renderJobField('Sertifikalar', 'certifications', 'textarea')}
                {renderJobField('Yazılım Bilgisi', 'software_skills', 'textarea')}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Ofis', 'Uzaktan', 'Hibrit'], true)}
              </>
            );

          case 'Mühendislik':
            return (
              <>
                {renderJobField('Mühendislik Dalı', 'engineering_field', 'select', ['İnşaat', 'Makine', 'Elektrik', 'Elektronik', 'Yazılım', 'Endüstri', 'Kimya', 'Çevre', 'Diğer'], true)}
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Stajyer', 'Freelance'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lisans', 'Yüksek Lisans', 'Doktora'], true)}
                {renderJobField('Teknik Beceriler', 'technical_skills', 'textarea', null, true)}
                {renderJobField('Yazılım Bilgisi', 'software_skills', 'textarea')}
                {renderJobField('Proje Deneyimi', 'project_experience', 'textarea')}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Ofis', 'Saha', 'Uzaktan', 'Hibrit'], true)}
              </>
            );

          case 'Bilgi Teknolojileri (BT / IT)':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Stajyer', 'Freelance'], true)}
                {renderJobField('IT Alanı', 'it_field', 'select', ['Yazılım Geliştirme', 'Sistem Yönetimi', 'Ağ Güvenliği', 'Veri Analizi', 'Bulut Bilişim', 'DevOps', 'UI/UX Tasarım', 'Proje Yönetimi', 'Diğer'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Programlama Dilleri', 'programming_languages', 'textarea', null, true)}
                {renderJobField('Teknolojiler', 'technologies', 'textarea', null, true)}
                {renderJobField('Sertifikalar', 'certifications', 'textarea')}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Ofis', 'Uzaktan', 'Hibrit'], true)}
              </>
            );

          case 'Sağlık Hizmetleri ve Tıp':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Vardiyalı'], true)}
                {renderJobField('Tıp Alanı', 'medical_field', 'select', ['Genel Pratisyen', 'Uzman Doktor', 'Hemşire', 'Teknisyen', 'Eczacı', 'Fizyoterapist', 'Diğer'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lisans', 'Yüksek Lisans', 'Doktora', 'Uzmanlık'], true)}
                {renderJobField('Lisans/Sertifikalar', 'licenses_certifications', 'textarea', null, true)}
                {renderJobField('Özel Beceriler', 'special_skills', 'textarea')}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Hastane', 'Klinik', 'Uzaktan', 'Saha'], true)}
              </>
            );

          case 'Eğitim ve Öğretim':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Stajyer'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Okul Öncesi', 'İlkokul', 'Ortaokul', 'Lise', 'Üniversite', 'Özel Eğitim'], true)}
                {renderJobField('Branş', 'subject', 'select', ['Matematik', 'Fen Bilimleri', 'Türkçe', 'İngilizce', 'Sosyal Bilimler', 'Sanat', 'Beden Eğitimi', 'Müzik', 'Diğer'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi (Öğretmen)', 'teacher_education', 'select', ['Lisans', 'Yüksek Lisans', 'Doktora'], true)}
                {renderJobField('Sertifikalar', 'certifications', 'textarea')}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Okul', 'Uzaktan', 'Hibrit'], true)}
              </>
            );

          case 'Satış ve Pazarlama':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Stajyer', 'Freelance'], true)}
                {renderJobField('Satış Alanı', 'sales_field', 'select', ['B2B', 'B2C', 'Dijital Pazarlama', 'Sosyal Medya', 'İçerik Pazarlama', 'SEO/SEM', 'E-ticaret', 'Diğer'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Satış Deneyimi', 'sales_experience', 'textarea')}
                {renderJobField('Pazarlama Araçları', 'marketing_tools', 'textarea')}
                {renderJobField('Dil Bilgisi', 'languages', 'textarea')}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Ofis', 'Saha', 'Uzaktan', 'Hibrit'], true)}
              </>
            );

          case 'İnsan Kaynakları':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Stajyer'], true)}
                {renderJobField('HR Alanı', 'hr_field', 'select', ['İşe Alım', 'Ücret ve Özlük', 'Eğitim ve Gelişim', 'İş Hukuku', 'İK Analitiği', 'Genel İK', 'Diğer'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lisans', 'Yüksek Lisans', 'Doktora'], true)}
                {renderJobField('HR Sistemleri', 'hr_systems', 'textarea')}
                {renderJobField('Sertifikalar', 'certifications', 'textarea')}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Ofis', 'Uzaktan', 'Hibrit'], true)}
              </>
            );

          case 'İnşaat ve Yapı':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Proje Bazlı'], true)}
                {renderJobField('İnşaat Alanı', 'construction_field', 'select', ['İnşaat Mühendisi', 'Mimarlık', 'Proje Yönetimi', 'İş Güvenliği', 'Kalite Kontrol', 'Şantiye Yönetimi', 'Diğer'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lisans', 'Yüksek Lisans', 'Doktora'], true)}
                {renderJobField('Teknik Beceriler', 'technical_skills', 'textarea', null, true)}
                {renderJobField('Yazılım Bilgisi', 'software_skills', 'textarea')}
                {renderJobField('Sertifikalar', 'certifications', 'textarea')}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Şantiye', 'Ofis', 'Hibrit'], true)}
              </>
            );

          case 'Lojistik ve Tedarik Zinciri':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Vardiyalı'], true)}
                {renderJobField('Lojistik Alanı', 'logistics_field', 'select', ['Depo Yönetimi', 'Nakliye', 'Tedarik Zinciri', 'Satın Alma', 'Planlama', 'İthalat/İhracat', 'Diğer'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lise', 'Ön Lisans', 'Lisans', 'Yüksek Lisans'], true)}
                {renderJobField('Lojistik Sistemleri', 'logistics_systems', 'textarea')}
                {renderJobField('Dil Bilgisi', 'languages', 'textarea')}
                {renderJobField('Sürücü Belgesi', 'driver_license', 'select', ['Yok', 'B', 'C', 'D', 'E'], false)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Depo', 'Ofis', 'Saha', 'Hibrit'], true)}
              </>
            );

          case 'Perakende ve Müşteri Hizmetleri':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Vardiyalı'], true)}
                {renderJobField('Perakende Alanı', 'retail_field', 'select', ['Satış Temsilcisi', 'Kasiyer', 'Mağaza Yöneticisi', 'Müşteri Hizmetleri', 'Stok Yönetimi', 'Görsel Düzenleme', 'Diğer'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lise', 'Ön Lisans', 'Lisans'], true)}
                {renderJobField('Satış Deneyimi', 'sales_experience', 'textarea')}
                {renderJobField('Dil Bilgisi', 'languages', 'textarea')}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Mağaza', 'Call Center', 'Uzaktan'], true)}
              </>
            );

          case 'Yönetim ve İdari İşler':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli'], true)}
                {renderJobField('Yönetim Seviyesi', 'management_level', 'select', ['Giriş Seviyesi', 'Orta Seviye', 'Üst Düzey', 'Yönetici', 'Genel Müdür'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lisans', 'Yüksek Lisans', 'MBA', 'Doktora'], true)}
                {renderJobField('Yönetim Becerileri', 'management_skills', 'textarea', null, true)}
                {renderJobField('Liderlik Deneyimi', 'leadership_experience', 'textarea')}
                {renderJobField('Dil Bilgisi', 'languages', 'textarea')}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Ofis', 'Uzaktan', 'Hibrit'], true)}
              </>
            );

          case 'Üretim ve İmalat':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı'], true)}
                {renderJobField('Üretim Alanı', 'manufacturing_field', 'select', ['Üretim Operatörü', 'Kalite Kontrol', 'Üretim Planlama', 'Bakım', 'Güvenlik', 'Süpervizör', 'Diğer'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lise', 'Meslek Lisesi', 'Ön Lisans', 'Lisans'], true)}
                {renderJobField('Teknik Beceriler', 'technical_skills', 'textarea', null, true)}
                {renderJobField('Makine Bilgisi', 'machine_knowledge', 'textarea')}
                {renderJobField('Sertifikalar', 'certifications', 'textarea')}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Fabrika', 'Atölye', 'Saha'], true)}
              </>
            );

          case 'Hukuk ve Hukuki Hizmetler':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Stajyer'], true)}
                {renderJobField('Hukuk Alanı', 'law_field', 'select', ['Ticaret Hukuku', 'Ceza Hukuku', 'İş Hukuku', 'Gayrimenkul Hukuku', 'Aile Hukuku', 'Vergi Hukuku', 'Fikri Mülkiyet', 'Diğer'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lisans', 'Yüksek Lisans', 'Doktora'], true)}
                {renderJobField('Baro Kaydı', 'bar_registration', 'select', ['Var', 'Yok'], true)}
                {renderJobField('Uzmanlık Alanları', 'specializations', 'textarea')}
                {renderJobField('Dil Bilgisi', 'languages', 'textarea')}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Ofis', 'Uzaktan', 'Hibrit'], true)}
              </>
            );

          case 'Otelcilik ve Turizm':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Sezonluk'], true)}
                {renderJobField('Turizm Alanı', 'tourism_field', 'select', ['Otel Yönetimi', 'Resepsiyon', 'Oda Servisi', 'Restoran', 'Etkinlik Planlama', 'Tur Rehberliği', 'Acenta', 'Diğer'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lise', 'Ön Lisans', 'Lisans'], true)}
                {renderJobField('Dil Bilgisi', 'languages', 'textarea', null, true)}
                {renderJobField('Müşteri Hizmetleri Deneyimi', 'customer_service_experience', 'textarea')}
                {renderJobField('Sertifikalar', 'certifications', 'textarea')}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Otel', 'Acenta', 'Saha', 'Uzaktan'], true)}
              </>
            );

          case 'Taşımacılık ve Şoförlük':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli'], true)}
                {renderJobField('Araç Türü', 'vehicle_type', 'select', ['Otomobil', 'Minibüs', 'Otobüs', 'Kamyon', 'Tır', 'Motosiklet', 'Diğer'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Sürücü Belgesi', 'driver_license', 'select', ['B', 'C', 'D', 'E'], true)}
                {renderJobField('Sürücü Belgesi Yılı', 'license_year', 'number')}
                {renderJobField('Şehirler Arası Deneyim', 'intercity_experience', 'select', ['Var', 'Yok'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Şehir İçi', 'Şehirler Arası', 'Uluslararası'], true)}
              </>
            );

          case 'Bilim, Araştırma ve Laboratuvar':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Stajyer'], true)}
                {renderJobField('Bilim Alanı', 'science_field', 'select', ['Biyoloji', 'Kimya', 'Fizik', 'Tıp Araştırmaları', 'Mühendislik Araştırmaları', 'Sosyal Bilimler', 'Diğer'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lisans', 'Yüksek Lisans', 'Doktora'], true)}
                {renderJobField('Araştırma Deneyimi', 'research_experience', 'textarea', null, true)}
                {renderJobField('Laboratuvar Becerileri', 'lab_skills', 'textarea', null, true)}
                {renderJobField('Yayınlar', 'publications', 'textarea')}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Laboratuvar', 'Ofis', 'Saha', 'Hibrit'], true)}
              </>
            );

          case 'Sosyal Hizmetler ve Toplum Hizmetleri':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Gönüllü'], true)}
                {renderJobField('Sosyal Hizmet Alanı', 'social_service_field', 'select', ['Çocuk Bakımı', 'Yaşlı Bakımı', 'Engelli Hizmetleri', 'Aile Danışmanlığı', 'Toplum Geliştirme', 'Sosyal Yardım', 'Diğer'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lisans', 'Yüksek Lisans', 'Doktora'], true)}
                {renderJobField('Sertifikalar', 'certifications', 'textarea')}
                {renderJobField('Özel Beceriler', 'special_skills', 'textarea')}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Ofis', 'Saha', 'Hibrit'], true)}
              </>
            );

          case 'Medya, Tasarım ve Yaratıcı İşler':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Freelance'], true)}
                {renderJobField('Yaratıcı Alan', 'creative_field', 'select', ['Grafik Tasarım', 'Web Tasarım', 'UI/UX', 'Video Prodüksiyon', 'Fotoğrafçılık', 'İçerik Yazarlığı', 'Sosyal Medya', 'Reklam', 'Diğer'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lise', 'Ön Lisans', 'Lisans', 'Yüksek Lisans'], true)}
                {renderJobField('Yazılım/Tools', 'software_tools', 'textarea', null, true)}
                {renderJobField('Portföy', 'portfolio', 'textarea')}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Ofis', 'Uzaktan', 'Hibrit', 'Freelance'], true)}
              </>
            );

          case 'Çevre, Enerji ve Doğal Kaynaklar':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli'], true)}
                {renderJobField('Çevre Alanı', 'environment_field', 'select', ['Çevre Mühendisliği', 'Enerji Yönetimi', 'Sürdürülebilirlik', 'Atık Yönetimi', 'Su Yönetimi', 'Hava Kalitesi', 'Diğer'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lisans', 'Yüksek Lisans', 'Doktora'], true)}
                {renderJobField('Teknik Beceriler', 'technical_skills', 'textarea', null, true)}
                {renderJobField('Sertifikalar', 'certifications', 'textarea')}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Ofis', 'Saha', 'Laboratuvar', 'Hibrit'], true)}
              </>
            );

          case 'Kamu Hizmetleri ve Devlet Pozisyonları':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli'], true)}
                {renderJobField('Kamu Alanı', 'public_service_field', 'select', ['İdari İşler', 'Mali İşler', 'İnsan Kaynakları', 'Bilgi İşlem', 'Hukuk', 'Planlama', 'Diğer'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lisans', 'Yüksek Lisans', 'Doktora'], true)}
                {renderJobField('Kamu Deneyimi', 'public_service_experience', 'textarea')}
                {renderJobField('Sertifikalar', 'certifications', 'textarea')}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Ofis', 'Saha'], true)}
              </>
            );

          // Restoran ve Otelcilik Pozisyonları
          case 'Garson':
          case 'Garsonluk':
          case 'Servis Elemanı':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı', 'Part-Time'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', '1-3 Yıl', '3-5 Yıl', '5+ Yıl'], true)}
                {renderJobField('Dil', 'languages', 'select', ['Türkçe', 'İngilizce', 'Fransızca', 'Almanca', 'İspanyolca', 'Diğer'], false, true)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Restoran', 'Otel', 'Hostel', 'Bar', 'Kafe', 'Catering', 'Tesis', 'Diğer'], true)}
                {renderJobField('Masa Sayısı', 'table_count', 'select', ['1-10', '11-20', '21-30', '30+'], false)}
                {renderJobField('Özel Beceriler', 'special_skills', 'textarea')}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı'], true)}
              </>
            );

          case 'Barmen':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı', 'Gece'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', '1-3 Yıl', '3-5 Yıl', '5+ Yıl'], true)}
                {renderJobField('Sertifika', 'certification', 'select', ['Barista Sertifikası', 'Mixology Sertifikası', 'Wine & Spirits', 'Yok'], false)}
                {renderJobField('Dil', 'languages', 'select', ['Türkçe', 'İngilizce', 'Fransızca', 'Almanca', 'Diğer'], false, true)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Bar', 'Restoran', 'Otel', 'Kulüp', 'Cafe', 'Diğer'], true)}
                {renderJobField('Kokteyl Bilgisi', 'cocktail_knowledge', 'select', ['Temel', 'Orta', 'İleri', 'Uzman'], false)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı', 'Gece'], true)}
              </>
            );

          case 'Barista':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Part-Time'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', '1-2 Yıl', '2-5 Yıl', '5+ Yıl'], true)}
                {renderJobField('Sertifika', 'certification', 'select', ['Barista Sertifikası', 'SCA Sertifikası', 'Yok'], false)}
                {renderJobField('Dil', 'languages', 'select', ['Türkçe', 'İngilizce', 'Fransızca', 'Diğer'], false, true)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Kafe', 'Restoran', 'Otel', 'Zincir Kafe', 'Bağımsız Kafe', 'Diğer'], true)}
                {renderJobField('Kahve Bilgisi', 'coffee_knowledge', 'select', ['Temel', 'Orta', 'İleri', 'Uzman'], false)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Part-Time'], true)}
              </>
            );

          case 'Aşçı':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı', 'Sözleşmeli'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Sertifika', 'certification', 'textarea', null, false)}
                {renderJobField('Dil', 'languages', 'select', ['Türkçe', 'İngilizce', 'Fransızca', 'Almanca', 'İspanyolca', 'İtalyanca', 'Diğer'], false, true)}
                {renderJobField('Mutfak Türleri', 'cuisine_types', 'select', [
                  'Türk', 'İtalyan', 'Fransız', 'Japon', 'Çin', 'Meksika', 'Akdeniz', 
                  'A la carte', 'Fast Food', 'Vegan/Vejetaryen', 'Fusion', 
                  'Kanada', 'Amerikan', 'İngiliz', 'Alman', 'Yunan', 'İspanyol', 
                  'Portekiz', 'Rus', 'Hint', 'Tayland', 'Vietnam', 'Kore', 
                  'Orta Doğu', 'Lübnan', 'İran', 'Afgan', 'Etiyopya', 'Karayip', 
                  'Latin Amerika', 'Brezilya', 'Arjantin', 'Peru', 'Filipin', 
                  'Jamaika', 'Cajun', 'Soul Food', 'Kosher', 'Halal', 
                  'Raw Food', 'Paleo', 'Keto', 'Gluten-Free', 'Fine Dining', 
                  'Casual Dining', 'Family Style', 'Buffet', 'Brunch', 'Pub Food', 
                  'Seafood', 'Steakhouse', 'BBQ', 'Pizza', 'Sushi', 'Ramen', 
                  'Dim Sum', 'Tapas', 'Tapas', 'Fondue', 'Raclette', 'Diğer'
                ], true, true)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Restoran', 'Otel', 'Hostel', 'Bar', 'Kafe', 'Catering', 'Tesis', 'Kurumsal Yemekhane', 'Diğer'], true)}
                {renderJobField('Özel Beceriler', 'special_skills', 'textarea')}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı'], true)}
              </>
            );

          case 'Sous Chef':
          case 'Şef':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Sözleşmeli'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Sertifika', 'certification', 'textarea', null, false)}
                {renderJobField('Dil', 'languages', 'select', ['Türkçe', 'İngilizce', 'Fransızca', 'Almanca', 'İspanyolca', 'İtalyanca', 'Diğer'], false, true)}
                {renderJobField('Mutfak Türleri', 'cuisine_types', 'select', [
                  'Türk', 'İtalyan', 'Fransız', 'Japon', 'Çin', 'Meksika', 'Akdeniz', 
                  'A la carte', 'Fine Dining', 'Fusion', 
                  'Kanada', 'Amerikan', 'İngiliz', 'Alman', 'Yunan', 'İspanyol', 
                  'Portekiz', 'Rus', 'Hint', 'Tayland', 'Vietnam', 'Kore', 
                  'Orta Doğu', 'Lübnan', 'İran', 'Afgan', 'Etiyopya', 'Karayip', 
                  'Latin Amerika', 'Brezilya', 'Arjantin', 'Peru', 'Filipin', 
                  'Jamaika', 'Cajun', 'Soul Food', 'Kosher', 'Halal', 
                  'Raw Food', 'Paleo', 'Keto', 'Gluten-Free', 
                  'Casual Dining', 'Family Style', 'Buffet', 'Brunch', 'Pub Food', 
                  'Seafood', 'Steakhouse', 'BBQ', 'Pizza', 'Sushi', 'Ramen', 
                  'Dim Sum', 'Tapas', 'Fondue', 'Raclette', 'Diğer'
                ], true, true)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Restoran', 'Otel', 'Fine Dining', 'Catering', 'Tesis', 'Diğer'], true)}
                {renderJobField('Yönetim Deneyimi', 'management_experience', 'select', ['1-3 Yıl', '3-5 Yıl', '5+ Yıl'], false)}
                {renderJobField('Ekip Yönetimi', 'team_size', 'select', ['1-5', '6-10', '11-20', '20+'], false)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Sözleşmeli'], true)}
              </>
            );

          case 'Pastacı':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', '1-3 Yıl', '3-5 Yıl', '5+ Yıl'], true)}
                {renderJobField('Sertifika', 'certification', 'select', ['Pastacılık Sertifikası', 'Şekerleme Sertifikası', 'Yok'], false)}
                {renderJobField('Dil', 'languages', 'select', ['Türkçe', 'İngilizce', 'Fransızca', 'Diğer'], false, true)}
                {renderJobField('Uzmanlık Alanı', 'specialty', 'select', ['Pasta', 'Kek', 'Çikolata', 'Şekerleme', 'Dondurma', 'Ekmek', 'Genel'], true)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Pastane', 'Restoran', 'Otel', 'Kafe', 'Catering', 'Diğer'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı'], true)}
              </>
            );

          case 'Bulaşıkçı':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', '1+ Yıl'], false)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Restoran', 'Otel', 'Kafe', 'Catering', 'Diğer'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı'], true)}
              </>
            );

          case 'Host/Hostes':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', '1-3 Yıl', '3+ Yıl'], true)}
                {renderJobField('Dil', 'languages', 'select', ['Türkçe', 'İngilizce', 'Fransızca', 'Almanca', 'İspanyolca', 'Diğer'], true, true)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Restoran', 'Otel', 'Fine Dining', 'Cafe', 'Diğer'], true)}
                {renderJobField('Müşteri Hizmetleri Deneyimi', 'customer_service_exp', 'select', ['Var', 'Yok'], false)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı'], true)}
              </>
            );

          case 'Kasiyer (Restoran)':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', '1-2 Yıl', '2+ Yıl'], false)}
                {renderJobField('Dil', 'languages', 'select', ['Türkçe', 'İngilizce', 'Fransızca', 'Diğer'], false, true)}
                {renderJobField('POS Sistem Bilgisi', 'pos_system', 'select', ['Var', 'Yok'], false)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Restoran', 'Fast Food', 'Kafe', 'Catering', 'Diğer'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı'], true)}
              </>
            );

          // Otomotiv ve Tamir Pozisyonları
          case 'Oto Tamir':
          case 'Oto Elektrik':
          case 'Kaporta':
          case 'Oto Boya':
          case 'Oto Cam':
          case 'Lastikçi':
          case 'Motor Tamiri':
          case 'Şanzıman Tamiri':
          case 'Fren Tamiri':
          case 'Klima Tamiri':
          case 'Elektrikçi (Oto)':
          case 'Mekanik':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Sertifika', 'certification', 'select', ['Otomotiv Sertifikası', 'ASE Sertifikası', 'Yok'], false)}
                {renderJobField('Marka Uzmanlığı', 'brand_expertise', 'select', ['Genel', 'Alman Markalar', 'Japon Markalar', 'Amerikan Markalar', 'Diğer'], false)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Oto Servis', 'Yetkili Servis', 'Bağımsız Atölye', 'Oto Galeri', 'Diğer'], true)}
                {renderJobField('Araç Türü', 'vehicle_type', 'select', ['Binek', 'Ticari', 'Ağır Vasıta', 'Tümü'], false)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli'], true)}
              </>
            );

          case 'Oto Yıkama':
          case 'Oto Detay':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Part-Time'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', '1-2 Yıl', '2+ Yıl'], false)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Oto Yıkama', 'Detay Atölyesi', 'Oto Servis', 'Diğer'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Part-Time'], true)}
              </>
            );

          case 'Oto Servis Danışmanı':
          case 'Oto Parça Satış':
          case 'Oto Galeri Satış':
          case 'Oto Sigorta Uzmanı':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', '1-3 Yıl', '3-5 Yıl', '5+ Yıl'], true)}
                {renderJobField('Dil', 'languages', 'select', ['Türkçe', 'İngilizce', 'Fransızca', 'Diğer'], false, true)}
                {renderJobField('Satış Deneyimi', 'sales_experience', 'select', ['Var', 'Yok'], false)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Oto Galeri', 'Oto Servis', 'Sigorta Şirketi', 'Diğer'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı'], true)}
              </>
            );

          // Perakende ve Satış Pozisyonları
          case 'Satış Temsilcisi':
          case 'Kasiyer':
          case 'Mağaza Yöneticisi':
          case 'Stok Görevlisi':
          case 'Görsel Düzenleme':
          case 'Müşteri Temsilcisi':
          case 'Danışman':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Part-Time'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', '1-3 Yıl', '3-5 Yıl', '5+ Yıl'], selectedSubcategory === 'Mağaza Yöneticisi' ? true : false)}
                {renderJobField('Dil', 'languages', 'select', ['Türkçe', 'İngilizce', 'Fransızca', 'Diğer'], false, true)}
                {renderJobField('Satış Deneyimi', 'sales_experience', 'select', ['Var', 'Yok'], selectedSubcategory === 'Satış Temsilcisi' ? true : false)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Mağaza', 'Call Center', 'Online', 'Saha', 'Diğer'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Part-Time'], true)}
              </>
            );

          // Ofis ve İdari Pozisyonları
          case 'Sekreter':
          case 'Resepsiyonist':
          case 'Ofis Asistanı':
          case 'Veri Girişi':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Part-Time'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', '1-3 Yıl', '3+ Yıl'], false)}
                {renderJobField('Dil', 'languages', 'select', ['Türkçe', 'İngilizce', 'Fransızca', 'Diğer'], true, true)}
                {renderJobField('Ofis Programları', 'office_software', 'select', ['Microsoft Office', 'Google Workspace', 'Diğer'], false, true)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Ofis', 'Uzaktan', 'Hibrit'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Part-Time'], true)}
              </>
            );

          case 'Muhasebeci':
          case 'Finans Uzmanı':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Ön Lisans', 'Lisans', 'Yüksek Lisans'], true)}
                {renderJobField('Sertifika', 'certification', 'select', ['SMMM', 'CPA', 'CMA', 'Yok'], false)}
                {renderJobField('Muhasebe Programları', 'accounting_software', 'select', ['QuickBooks', 'SAP', 'Oracle', 'Diğer'], false, true)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Ofis', 'Uzaktan', 'Hibrit'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli'], true)}
              </>
            );

          case 'İnsan Kaynakları Uzmanı':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lisans', 'Yüksek Lisans'], true)}
                {renderJobField('HR Alanı', 'hr_field', 'select', ['İşe Alım', 'Ücret ve Özlük', 'Eğitim ve Gelişim', 'Genel İK'], true)}
                {renderJobField('HR Sistemleri', 'hr_systems', 'select', ['SAP SuccessFactors', 'Workday', 'BambooHR', 'Diğer'], false, true)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Ofis', 'Uzaktan', 'Hibrit'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli'], true)}
              </>
            );

          // Teknoloji Pozisyonları
          case 'Yazılım Geliştirici':
          case 'Web Tasarımcı':
          case 'IT Destek':
          case 'Sistem Yöneticisi':
          case 'Veri Analisti':
          case 'Proje Yöneticisi':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Freelance', 'Uzaktan'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lise', 'Ön Lisans', 'Lisans', 'Yüksek Lisans'], selectedSubcategory === 'Yazılım Geliştirici' ? true : false)}
                {renderJobField('Teknoloji/Programlama Dilleri', 'programming_languages', 'textarea', null, selectedSubcategory === 'Yazılım Geliştirici' ? true : false)}
                {renderJobField('Sertifikalar', 'certifications', 'textarea', null, false)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Ofis', 'Uzaktan', 'Hibrit', 'Freelance'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Freelance'], true)}
              </>
            );

          // Sağlık Pozisyonları
          case 'Hemşire':
          case 'Doktor':
          case 'Eczacı':
          case 'Fizyoterapist':
          case 'Diş Hekimi':
          case 'Tıbbi Sekreter':
          case 'Sağlık Teknisyeni':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı', 'Sözleşmeli'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lisans', 'Yüksek Lisans', 'Doktora', 'Uzmanlık'], true)}
                {renderJobField('Lisans/Sertifikalar', 'licenses_certifications', 'textarea', null, true)}
                {renderJobField('Uzmanlık Alanı', 'specialty', 'textarea', null, selectedSubcategory === 'Doktor' || selectedSubcategory === 'Diş Hekimi' ? true : false)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Hastane', 'Klinik', 'Eczane', 'Özel Muayenehane', 'Diğer'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı'], true)}
              </>
            );

          // Eğitim Pozisyonları
          case 'Öğretmen':
          case 'Eğitmen':
          case 'Özel Ders Öğretmeni':
          case 'Okul Müdürü':
          case 'Eğitim Koordinatörü':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lise', 'Ön Lisans', 'Lisans', 'Yüksek Lisans', 'Doktora'], true)}
                {renderJobField('Branş', 'subject', 'select', ['Matematik', 'Fen Bilimleri', 'Türkçe', 'İngilizce', 'Sosyal Bilimler', 'Sanat', 'Beden Eğitimi', 'Müzik', 'Genel', 'Diğer'], selectedSubcategory === 'Öğretmen' ? true : false)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Sertifikalar', 'certifications', 'textarea', null, false)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Okul', 'Özel Ders', 'Online', 'Kurumsal Eğitim', 'Diğer'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli'], true)}
              </>
            );

          // İnşaat ve Mühendislik Pozisyonları
          case 'İnşaat İşçisi':
          case 'Usta':
          case 'Elektrikçi':
          case 'Tesisatçı':
          case 'Boyacı':
          case 'Marangoz':
          case 'Çatı Ustası':
          case 'Duvar Ustası':
          case 'Fayans Ustası':
          case 'Sıva Ustası':
          case 'Alçı Ustası':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Proje Bazlı'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['İlkokul', 'Ortaokul', 'Lise', 'Meslek Lisesi'], false)}
                {renderJobField('Sertifika', 'certification', 'select', ['Mesleki Yeterlilik Belgesi', 'İSG Sertifikası', 'Yok'], false)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Şantiye', 'Atölye', 'Saha', 'Ev', 'Ticari Bina', 'Diğer'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Proje Bazlı'], true)}
              </>
            );

          case 'Mühendis':
          case 'Mimar':
          case 'Proje Müdürü':
          case 'Isıtma Soğutma Teknisyeni':
          case 'HVAC Teknisyeni':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli'], true)}
                {renderJobField('Mühendislik/Mimarlık Dalı', 'engineering_field', 'select', ['İnşaat', 'Makine', 'Elektrik', 'Mimarlık', 'Endüstri', 'Diğer'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lisans', 'Yüksek Lisans', 'Doktora'], true)}
                {renderJobField('Sertifikalar', 'certifications', 'textarea', null, false)}
                {renderJobField('Yazılım Bilgisi', 'software_skills', 'textarea', null, false)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Ofis', 'Şantiye', 'Hibrit'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli'], true)}
              </>
            );

          // Lojistik ve Taşımacılık Pozisyonları
          case 'Şoför':
          case 'Kurye':
          case 'Teslimat Şoförü':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Part-Time'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', '1-3 Yıl', '3-5 Yıl', '5+ Yıl'], true)}
                {renderJobField('Sürücü Belgesi', 'driver_license', 'select', ['B', 'C', 'D', 'E'], true)}
                {renderJobField('Araç Türü', 'vehicle_type', 'select', ['Binek', 'Ticari', 'Kamyon', 'Otobüs', 'Motosiklet'], true)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Kargo', 'Nakliye', 'Taksi', 'Özel Şirket', 'Diğer'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Part-Time'], true)}
              </>
            );

          case 'Depo Görevlisi':
          case 'Forklift Operatörü':
          case 'Lojistik Uzmanı':
          case 'Nakliye Koordinatörü':
          case 'Kargo Görevlisi':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', '1-3 Yıl', '3-5 Yıl', '5+ Yıl'], true)}
                {renderJobField('Forklift Sertifikası', 'forklift_cert', 'select', ['Var', 'Yok'], selectedSubcategory === 'Forklift Operatörü' ? true : false)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Depo', 'Lojistik Merkezi', 'Kargo', 'Nakliye', 'Diğer'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı'], true)}
              </>
            );

          // Üretim Pozisyonları
          case 'Üretim İşçisi':
          case 'Kalite Kontrol':
          case 'Makine Operatörü':
          case 'Montaj İşçisi':
          case 'Paketleme İşçisi':
          case 'Kaynakçı':
          case 'CNC Operatörü':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', '1-3 Yıl', '3-5 Yıl', '5+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['İlkokul', 'Ortaokul', 'Lise', 'Meslek Lisesi'], false)}
                {renderJobField('Sertifika', 'certification', 'select', ['Mesleki Yeterlilik', 'İSG', 'Yok'], false)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Fabrika', 'Atölye', 'Üretim Hattı', 'Diğer'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Vardiyalı'], true)}
              </>
            );

          // Temizlik ve Bakım Pozisyonları
          case 'Temizlik Görevlisi':
          case 'Güvenlik Görevlisi':
          case 'Bakım Onarım':
          case 'Bahçıvan':
          case 'Kapıcı':
          case 'Kar Temizleme':
          case 'Çim Bakımı':
          case 'Peyzaj İşçisi':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Part-Time'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', '1-3 Yıl', '3+ Yıl'], false)}
                {renderJobField('Sertifika', 'certification', 'select', ['İSG', 'Güvenlik Sertifikası', 'Yok'], selectedSubcategory === 'Güvenlik Görevlisi' ? true : false)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Ofis', 'Konut', 'Ticari', 'Endüstriyel', 'Açık Alan', 'Diğer'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Part-Time'], true)}
              </>
            );

          // Hukuk ve Finans Pozisyonları
          case 'Avukat':
          case 'Hukuk Müşaviri':
          case 'Mali Müşavir':
          case 'Denetçi':
          case 'Sigorta Uzmanı':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lisans', 'Yüksek Lisans', 'Doktora'], true)}
                {renderJobField('Lisans/Sertifikalar', 'licenses_certifications', 'textarea', null, true)}
                {renderJobField('Uzmanlık Alanı', 'specialty', 'textarea', null, false)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Ofis', 'Hukuk Bürosu', 'Şirket', 'Uzaktan', 'Diğer'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli'], true)}
              </>
            );

          // Pazarlama ve Medya Pozisyonları
          case 'Pazarlama Uzmanı':
          case 'Sosyal Medya Uzmanı':
          case 'İçerik Editörü':
          case 'Grafik Tasarımcı':
          case 'Fotoğrafçı':
          case 'Video Editörü':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Freelance'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5+ Yıl'], true)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['Lise', 'Ön Lisans', 'Lisans', 'Yüksek Lisans'], false)}
                {renderJobField('Yazılım/Tools', 'software_tools', 'textarea', null, true)}
                {renderJobField('Portföy', 'portfolio', 'textarea', null, selectedSubcategory === 'Grafik Tasarımcı' || selectedSubcategory === 'Fotoğrafçı' ? true : false)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Ofis', 'Uzaktan', 'Hibrit', 'Freelance', 'Saha'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Freelance'], true)}
              </>
            );

          // Kanada Özel - Kış İşleri
          case 'Kar Temizleme Operatörü':
          case 'Buz Temizleme':
          case 'Kış Bakımı':
          case 'Tuzlama Operatörü':
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sezonluk'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', '1-2 Yıl', '2+ Yıl'], false)}
                {renderJobField('Sürücü Belgesi', 'driver_license', 'select', ['B', 'C', 'D'], false)}
                {renderJobField('Makine Bilgisi', 'machine_knowledge', 'select', ['Kar Temizleme Makinesi', 'Tuzlama Aracı', 'Her İkisi', 'Yok'], false)}
                {renderJobField('Çalışılacak Alan', 'workplace_type', 'select', ['Yol', 'Park Alanı', 'Ticari Bölge', 'Konut', 'Diğer'], true)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sezonluk'], true)}
              </>
            );

          default:
            // Tüm yeni spesifik pozisyonlar için genel form alanları
            return (
              <>
                {renderJobField('Pozisyon Türü', 'position_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Sözleşmeli', 'Stajyer', 'Freelance', 'Part-Time', 'Full-Time'], true)}
                {renderJobField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', 'Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], false)}
                {renderJobField('Eğitim Seviyesi', 'education_level', 'select', ['İlkokul', 'Ortaokul', 'Lise', 'Ön Lisans', 'Lisans', 'Yüksek Lisans', 'Doktora'], false)}
                {renderJobField('Çalışma Şekli', 'work_type', 'select', ['Ofis', 'Saha', 'Uzaktan', 'Hibrit', 'Restoran', 'Mağaza', 'Fabrika', 'Diğer'], false)}
                {renderJobField('Maaş Beklentisi (CAD)', 'salary_expectation', 'number', null, false)}
                {renderJobField('Özel Beceriler', 'special_skills', 'textarea', null, false)}
                {renderJobField('Sertifikalar', 'certifications', 'textarea', null, false)}
                {renderJobField('Dil Bilgisi', 'languages', 'textarea', null, false)}
              </>
            );
        }
      };

      return (
        <div className="border-t pt-4 mt-4">
          <h3 className="text-lg font-semibold mb-4">{selectedSubcategory} - İş Detayları</h3>
          <div className="space-y-4">
            {renderJobSpecificFields()}
          </div>
        </div>
      );
    }

    // İşletme kategorisi için web sitesi tarzında kapsamlı form
    if (categorySlug === 'isletme') {
      return (
        <div className="space-y-6">
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <h3 className="text-lg font-bold text-blue-900 mb-2">🌐 İşletme Bilgileri</h3>
            <p className="text-sm text-blue-700">İşletmenizi web sitesi tarzında tanıtın</p>
          </div>

          {/* Kapak Resmi */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Kapak Resmi
            </label>
            <div className="flex items-center gap-4">
              {businessData.cover_image ? (
                <div className="relative">
                  <img
                    src={businessData.cover_image}
                    alt="Kapak resmi"
                    className="w-32 h-32 object-cover rounded-lg border border-gray-300"
                  />
                  <button
                    type="button"
                    onClick={() => setBusinessData(prev => ({ ...prev, cover_image: null, cover_image_file: null }))}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600 text-xs"
                  >
                    ×
                  </button>
                </div>
              ) : (
                <div className="w-32 h-32 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center bg-gray-50">
                  <span className="text-xs text-gray-500 text-center px-2">Resim Yok</span>
                </div>
              )}
              <div className="flex-1">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => {
                        setBusinessData(prev => ({ 
                          ...prev, 
                          cover_image: reader.result,
                          cover_image_file: file
                        }));
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
                <p className="text-xs text-gray-500 mt-1">İşletmeniz için kapak resmi yükleyin (önerilen: 1200x400px)</p>
              </div>
            </div>
          </div>

          {/* İşletme Temel Bilgileri - En Üstte */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                İşletme Adı <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={businessData.business_name || ''}
                onChange={(e) => setBusinessData(prev => ({ ...prev, business_name: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Örn: ABC Restoran"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                İşletme Türü/Sektör <span className="text-red-500">*</span>
              </label>
              <select
                value={businessData.business_type || ''}
                onChange={(e) => setBusinessData(prev => ({ ...prev, business_type: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Seçin</option>
                {selectedSubcategory && <option value={selectedSubcategory}>{selectedSubcategory}</option>}
                <option value="Restoran">Restoran</option>
                <option value="Kafe">Kafe</option>
                <option value="Mağaza">Mağaza</option>
                <option value="Hizmet">Hizmet</option>
                <option value="Üretim">Üretim</option>
                <option value="Diğer">Diğer</option>
              </select>
            </div>
          </div>

          {/* İletişim Bilgileri */}
          <div className="bg-gray-50 p-1.5 rounded-lg">
            <h4 className="text-xs font-semibold text-gray-800 mb-1">📞 İletişim</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5">
              <div>
                <label className="flex items-center gap-1 text-xs font-medium text-gray-700 mb-0.5">
                  <Globe className="w-3 h-3 text-blue-600" />
                  <span>Web</span>
                </label>
                <input
                  type="url"
                  value={businessData.website || ''}
                  onChange={(e) => setBusinessData(prev => ({ ...prev, website: e.target.value }))}
                  className="w-full px-1 py-0.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="https://..."
                />
              </div>
              <div>
                <label className="flex items-center gap-1 text-xs font-medium text-gray-700 mb-0.5">
                  <Mail className="w-3 h-3 text-red-500" />
                  <span>E-posta</span>
                </label>
                <input
                  type="email"
                  value={businessData.email || ''}
                  onChange={(e) => setBusinessData(prev => ({ ...prev, email: e.target.value }))}
                  className="w-full px-1 py-0.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="email@..."
                />
              </div>
              <div>
                <label className="flex items-center gap-1 text-xs font-medium text-gray-700 mb-0.5">
                  <Phone className="w-3 h-3 text-green-600" />
                  <span>Telefon</span>
                </label>
                <input
                  type="tel"
                  value={businessData.phone || ''}
                  onChange={(e) => setBusinessData(prev => ({ ...prev, phone: e.target.value }))}
                  className="w-full px-1 py-0.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="+1 234..."
                />
              </div>
              <div>
                <label className="flex items-center gap-1 text-xs font-medium text-gray-700 mb-0.5">
                  <MessageCircle className="w-3 h-3 text-green-500" />
                  <span>WhatsApp</span>
                </label>
                <input
                  type="tel"
                  value={businessData.whatsapp || ''}
                  onChange={(e) => setBusinessData(prev => ({ ...prev, whatsapp: e.target.value }))}
                  className="w-full px-1 py-0.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="+1 234..."
                />
              </div>
            </div>
          </div>

          {/* Sosyal Medya */}
          <div className="bg-gray-50 p-1.5 rounded-lg">
            <h4 className="text-xs font-semibold text-gray-800 mb-1">📱 Sosyal Medya</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5">
              <div>
                <label className="flex items-center gap-1 text-xs font-medium text-gray-700 mb-0.5">
                  <svg className="w-3 h-3" fill="#1877F2" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                  <span>Facebook</span>
                </label>
                <input
                  type="url"
                  value={businessData.facebook || ''}
                  onChange={(e) => setBusinessData(prev => ({ ...prev, facebook: e.target.value }))}
                  className="w-full px-1 py-0.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="https://..."
                />
              </div>
              <div>
                <label className="flex items-center gap-1 text-xs font-medium text-gray-700 mb-0.5">
                  <svg className="w-3 h-3" fill="#E4405F" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                  </svg>
                  <span>Instagram</span>
                </label>
                <input
                  type="url"
                  value={businessData.instagram || ''}
                  onChange={(e) => setBusinessData(prev => ({ ...prev, instagram: e.target.value }))}
                  className="w-full px-1 py-0.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="https://..."
                />
              </div>
              <div>
                <label className="flex items-center gap-1 text-xs font-medium text-gray-700 mb-0.5">
                  <svg className="w-3 h-3" fill="#000000" viewBox="0 0 24 24">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                  </svg>
                  <span>Twitter/X</span>
                </label>
                <input
                  type="url"
                  value={businessData.twitter || ''}
                  onChange={(e) => setBusinessData(prev => ({ ...prev, twitter: e.target.value }))}
                  className="w-full px-1 py-0.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="https://..."
                />
              </div>
              <div>
                <label className="flex items-center gap-1 text-xs font-medium text-gray-700 mb-0.5">
                  <svg className="w-3 h-3" fill="#0077B5" viewBox="0 0 24 24">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                  </svg>
                  <span>LinkedIn</span>
                </label>
                <input
                  type="url"
                  value={businessData.linkedin || ''}
                  onChange={(e) => setBusinessData(prev => ({ ...prev, linkedin: e.target.value }))}
                  className="w-full px-1 py-0.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="https://..."
                />
              </div>
            </div>
          </div>

          {/* Hakkında */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Hakkında
            </label>
            <textarea
              value={businessData.services || ''}
              onChange={(e) => setBusinessData(prev => ({ ...prev, services: e.target.value }))}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="İşletmeniz hakkında bilgi verin..."
            />
          </div>

          {/* Çalışma Saatleri */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="text-md font-semibold text-gray-800 mb-3">
              <Clock className="inline w-4 h-4 mr-1" />
              Çalışma Saatleri
            </h4>
            <div className="space-y-2">
              {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day, index) => {
                const dayLabels = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
                return (
                  <div key={day} className="flex items-center space-x-2">
                    <span className="w-24 text-sm text-gray-700 font-medium">{dayLabels[index]}</span>
                    <input
                      type="text"
                      placeholder="09:00 - 18:00 veya Kapalı"
                      value={businessData.opening_hours?.[day] || ''}
                      onChange={(e) => setBusinessData(prev => ({
                        ...prev,
                        opening_hours: {
                          ...(prev.opening_hours || {}),
                          [day]: e.target.value
                        }
                      }))}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Dijital Menü */}
          <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-6 rounded-lg border-2 border-purple-200">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-bold text-purple-900 flex items-center gap-2">
                📱 Dijital Menü
              </h4>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log('Menü öğesi ekle butonu tıklandı', { newMenuItem, menuItems });
                  
                  const name = newMenuItem.name?.trim();
                  const price = newMenuItem.price?.toString().trim();
                  
                  if (name && price && !isNaN(parseFloat(price)) && parseFloat(price) > 0) {
                    const menuItemToAdd = {
                      ...newMenuItem,
                      name: name,
                      price: parseFloat(price).toFixed(2),
                      id: Date.now(),
                      imageUrl: newMenuItem.imageUrl || null
                    };
                    console.log('Menü öğesi eklendi:', menuItemToAdd);
                    setMenuItems(Array.isArray(menuItems) ? [...menuItems, menuItemToAdd] : [menuItemToAdd]);
                    setNewMenuItem({ name: '', description: '', price: '', category: newMenuItem.category || 'Ana Yemekler', imageUrl: '' });
                    setMenuItemImageFile(null);
                  } else {
                    console.log('Menü öğesi eklenemedi - validasyon hatası', { name, price });
                    setAlertMessage('Lütfen ürün adı ve geçerli bir fiyat girin.');
                    setAlertType('warning');
                  }
                }}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm font-semibold"
              >
                + Menü Öğesi Ekle
              </button>
            </div>

            {/* Menü Kategorileri */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Menü Kategorisi</label>
              <select
                value={newMenuItem.category}
                onChange={(e) => setNewMenuItem(prev => ({ ...prev, category: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="Ana Yemekler">Ana Yemekler</option>
                <option value="Çorbalar">Çorbalar</option>
                <option value="Salatalar">Salatalar</option>
                <option value="İçecekler">İçecekler</option>
                <option value="Tatlılar">Tatlılar</option>
                <option value="Kahvaltı">Kahvaltı</option>
                <option value="Atıştırmalıklar">Atıştırmalıklar</option>
                <option value="Özel Menü">Özel Menü</option>
              </select>
            </div>

            {/* Yeni Menü Öğesi Formu */}
            <div className="bg-white p-4 rounded-lg shadow-sm mb-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Ürün Adı *</label>
                  <input
                    type="text"
                    value={newMenuItem.name}
                    onChange={(e) => setNewMenuItem(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="Örn: Döner Tabağı"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Açıklama</label>
                  <textarea
                    value={newMenuItem.description}
                    onChange={(e) => setNewMenuItem(prev => ({ ...prev, description: e.target.value }))}
                    rows={3}
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-purple-500 resize-y"
                    placeholder="Ürün açıklaması (çok satırlı yazabilirsiniz)..."
                  />
                </div>
              </div>
              
              {/* Fiyat ve Resim Yükleme - Yan Yana */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Fiyat (CAD) *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newMenuItem.price}
                    onChange={(e) => setNewMenuItem(prev => ({ ...prev, price: e.target.value }))}
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Ürün Resmi</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setMenuItemImageFile(file);
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setNewMenuItem(prev => ({ ...prev, imageUrl: reader.result }));
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="hidden"
                      id="menu-item-image-upload"
                    />
                    <label
                      htmlFor="menu-item-image-upload"
                      className="flex items-center gap-2 px-2 py-1.5 flex-1 border-2 border-dashed border-gray-300 rounded cursor-pointer hover:border-purple-500 hover:bg-purple-50 transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5 text-gray-600" />
                      <span className="text-xs text-gray-700">
                        {newMenuItem.imageUrl ? 'Resim Seçildi' : 'Resim Seç'}
                      </span>
                    </label>
                    {newMenuItem.imageUrl && (
                      <div className="relative">
                        <img
                          src={newMenuItem.imageUrl}
                          alt="Preview"
                          className="w-12 h-12 object-cover rounded border border-gray-300"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setNewMenuItem(prev => ({ ...prev, imageUrl: '' }));
                            setMenuItemImageFile(null);
                          }}
                          className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 hover:bg-red-600"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Menü Öğeleri Listesi */}
            {Array.isArray(menuItems) && menuItems.length > 0 && (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {Object.entries(menuItems.reduce((acc, item) => {
                  if (!acc[item.category]) acc[item.category] = [];
                  acc[item.category].push(item);
                  return acc;
                }, {})).map(([category, items]) => (
                  <div key={category} className="bg-white rounded-lg p-3 shadow-sm">
                    <h5 className="font-semibold text-purple-900 mb-2 text-sm">{category}</h5>
                    <div className="space-y-2">
                      {items.map((item, idx) => (
                        <div key={item.id || idx} className="flex items-center justify-between bg-gray-50 p-2 rounded gap-3">
                          {item.imageUrl && (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="w-12 h-12 object-cover rounded border border-gray-300 flex-shrink-0"
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm text-gray-900">{item.name}</div>
                            {item.description && (
                              <div className="text-xs text-gray-600 truncate">{item.description}</div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <span className="font-bold text-purple-600 text-sm">${parseFloat(item.price || 0).toFixed(2)}</span>
                            <button
                              type="button"
                              onClick={() => {
                                if (Array.isArray(menuItems)) {
                                  setMenuItems(menuItems.filter(i => (i.id || idx) !== (item.id || idx)));
                                } else {
                                  setMenuItems([]);
                                }
                              }}
                              className="text-red-600 hover:text-red-800 text-sm"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

          </div>

          {/* Restoran Özel Bilgileri - Mutfak Türü ve 3 checkbox */}
          {selectedSubcategory && (selectedSubcategory.toLowerCase().includes('restoran') || selectedSubcategory.toLowerCase().includes('kafe')) && (
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h4 className="text-md font-semibold text-blue-900 mb-3">
                📋 Restoran Bilgileri
              </h4>
              
              {/* Mutfak Türü - Çoklu Seçim */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Mutfak Türü <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-3 bg-white">
                  {[
                    'Türk', 'İtalyan', 'Fransız', 'Japon', 'Çin', 'Meksika', 'Akdeniz', 
                    'A la carte', 'Fast Food', 'Vegan/Vejetaryen', 'Fusion', 
                    'Kanada', 'Amerikan', 'İngiliz', 'Alman', 'Yunan', 'İspanyol', 
                    'Portekiz', 'Rus', 'Hint', 'Tayland', 'Vietnam', 'Kore', 
                    'Orta Doğu', 'Lübnan', 'İran', 'Afgan', 'Etiyopya', 'Karayip', 
                    'Latin Amerika', 'Brezilya', 'Arjantin', 'Peru', 'Filipin', 
                    'Jamaika', 'Cajun', 'Soul Food', 'Kosher', 'Halal', 
                    'Raw Food', 'Paleo', 'Keto', 'Gluten-Free', 'Fine Dining', 
                    'Casual Dining', 'Family Style', 'Buffet', 'Brunch', 'Pub Food', 
                    'Seafood', 'Steakhouse', 'BBQ', 'Pizza', 'Sushi', 'Ramen', 
                    'Dim Sum', 'Tapas', 'Fondue', 'Raclette', 'Diğer'
                  ].map((cuisine) => {
                    const selectedCuisines = Array.isArray(businessData.cuisine_types) ? businessData.cuisine_types : [];
                    return (
                      <label key={cuisine} className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedCuisines.includes(cuisine)}
                          onChange={(e) => {
                            const current = Array.isArray(businessData.cuisine_types) ? businessData.cuisine_types : [];
                            const updated = e.target.checked
                              ? [...current, cuisine]
                              : current.filter(v => v !== cuisine);
                            setBusinessData(prev => ({ ...prev, cuisine_types: updated }));
                          }}
                          className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        />
                        <span className="text-xs text-gray-700">{cuisine}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* 3 Checkbox */}
              <div className="space-y-3">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={businessData.has_delivery || false}
                    onChange={(e) => setBusinessData(prev => ({ ...prev, has_delivery: e.target.checked }))}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700">Teslimat Var mı?</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={businessData.has_takeout || false}
                    onChange={(e) => setBusinessData(prev => ({ ...prev, has_takeout: e.target.checked }))}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700">Paket Servis Var mı?</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={businessData.has_reservation || false}
                    onChange={(e) => setBusinessData(prev => ({ ...prev, has_reservation: e.target.checked }))}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700">Rezervasyon Var mı?</span>
                </label>
              </div>
            </div>
          )}

          {/* Diğer alt kategoriler için sektör bazlı dinamik form alanları */}
          {selectedSubcategory && !(selectedSubcategory.toLowerCase().includes('restoran') || selectedSubcategory.toLowerCase().includes('kafe')) && (() => {
            const sector = businessSectors.find(s => 
              s.name.toLowerCase() === selectedSubcategory.toLowerCase() ||
              s.slug.toLowerCase() === selectedSubcategory.toLowerCase().replace(/\s+/g, '-')
            );

            if (sector && sector.form_fields && sector.form_fields.length > 0) {
              const renderBusinessField = (field, index) => {
                const fieldValue = businessData[field.name] || '';

                switch (field.type) {
                  case 'select':
                    return (
                      <div key={index} className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          {field.label} {field.required && <span className="text-red-500">*</span>}
                        </label>
                        <select
                          value={fieldValue}
                          onChange={(e) => setBusinessData(prev => ({ ...prev, [field.name]: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required={field.required}
                        >
                          <option value="">Seçin</option>
                          {field.options?.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      </div>
                    );

                  case 'multiselect':
                    return (
                      <div key={index} className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          {field.label} {field.required && <span className="text-red-500">*</span>}
                        </label>
                        <div className="space-y-2">
                          {field.options?.map((opt) => {
                            const selectedValues = Array.isArray(fieldValue) ? fieldValue : [];
                            return (
                              <label key={opt} className="flex items-center space-x-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={selectedValues.includes(opt)}
                                  onChange={(e) => {
                                    const current = Array.isArray(fieldValue) ? fieldValue : [];
                                    const updated = e.target.checked
                                      ? [...current, opt]
                                      : current.filter(v => v !== opt);
                                    setBusinessData(prev => ({ ...prev, [field.name]: updated }));
                                  }}
                                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                />
                                <span className="text-sm text-gray-700">{opt}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );

                  case 'boolean':
                    return (
                      <div key={index} className="mb-4">
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={fieldValue || false}
                            onChange={(e) => setBusinessData(prev => ({ ...prev, [field.name]: e.target.checked }))}
                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                          />
                          <span className="text-sm font-medium text-gray-700">{field.label}</span>
                        </label>
                      </div>
                    );

                  case 'number':
                    return (
                      <div key={index} className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          {field.label} {field.required && <span className="text-red-500">*</span>}
                        </label>
                        <input
                          type="number"
                          value={fieldValue}
                          onChange={(e) => setBusinessData(prev => ({ ...prev, [field.name]: parseInt(e.target.value) || '' }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required={field.required}
                        />
                      </div>
                    );

                  case 'textarea':
                    return (
                      <div key={index} className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          {field.label} {field.required && <span className="text-red-500">*</span>}
                        </label>
                        <textarea
                          value={fieldValue}
                          onChange={(e) => setBusinessData(prev => ({ ...prev, [field.name]: e.target.value }))}
                          rows={4}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required={field.required}
                        />
                      </div>
                    );

                  default:
                    return (
                      <div key={index} className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          {field.label} {field.required && <span className="text-red-500">*</span>}
                        </label>
                        <input
                          type="text"
                          value={fieldValue}
                          onChange={(e) => setBusinessData(prev => ({ ...prev, [field.name]: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required={field.required}
                        />
                      </div>
                    );
                }
              };

              return (
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <h4 className="text-md font-semibold text-blue-900 mb-3">
                    📋 {selectedSubcategory} Özel Bilgileri
                  </h4>
                  {sector.form_fields.map((field, index) => renderBusinessField(field, index))}
                </div>
              );
            }
            return null;
          })()}
        </div>
      );
    }

    // Eski sektör bazlı dinamik form alanları (geriye dönük uyumluluk için)
    // Restoran/Kafe için bu alanı atla, yukarıda özel checkbox'lar var
    if (categorySlug === 'isletme' && selectedSubcategory && 
        !(selectedSubcategory.toLowerCase().includes('restoran') || selectedSubcategory.toLowerCase().includes('kafe'))) {
      // Seçilen alt kategoriye karşılık gelen sektörü bul
      const sector = businessSectors.find(s => 
        s.name.toLowerCase() === selectedSubcategory.toLowerCase() ||
        s.slug.toLowerCase() === selectedSubcategory.toLowerCase().replace(/\s+/g, '-')
      );

      if (!sector || !sector.form_fields || sector.form_fields.length === 0) {
        return null;
      }

      const renderBusinessField = (field, index) => {
        const fieldValue = businessData[field.name] || '';

        switch (field.type) {
          case 'select':
            return (
              <div key={index} className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {field.label} {field.required && <span className="text-red-500">*</span>}
                </label>
                <select
                  value={fieldValue}
                  onChange={(e) => setBusinessData(prev => ({ ...prev, [field.name]: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required={field.required}
                >
                  <option value="">Seçin</option>
                  {field.options?.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
            );

          case 'multiselect':
            return (
              <div key={index} className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {field.label} {field.required && <span className="text-red-500">*</span>}
                </label>
                <div className="space-y-2">
                  {field.options?.map((opt) => {
                    const selectedValues = Array.isArray(fieldValue) ? fieldValue : [];
                    return (
                      <label key={opt} className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedValues.includes(opt)}
                          onChange={(e) => {
                            const current = Array.isArray(fieldValue) ? fieldValue : [];
                            const updated = e.target.checked
                              ? [...current, opt]
                              : current.filter(v => v !== opt);
                            setBusinessData(prev => ({ ...prev, [field.name]: updated }));
                          }}
                          className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        />
                        <span className="text-sm text-gray-700">{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );

          case 'boolean':
            return (
              <div key={index} className="mb-4">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fieldValue || false}
                    onChange={(e) => setBusinessData(prev => ({ ...prev, [field.name]: e.target.checked }))}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700">{field.label}</span>
                </label>
              </div>
            );

          case 'number':
            return (
              <div key={index} className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {field.label} {field.required && <span className="text-red-500">*</span>}
                </label>
                <input
                  type="number"
                  value={fieldValue}
                  onChange={(e) => setBusinessData(prev => ({ ...prev, [field.name]: parseInt(e.target.value) || '' }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required={field.required}
                />
              </div>
            );

          case 'time':
            return (
              <div key={index} className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {field.label} {field.required && <span className="text-red-500">*</span>}
                </label>
                <input
                  type="time"
                  value={fieldValue}
                  onChange={(e) => setBusinessData(prev => ({ ...prev, [field.name]: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required={field.required}
                />
              </div>
            );

          case 'object':
            if (field.name === 'opening_hours') {
              const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
              const dayLabels = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
              return (
                <div key={index} className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Clock className="inline w-4 h-4 mr-1" />
                    {field.label} {field.required && <span className="text-red-500">*</span>}
                  </label>
                  <div className="space-y-2">
                    {days.map((day, dayIndex) => (
                      <div key={day} className="flex items-center space-x-2">
                        <span className="w-24 text-sm text-gray-600">{dayLabels[dayIndex]}</span>
                        <input
                          type="text"
                          placeholder="09:00 - 18:00"
                          value={businessData.opening_hours?.[day] || ''}
                          onChange={(e) => setBusinessData(prev => ({
                            ...prev,
                            opening_hours: {
                              ...(prev.opening_hours || {}),
                              [day]: e.target.value
                            }
                          }))}
                          className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              );
            }
            return null;

          default:
            return null;
        }
      };

      return (
        <div className="border-t pt-4 mt-4">
          <h3 className="text-lg font-semibold mb-4">{selectedSubcategory} - Özel Bilgiler</h3>
          <div className="space-y-4">
            {sector.form_fields.map((field, index) => renderBusinessField(field, index))}
          </div>
        </div>
      );
    }

    // İş Arayanlar kategorisi için resimli CV formu
    if (categorySlug === 'is-arayanlar' && selectedSubcategory) {
      const jobSeekerFields = formData.jobSeekerFields || {};

      const renderCVField = (label, name, type = 'text', options = null, required = false, multiple = false, placeholder = '') => {
        const value = jobSeekerFields[name] || (multiple ? [] : '');

        if (type === 'select' && options) {
          if (multiple) {
            const selectedValues = Array.isArray(value) ? value : [];
            return (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {label} {required && <span className="text-red-500">*</span>}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {options.map((opt) => (
                    <label key={opt} className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedValues.includes(opt)}
                        onChange={(e) => {
                          const newValues = e.target.checked
                            ? [...selectedValues, opt]
                            : selectedValues.filter(v => v !== opt);
                          setFormData(prev => ({
                            ...prev,
                            jobSeekerFields: { ...(prev.jobSeekerFields || {}), [name]: newValues }
                          }));
                        }}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            );
          }
          return (
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {label} {required && <span className="text-red-500">*</span>}
              </label>
              <select
                value={value}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  jobSeekerFields: { ...(prev.jobSeekerFields || {}), [name]: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required={required}
              >
                <option value="">Seçin</option>
                {options.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
          );
        }

        if (type === 'textarea') {
          return (
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {label} {required && <span className="text-red-500">*</span>}
              </label>
              <textarea
                value={value}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  jobSeekerFields: { ...(prev.jobSeekerFields || {}), [name]: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={4}
                required={required}
                placeholder={placeholder}
              />
            </div>
          );
        }

        if (type === 'date') {
          return (
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {label} {required && <span className="text-red-500">*</span>}
              </label>
              <input
                type="date"
                value={value}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  jobSeekerFields: { ...(prev.jobSeekerFields || {}), [name]: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required={required}
              />
            </div>
          );
        }

        if (type === 'url') {
          return (
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {label} {required && <span className="text-red-500">*</span>}
              </label>
              <input
                type="url"
                value={value}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  jobSeekerFields: { ...(prev.jobSeekerFields || {}), [name]: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder={placeholder || 'https://...'}
                required={required}
              />
            </div>
          );
        }

        return (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {label} {required && <span className="text-red-500">*</span>}
            </label>
            <input
              type={type}
              value={value}
              onChange={(e) => setFormData(prev => ({
                ...prev,
                jobSeekerFields: { ...(prev.jobSeekerFields || {}), [name]: e.target.value }
              }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder={placeholder}
              required={required}
            />
          </div>
        );
      };

      return (
        <div className="border-t pt-4 mt-4">
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6 border-2 border-blue-200 shadow-lg">
            <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
              <span className="text-2xl">📄</span>
              <span>Resimli CV Formu - {selectedSubcategory}</span>
            </h3>

            {/* Profil Fotoğrafı - Üstte Büyük */}
            <div className="mb-6 flex justify-center">
              <div className="relative">
                {jobSeekerFields.profile_photo ? (
                  <img
                    src={jobSeekerFields.profile_photo}
                    alt="Profil"
                    className="w-32 h-32 object-cover rounded-full border-4 border-blue-500 shadow-lg"
                  />
                ) : (
                  <div className="w-32 h-32 rounded-full border-4 border-blue-300 border-dashed bg-gray-100 flex items-center justify-center">
                    <ImageIcon className="w-12 h-12 text-gray-400" />
                  </div>
                )}
                <label className="absolute bottom-0 right-0 bg-blue-600 text-white rounded-full p-2 cursor-pointer hover:bg-blue-700 shadow-md">
                  <Upload className="w-4 h-4" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          setFormData(prev => ({
                            ...prev,
                            jobSeekerFields: {
                              ...(prev.jobSeekerFields || {}),
                              profile_photo: reader.result,
                              profile_photo_file: file
                            }
                          }));
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Sol Kolon - Kişisel Bilgiler */}
              <div className="space-y-4">
                <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <span className="text-xl">👤</span>
                    <span>Kişisel Bilgiler</span>
                  </h4>
                  
                  <div className="grid grid-cols-2 gap-3">
                    {renderCVField('Ad', 'first_name', 'text', null, true, false, 'Adınız')}
                    {renderCVField('Soyad', 'last_name', 'text', null, true, false, 'Soyadınız')}
                  </div>
                  
                  {renderCVField('E-posta', 'email', 'email', null, true, false, 'email@example.com')}
                  {renderCVField('Telefon', 'phone', 'tel', null, true, false, '+1 234 567 8900')}
                  
                  <div className="grid grid-cols-2 gap-3">
                    {renderCVField('Eyalet', 'province', 'select', Object.keys(CANADIAN_PROVINCES), false, false)}
                    {renderCVField('Şehir', 'city', 'text', null, false, false, 'Şehir')}
                  </div>
                  
                  {renderCVField('Adres', 'address', 'textarea', null, false, false, 'Adres bilgisi')}
                </div>

                <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <span className="text-xl">💼</span>
                    <span>İş Arayış Bilgileri</span>
                  </h4>
                  
                  {renderCVField('Aranan Pozisyon', 'desired_position', 'text', null, true, false, 'Örn: Yazılım Geliştirici')}
                  {renderCVField('İş Türü', 'job_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Part-Time', 'Full-Time', 'Freelance', 'Stajyer', 'Uzaktan'], true)}
                  {renderCVField('Deneyim Seviyesi', 'experience_level', 'select', ['Yeni Başlayan', 'Yeni Mezun', '1-3 Yıl', '3-5 Yıl', '5-10 Yıl', '10+ Yıl'], true)}
                  {renderCVField('Maaş Beklentisi (CAD)', 'salary_expectation', 'number', null, false, false, '50000')}
                  {renderCVField('Başlangıç Tarihi', 'available_start_date', 'date', null, false)}
                </div>
              </div>

              {/* Sağ Kolon - Eğitim ve Beceriler */}
              <div className="space-y-4">
                <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <span className="text-xl">🎓</span>
                    <span>Eğitim</span>
                  </h4>
                  
                  {renderCVField('Eğitim Seviyesi', 'education_level', 'select', ['İlkokul', 'Ortaokul', 'Lise', 'Ön Lisans', 'Lisans', 'Yüksek Lisans', 'Doktora'], false)}
                  {renderCVField('Okul/Üniversite', 'school_name', 'text', null, false, false, 'Okul adı')}
                  {renderCVField('Bölüm', 'field_of_study', 'text', null, false, false, 'Bölüm adı')}
                  {renderCVField('Mezuniyet Yılı', 'graduation_year', 'text', null, false, false, '2020')}
                </div>

                <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <span className="text-xl">🛠️</span>
                    <span>Beceriler</span>
                  </h4>
                  
                  {/* Alt kategoriye özel beceriler - " İş Arayan" kısımları kaldırıldı */}
                  {selectedSubcategory === 'Barista' && (
                    <>
                      {renderCVField('Kahve Bilgisi', 'coffee_knowledge', 'textarea', null, false, false, 'Örn: Espresso, Cappuccino, Latte Art, Cold Brew')}
                      {renderCVField('Makine Deneyimi', 'machine_experience', 'textarea', null, false, false, 'Örn: La Marzocco, Nuova Simonelli, Ekspres Makineleri')}
                      {renderCVField('Müşteri Hizmetleri', 'customer_service', 'select', ['Çok İyi', 'İyi', 'Orta', 'Yeni Başlayan'], false)}
                    </>
                  )}
                  
                  {selectedSubcategory === 'Garson' && (
                    <>
                      {renderCVField('Servis Deneyimi', 'service_experience', 'select', ['1 Yıl Altı', '1-3 Yıl', '3-5 Yıl', '5+ Yıl'], false)}
                      {renderCVField('POS Sistemi Bilgisi', 'pos_system', 'textarea', null, false, false, 'Örn: Square, Toast, TouchBistro')}
                      {renderCVField('Menü Bilgisi', 'menu_knowledge', 'textarea', null, false, false, 'Bildiğiniz menü türleri ve yemekler')}
                    </>
                  )}
                  
                  {selectedSubcategory === 'Aşçı' && (
                    <>
                      {renderCVField('Mutfak Deneyimi', 'kitchen_experience', 'select', ['1 Yıl Altı', '1-3 Yıl', '3-5 Yıl', '5+ Yıl'], false)}
                      {renderCVField('Uzmanlaştığınız Mutfak', 'cuisine_specialty', 'textarea', null, false, false, 'Örn: İtalyan, Türk, Asya, Fast Food')}
                      {renderCVField('Mutfak Ekipmanları', 'kitchen_equipment', 'textarea', null, false, false, 'Kullandığınız ekipmanlar')}
                    </>
                  )}
                  
                  {selectedSubcategory === 'Yazılım' && (
                    <>
                      {renderCVField('Programlama Dilleri', 'programming_languages', 'textarea', null, false, false, 'Örn: JavaScript, Python, Java, C++')}
                      {renderCVField('Framework\'ler ve Kütüphaneler', 'frameworks', 'textarea', null, false, false, 'Örn: React, Node.js, Django, Spring')}
                      {renderCVField('Veritabanları', 'databases', 'textarea', null, false, false, 'Örn: PostgreSQL, MongoDB, MySQL')}
                    </>
                  )}
                  
                  {selectedSubcategory === 'IT' && (
                    <>
                      {renderCVField('Teknik Bilgiler', 'technical_knowledge', 'textarea', null, false, false, 'Örn: Network, Sistem Yönetimi, Cloud')}
                      {renderCVField('Sertifikalar', 'it_certifications', 'textarea', null, false, false, 'Örn: CompTIA, Cisco, AWS, Microsoft')}
                      {renderCVField('Araçlar ve Sistemler', 'tools_systems', 'textarea', null, false, false, 'Kullandığınız araçlar')}
                    </>
                  )}
                  
                  {(selectedSubcategory === 'Oto Tamir' || selectedSubcategory === 'Mekanik') && (
                    <>
                      {renderCVField('Araç Markaları', 'vehicle_brands', 'textarea', null, false, false, 'Örn: Toyota, Honda, Ford, BMW')}
                      {renderCVField('Tamir Türleri', 'repair_types', 'textarea', null, false, false, 'Örn: Motor, Fren, Klima, Elektrik')}
                      {renderCVField('Araçlar ve Ekipmanlar', 'tools_equipment', 'textarea', null, false, false, 'Kullandığınız araçlar')}
                    </>
                  )}
                  
                  {(selectedSubcategory === 'Satış' || selectedSubcategory === 'Oto Satış') && (
                    <>
                      {renderCVField('Satış Deneyimi', 'sales_experience', 'select', ['1 Yıl Altı', '1-3 Yıl', '3-5 Yıl', '5+ Yıl'], false)}
                      {renderCVField('Satış Teknikleri', 'sales_techniques', 'textarea', null, false, false, 'Bildiğiniz satış teknikleri')}
                      {renderCVField('Müşteri İlişkileri', 'customer_relations', 'select', ['Çok İyi', 'İyi', 'Orta'], false)}
                    </>
                  )}
                  
                  {selectedSubcategory === 'Hemşire' && (
                    <>
                      {renderCVField('Hemşirelik Deneyimi', 'nursing_experience', 'select', ['1 Yıl Altı', '1-3 Yıl', '3-5 Yıl', '5+ Yıl'], false)}
                      {renderCVField('Uzmanlık Alanları', 'specializations', 'textarea', null, false, false, 'Örn: Acil, Yoğun Bakım, Ameliyathane')}
                      {renderCVField('Lisans ve Sertifikalar', 'nursing_licenses', 'textarea', null, false, false, 'Lisans numaraları ve sertifikalar')}
                    </>
                  )}
                  
                  {(selectedSubcategory === 'Öğretmen' || selectedSubcategory === 'Eğitmen') && (
                    <>
                      {renderCVField('Öğretim Deneyimi', 'teaching_experience', 'select', ['1 Yıl Altı', '1-3 Yıl', '3-5 Yıl', '5+ Yıl'], false)}
                      {renderCVField('Branşlar', 'subjects', 'textarea', null, false, false, 'Öğrettiğiniz dersler/branşlar')}
                      {renderCVField('Yaş Grupları', 'age_groups', 'textarea', null, false, false, 'Örn: İlkokul, Ortaokul, Lise, Yetişkin')}
                    </>
                  )}
                  
                  {selectedSubcategory === 'Şoför' && (
                    <>
                      {renderCVField('Sürücü Belgesi Sınıfı', 'license_class', 'select', ['G1', 'G2', 'G', 'D', 'A', 'Z'], false)}
                      {renderCVField('Araç Türleri', 'vehicle_types', 'textarea', null, false, false, 'Örn: Otomobil, Kamyon, Otobüs')}
                      {renderCVField('Sürüş Deneyimi', 'driving_experience', 'select', ['1 Yıl Altı', '1-3 Yıl', '3-5 Yıl', '5+ Yıl'], false)}
                    </>
                  )}
                  
                  {/* Genel beceriler (diğer kategoriler için) */}
                  {!['Barista', 'Garson', 'Aşçı', 'Yazılım', 'IT', 'Oto Tamir', 'Mekanik', 'Satış', 'Oto Satış', 'Hemşire', 'Öğretmen', 'Eğitmen', 'Şoför'].includes(selectedSubcategory) && (
                    <>
                      {renderCVField('Özel Beceriler', 'special_skills', 'textarea', null, false, false, 'Bu pozisyon için özel becerileriniz')}
                    </>
                  )}
                  
                  {renderCVField('Diller', 'languages', 'select', ['Türkçe', 'İngilizce', 'Fransızca', 'Almanca', 'İspanyolca', 'Arapça', 'Diğer'], false, true)}
                  {renderCVField('Yumuşak Beceriler', 'soft_skills', 'textarea', null, false, false, 'Örn: İletişim, Takım Çalışması, Problem Çözme')}
                </div>

                <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <span className="text-xl">🔗</span>
                    <span>Linkler</span>
                  </h4>
                  
                  {renderCVField('LinkedIn URL', 'linkedin_url', 'url', null, false, false, 'https://linkedin.com/in/...')}
                </div>
              </div>
            </div>

            {/* İş Deneyimi ve Diğer Bilgiler - Alt Kısım */}
            <div className="mt-6 space-y-4">
              <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <span className="text-xl">💼</span>
                  <span>İş Deneyimi - {selectedSubcategory}</span>
                </h4>
                
                {/* Alt kategoriye özel iş deneyimi alanları - " İş Arayan" kısımları kaldırıldı */}
                {selectedSubcategory === 'Barista' && (
                  <>
                    {renderCVField('Önceki Barista Deneyimi', 'previous_barista_experience', 'textarea', null, false, false, 'Önceki kafe/restoran deneyimleriniz, çalıştığınız yerler...')}
                    {renderCVField('Kahve Sertifikaları', 'coffee_certifications', 'textarea', null, false, false, 'Örn: Barista Sertifikası, Latte Art Sertifikası')}
                  </>
                )}
                
                {selectedSubcategory === 'Garson' && (
                  <>
                    {renderCVField('Önceki Servis Deneyimi', 'previous_service_experience', 'textarea', null, false, false, 'Önceki restoran/kafe deneyimleriniz, çalıştığınız yerler...')}
                    {renderCVField('Servis Sertifikaları', 'service_certifications', 'textarea', null, false, false, 'Örn: Food Handler, Smart Serve')}
                  </>
                )}
                
                {selectedSubcategory === 'Aşçı' && (
                  <>
                    {renderCVField('Önceki Mutfak Deneyimi', 'previous_kitchen_experience', 'textarea', null, false, false, 'Önceki mutfak deneyimleriniz, çalıştığınız restoranlar...')}
                    {renderCVField('Mutfak Sertifikaları', 'kitchen_certifications', 'textarea', null, false, false, 'Örn: Food Handler, Culinary School Diploma')}
                  </>
                )}
                
                {selectedSubcategory === 'Yazılım' && (
                  <>
                    {renderCVField('Önceki Yazılım Projeleri', 'previous_projects', 'textarea', null, false, false, 'Geliştirdiğiniz projeler, katkıda bulunduğunuz yazılımlar...')}
                    {renderCVField('Teknoloji Sertifikaları', 'tech_certifications', 'textarea', null, false, false, 'Örn: AWS, Google Cloud, Microsoft Azure')}
                  </>
                )}
                
                {selectedSubcategory === 'IT' && (
                  <>
                    {renderCVField('Önceki IT Deneyimi', 'previous_it_experience', 'textarea', null, false, false, 'Önceki IT pozisyonlarınız, çalıştığınız şirketler...')}
                    {renderCVField('IT Sertifikaları', 'it_certifications_detail', 'textarea', null, false, false, 'Örn: CompTIA A+, Network+, Security+')}
                  </>
                )}
                
                {(selectedSubcategory === 'Oto Tamir' || selectedSubcategory === 'Mekanik') && (
                  <>
                    {renderCVField('Önceki Tamir Deneyimi', 'previous_repair_experience', 'textarea', null, false, false, 'Önceki tamir atölyeleri, çalıştığınız yerler...')}
                    {renderCVField('Otomotiv Sertifikaları', 'automotive_certifications', 'textarea', null, false, false, 'Örn: ASE Sertifikaları, Teknik Eğitim')}
                  </>
                )}
                
                {(selectedSubcategory === 'Satış' || selectedSubcategory === 'Oto Satış') && (
                  <>
                    {renderCVField('Önceki Satış Deneyimi', 'previous_sales_experience', 'textarea', null, false, false, 'Önceki satış pozisyonlarınız, çalıştığınız mağazalar...')}
                    {renderCVField('Satış Sertifikaları', 'sales_certifications', 'textarea', null, false, false, 'Satış eğitimleri ve sertifikaları')}
                  </>
                )}
                
                {selectedSubcategory === 'Hemşire' && (
                  <>
                    {renderCVField('Önceki Hemşirelik Deneyimi', 'previous_nursing_experience', 'textarea', null, false, false, 'Önceki hastane/klinik deneyimleriniz...')}
                    {renderCVField('Hemşirelik Sertifikaları', 'nursing_certifications_detail', 'textarea', null, false, false, 'Örn: BCLS, ACLS, Specialty Certifications')}
                  </>
                )}
                
                {(selectedSubcategory === 'Öğretmen' || selectedSubcategory === 'Eğitmen') && (
                  <>
                    {renderCVField('Önceki Öğretim Deneyimi', 'previous_teaching_experience', 'textarea', null, false, false, 'Önceki okul/eğitim kurumu deneyimleriniz...')}
                    {renderCVField('Eğitim Sertifikaları', 'teaching_certifications', 'textarea', null, false, false, 'Öğretmenlik sertifikaları ve eğitimler')}
                  </>
                )}
                
                {selectedSubcategory === 'Şoför' && (
                  <>
                    {renderCVField('Önceki Sürücülük Deneyimi', 'previous_driving_experience', 'textarea', null, false, false, 'Önceki sürücülük işleri, çalıştığınız şirketler...')}
                    {renderCVField('Sürücülük Sertifikaları', 'driving_certifications', 'textarea', null, false, false, 'Örn: Defensive Driving, Commercial License')}
                  </>
                )}
                
                {/* Genel iş deneyimi (diğer kategoriler için) */}
                {!['Barista', 'Garson', 'Aşçı', 'Yazılım', 'IT', 'Oto Tamir', 'Mekanik', 'Satış', 'Oto Satış', 'Hemşire', 'Öğretmen', 'Eğitmen', 'Şoför'].includes(selectedSubcategory) && (
                  <>
                    {renderCVField('Önceki İş Deneyimi', 'work_experience', 'textarea', null, false, false, 'İş deneyimlerinizi detaylı olarak yazın...')}
                    {renderCVField('Sertifikalar', 'certifications', 'textarea', null, false, false, 'Sertifikalarınızı listeleyin...')}
                  </>
                )}
              </div>

              <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <span className="text-xl">📝</span>
                  <span>Ek Bilgiler</span>
                </h4>
                
                {renderCVField('Özet/Hakkımda', 'summary', 'textarea', null, false, false, 'Kendiniz hakkında kısa bir özet...')}
                {renderCVField('Referanslar', 'references', 'textarea', null, false, false, 'Referans bilgileri...')}
                {renderCVField('Ek Notlar', 'additional_notes', 'textarea', null, false, false, 'Eklemek istediğiniz diğer bilgiler...')}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Personel Arayanlar kategorisi için detaylı iş ilanı formu
    if (categorySlug === 'eleman-arayanlar' && selectedSubcategory) {
      const jobFields = formData.jobFields || {};

      const renderJobField = (label, name, type = 'text', options = null, required = false, placeholder = '') => {
        const value = jobFields[name] || '';

        if (type === 'select' && options) {
          return (
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {label} {required && <span className="text-red-500">*</span>}
              </label>
              <select
                value={value}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  jobFields: { ...(prev.jobFields || {}), [name]: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required={required}
              >
                <option value="">Seçin</option>
                {options.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
          );
        }

        if (type === 'textarea') {
          return (
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {label} {required && <span className="text-red-500">*</span>}
              </label>
              <textarea
                value={value}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  jobFields: { ...(prev.jobFields || {}), [name]: e.target.value }
                }))}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder={placeholder}
                required={required}
              />
            </div>
          );
        }

        if (type === 'date') {
          return (
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {label} {required && <span className="text-red-500">*</span>}
              </label>
              <input
                type="date"
                value={value}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  jobFields: { ...(prev.jobFields || {}), [name]: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required={required}
              />
            </div>
          );
        }

        return (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {label} {required && <span className="text-red-500">*</span>}
            </label>
            <input
              type={type}
              value={value}
              onChange={(e) => setFormData(prev => ({
                ...prev,
                jobFields: { ...(prev.jobFields || {}), [name]: e.target.value }
              }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder={placeholder}
              required={required}
            />
          </div>
        );
      };

      return (
        <div className="border-t pt-4 mt-4">
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6 border-2 border-green-200 shadow-lg">
            <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
              <span className="text-2xl">💼</span>
              <span>İş İlanı Detayları - {selectedSubcategory}</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Sol Kolon - İş Detayları */}
              <div className="space-y-4">
                <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <span className="text-xl">📋</span>
                    <span>İş Tanımı</span>
                  </h4>
                  
                  {renderJobField('İş Pozisyonu', 'position_title', 'text', null, true, 'Örn: Garson, Aşçı, Yazılım Geliştirici')}
                  {renderJobField('İş Türü', 'job_type', 'select', ['Tam Zamanlı', 'Yarı Zamanlı', 'Part-Time', 'Full-Time', 'Freelance', 'Stajyer', 'Uzaktan', 'Hibrit'], true)}
                  {renderJobField('Çalışma Saatleri', 'work_hours', 'text', null, false, 'Örn: 09:00-17:00, Esnek')}
                  {renderJobField('Maaş Aralığı (CAD)', 'salary_range', 'text', null, false, 'Örn: 20-25 CAD/saat, 40000-50000 CAD/yıl')}
                </div>

                <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <span className="text-xl">✅</span>
                    <span>Gereksinimler</span>
                  </h4>
                  
                  {/* Alt kategoriye özel gereksinimler */}
                  {(selectedSubcategory === 'Garson' || selectedSubcategory === 'Servis Elemanı' || selectedSubcategory === 'Host/Hostes') && (
                    <>
                      {renderJobField('Deneyim Seviyesi', 'experience_required', 'select', ['Deneyim Gerekmez', '1 Yıl', '2-3 Yıl', '3-5 Yıl', '5+ Yıl'], false)}
                      {renderJobField('POS Sistemi Bilgisi', 'pos_knowledge', 'select', ['Gerekli', 'Tercih Edilir', 'Gerekmez'], false)}
                      {renderJobField('Dil Gereksinimleri', 'language_requirements', 'textarea', null, false, 'Örn: İngilizce (Zorunlu), Fransızca (Tercih Edilir)')}
                    </>
                  )}
                  
                  {selectedSubcategory === 'Barista' && (
                    <>
                      {renderJobField('Kahve Bilgisi', 'coffee_knowledge', 'select', ['Gerekli', 'Tercih Edilir', 'Eğitim Verilecek'], false)}
                      {renderJobField('Makine Deneyimi', 'machine_experience', 'select', ['Gerekli', 'Tercih Edilir', 'Eğitim Verilecek'], false)}
                      {renderJobField('Latte Art', 'latte_art', 'select', ['Gerekli', 'Tercih Edilir', 'Gerekmez'], false)}
                    </>
                  )}
                  
                  {(selectedSubcategory === 'Aşçı' || selectedSubcategory === 'Sous Chef' || selectedSubcategory === 'Şef' || selectedSubcategory === 'Pastacı') && (
                    <>
                      {renderJobField('Mutfak Deneyimi', 'kitchen_experience', 'select', ['1 Yıl', '2-3 Yıl', '3-5 Yıl', '5+ Yıl'], false)}
                      {renderJobField('Mutfak Türü', 'cuisine_type', 'textarea', null, false, 'Örn: İtalyan, Türk, Asya, Fast Food')}
                      {renderJobField('Sertifikalar', 'certifications_required', 'textarea', null, false, 'Örn: Food Handler, Culinary School Diploma')}
                    </>
                  )}
                  
                  {(selectedSubcategory === 'Yazılım Geliştirici' || selectedSubcategory === 'Web Tasarımcı') && (
                    <>
                      {renderJobField('Programlama Dilleri', 'programming_languages', 'textarea', null, false, 'Örn: JavaScript, Python, Java, C++')}
                      {renderJobField('Framework\'ler', 'frameworks_required', 'textarea', null, false, 'Örn: React, Node.js, Django, Spring')}
                      {renderJobField('Deneyim Seviyesi', 'tech_experience', 'select', ['Junior', 'Mid-Level', 'Senior', 'Lead'], false)}
                    </>
                  )}
                  
                  {(selectedSubcategory === 'IT Destek' || selectedSubcategory === 'Sistem Yöneticisi') && (
                    <>
                      {renderJobField('Teknik Bilgiler', 'technical_skills', 'textarea', null, false, 'Örn: Network, Sistem Yönetimi, Cloud')}
                      {renderJobField('Sertifikalar', 'it_certifications', 'textarea', null, false, 'Örn: CompTIA, Cisco, AWS, Microsoft')}
                      {renderJobField('Araçlar ve Sistemler', 'tools_systems', 'textarea', null, false, 'Kullanılacak araçlar')}
                    </>
                  )}
                  
                  {(selectedSubcategory === 'Oto Tamir' || selectedSubcategory === 'Mekanik' || selectedSubcategory === 'Oto Elektrik') && (
                    <>
                      {renderJobField('Araç Markaları', 'vehicle_brands', 'textarea', null, false, 'Örn: Toyota, Honda, Ford, BMW')}
                      {renderJobField('Tamir Türleri', 'repair_types', 'textarea', null, false, 'Örn: Motor, Fren, Klima, Elektrik')}
                      {renderJobField('Deneyim Seviyesi', 'repair_experience', 'select', ['1 Yıl', '2-3 Yıl', '3-5 Yıl', '5+ Yıl'], false)}
                    </>
                  )}
                  
                  {(selectedSubcategory === 'Satış Temsilcisi' || selectedSubcategory === 'Kasiyer' || selectedSubcategory === 'Danışman') && (
                    <>
                      {renderJobField('Satış Deneyimi', 'sales_experience', 'select', ['Deneyim Gerekmez', '1 Yıl', '2-3 Yıl', '3-5 Yıl', '5+ Yıl'], false)}
                      {renderJobField('Müşteri Hizmetleri', 'customer_service', 'select', ['Gerekli', 'Tercih Edilir', 'Gerekmez'], false)}
                      {renderJobField('Ürün Bilgisi', 'product_knowledge', 'select', ['Gerekli', 'Eğitim Verilecek', 'Gerekmez'], false)}
                    </>
                  )}
                  
                  {(selectedSubcategory === 'Hemşire' || selectedSubcategory === 'Doktor' || selectedSubcategory === 'Tıbbi Sekreter') && (
                    <>
                      {renderJobField('Sağlık Deneyimi', 'healthcare_experience', 'select', ['1 Yıl', '2-3 Yıl', '3-5 Yıl', '5+ Yıl'], false)}
                      {renderJobField('Uzmanlık Alanları', 'specializations', 'textarea', null, false, 'Örn: Acil, Yoğun Bakım, Ameliyathane')}
                      {renderJobField('Lisans Gereksinimleri', 'license_requirements', 'textarea', null, false, 'Lisans numaraları ve sertifikalar')}
                    </>
                  )}
                  
                  {(selectedSubcategory === 'Öğretmen' || selectedSubcategory === 'Eğitmen') && (
                    <>
                      {renderJobField('Öğretim Deneyimi', 'teaching_experience', 'select', ['1 Yıl', '2-3 Yıl', '3-5 Yıl', '5+ Yıl'], false)}
                      {renderJobField('Branşlar', 'subjects', 'textarea', null, false, 'Öğretilecek dersler/branşlar')}
                      {renderJobField('Yaş Grupları', 'age_groups', 'textarea', null, false, 'Örn: İlkokul, Ortaokul, Lise, Yetişkin')}
                    </>
                  )}
                  
                  {(selectedSubcategory === 'Şoför' || selectedSubcategory === 'Kurye' || selectedSubcategory === 'Teslimat Şoförü') && (
                    <>
                      {renderJobField('Sürücü Belgesi Sınıfı', 'license_class', 'select', ['G1', 'G2', 'G', 'D', 'A', 'Z'], true)}
                      {renderJobField('Araç Türleri', 'vehicle_types', 'textarea', null, false, 'Örn: Otomobil, Kamyon, Otobüs')}
                      {renderJobField('Sürüş Deneyimi', 'driving_experience', 'select', ['1 Yıl', '2-3 Yıl', '3-5 Yıl', '5+ Yıl'], false)}
                    </>
                  )}
                  
                  {/* Genel gereksinimler (diğer kategoriler için) */}
                  {!['Garson', 'Servis Elemanı', 'Host/Hostes', 'Barista', 'Aşçı', 'Sous Chef', 'Şef', 'Pastacı', 'Yazılım Geliştirici', 'Web Tasarımcı', 'IT Destek', 'Sistem Yöneticisi', 'Oto Tamir', 'Mekanik', 'Oto Elektrik', 'Satış Temsilcisi', 'Kasiyer', 'Danışman', 'Hemşire', 'Doktor', 'Tıbbi Sekreter', 'Öğretmen', 'Eğitmen', 'Şoför', 'Kurye', 'Teslimat Şoförü'].includes(selectedSubcategory) && (
                    <>
                      {renderJobField('Deneyim Seviyesi', 'general_experience', 'select', ['Deneyim Gerekmez', '1 Yıl', '2-3 Yıl', '3-5 Yıl', '5+ Yıl'], false)}
                      {renderJobField('Özel Gereksinimler', 'special_requirements', 'textarea', null, false, 'Bu pozisyon için özel gereksinimler')}
                    </>
                  )}
                  
                  {renderJobField('Eğitim Gereksinimleri', 'education_required', 'select', ['Gerekmez', 'Lise', 'Ön Lisans', 'Lisans', 'Yüksek Lisans'], false)}
                  {renderJobField('Dil Gereksinimleri', 'languages_required', 'textarea', null, false, 'Örn: İngilizce (Zorunlu), Fransızca (Tercih Edilir)')}
                </div>
              </div>

              {/* Sağ Kolon - İş Detayları ve Avantajlar */}
              <div className="space-y-4">
                <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <span className="text-xl">📝</span>
                    <span>İş Açıklaması</span>
                  </h4>
                  
                  {renderJobField('İş Tanımı', 'job_description', 'textarea', null, true, 'İş pozisyonunun detaylı açıklaması...')}
                  {renderJobField('Sorumluluklar', 'responsibilities', 'textarea', null, false, 'İş sorumluluklarını listeleyin...')}
                  {renderJobField('Başarı Kriterleri', 'success_criteria', 'textarea', null, false, 'Bu pozisyonda başarı için gerekenler...')}
                </div>

                <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <span className="text-xl">💰</span>
                    <span>Maaş ve Avantajlar</span>
                  </h4>
                  
                  {renderJobField('Maaş Türü', 'salary_type', 'select', ['Saatlik', 'Aylık', 'Yıllık', 'Komisyon', 'Hibrit'], false)}
                  {renderJobField('Avantajlar', 'benefits', 'textarea', null, false, 'Örn: Sağlık Sigortası, İzin Günleri, Esnek Çalışma')}
                  {renderJobField('Ek Özellikler', 'additional_benefits', 'textarea', null, false, 'Ek avantajlar ve özellikler...')}
                </div>

                <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <span className="text-xl">📅</span>
                    <span>Zamanlama</span>
                  </h4>
                  
                  {renderJobField('Başlangıç Tarihi', 'start_date', 'date', null, false)}
                  {renderJobField('Son Başvuru Tarihi', 'application_deadline', 'date', null, false)}
                  {renderJobField('Acil İlan', 'urgent', 'select', ['Evet', 'Hayır'], false)}
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return null;
  }
};

// Önizleme için Dijital Menü Bileşeni
const PreviewDigitalMenu = ({ menu, businessName }) => {
  // Menüyü kategorilere göre grupla
  const menuByCategory = menu.reduce((acc, item) => {
    const category = item.category || 'Diğer';
    if (!acc[category]) acc[category] = [];
    acc[category].push(item);
    return acc;
  }, {});

  return (
    <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-6 border-2 border-purple-200 shadow-lg">
      <div className="text-center mb-6">
        <h3 className="text-2xl font-bold text-purple-900 mb-2">📱 Dijital Menü</h3>
        <p className="text-sm text-gray-600">{businessName}</p>
      </div>

      {/* Menü Kategorileri */}
      <div className="space-y-6">
        {Object.entries(menuByCategory).map(([category, items]) => (
          <div key={category} className="bg-white rounded-lg p-4 shadow-md">
            <h4 className="text-lg font-bold text-purple-900 mb-4 pb-2 border-b-2 border-purple-200">
              {category}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {items.map((item, idx) => {
                const itemId = item.id || idx;
                return (
                  <div
                    key={itemId}
                    className="p-4 rounded-lg border-2 border-gray-200 bg-white"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <h5 className="font-bold text-gray-900 text-base">{item.name}</h5>
                        {item.description && (
                          <p className="text-sm text-gray-600 mt-1 whitespace-pre-wrap">{item.description}</p>
                        )}
                        {item.imageUrl && (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="mt-2 w-full h-32 object-cover rounded-lg"
                          />
                        )}
                      </div>
                      <div className="ml-3">
                        <span className="text-lg font-bold text-purple-600">
                          ${parseFloat(item.price || 0).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CreateListingModal;

