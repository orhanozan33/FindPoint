import { query, getSchema } from '../database.js';

const schema = getSchema();

// Çeviri getir (source_text tabanlı)
export async function getTranslation(sourceText, sourceLang, targetLang) {
  if (!sourceText || !sourceLang || !targetLang || sourceLang === targetLang) {
    return null;
  }

  try {
    const result = await query(
      `SELECT translated_text FROM ${schema}.translations 
       WHERE source_text = $1 AND source_lang = $2 AND target_lang = $3 
       LIMIT 1`,
      [sourceText, sourceLang, targetLang]
    );

    if (result.rows.length > 0) {
      return result.rows[0].translated_text;
    }
  } catch (error) {
    console.error('❌ Çeviri getirme hatası:', error.message);
  }

  return null;
}

// Toplu çeviri getir
export async function getTranslationsBatch(texts, sourceLang, targetLang) {
  if (!texts || !Array.isArray(texts) || texts.length === 0 || sourceLang === targetLang) {
    return {};
  }

  const translationMap = {};
  
  try {
    // Çok fazla metin varsa parçalara böl (PostgreSQL limiti için)
    const maxBatchSize = 100;
    const batches = [];
    for (let i = 0; i < texts.length; i += maxBatchSize) {
      batches.push(texts.slice(i, i + maxBatchSize));
    }

    for (const batch of batches) {
      try {
        // Placeholder'ları oluştur
        const placeholders = batch.map((_, i) => `($${i * 3 + 1}, $${i * 3 + 2}, $${i * 3 + 3})`).join(', ');
        const params = batch.flatMap(text => [text, sourceLang, targetLang]);

        const result = await query(
          `SELECT source_text, translated_text 
           FROM ${schema}.translations 
           WHERE (source_text, source_lang, target_lang) IN (VALUES ${placeholders})`,
          params
        );

        result.rows.forEach(row => {
          translationMap[row.source_text] = row.translated_text;
        });
      } catch (batchError) {
        console.error('❌ Batch çeviri hatası:', batchError.message);
        // Batch hatası olsa bile devam et
        continue;
      }
    }
  } catch (error) {
    console.error('❌ Toplu çeviri getirme hatası:', error.message);
  }

  return translationMap;
}

// Listing'i çevirilerle zenginleştir
export async function enrichListingWithTranslations(listing, targetLang = 'en') {
  if (!listing || targetLang === 'tr') {
    return listing;
  }

  const enriched = { ...listing };

  // Title çevirisi
  if (listing.title) {
    const translatedTitle = await getTranslation(listing.title, 'tr', targetLang);
    if (translatedTitle) {
      enriched.title = translatedTitle;
    }
  }

  // Description çevirisi
  if (listing.description) {
    const translatedDesc = await getTranslation(listing.description, 'tr', targetLang);
    if (translatedDesc) {
      enriched.description = translatedDesc;
    }
  }

  // Category name çevirisi
  if (listing.category_name) {
    const translatedCategory = await getTranslation(listing.category_name, 'tr', targetLang);
    if (translatedCategory) {
      enriched.category_name = translatedCategory;
    }
  }

  // Subcategory çevirisi
  if (listing.subcategory) {
    const translatedSubcategory = await getTranslation(listing.subcategory, 'tr', targetLang);
    if (translatedSubcategory) {
      enriched.subcategory = translatedSubcategory;
    }
  }

  // Business name çevirisi
  if (listing.business_name) {
    const translatedBusinessName = await getTranslation(listing.business_name, 'tr', targetLang);
    if (translatedBusinessName) {
      enriched.business_name = translatedBusinessName;
    }
  }

  // Business type çevirisi
  if (listing.business_type) {
    const translatedBusinessType = await getTranslation(listing.business_type, 'tr', targetLang);
    if (translatedBusinessType) {
      enriched.business_type = translatedBusinessType;
    }
  }

  return enriched;
}

