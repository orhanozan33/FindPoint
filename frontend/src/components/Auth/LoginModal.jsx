import React, { useState, useEffect, useRef } from 'react';
import { X, Mail, Lock, User, Phone, MapPin, Home, Upload } from 'lucide-react';
import { register, login } from '../../services/authApi';
import { useLanguage } from '../../contexts/LanguageContext';
import { t } from '../../utils/translations';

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

const LoginModal = ({ isOpen, onClose, onSuccess }) => {
  const { language, changeLanguage } = useLanguage();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Kayıt formu alanları
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [province, setProvince] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [availableCities, setAvailableCities] = useState([]);
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [profilePhotoPreview, setProfilePhotoPreview] = useState(null);
  const fileInputRef = useRef(null);
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Eyalet değiştiğinde şehirleri güncelle
  useEffect(() => {
    if (province && CANADIAN_PROVINCES[province]) {
      setAvailableCities(CANADIAN_PROVINCES[province]);
      if (!CANADIAN_PROVINCES[province].includes(city)) {
        setCity('');
      }
    } else {
      setAvailableCities([]);
      if (city) setCity('');
    }
  }, [province]);

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('Fotoğraf boyutu 5MB\'dan küçük olmalıdır');
        return;
      }
      setProfilePhoto(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePhotoPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    try {
      setError('');
      setLoading(true);

      if (isLogin) {
        const result = await login(email, password);
        console.log('Login successful:', result);
        if (onSuccess) onSuccess();
        handleClose();
      } else {
        // Kayıt için validasyon - tüm alanlar zorunlu (resim dahil)
        if (!firstName || !lastName || !phone || !address || !province || !city || !postalCode || !profilePhoto) {
          setError('Lütfen tüm alanları (profil resmi dahil) doldurun.');
          setLoading(false);
          return;
        }

        const result = await register({
          email,
          password,
          firstName,
          lastName,
          phone,
          address,
          province,
          city,
          postalCode,
          profilePhoto,
          language
        });
        console.log('Register successful:', result);
        if (onSuccess) onSuccess();
        handleClose();
      }
    } catch (err) {
      console.error('Auth error:', err);
      let errorMessage = t('anErrorOccurred', language);
      
      if (err?.response?.data?.error) {
        errorMessage = err.response.data.error;
      } else if (err?.message) {
        errorMessage = err.message;
      } else if (err?.code === 'ECONNREFUSED' || err?.message?.includes('Network Error') || err?.message?.includes('Failed to fetch')) {
        errorMessage = t('backendConnectionError', language);
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setEmail('');
    setPassword('');
    setFirstName('');
    setLastName('');
    setPhone('');
    setAddress('');
    setProvince('');
    setCity('');
    setPostalCode('');
    setProfilePhoto(null);
    setProfilePhotoPreview(null);
    changeLanguage('en');
    setError('');
    setIsLogin(true);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-[340px] my-8">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-xl font-bold text-gray-800">
            {isLogin ? t('login', language) : t('register', language)}
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded text-sm">
              {error}
            </div>
          )}

          {!isLogin && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    İsim *
                  </label>
                  <div className="relative">
                    <User className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder={t('firstName', language)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    {t('lastName', language)} *
                  </label>
                  <div className="relative">
                    <User className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder={t('lastName', language)}
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  {t('phone', language)} *
                </label>
                <div className="relative">
                  <Phone className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="+1 234 567 8900"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    {t('province', language)} *
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 z-10" />
                    <select
                      value={province}
                      onChange={(e) => setProvince(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none bg-white"
                      required
                    >
                      <option value="">{t('province', language)}</option>
                      {Object.keys(CANADIAN_PROVINCES).map((prov) => (
                        <option key={prov} value={prov}>{prov}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    {t('city', language)} *
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 z-10" />
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none bg-white"
                      required
                      disabled={!province}
                    >
                      <option value="">{t('city', language)}</option>
                      {availableCities.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  {t('address', language)} *
                </label>
                <div className="relative">
                  <Home className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={t('address', language)}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  {t('postalCode', language)} *
                </label>
                <div className="relative">
                  <MapPin className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value.toUpperCase())}
                    className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="A1A 1A1"
                    required
                    maxLength={7}
                  />
                </div>
              </div>
            </>
          )}

          {!isLogin && (
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                {t('language', language)} *
              </label>
              <select
                value={language}
                onChange={(e) => changeLanguage(e.target.value)}
                required
                className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="en">English</option>
                <option value="fr">Français</option>
                <option value="tr">Türkçe</option>
                <option value="es">Español</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              {t('email', language)} *
            </label>
            <div className="relative">
              <Mail className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="email@example.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              {t('password', language)} *
            </label>
            <div className="relative">
              <Lock className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="••••••••"
                minLength={8}
              />
            </div>
          </div>

          {!isLogin ? (
            <div className="flex items-center gap-2 justify-between">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 text-xs border border-gray-300"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t('uploadProfilePhoto', language)}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />
              {profilePhotoPreview && (
                <div className="w-8 h-8 rounded-full overflow-hidden border-2 border-blue-500">
                  <img src={profilePhotoPreview} alt="Preview" className="w-full h-full object-cover" />
                </div>
              )}
              <button
                type="submit"
                disabled={loading || !profilePhoto}
                className="px-4 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm"
              >
                {loading ? t('loading', language) : t('register', language)}
              </button>
            </div>
          ) : (
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm"
              >
                {loading ? t('loading', language) : t('login', language)}
              </button>
            </div>
          )}
        </form>

        <div className="px-4 pb-4 text-center">
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
            }}
            className="text-blue-600 hover:text-blue-700 text-xs"
          >
            {isLogin ? t('noAccount', language) : t('haveAccount', language)}
          </button>
        </div>
      </div>
    </div>
  );
};

export default LoginModal;
