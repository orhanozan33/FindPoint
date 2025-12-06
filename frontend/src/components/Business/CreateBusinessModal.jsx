import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, MapPin, Upload, Clock, CheckCircle, AlertCircle, UtensilsCrossed, DollarSign, Truck, ShoppingBag, Calendar, Plus, Edit, Trash2, Image as ImageIcon, Search } from 'lucide-react';
import { getBusinessSectors, checkBusinessPermission, createBusinessListing, updateBusinessListing } from '../../services/businessApi';
import { CANADIAN_PROVINCES } from '../../utils/constants';
import { useLanguage } from '../../contexts/LanguageContext';
import { t } from '../../utils/translations';

const getBaseUrl = () => {
  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return '';
  }
  return 'http://localhost:3000';
};

// Sektör isimleri çeviri map'i
const sectorNameTranslations = {
  'Acenta': { en: 'Travel Agency', fr: 'Agence de voyage', es: 'Agencia de viajes', tr: 'Acenta' },
  'Akademi': { en: 'Academy', fr: 'Académie', es: 'Academia', tr: 'Akademi' },
  'Araç Servisi': { en: 'Vehicle Service', fr: 'Service véhicule', es: 'Servicio de vehículos', tr: 'Araç Servisi' },
  'Bakkal': { en: 'Grocery Store', fr: 'Épicerie', es: 'Tienda de comestibles', tr: 'Bakkal' },
  'Bar': { en: 'Bar', fr: 'Bar', es: 'Bar', tr: 'Bar' },
  'Berber': { en: 'Barber', fr: 'Barbier', es: 'Barbero', tr: 'Berber' },
  'Butik': { en: 'Boutique', fr: 'Boutique', es: 'Boutique', tr: 'Butik' },
  'Cafe': { en: 'Cafe', fr: 'Café', es: 'Café', tr: 'Cafe' },
  'Danışmanlık': { en: 'Consulting', fr: 'Conseil', es: 'Consultoría', tr: 'Danışmanlık' },
  'Dijital Ajans': { en: 'Digital Agency', fr: 'Agence numérique', es: 'Agencia digital', tr: 'Dijital Ajans' },
  'Diş Kliniği': { en: 'Dental Clinic', fr: 'Clinique dentaire', es: 'Clínica dental', tr: 'Diş Kliniği' },
  'Eczane': { en: 'Pharmacy', fr: 'Pharmacie', es: 'Farmacia', tr: 'Eczane' },
  'Eğitim': { en: 'Education', fr: 'Éducation', es: 'Educación', tr: 'Eğitim' },
  'Elektrik': { en: 'Electrical', fr: 'Électricité', es: 'Eléctrico', tr: 'Elektrik' },
  'Elektronik Servisi': { en: 'Electronics Service', fr: 'Service électronique', es: 'Servicio de electrónica', tr: 'Elektronik Servisi' },
  'Elektronik Tamir': { en: 'Electronics Repair', fr: 'Réparation électronique', es: 'Reparación de electrónica', tr: 'Elektronik Tamir' },
  'Emlak': { en: 'Real Estate', fr: 'Immobilier', es: 'Bienes raíces', tr: 'Emlak' },
  'Finans': { en: 'Finance', fr: 'Finance', es: 'Finanzas', tr: 'Finans' },
  'Fırın': { en: 'Bakery', fr: 'Boulangerie', es: 'Panadería', tr: 'Fırın' },
  'Fitness': { en: 'Fitness', fr: 'Fitness', es: 'Fitness', tr: 'Fitness' },
  'Galeri': { en: 'Gallery', fr: 'Galerie', es: 'Galería', tr: 'Galeri' },
  'Güzellik Salonu': { en: 'Beauty Salon', fr: 'Salon de beauté', es: 'Salón de belleza', tr: 'Güzellik Salonu' },
  'Hastane': { en: 'Hospital', fr: 'Hôpital', es: 'Hospital', tr: 'Hastane' },
  'Hostel': { en: 'Hostel', fr: 'Auberge', es: 'Hostal', tr: 'Hostel' },
  'Hukuk': { en: 'Law', fr: 'Droit', es: 'Derecho', tr: 'Hukuk' },
  'İnşaat': { en: 'Construction', fr: 'Construction', es: 'Construcción', tr: 'İnşaat' },
  'IT Hizmetleri': { en: 'IT Services', fr: 'Services informatiques', es: 'Servicios de TI', tr: 'IT Hizmetleri' },
  'Kargo': { en: 'Cargo', fr: 'Fret', es: 'Carga', tr: 'Kargo' },
  'Klinik': { en: 'Clinic', fr: 'Clinique', es: 'Clínica', tr: 'Klinik' },
  'Kuaför': { en: 'Hairdresser', fr: 'Coiffeur', es: 'Peluquero', tr: 'Kuaför' },
  'Kurs': { en: 'Course', fr: 'Cours', es: 'Curso', tr: 'Kurs' },
  'Lastikçi': { en: 'Tire Shop', fr: 'Magasin de pneus', es: 'Tienda de neumáticos', tr: 'Lastikçi' },
  'Lojistik': { en: 'Logistics', fr: 'Logistique', es: 'Logística', tr: 'Lojistik' },
  'Mağaza': { en: 'Store', fr: 'Magasin', es: 'Tienda', tr: 'Mağaza' },
  'Market': { en: 'Market', fr: 'Marché', es: 'Mercado', tr: 'Market' },
  'Masaj Salonu': { en: 'Massage Parlor', fr: 'Salon de massage', es: 'Salón de masajes', tr: 'Masaj Salonu' },
  'Medya': { en: 'Media', fr: 'Médias', es: 'Medios', tr: 'Medya' },
  'Mimarlık': { en: 'Architecture', fr: 'Architecture', es: 'Arquitectura', tr: 'Mimarlık' },
  'Motel': { en: 'Motel', fr: 'Motel', es: 'Motel', tr: 'Motel' },
  'Muhasebe': { en: 'Accounting', fr: 'Comptabilité', es: 'Contabilidad', tr: 'Muhasebe' },
  'Mühendislik': { en: 'Engineering', fr: 'Ingénierie', es: 'Ingeniería', tr: 'Mühendislik' },
  'Nakliye': { en: 'Shipping', fr: 'Expédition', es: 'Envío', tr: 'Nakliye' },
  'Okul': { en: 'School', fr: 'École', es: 'Escuela', tr: 'Okul' },
  'Otel': { en: 'Hotel', fr: 'Hôtel', es: 'Hotel', tr: 'Otel' },
  'Oto Tamir': { en: 'Auto Repair', fr: 'Réparation automobile', es: 'Reparación de automóviles', tr: 'Oto Tamir' },
  'Oto Yıkama': { en: 'Car Wash', fr: 'Lavage de voiture', es: 'Lavado de coches', tr: 'Oto Yıkama' },
  'Oyun Salonu': { en: 'Game Room', fr: 'Salle de jeux', es: 'Sala de juegos', tr: 'Oyun Salonu' },
  'Özel Ders': { en: 'Private Lesson', fr: 'Cours particulier', es: 'Clase particular', tr: 'Özel Ders' },
  'Pansiyon': { en: 'Guesthouse', fr: 'Pension', es: 'Pensión', tr: 'Pansiyon' },
  'Pastane': { en: 'Bakery', fr: 'Boulangerie', es: 'Panadería', tr: 'Pastane' },
  'Pazarlama': { en: 'Marketing', fr: 'Marketing', es: 'Marketing', tr: 'Pazarlama' },
  'PR Ajansı': { en: 'PR Agency', fr: 'Agence RP', es: 'Agencia de relaciones públicas', tr: 'PR Ajansı' },
  'Rehberlik': { en: 'Guidance', fr: 'Orientation', es: 'Orientación', tr: 'Rehberlik' },
  'Reklam': { en: 'Advertising', fr: 'Publicité', es: 'Publicidad', tr: 'Reklam' },
  'Resort': { en: 'Resort', fr: 'Résort', es: 'Resort', tr: 'Resort' },
  'Restoran': { en: 'Restaurant', fr: 'Restaurant', es: 'Restaurante', tr: 'Restoran' },
  'Sağlık': { en: 'Health', fr: 'Santé', es: 'Salud', tr: 'Sağlık' },
  'Servis': { en: 'Service', fr: 'Service', es: 'Servicio', tr: 'Servis' },
  'Sigorta': { en: 'Insurance', fr: 'Assurance', es: 'Seguro', tr: 'Sigorta' },
  'Sinema': { en: 'Cinema', fr: 'Cinéma', es: 'Cine', tr: 'Sinema' },
  'Spa': { en: 'Spa', fr: 'Spa', es: 'Spa', tr: 'Spa' },
  'Spor Salonu': { en: 'Gym', fr: 'Salle de sport', es: 'Gimnasio', tr: 'Spor Salonu' },
  'Stok Alanı': { en: 'Storage Area', fr: 'Zone de stockage', es: 'Área de almacenamiento', tr: 'Stok Alanı' },
  'Su': { en: 'Water', fr: 'Eau', es: 'Agua', tr: 'Su' },
  'Süpermarket': { en: 'Supermarket', fr: 'Supermarché', es: 'Supermercado', tr: 'Süpermarket' },
  'Tamirci': { en: 'Repair Shop', fr: 'Atelier de réparation', es: 'Taller de reparación', tr: 'Tamirci' },
  'Taşımacılık': { en: 'Transportation', fr: 'Transport', es: 'Transporte', tr: 'Taşımacılık' },
  'Teknoloji': { en: 'Technology', fr: 'Technologie', es: 'Tecnología', tr: 'Teknoloji' },
  'Tenis Kortu': { en: 'Tennis Court', fr: 'Court de tennis', es: 'Cancha de tenis', tr: 'Tenis Kortu' },
  'Tiyatro': { en: 'Theater', fr: 'Théâtre', es: 'Teatro', tr: 'Tiyatro' },
  'Turizm': { en: 'Tourism', fr: 'Tourisme', es: 'Turismo', tr: 'Turizm' },
  'Yazılım': { en: 'Software', fr: 'Logiciel', es: 'Software', tr: 'Yazılım' },
  'Yüzme Havuzu': { en: 'Swimming Pool', fr: 'Piscine', es: 'Piscina', tr: 'Yüzme Havuzu' }
};

