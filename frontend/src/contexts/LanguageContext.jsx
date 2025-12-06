import React, { createContext, useContext, useState, useEffect } from 'react';
import { getCurrentUser } from '../services/authApi';

const LanguageContext = createContext();

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    // localStorage'dan dil tercihini yükle
    const savedLang = localStorage.getItem('userLanguage');
    return savedLang || 'en';
  });
  const [loading, setLoading] = useState(true);

  // Kullanıcı giriş yaptığında dilini yükle
  useEffect(() => {
    const loadUserLanguage = async () => {
      try {
        const token = localStorage.getItem('userToken');
        if (token) {
          try {
            const user = await getCurrentUser();
            console.log('🔍 LanguageContext - User data:', user);
            if (user && user.language) {
              console.log('✅ LanguageContext - Setting language from user:', user.language);
              setLanguage(user.language);
              localStorage.setItem('userLanguage', user.language);
            } else {
              console.warn('⚠️ LanguageContext - User language not found, using localStorage or default');
              const savedLang = localStorage.getItem('userLanguage');
              if (savedLang) {
                setLanguage(savedLang);
              }
            }
          } catch (userError) {
            console.error('❌ LanguageContext - Error getting user:', userError);
            // Kullanıcı bilgisi alınamazsa localStorage'dan yükle
            const savedLang = localStorage.getItem('userLanguage');
            if (savedLang) {
              setLanguage(savedLang);
            }
          }
        } else {
          // Token yoksa localStorage'dan yükle
          const savedLang = localStorage.getItem('userLanguage');
          if (savedLang) {
            setLanguage(savedLang);
          }
        }
      } catch (error) {
        console.error('Error loading user language:', error);
      } finally {
        setLoading(false);
      }
    };
    loadUserLanguage();
  }, []);

  // localStorage'dan dil değişikliklerini dinle (profil güncellendiğinde)
  useEffect(() => {
    const handleStorageChange = () => {
      const savedLang = localStorage.getItem('userLanguage');
      if (savedLang && savedLang !== language) {
        setLanguage(savedLang);
      }
    };
    
    // localStorage değişikliklerini dinle
    window.addEventListener('storage', handleStorageChange);
    
    // Custom event ile profil güncellemelerini dinle
    window.addEventListener('languageUpdated', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('languageUpdated', handleStorageChange);
    };
  }, [language]);

  const changeLanguage = (newLanguage) => {
    setLanguage(newLanguage);
    localStorage.setItem('userLanguage', newLanguage);
    // Dil değiştiğinde sayfayı yenile (çevirilerin uygulanması için)
    window.dispatchEvent(new Event('languageChanged'));
  };

  return (
    <LanguageContext.Provider value={{ language, changeLanguage, loading }}>
      {children}
    </LanguageContext.Provider>
  );
};