// Toplu listing'leri çevirilerle zenginleştir
export async function enrichListingsWithTranslations(listings, targetLang = 'en') {
  // Güvenlik kontrolleri
  if (!listings) {
    console.warn('⚠️ enrichListingsWithTranslations: listings null/undefined');
    return [];
  }
  
  if (!Array.isArray(listings)) {
    console.warn('⚠️ enrichListingsWithTranslations: listings array değil');
    return listings;
  }
  
  if (targetLang === 'tr') {
    return listings;
  }

  // Boş array ise direkt döndür
  if (listings.length === 0) {
    return listings;
  }

  try {
    // Tüm unique text'leri topla
    const textsToTranslate = new Set();
    listings.forEach(listing => {
      if (listing && typeof listing === 'object') {
        // Title
        if (listing.title && typeof listing.title === 'string' && listing.title.trim()) {
          textsToTranslate.add(listing.title.trim());
        }
        // Description (kısa olanlar)
        if (listing.description && typeof listing.description === 'string') {
          const desc = listing.description.trim();
          if (desc.length > 0 && desc.length < 1000) {
            textsToTranslate.add(desc);
          }
        }
        // Category name
        if (listing.category_name && typeof listing.category_name === 'string' && listing.category_name.trim()) {
          textsToTranslate.add(listing.category_name.trim());
        }
        // Subcategory name
        if (listing.subcategory && typeof listing.subcategory === 'string' && listing.subcategory.trim()) {
          textsToTranslate.add(listing.subcategory.trim());
        }
        // Business name
        if (listing.business_name && typeof listing.business_name === 'string' && listing.business_name.trim()) {
          textsToTranslate.add(listing.business_name.trim());
        }
        // Business type
        if (listing.business_type && typeof listing.business_type === 'string' && listing.business_type.trim()) {
          textsToTranslate.add(listing.business_type.trim());
        }
      }
    });

    // Eğer çevrilecek metin yoksa direkt döndür
    if (textsToTranslate.size === 0) {
      return listings;
    }

    // Toplu çeviri getir (timeout ile)
    const translationMap = await Promise.race([
      getTranslationsBatch(Array.from(textsToTranslate), 'tr', targetLang),
      new Promise((resolve) => setTimeout(() => resolve({}), 5000)) // 5 saniye timeout
    ]);

    // Listing'leri zenginleştir
    const enriched = listings.map(listing => {
      if (!listing || typeof listing !== 'object') {
        return listing;
      }
      
      const enrichedListing = { ...listing };
      
      if (listing.title && translationMap[listing.title.trim()]) {
        enrichedListing.title = translationMap[listing.title.trim()];
      }
      
      if (listing.description && listing.description.trim() && translationMap[listing.description.trim()]) {
        enrichedListing.description = translationMap[listing.description.trim()];
      }
      
      if (listing.category_name && translationMap[listing.category_name.trim()]) {
        enrichedListing.category_name = translationMap[listing.category_name.trim()];
      }
      
      if (listing.subcategory && translationMap[listing.subcategory.trim()]) {
        enrichedListing.subcategory = translationMap[listing.subcategory.trim()];
      }
      
      if (listing.business_name && translationMap[listing.business_name.trim()]) {
        enrichedListing.business_name = translationMap[listing.business_name.trim()];
      }
      
      if (listing.business_type && translationMap[listing.business_type.trim()]) {
        enrichedListing.business_type = translationMap[listing.business_type.trim()];
      }
      
      return enrichedListing;
    });

    return enriched;
  } catch (error) {
    console.error('❌ enrichListingsWithTranslations hatası:', error);
    console.error('❌ Error stack:', error.stack);
    // Hata durumunda orijinal listings'i döndür
    return listings;
  }
}

// Ana kategori statik çevirileri
const CATEGORY_STATIC_TRANSLATIONS = {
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

// Category'leri çevirilerle zenginleştir
export async function enrichCategoriesWithTranslations(categories, targetLang = 'en') {
  if (!categories || !Array.isArray(categories) || targetLang === 'tr') {
    return categories;
  }

  // Önce statik çevirilere bak
  const enrichedCategories = categories.map(category => {
    const enriched = { ...category };
    if (category.name && CATEGORY_STATIC_TRANSLATIONS[targetLang] && CATEGORY_STATIC_TRANSLATIONS[targetLang][category.name]) {
      enriched.name = CATEGORY_STATIC_TRANSLATIONS[targetLang][category.name];
      return enriched;
    }
    return enriched;
  });

  // Statik çeviri bulunmayan kategoriler için veritabanından çeviri ara
  const categoryNames = categories
    .filter(cat => {
      // Statik çevirisi olmayan kategorileri al
      return cat.name && (!CATEGORY_STATIC_TRANSLATIONS[targetLang] || !CATEGORY_STATIC_TRANSLATIONS[targetLang][cat.name]);
    })
    .map(cat => cat.name)
    .filter(Boolean);

  if (categoryNames.length > 0) {
    const translationMap = await getTranslationsBatch(categoryNames, 'tr', targetLang);
    
    return enrichedCategories.map((category, index) => {
      // Statik çeviri varsa onu kullan, yoksa veritabanından gelen çeviriyi kullan
      if (category.name === categories[index].name && translationMap[category.name]) {
        category.name = translationMap[category.name];
      }
      return category;
    });
  }

  return enrichedCategories;
}