const CreateBusinessModal = ({ isOpen, onClose, onSuccess, editingBusiness }) => {
  const { language } = useLanguage();
  const [step, setStep] = useState(1);
  const [sectors, setSectors] = useState([]);
  const [selectedSector, setSelectedSector] = useState(null);
  const [hasPermission, setHasPermission] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sectorSearch, setSectorSearch] = useState('');
  const [isInitialized, setIsInitialized] = useState(false);

  // İşletme alt kategorileri
  const businessSubcategories = [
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
  ];

  const [selectedSubcategory, setSelectedSubcategory] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    businessName: '',
    businessType: '',
    subcategory: '',
    title: '',
    description: '',
    price: '',
    province: '',
    city: '',
    address: '',
    postalCode: '',
    latitude: '',
    longitude: '',
    phone: '',
    whatsapp: '',
    facebook: '',
    instagram: '',
    businessData: {}
  });

  const [menuFiles, setMenuFiles] = useState([]);
  const [imageFiles, setImageFiles] = useState([]); // Yeni seçilen File objeleri
  const [existingImages, setExistingImages] = useState([]); // Mevcut resim URL'leri
  // Menü kategorileri
  const menuCategories = [
    'Ana Yemek',
    'İçecekler',
    'Mezeler',
    'Salatalar',
    'Çorbalar',
    'Tatlılar',
    'Kahvaltı',
    'Atıştırmalıklar',
    'Pizzalar',
    'Burgerler',
    'Sandviçler',
    'Wraps',
    'Döner',
    'Lahmacun',
    'Pide',
    'Kebap',
    'Balık',
    'Deniz Ürünleri',
    'Vejetaryen',
    'Vegan',
    'Çocuk Menüsü',
    'Özel Menü',
    'Diğer'
  ];

  const [menuItems, setMenuItems] = useState([]); // Dijital menü ürünleri
  const [showAddMenuItem, setShowAddMenuItem] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState(null);
  const [menuItemForm, setMenuItemForm] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    image: null,
    status: 'active' // Aktif/Pasif durumu
  });
  
  // Dinamik kategoriler (kullanıcı ekleyebilir)
  const [customCategories, setCustomCategories] = useState([]);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    description: ''
  });
  
  // Tüm kategoriler (sabit + özel)
  const allCategories = [...menuCategories, ...customCategories.map(c => c.name)];

  // Modal açıldığında sadece bir kez çalışsın
  useEffect(() => {
    if (isOpen && !isInitialized) {
      setIsInitialized(true);
      loadSectors();
      // Düzenleme modunda yetki kontrolü yapma (kullanıcı zaten ilana sahip)
      if (!editingBusiness) {
      checkPermission();
        setStep(3); // Tüm form tek sayfada, direkt form sayfasına git
      } else {
        // Düzenleme modunda direkt yetkiyi true yap
        setHasPermission(true);
        // Düzenleme modunda direkt step 3'e geç (form sayfası)
        setStep(3);
      }
      
      // Düzenleme modunda formu doldur
      if (editingBusiness) {
        const businessData = editingBusiness.business_data || editingBusiness.details?.businessData || {};
        console.log('🔍 Düzenleme modu - editingBusiness:', editingBusiness);
        console.log('🔍 Düzenleme modu - businessData:', businessData);
        console.log('🔍 Düzenleme modu - business_name:', editingBusiness.business_name || businessData.business_name);
        const formDataToSet = {
          businessName: editingBusiness.business_name || businessData.business_name || '',
          businessType: editingBusiness.business_type || businessData.business_type || '',
          subcategory: editingBusiness.subcategory || '',
          title: editingBusiness.title || '',
          description: editingBusiness.description || '',
          price: editingBusiness.price?.toString() || '',
          province: editingBusiness.province || '',
          city: editingBusiness.city || '',
          address: editingBusiness.address || '',
          postalCode: editingBusiness.postal_code || editingBusiness.postalCode || '',
          latitude: editingBusiness.latitude || '',
          longitude: editingBusiness.longitude || '',
          phone: businessData.phone || editingBusiness.phone || '',
          whatsapp: businessData.whatsapp || editingBusiness.whatsapp || '',
          facebook: businessData.facebook || editingBusiness.facebook || '',
          instagram: businessData.instagram || editingBusiness.instagram || '',
          businessData: businessData
        };
        console.log('🔍 Düzenleme modu - formData set ediliyor:', formDataToSet);
        setFormData(formDataToSet);
        
        // Sektörü bul ve seç (sectors yüklendikten sonra)
        // Sectors yüklendikten sonra sektörü bulmak için ayrı bir useEffect kullanacağız
        setSelectedSubcategory(editingBusiness.subcategory || '');
        
        // Özel kategorileri yükle
        if (businessData.customCategories && Array.isArray(businessData.customCategories)) {
          setCustomCategories(businessData.customCategories);
        }
        
        // Menü ürünlerini yükle
        if (businessData.menuItems && Array.isArray(businessData.menuItems)) {
          setMenuItems(businessData.menuItems.map(item => ({
            ...item,
            id: item.id || Math.random().toString(36).substr(2, 9),
            status: item.status || 'active'
          })));
        }
        
        // Mevcut menü dosyalarını yükle (URL olarak)
        if (businessData.menu && Array.isArray(businessData.menu)) {
          // String array ise (PDF dosyaları), bunları state'e ekle
          const existingMenuFiles = businessData.menu.filter(item => typeof item === 'string');
          setMenuFiles(existingMenuFiles.map(url => ({ url, isExisting: true })));
        }
        
        // Mevcut resimleri yükle
        const existingImagesList = [];
        if (businessData.images && Array.isArray(businessData.images) && businessData.images.length > 0) {
          existingImagesList.push(...businessData.images);
        }
        if (editingBusiness.images && Array.isArray(editingBusiness.images) && editingBusiness.images.length > 0) {
          existingImagesList.push(...editingBusiness.images);
        }
        // Duplicate'leri kaldır
        const uniqueImages = [...new Set(existingImagesList)];
        setExistingImages(uniqueImages);
        setImageFiles([]); // Yeni seçilen dosyalar için boş başlat
      } else {
        // Yeni ilan modu
        setFormData({
          businessName: '',
          businessType: '',
          subcategory: '',
          title: '',
          description: '',
          price: '',
          province: '',
          city: '',
          address: '',
          postalCode: '',
          latitude: '',
          longitude: '',
          phone: '',
          whatsapp: '',
          facebook: '',
          instagram: '',
          businessData: {}
        });
        setSelectedSubcategory('');
        setMenuItems([]);
        setMenuFiles([]);
        setImageFiles([]);
        setExistingImages([]);
        setRemovedMenuFiles([]);
        setRemovedImages([]);
      }
      
      setSectorSearch('');
      setError('');
    } else if (!isOpen) {
      // Modal kapandığında reset
      setIsInitialized(false);
    }
  }, [isOpen, editingBusiness, isInitialized]); // sectors dependency'sini kaldırdık, step resetlenmesin

  // Step değişikliğini izle (debug için)
  useEffect(() => {
    console.log('🔍 Step değişti:', step);
  }, [step]);

  // Düzenleme modunda sectors yüklendikten sonra sektörü bul ve seç
  useEffect(() => {
    if (editingBusiness && sectors.length > 0 && !selectedSector) {
      const sector = sectors.find(s => s.slug === editingBusiness.sector);
      if (sector) {
        console.log('✅ Düzenleme modunda sektör bulundu:', sector);
        setSelectedSector(sector);
        // Step'i değiştirme, zaten step 3'te olmalı
      }
    }
  }, [sectors, editingBusiness, selectedSector]);


  const loadSectors = async () => {
    try {
      const data = await getBusinessSectors();
      setSectors(data);
    } catch (err) {
      setError(t('errorLoadingSectors', language));
    }
  };

  const checkPermission = async () => {
    try {
      const data = await checkBusinessPermission();
      setHasPermission(data.hasPermission);
      if (!data.hasPermission) {
        // Sadece yeni ilan oluştururken hata göster, düzenleme modunda gösterme
        if (!editingBusiness) {
        setError(t('noBusinessPermission', language));
        }
      }
    } catch (err) {
      // Düzenleme modunda hata gösterme
      if (!editingBusiness) {
      setError(t('errorCheckingPermission', language));
      }
    }
  };

  const handleSectorSelect = (sector) => {
    setSelectedSector(sector);
    // Step değiştirme, tüm form tek sayfada
  };

  const handleSubcategorySelect = (subcategory) => {
    // State'leri güncelle
    setSelectedSubcategory(subcategory);
    setFormData(prev => ({
      ...prev,
      subcategory: subcategory
    }));
    // Step değiştirme, tüm form tek sayfada
  };

  const handleFieldChange = (fieldName, value) => {
    setFormData(prev => ({
      ...prev,
      businessData: {
        ...prev.businessData,
        [fieldName]: value
      }
    }));
  };

  const handleOpeningHoursChange = (day, value) => {
    setFormData(prev => ({
      ...prev,
      businessData: {
        ...prev.businessData,
        opening_hours: {
          ...(prev.businessData.opening_hours || {}),
          [day]: value
        }
      }
    }));
  };

  const handleFileChange = (e, type) => {
    const files = Array.from(e.target.files);
    if (type === 'menu') {
      // Yeni dosyaları File objesi olarak ekle
      setMenuFiles(prev => [...prev, ...files].slice(0, 10));
    } else {
      setImageFiles(prev => [...prev, ...files].slice(0, 20));
    }
  };

  const [removedMenuFiles, setRemovedMenuFiles] = useState([]);
  const [removedImages, setRemovedImages] = useState([]);

  const removeFile = (index, type) => {
    if (type === 'menu') {
      const file = menuFiles[index];
      // Eğer mevcut bir dosya ise (URL), silinecekler listesine ekle
      if (file && file.isExisting && file.url) {
        setRemovedMenuFiles(prev => [...prev, file.url]);
      }
      setMenuFiles(prev => prev.filter((_, i) => i !== index));
    } else if (type === 'images') {
      // Yeni seçilen dosya ise
      setImageFiles(prev => prev.filter((_, i) => i !== index));
    } else if (type === 'existingImages') {
      // Mevcut resim ise, silinecekler listesine ekle
      const imageUrl = existingImages[index];
      if (imageUrl) {
        setRemovedImages(prev => [...prev, imageUrl]);
      }
      setExistingImages(prev => prev.filter((_, i) => i !== index));
    }
  };

  const handleFindLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          setFormData(prev => ({ ...prev, latitude, longitude }));

          // Reverse geocoding
          try {
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`,
              { headers: { 'User-Agent': 'FindPoint App' } }
            );
            const data = await response.json();
            if (data.address) {
              setFormData(prev => ({
                ...prev,
                address: data.display_name || '',
                city: data.address.city || data.address.town || data.address.village || '',
                province: data.address.state || '',
                postalCode: data.address.postcode || ''
              }));
            }
          } catch (err) {
            console.error('Reverse geocoding error:', err);
          }
        },
        (error) => {
          console.error('Geolocation error:', error);
          setError('Konum alınamadı');
        }
      );
    }
  };

  // Kanada mutfak türleri
  const canadianCuisineTypes = [
    'Kanada', 'Türk', 'İtalyan', 'Çin', 'Japon', 'Meksika', 'Fransız', 'Amerikan',
    'Yunan', 'Hint', 'Tayland', 'Vietnam', 'Kore', 'Lübnan', 'Fas', 'İspanyol',
    'Alman', 'İngiliz', 'İrlanda', 'Rus', 'Polonya', 'Ukrayna', 'Portekiz', 'Brezilya',
    'Karayip', 'Afrika', 'Akdeniz', 'Vegan', 'Vejetaryen', 'Gluten-Free', 'Halal', 'Kosher',
    'Fusion', 'Fast Food', 'Seafood', 'Steakhouse', 'BBQ', 'Pizza', 'Burger', 'Sushi',
    'Pasta', 'Sandwich', 'Breakfast', 'Brunch', 'Dessert', 'Cafe', 'Bakery', 'Diğer'
  ];

  // İşletme türleri (çoklu seçim)
  const businessTypes = [
    'Fast Food', 'Fine Dining', 'Casual Dining', 'Family Restaurant', 'Cafe-Restaurant',
    'Buffet', 'All-You-Can-Eat', 'Food Court', 'Food Truck', 'Pop-up Restaurant',
    'Rooftop Restaurant', 'Waterfront Restaurant', 'Sports Bar', 'Pub', 'Bistro',
    'Brasserie', 'Tavern', 'Diner', 'Deli', 'Market Restaurant', 'Farm-to-Table',
    'Organic Restaurant', 'Raw Food', 'Juice Bar', 'Smoothie Bar', 'Ice Cream Shop',
    'Donut Shop', 'Bagel Shop', 'Coffee Shop', 'Tea House', 'Wine Bar', 'Cocktail Bar',
    'Karaoke Bar', 'Live Music Venue', 'Event Catering', 'Private Dining', 'Diğer'
  ];

  const handleAddMenuItem = () => {
    if (editingMenuItem !== null) {
      // Düzenleme modu
      const updated = [...menuItems];
      updated[editingMenuItem] = {
        ...menuItemForm,
        id: menuItems[editingMenuItem].id || Date.now()
      };
      setMenuItems(updated);
      setEditingMenuItem(null);
    } else {
      // Yeni ekleme
      setMenuItems([...menuItems, {
        ...menuItemForm,
        id: Date.now()
      }]);
    }
    setMenuItemForm({ name: '', description: '', price: '', category: '', image: null, status: 'active' });
    setShowAddMenuItem(false);
  };

  const handleEditMenuItem = (index) => {
    const item = menuItems[index];
    setMenuItemForm({
      name: item.name || '',
      description: item.description || '',
      price: item.price || '',
      category: item.category || '',
      image: item.image || null,
      status: item.status || 'active'
    });
    setEditingMenuItem(index);
    setShowAddMenuItem(true);
  };

  const handleDeleteMenuItem = (index) => {
    setMenuItems(menuItems.filter((_, i) => i !== index));
  };

  const renderRestaurantFields = () => {
    if (!selectedSector || selectedSector.slug !== 'restoran') return null;

    const cuisineTypes = formData.businessData.cuisine_types || [];
    const businessTypesSelected = formData.businessData.business_types || [];
    const priceRange = formData.businessData.price_range || '';
    const openingHours = formData.businessData.opening_hours || {};
    const delivery = formData.businessData.delivery || false;
    const takeout = formData.businessData.takeout || false;
    const reservation = formData.businessData.reservation || false;

    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const dayLabels = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
    const dayShort = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

    return (
      <div className="space-y-6">
        {/* Mutfak Türü ve İşletme Türü - Yan Yana */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Sol Taraf - Mutfak Türü */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2 mb-3">
            <UtensilsCrossed className="w-5 h-5 text-orange-600" />
            <label className="text-sm font-bold text-gray-800">
              Mutfak Türü (Çoklu Seçim) <span className="text-red-600">*</span>
            </label>
          </div>
            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-2 border border-gray-200 rounded-lg">
            {canadianCuisineTypes.map((cuisine) => (
              <label
                key={cuisine}
                className={`flex items-center space-x-2 p-2 rounded-lg border cursor-pointer transition-all ${
                  cuisineTypes.includes(cuisine)
                    ? 'bg-orange-100 border-orange-500 text-orange-700 font-semibold'
                    : 'bg-white border-gray-200 hover:border-orange-300 hover:bg-orange-50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={cuisineTypes.includes(cuisine)}
                  onChange={(e) => {
                    const updated = e.target.checked
                      ? [...cuisineTypes, cuisine]
                      : cuisineTypes.filter(c => c !== cuisine);
                    handleFieldChange('cuisine_types', updated);
                  }}
                  className="w-4 h-4 text-orange-600 border-gray-300 rounded focus:ring-orange-500"
                />
                <span className="text-xs">{cuisine}</span>
              </label>
            ))}
          </div>
        </div>

          {/* Sağ Taraf - İşletme Türü */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2 mb-3">
            <ShoppingBag className="w-5 h-5 text-blue-600" />
            <label className="text-sm font-bold text-gray-800">
              İşletme Türü (Çoklu Seçim)
            </label>
          </div>
            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-2 border border-gray-200 rounded-lg">
            {businessTypes.map((type) => (
              <label
                key={type}
                className={`flex items-center space-x-2 p-2 rounded-lg border cursor-pointer transition-all ${
                  businessTypesSelected.includes(type)
                    ? 'bg-blue-100 border-blue-500 text-blue-700 font-semibold'
                    : 'bg-white border-gray-200 hover:border-blue-300 hover:bg-blue-50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={businessTypesSelected.includes(type)}
                  onChange={(e) => {
                    const updated = e.target.checked
                      ? [...businessTypesSelected, type]
                      : businessTypesSelected.filter(t => t !== type);
                    handleFieldChange('business_types', updated);
                  }}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="text-xs">{type}</span>
              </label>
              ))}
            </div>
          </div>
        </div>


        {/* Çalışma Saatleri ve Hizmetler - Yan Yana */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Sol Taraf - Çalışma Saatleri */}
          <div className="space-y-2">
            <div className="flex items-center space-x-2 mb-2">
              <Clock className="w-4 h-4 text-blue-600" />
              <label className="text-sm font-semibold text-gray-800">
                  Çalışma Saatleri <span className="text-red-600">*</span>
                </label>
              </div>
            <div className="space-y-1.5">
              {days.map((day, dayIndex) => (
                <div key={day} className="flex items-center space-x-2">
                  <span className="w-20 text-xs text-gray-600 font-medium">{dayShort[dayIndex]}</span>
                  <input
                    type="text"
                    placeholder="09:00 - 22:00"
                    value={openingHours[day] || ''}
                    onChange={(e) => handleOpeningHoursChange(day, e.target.value)}
                    className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                  />
                </div>
              ))}
          </div>
        </div>

          {/* Sağ Taraf - Hizmetler */}
          <div className="space-y-2">
            <div className="flex items-center space-x-2 mb-2">
              <ShoppingBag className="w-4 h-4 text-purple-600" />
              <label className="text-sm font-semibold text-gray-800">
                  Hizmetler
                </label>
              </div>
            <div className="space-y-2">
              {/* Teslimat */}
              <button
                type="button"
                onClick={() => handleFieldChange('delivery', !delivery)}
                className={`w-full flex items-center space-x-3 p-3 rounded-lg border-2 transition-all ${
                  delivery
                    ? 'bg-gradient-to-br from-green-500 to-emerald-600 border-green-600 text-white'
                    : 'bg-white border-gray-200 text-gray-700 hover:border-green-400 hover:bg-green-50'
                }`}
              >
                <Truck className={`w-5 h-5 ${delivery ? 'text-white' : 'text-gray-400'}`} />
                <div className="flex-1 text-left">
                  <div className="font-semibold text-sm">Teslimat</div>
                  <div className={`text-xs ${delivery ? 'text-white/90' : 'text-gray-500'}`}>{delivery ? '✓ Aktif' : 'Pasif'}</div>
                </div>
              </button>

              {/* Paket Servis */}
              <button
                type="button"
                onClick={() => handleFieldChange('takeout', !takeout)}
                className={`w-full flex items-center space-x-3 p-3 rounded-lg border-2 transition-all ${
                  takeout
                    ? 'bg-gradient-to-br from-blue-500 to-cyan-600 border-blue-600 text-white'
                    : 'bg-white border-gray-200 text-gray-700 hover:border-blue-400 hover:bg-blue-50'
                }`}
              >
                <ShoppingBag className={`w-5 h-5 ${takeout ? 'text-white' : 'text-gray-400'}`} />
                <div className="flex-1 text-left">
                  <div className="font-semibold text-sm">Paket Servis</div>
                  <div className={`text-xs ${takeout ? 'text-white/90' : 'text-gray-500'}`}>{takeout ? '✓ Aktif' : 'Pasif'}</div>
                </div>
              </button>

              {/* Rezervasyon */}
              <button
                type="button"
                onClick={() => handleFieldChange('reservation', !reservation)}
                className={`w-full flex items-center space-x-3 p-3 rounded-lg border-2 transition-all ${
                  reservation
                    ? 'bg-gradient-to-br from-purple-500 to-pink-600 border-purple-600 text-white'
                    : 'bg-white border-gray-200 text-gray-700 hover:border-purple-400 hover:bg-purple-50'
                }`}
              >
                <Calendar className={`w-5 h-5 ${reservation ? 'text-white' : 'text-gray-400'}`} />
                <div className="flex-1 text-left">
                  <div className="font-semibold text-sm">Rezervasyon</div>
                  <div className={`text-xs ${reservation ? 'text-white/90' : 'text-gray-500'}`}>{reservation ? '✓ Aktif' : 'Pasif'}</div>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Dijital Menü Yönetim Paneli */}
        <div className="space-y-6 border-t pt-6 mt-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <UtensilsCrossed className="w-6 h-6 text-purple-600" />
              <label className="text-lg font-bold text-gray-800">
                Dijital Menü Yönetim Paneli
              </label>
            </div>
          </div>

          {/* Kategori Ekleme ve Ürün Ekleme - Yan Yana */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Sol Taraf - Kategori Ekleme Paneli */}
            <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-gray-800">Kategori Ekle</h3>
            <button
              type="button"
              onClick={() => {
                  setCategoryForm({ name: '', description: '' });
                  setShowAddCategory(!showAddCategory);
                }}
                className="flex items-center space-x-1 px-3 py-1.5 bg-green-600 text-white text-xs font-semibold rounded-lg hover:bg-green-700 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>{showAddCategory ? 'İptal' : 'Kategori Ekle'}</span>
              </button>
            </div>
            
            {showAddCategory && (
              <div className="space-y-3 mt-3 p-4 bg-gray-50 rounded-lg">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Kategori Adı *</label>
                  <input
                    type="text"
                    value={categoryForm.name}
                    onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    placeholder="Örn: İçecekler"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Açıklama (Opsiyonel)</label>
                  <textarea
                    value={categoryForm.description}
                    onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    rows="2"
                    placeholder="Bu kategori hakkında kısa bilgi"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (categoryForm.name.trim()) {
                      setCustomCategories([...customCategories, { 
                        name: categoryForm.name.trim(), 
                        description: categoryForm.description 
                      }]);
                      setCategoryForm({ name: '', description: '' });
                      setShowAddCategory(false);
                    }
                  }}
                  disabled={!categoryForm.name.trim()}
                  className="w-full px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  Kaydet
                </button>
              </div>
            )}
            </div>

            {/* Sağ Taraf - Ürün Ekleme Paneli */}
            <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-gray-800">Ürün Ekle</h3>
              <button
                type="button"
                onClick={() => {
                  setMenuItemForm({ name: '', description: '', price: '', category: '', image: null, status: 'active' });
                setEditingMenuItem(null);
                  setShowAddMenuItem(!showAddMenuItem);
              }}
              className="flex items-center space-x-1 px-3 py-1.5 bg-purple-600 text-white text-xs font-semibold rounded-lg hover:bg-purple-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
                <span>{showAddMenuItem ? 'İptal' : 'Ürün Ekle'}</span>
            </button>
          </div>

          {/* Ürün Ekleme Formu */}
          {showAddMenuItem && (
              <div className="space-y-3 mt-3 p-4 bg-gray-50 rounded-lg">
              <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Kategori *</label>
                <select
                  value={menuItemForm.category}
                  onChange={(e) => setMenuItemForm({ ...menuItemForm, category: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                >
                  <option value="">Kategori seçin</option>
                    {allCategories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ürün Adı *</label>
                <input
                  type="text"
                  value={menuItemForm.name}
                  onChange={(e) => setMenuItemForm({ ...menuItemForm, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    placeholder="Örn: Latte"
                />
              </div>
              <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Fiyat (CAD) *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={menuItemForm.price}
                    onChange={(e) => setMenuItemForm({ ...menuItemForm, price: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    placeholder="Örn: 75.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Açıklama</label>
                  <textarea
                    value={menuItemForm.description}
                    onChange={(e) => setMenuItemForm({ ...menuItemForm, description: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    rows="3"
                    placeholder="Ürün hakkında açıklama"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ürün Görseli</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      if (file) {
                        setMenuItemForm({ ...menuItemForm, image: file });
                      }
                    }}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Durum</label>
                  <select
                    value={menuItemForm.status}
                    onChange={(e) => setMenuItemForm({ ...menuItemForm, status: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="active">Aktif</option>
                    <option value="inactive">Pasif</option>
                  </select>
              </div>
              {menuItemForm.image && (
                <div className="relative w-24 h-24">
                  <img
                    src={(() => {
                      if (!menuItemForm.image) return '';
                      if (menuItemForm.image instanceof File) {
                        return URL.createObjectURL(menuItemForm.image);
                      }
                      if (typeof menuItemForm.image === 'string') {
                        if (menuItemForm.image.startsWith('http://') || menuItemForm.image.startsWith('https://')) {
                          return menuItemForm.image;
                        }
                        if (menuItemForm.image.startsWith('/')) {
                          return `${getBaseUrl()}${menuItemForm.image}`;
                        }
                        return menuItemForm.image;
                      }
                      return '';
                    })()}
                    alt="Preview"
                    className="w-full h-full object-cover rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => setMenuItemForm({ ...menuItemForm, image: null })}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
                <button
                  type="button"
                  onClick={handleAddMenuItem}
                  disabled={!menuItemForm.name || !menuItemForm.price || !menuItemForm.category}
                  className="w-full px-4 py-2 bg-purple-600 text-white text-sm font-semibold rounded-lg hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  {editingMenuItem !== null ? 'Güncelle' : 'Ürünü Kaydet'}
                </button>
            </div>
          )}
            </div>
          </div>

          {/* Ürün Düzenleme Paneli */}
          {menuItems.length > 0 && (
            <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
              <h3 className="text-base font-bold text-gray-800 mb-3">Ürün Düzenle</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {menuItems.map((item, index) => (
                  <div key={item.id || index} className="flex items-center space-x-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                  {(item.image || item.imageUrl) ? (
                    <img
                      src={(() => {
                        const imageSrc = item.image || item.imageUrl;
                        if (!imageSrc) return '';
                        if (imageSrc instanceof File) {
                          return URL.createObjectURL(imageSrc);
                        }
                        if (typeof imageSrc === 'string') {
                          if (imageSrc.startsWith('http://') || imageSrc.startsWith('https://')) {
                            return imageSrc;
                          }
                          if (imageSrc.startsWith('/')) {
                            return `${getBaseUrl()}${imageSrc}`;
                          }
                          return imageSrc;
                        }
                        return '';
                      })()}
                      alt={item.name}
                      className="w-16 h-16 object-cover rounded"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        if (e.target.nextElementSibling) {
                          e.target.nextElementSibling.style.display = 'flex';
                        }
                      }}
                    />
                  ) : (
                    <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center">
                      <ImageIcon className="w-6 h-6 text-gray-400" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    {item.category && (
                      <div className="text-xs font-semibold text-purple-600 mb-1">{item.category}</div>
                    )}
                    <div className="font-semibold text-sm text-gray-800 truncate">{item.name}</div>
                    {item.description && (
                      <div className="text-xs text-gray-600 truncate">{item.description}</div>
                    )}
                    <div className="text-sm font-bold text-purple-600">${parseFloat(item.price || 0).toFixed(2)} CAD</div>
                    <div className="text-xs">
                      <span className={`px-2 py-1 rounded ${item.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                        {item.status === 'active' ? 'Aktif' : 'Pasif'}
                      </span>
                    </div>
                  </div>
                  <div className="flex space-x-1">
                    <button
                      type="button"
                      onClick={() => handleEditMenuItem(index)}
                      className="p-1.5 bg-blue-100 text-blue-600 rounded hover:bg-blue-200"
                      title="Düzenle"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMenuItem(index)}
                      className="p-1.5 bg-red-100 text-red-600 rounded hover:bg-red-200"
                      title="Sil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderSectorFields = () => {
    if (!selectedSector || !selectedSector.form_fields) return null;

    // Restoran için özel modern tasarım
    if (selectedSector.slug === 'restoran') {
      return renderRestaurantFields();
    }

    return selectedSector.form_fields.map((field, index) => {
      switch (field.type) {
        case 'select':
          return (
            <div key={index} className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {field.label} {field.required && <span className="text-red-500">*</span>}
              </label>
              <select
                value={formData.businessData[field.name] || ''}
                onChange={(e) => handleFieldChange(field.name, e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required={field.required}
              >
                <option value="">Seçiniz</option>
                {field.options?.map(opt => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
          );

        case 'multiselect':
          return (
            <div key={index} className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {field.label} {field.required && <span className="text-red-500">*</span>}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {field.options?.map(opt => (
                  <label key={opt} className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={(formData.businessData[field.name] || []).includes(opt)}
                      onChange={(e) => {
                        const current = formData.businessData[field.name] || [];
                        const updated = e.target.checked
                          ? [...current, opt]
                          : current.filter(v => v !== opt);
                        handleFieldChange(field.name, updated);
                      }}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          );

        case 'boolean':
          return (
            <div key={index} className="mb-4">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.businessData[field.name] || false}
                  onChange={(e) => handleFieldChange(field.name, e.target.checked)}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-gray-700">{field.label}</span>
              </label>
            </div>
          );

        case 'number':
          return (
            <div key={index} className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {field.label} {field.required && <span className="text-red-500">*</span>}
              </label>
              <input
                type="number"
                value={formData.businessData[field.name] || ''}
                onChange={(e) => handleFieldChange(field.name, parseInt(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required={field.required}
              />
            </div>
          );

        case 'time':
          return (
            <div key={index} className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {field.label} {field.required && <span className="text-red-500">*</span>}
              </label>
              <input
                type="time"
                value={formData.businessData[field.name] || ''}
                onChange={(e) => handleFieldChange(field.name, e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
                        value={formData.businessData.opening_hours?.[day] || ''}
                        onChange={(e) => handleOpeningHoursChange(day, e.target.value)}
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
    });
  };

  const handleSubmit = async () => {
    console.log('🔍 handleSubmit çağrıldı');
    console.log('🔍 selectedSector:', selectedSector);
    console.log('🔍 formData:', formData);
    console.log('🔍 selectedSubcategory:', selectedSubcategory);
    console.log('🔍 menuItems:', menuItems);
    
    // Tüm validasyon kontrolleri kaldırıldı - zorunlu alan yok
    setLoading(true);
    setError('');

    try {
      const formDataToSend = new FormData();
      const finalSubcategory = formData.subcategory || selectedSubcategory || '';
      
      console.log('🔍 FormData hazırlanıyor...');
      console.log('🔍 finalSubcategory:', finalSubcategory);
      
      formDataToSend.append('sector', selectedSector.slug);
      formDataToSend.append('businessName', formData.businessName);
      formDataToSend.append('businessType', formData.businessType || '');
      formDataToSend.append('subcategory', finalSubcategory);
      formDataToSend.append('title', formData.title || formData.businessName);
      formDataToSend.append('description', formData.description || '');
      formDataToSend.append('price', formData.price || '0');
      formDataToSend.append('province', formData.province);
      formDataToSend.append('city', formData.city);
      formDataToSend.append('address', formData.address || '');
      formDataToSend.append('postalCode', formData.postalCode || '');
      formDataToSend.append('latitude', formData.latitude || '');
      formDataToSend.append('longitude', formData.longitude || '');
      formDataToSend.append('phone', formData.phone || '');
      formDataToSend.append('whatsapp', formData.whatsapp || '');
      formDataToSend.append('facebook', formData.facebook || '');
      formDataToSend.append('instagram', formData.instagram || '');
      
      // Düzenleme modunda mevcut businessData'yı al
      const existingBusinessData = editingBusiness 
        ? (editingBusiness.business_data || editingBusiness.details?.businessData || {})
        : {};
      
      // Mevcut businessData ile yeni değerleri merge et
      const businessDataToSend = {
        ...existingBusinessData, // Önce mevcut tüm alanları koru
        ...formData.businessData, // Sonra formData'daki değerleri ekle
        phone: formData.phone || existingBusinessData.phone || '',
        whatsapp: formData.whatsapp || existingBusinessData.whatsapp || '',
        facebook: formData.facebook || existingBusinessData.facebook || '',
        instagram: formData.instagram || existingBusinessData.instagram || '',
        menuItems: menuItems.map(item => ({
          name: item.name,
          description: item.description || '',
          price: item.price || '0',
          category: item.category || '',
          image: item.image ? (item.image.name || item.image) : null
        }))
      };
      
      console.log('🔍 businessDataToSend:', businessDataToSend);
      formDataToSend.append('businessData', JSON.stringify(businessDataToSend));

      // Menü ürün resimlerini ekle
      console.log('🔍 Menü ürün resimleri ekleniyor...');
      menuItems.forEach((item, index) => {
        if (item.image) {
          // Eğer image bir File objesi ise direkt ekle, değilse atla
          if (item.image instanceof File) {
          formDataToSend.append(`menuItemImage_${index}`, item.image);
            console.log(`🔍 menuItemImage_${index} eklendi:`, item.image.name);
          } else {
            console.warn(`⚠️ menuItemImage_${index} File değil, atlanıyor:`, item.image);
          }
        }
      });

      console.log('🔍 Menü dosyaları ekleniyor...');
      // Sadece yeni eklenen dosyaları (File objesi) gönder
      menuFiles.forEach((file, index) => {
        if (file instanceof File) {
        formDataToSend.append('menu', file);
          console.log(`🔍 menu dosyası ${index} eklendi:`, file.name);
        }
      });
      
      // Silinen dosyaları backend'e bildir
      if (removedMenuFiles.length > 0) {
        formDataToSend.append('removedMenuFiles', JSON.stringify(removedMenuFiles));
      }
      
      // Silinen resimleri backend'e bildir
      if (removedImages.length > 0) {
        formDataToSend.append('removedImages', JSON.stringify(removedImages));
      }

      console.log('🔍 İşletme görselleri ekleniyor...');
      imageFiles.forEach((file, index) => {
        formDataToSend.append('images', file);
        console.log(`🔍 images dosyası ${index} eklendi:`, file.name);
      });

      console.log('🔍 API çağrısı yapılıyor...');
      if (editingBusiness) {
        // business_id veya id kullan (business_id öncelikli)
        const businessId = editingBusiness.business_id || editingBusiness.id;
        console.log('🔍 Güncelleme için business_id:', businessId);
        console.log('🔍 editingBusiness objesi:', editingBusiness);
        if (!businessId) {
          throw new Error('İşletme ilanı ID bulunamadı');
        }
        await updateBusinessListing(businessId, formDataToSend);
        console.log('✅ İşletme ilanı başarıyla güncellendi');
      } else {
        const result = await createBusinessListing(formDataToSend);
        console.log('✅ İşletme ilanı başarıyla oluşturuldu:', result);
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error('❌ İşletme ilanı oluşturma hatası:', err);
      console.error('❌ Error response:', err.response);
      console.error('❌ Error message:', err.message);
      console.error('❌ Error data:', err.response?.data);
      const errorMessage = err.response?.data?.error || err.message || 'İşletme ilanı oluşturulurken hata oluştu';
      setError(errorMessage);
      console.error('❌ Hata mesajı kullanıcıya gösteriliyor:', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-cyan-500 text-white p-4 flex items-center justify-between z-10">
          <div className="flex items-center space-x-3">
            {step > 1 && (
              <button
                onClick={() => setStep(step - 1)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            <h2 className="text-xl font-bold">{editingBusiness ? t('editBusinessListing', language) : t('createBusinessListing', language)}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {error && !editingBusiness && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-2 text-red-700">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          )}

          <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <h3 className="font-semibold text-blue-800 mb-1">{t('information', language)}</h3>
                <p className="text-sm text-blue-700">
                  {t('businessListingApprovalNotice', language)}
                </p>
              </div>
            </div>
          </div>

          {/* Sektör Seçimi - Tek sayfada göster */}
          {!selectedSector && (
            <div>
              <h3 className="text-lg font-semibold mb-4">{t('selectSector', language)}</h3>
              
              {/* Arama Kutusu */}
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    value={sectorSearch}
                    onChange={(e) => setSectorSearch(e.target.value)}
                    placeholder={t('searchSector', language)}
                    className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                  />
                  {sectorSearch && (
                    <button
                      type="button"
                      onClick={() => setSectorSearch('')}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Filtrelenmiş Sektörler */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {sectors
                  .filter(sector => 
                    sector.name.toLowerCase().includes(sectorSearch.toLowerCase())
                  )
                  .map(sector => (
                    <button
                      key={sector.id}
                      onClick={() => handleSectorSelect(sector)}
                      className="p-4 border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all text-center"
                    >
                      <div className="text-4xl mb-2">{sector.icon}</div>
                      <div className="font-medium text-gray-800">
                        {sectorNameTranslations[sector.name]?.[language] || sector.name}
                      </div>
                    </button>
                  ))}
              </div>

              {/* Sonuç bulunamadı mesajı */}
              {sectorSearch && sectors.filter(sector => 
                sector.name.toLowerCase().includes(sectorSearch.toLowerCase())
              ).length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <p className="text-sm">{t('noResultsFound', language).replace('{search}', sectorSearch)}</p>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Sektör Bazlı Alanlar - Sadece step 2'de göster */}
          {selectedSector && (
            <div>
              <div 
                className={`mb-6 flex items-center space-x-3 ${selectedSector.slug === 'restoran' ? 'text-white p-5 rounded-3xl shadow-2xl transform transition-all duration-300 hover:scale-[1.02]' : ''}`}
                style={selectedSector.slug === 'restoran' ? {
                  background: 'linear-gradient(135deg, #f97316 0%, #ea580c 25%, #dc2626 50%, #b91c1c 75%, #991b1b 100%)',
                  boxShadow: '0 25px 70px -15px rgba(239, 68, 68, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.2) inset, 0 10px 30px -5px rgba(0, 0, 0, 0.3)',
                  transform: 'perspective(1000px) rotateX(2deg)',
                  transformStyle: 'preserve-3d'
                } : {}}
              >
                <span 
                  className={`text-4xl ${selectedSector.slug === 'restoran' ? 'p-3 rounded-2xl transform transition-all duration-300 hover:rotate-12 hover:scale-125' : ''}`}
                  style={selectedSector.slug === 'restoran' ? {
                    background: 'rgba(255, 255, 255, 0.25)',
                    backdropFilter: 'blur(10px)',
                    boxShadow: '0 8px 20px -5px rgba(0, 0, 0, 0.3), inset 0 2px 4px rgba(255, 255, 255, 0.3)',
                    transform: 'perspective(1000px) translateZ(10px)'
                  } : {}}
                >
                  {selectedSector.icon}
                </span>
                <div>
                  <h3 
                    className={`${selectedSector.slug === 'restoran' ? 'text-3xl font-extrabold text-white drop-shadow-2xl' : 'text-lg font-semibold'}`}
                    style={selectedSector.slug === 'restoran' ? {
                      textShadow: '0 4px 10px rgba(0, 0, 0, 0.4), 0 0 20px rgba(255, 255, 255, 0.2)'
                    } : {}}
                  >
                    {sectorNameTranslations[selectedSector.name]?.[language] || selectedSector.name}
                  </h3>
                  {selectedSector.slug === 'restoran' && (
                    <p className="text-sm text-white/95 mt-1 font-medium drop-shadow-lg">{t('fillRestaurantInfo', language)}</p>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                {/* İşletme Adı - 3D Design for Restaurant */}
                <div 
                  className={selectedSector.slug === 'restoran' ? 'rounded-3xl p-6 border-2 shadow-2xl transform transition-all duration-300 hover:scale-[1.02] hover:shadow-3xl' : ''}
                  style={selectedSector.slug === 'restoran' ? {
                    background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 25%, #e2e8f0 50%, #cbd5e1 100%)',
                    borderColor: '#cbd5e1',
                    boxShadow: '0 20px 60px -15px rgba(71, 85, 105, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.5) inset',
                    transform: 'perspective(1000px) rotateX(0deg)',
                    transformStyle: 'preserve-3d'
                  } : {}}
                >
                  <label 
                    className={`block ${selectedSector.slug === 'restoran' ? 'text-lg font-bold text-gray-900 mb-4 drop-shadow-sm' : 'text-sm font-medium text-gray-700 mb-2'}`}
                  >
                    {t('businessName', language)}
                  </label>
                  <input
                    type="text"
                    value={formData.businessName}
                    onChange={(e) => setFormData(prev => ({ ...prev, businessName: e.target.value }))}
                    placeholder={selectedSector.slug === 'restoran' ? t('restaurantNameExample', language) : ''}
                    className={`w-full transition-all duration-300 ${selectedSector.slug === 'restoran' ? 'px-6 py-4 border-2 border-gray-300 rounded-2xl focus:ring-4 focus:ring-orange-400 focus:border-orange-500 text-base font-semibold bg-white/90 backdrop-blur-sm hover:scale-[1.02]' : 'px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500'}`}
                    style={selectedSector.slug === 'restoran' ? {
                      boxShadow: '0 10px 25px -5px rgba(71, 85, 105, 0.2), inset 0 2px 4px rgba(0, 0, 0, 0.06)'
                    } : {}}
                  />
                </div>

                {/* Alt Kategori Seçimi - KESINLIKLE GİZLENDİ - Step 3'te veya alt kategori seçildiyse gösterilmez */}
                {false && step === 2 && !selectedSubcategory && !formData.subcategory && (
                <div 
                  className={selectedSector.slug === 'restoran' ? 'rounded-3xl p-6 border-2 shadow-2xl transform transition-all duration-300 hover:scale-[1.02] hover:shadow-3xl' : ''}
                  style={selectedSector.slug === 'restoran' ? {
                    background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 25%, #e2e8f0 50%, #cbd5e1 100%)',
                    borderColor: '#cbd5e1',
                    boxShadow: '0 20px 60px -15px rgba(71, 85, 105, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.5) inset',
                    transform: 'perspective(1000px) rotateX(0deg)',
                    transformStyle: 'preserve-3d'
                  } : {}}
                >
                  <label 
                    className={`block ${selectedSector.slug === 'restoran' ? 'text-lg font-bold text-gray-900 mb-4 drop-shadow-sm' : 'text-sm font-medium text-gray-700 mb-2'}`}
                  >
                    Alt Kategori <span className="text-red-600">*</span>
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto p-2 border border-gray-200 rounded-lg">
                    {businessSubcategories.map((subcat) => (
                      <button
                        key={subcat}
                        type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            console.log('🔍 Alt kategori butonu tıklandı:', subcat);
                            handleSubcategorySelect(subcat);
                          }}
                          className={`px-3 py-2 text-sm rounded-lg border transition-all cursor-pointer ${
                          selectedSubcategory === subcat
                            ? 'bg-purple-600 text-white border-purple-600 font-semibold'
                            : 'bg-white text-gray-700 border-gray-300 hover:border-purple-400 hover:bg-purple-50'
                        }`}
                      >
                        {subcat}
                      </button>
                    ))}
                  </div>
                  </div>
                )}
                
                {/* Seçilen Alt Kategori Bilgisi - Sadece step 2'de göster */}
                {step === 2 && (selectedSubcategory || formData.subcategory) && (
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-sm text-green-700 font-semibold">
                      ✅ Seçilen Alt Kategori: <span className="text-green-900">{selectedSubcategory || formData.subcategory}</span>
                    </p>
                </div>
                )}

                {/* İşletme Türü - Sadece step 2'de ve alt kategori "Restoran" değilse göster */}
                {step === 2 && ((selectedSubcategory && selectedSubcategory !== 'Restoran') || (formData.subcategory && formData.subcategory !== 'Restoran')) && (
                <div 
                  className={selectedSector.slug === 'restoran' ? 'rounded-3xl p-6 border-2 shadow-2xl transform transition-all duration-300 hover:scale-[1.02] hover:shadow-3xl' : ''}
                  style={selectedSector.slug === 'restoran' ? {
                    background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 25%, #e2e8f0 50%, #cbd5e1 100%)',
                    borderColor: '#cbd5e1',
                    boxShadow: '0 20px 60px -15px rgba(71, 85, 105, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.5) inset',
                    transform: 'perspective(1000px) rotateX(0deg)',
                    transformStyle: 'preserve-3d'
                  } : {}}
                >
                  <label 
                    className={`block ${selectedSector.slug === 'restoran' ? 'text-lg font-bold text-gray-900 mb-4 drop-shadow-sm' : 'text-sm font-medium text-gray-700 mb-2'}`}
                  >
                    İşletme Türü
                  </label>
                  <input
                    type="text"
                    value={formData.businessType}
                    onChange={(e) => setFormData(prev => ({ ...prev, businessType: e.target.value }))}
                    placeholder={selectedSector.slug === 'restoran' ? 'Örn: Fast Food, Fine Dining, Aile Restoranı, Cafe-Restoran' : 'Örn: Fast Food, Fine Dining, vb.'}
                    className={`w-full transition-all duration-300 ${selectedSector.slug === 'restoran' ? 'px-6 py-4 border-2 border-gray-300 rounded-2xl focus:ring-4 focus:ring-orange-400 focus:border-orange-500 text-base font-medium bg-white/90 backdrop-blur-sm hover:scale-[1.02]' : 'px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500'}`}
                    style={selectedSector.slug === 'restoran' ? {
                      boxShadow: '0 10px 25px -5px rgba(71, 85, 105, 0.2), inset 0 2px 4px rgba(0, 0, 0, 0.06)'
                    } : {}}
                  />
                </div>
                )}

                {renderSectorFields()}

                {/* Menü Dosyaları - 3D Design */}
                {selectedSector.form_fields?.some(f => f.name === 'menu') && (
                  <div 
                    className={`${selectedSector.slug === 'restoran' ? 'rounded-3xl p-6 border-2 shadow-2xl transform transition-all duration-300 hover:scale-[1.02] hover:shadow-3xl' : ''}`}
                    style={selectedSector.slug === 'restoran' ? {
                      background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 25%, #fde68a 50%, #fcd34d 75%, #fbbf24 100%)',
                      borderColor: '#fbbf24',
                      boxShadow: '0 20px 60px -15px rgba(251, 191, 36, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.5) inset',
                      transform: 'perspective(1000px) rotateX(0deg)',
                      transformStyle: 'preserve-3d'
                    } : {}}
                  >
                    <label className={`block ${selectedSector.slug === 'restoran' ? 'text-lg font-bold text-gray-900 mb-4 drop-shadow-sm' : 'text-sm font-medium text-gray-700 mb-2'}`}>
                      {selectedSector.slug === 'restoran' && (
                        <div className="flex items-center space-x-3 mb-3">
                          <div 
                            className="p-3 bg-gradient-to-br from-amber-400 to-yellow-500 rounded-2xl shadow-lg transform transition-all duration-300 hover:rotate-6 hover:scale-110"
                            style={{
                              boxShadow: '0 10px 30px -5px rgba(251, 191, 36, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.3)'
                            }}
                          >
                            <Upload className="w-6 h-6 text-white drop-shadow-lg" />
                          </div>
                          <div>
                            <div className="text-lg font-bold">Menü Dosyaları</div>
                            <p className="text-xs text-gray-700 mt-0.5 font-medium">PDF veya resim formatında menünüzü yükleyin</p>
                          </div>
                        </div>
                      )}
                      {selectedSector.slug !== 'restoran' && 'Menü Dosyaları (PDF veya Resim)'}
                    </label>
                    <div 
                      className={`${selectedSector.slug === 'restoran' ? 'border-3 border-dashed rounded-2xl p-8 bg-white/90 backdrop-blur-sm hover:border-amber-500 transition-all transform hover:scale-[1.02]' : ''}`}
                      style={selectedSector.slug === 'restoran' ? {
                        borderColor: '#fbbf24',
                        boxShadow: '0 10px 30px -5px rgba(251, 191, 36, 0.3), inset 0 2px 4px rgba(0, 0, 0, 0.05)'
                      } : {}}
                    >
                      <input
                        type="file"
                        multiple
                        accept="image/*,application/pdf"
                        onChange={(e) => handleFileChange(e, 'menu')}
                        className={`${selectedSector.slug === 'restoran' ? 'w-full px-5 py-4 border-2 border-amber-300 rounded-2xl focus:ring-4 focus:ring-amber-400 focus:border-amber-500 transition-all cursor-pointer font-semibold bg-white shadow-lg hover:shadow-xl' : 'w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500'}`}
                        style={selectedSector.slug === 'restoran' ? {
                          boxShadow: '0 8px 20px -5px rgba(251, 191, 36, 0.2), inset 0 2px 4px rgba(0, 0, 0, 0.06)'
                        } : {}}
                      />
                    </div>
                    {menuFiles.length > 0 && (
                      <div className={`mt-5 ${selectedSector.slug === 'restoran' ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4' : 'grid grid-cols-2 sm:grid-cols-3 gap-3'}`}>
                        {menuFiles.map((file, index) => {
                          const fileName = file instanceof File ? file.name : (file.url ? file.url.split('/').pop() : 'Dosya');
                          const isPdf = fileName.toLowerCase().endsWith('.pdf');
                          
                          return (
                          <div 
                            key={index} 
                              className={`relative ${selectedSector.slug === 'restoran' ? 'bg-white rounded-xl border-2 border-amber-200 shadow-lg hover:shadow-xl transition-all overflow-hidden group' : 'bg-gray-50 rounded-lg border border-gray-200 overflow-hidden group'}`}
                            style={selectedSector.slug === 'restoran' ? {
                              boxShadow: '0 10px 25px -5px rgba(251, 191, 36, 0.3), inset 0 1px 2px rgba(0, 0, 0, 0.05)'
                            } : {}}
                          >
                              {/* PDF Thumbnail */}
                              <div className="aspect-[3/4] bg-gradient-to-br from-red-50 to-red-100 rounded-lg flex items-center justify-center relative overflow-hidden">
                                <div className="absolute inset-0 bg-gradient-to-br from-red-400/20 to-red-600/20"></div>
                                <div className="relative z-10 text-center">
                                  <div className="text-4xl mb-2">📄</div>
                                  <div className="text-xs font-semibold text-red-700">PDF</div>
                            </div>
                              </div>
                              {/* Dosya Adı */}
                              <div className="p-2 text-center">
                                <p className="text-xs font-semibold text-gray-800 truncate">{fileName.replace('.pdf', '')}</p>
                              </div>
                              {/* Silme Butonu */}
                            <button
                              type="button"
                              onClick={() => removeFile(index, 'menu')}
                                className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1.5 hover:bg-red-600 transition-colors opacity-0 group-hover:opacity-100 z-10"
                                title="Sil"
                            >
                                <X className="w-4 h-4" />
                            </button>
                          </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

              </div>
            </div>
          )}

          {/* Step 3: Genel Bilgiler ve Konum - Sadece step 3'te göster */}
          {selectedSector && (
            <div>
              <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-green-700 text-sm font-semibold">
                  ✅ Alt kategori seçildi: <span className="text-green-900">{selectedSubcategory || formData.subcategory}</span>
                </p>
              </div>
              <h3 className="text-lg font-semibold mb-4">Konum ve İletişim</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Sol Taraf - Konum */}
              <div className="space-y-4">

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Eyalet <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.province}
                    onChange={(e) => {
                      setFormData(prev => ({ ...prev, province: e.target.value, city: '' }));
                    }}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Seçiniz</option>
                    {Object.keys(CANADIAN_PROVINCES).map(province => (
                      <option key={province} value={province}>{province}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Şehir <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.city}
                    onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Önce eyalet seçin</option>
                    {formData.province && CANADIAN_PROVINCES[formData.province]?.map(city => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Adres
                  </label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Posta Kodu
                  </label>
                  <input
                    type="text"
                    value={formData.postalCode}
                    onChange={(e) => setFormData(prev => ({ ...prev, postalCode: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <button
                  onClick={handleFindLocation}
                  className="w-full py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center justify-center space-x-2"
                >
                  <MapPin className="w-4 h-4" />
                  <span>Konum Bul</span>
                </button>
                </div>

                {/* Sağ Taraf - İletişim Bilgileri */}
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-gray-800 mb-2">İletişim Bilgileri</h4>
                  
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Telefon Numarası
                    </label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                      placeholder="+1 (555) 123-4567"
                      className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1 flex items-center space-x-1.5">
                      <svg className="w-4 h-4" fill="#25D366" viewBox="0 0 24 24">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                      </svg>
                      <span>WhatsApp</span>
                    </label>
                    <input
                      type="text"
                      value={formData.whatsapp}
                      onChange={(e) => setFormData(prev => ({ ...prev, whatsapp: e.target.value }))}
                      placeholder="+1 (555) 123-4567"
                      className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1 flex items-center space-x-1.5">
                      <svg className="w-4 h-4" fill="#1877F2" viewBox="0 0 24 24">
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                      </svg>
                      <span>Facebook</span>
                    </label>
                    <input
                      type="url"
                      value={formData.facebook}
                      onChange={(e) => setFormData(prev => ({ ...prev, facebook: e.target.value }))}
                      placeholder="https://facebook.com/yourpage"
                      className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1 flex items-center space-x-1.5">
                      <svg className="w-4 h-4" viewBox="0 0 24 24">
                        <defs>
                          <linearGradient id="instagram-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#833AB4" />
                            <stop offset="50%" stopColor="#FD1D1D" />
                            <stop offset="100%" stopColor="#FCB045" />
                          </linearGradient>
                        </defs>
                        <path fill="url(#instagram-gradient)" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                      </svg>
                      <span>Instagram</span>
                    </label>
                    <input
                      type="url"
                      value={formData.instagram}
                      onChange={(e) => setFormData(prev => ({ ...prev, instagram: e.target.value }))}
                      placeholder="https://instagram.com/yourprofile"
                      className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500"
                    />
                  </div>
                </div>
              </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    İşletme Görselleri
                  </label>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => handleFileChange(e, 'images')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  {(imageFiles.length > 0 || existingImages.length > 0) && (
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {/* Mevcut resimler */}
                      {existingImages.map((imageUrl, index) => {
                        const baseUrl = getBaseUrl();
                        const fullUrl = imageUrl.startsWith('http://') || imageUrl.startsWith('https://') 
                          ? imageUrl 
                          : `${baseUrl}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
                        return (
                          <div key={`existing-${index}`} className="relative">
                            <img
                              src={fullUrl}
                              alt={`Existing ${index}`}
                              className="w-full h-24 object-cover rounded border-2 border-blue-300"
                            />
                            <button
                              type="button"
                              onClick={() => removeFile(index, 'existingImages')}
                              className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                            >
                              <X className="w-3 h-3" />
                            </button>
                            <div className="absolute bottom-1 left-1 bg-blue-500 text-white text-xs px-1 rounded">
                              Mevcut
                            </div>
                          </div>
                        );
                      })}
                      {/* Yeni seçilen resimler */}
                      {imageFiles.map((file, index) => (
                        <div key={`new-${index}`} className="relative">
                          <img
                            src={URL.createObjectURL(file)}
                            alt={`Preview ${index}`}
                            className="w-full h-24 object-cover rounded border-2 border-green-300"
                          />
                          <button
                            type="button"
                            onClick={() => removeFile(index, 'images')}
                            className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          <div className="absolute bottom-1 left-1 bg-green-500 text-white text-xs px-1 rounded">
                            Yeni
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {imageFiles.length === 0 && existingImages.length === 0 && (
                    <p className="mt-2 text-sm text-gray-500">Seçilen dosya yok</p>
                  )}
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={() => {
                      // Geri butonuna basıldığında step 2'ye dön ama alt kategori seçilmişse koru
                      setStep(2);
                    }}
                    className="flex-1 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Geri
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (!loading) {
                        handleSubmit();
                      }
                    }}
                    disabled={loading}
                    className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2"
                  >
                    {loading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        <span>Gönderiliyor...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4" />
                        <span>{editingBusiness ? 'İlanı Güncelle' : 'İlanı Oluştur'}</span>
                      </>
                    )}
                  </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CreateBusinessModal;

