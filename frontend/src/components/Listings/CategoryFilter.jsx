import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { t } from '../../utils/translations';
import { translateCategories } from '../../utils/translateContent';

const CategoryFilter = ({ categories, selectedCategory, onCategoryChange }) => {
  const { language } = useLanguage();
  const [translatedCategories, setTranslatedCategories] = useState(categories || []);
  
  useEffect(() => {
    const translate = async () => {
      if (categories && categories.length > 0) {
        const translated = await translateCategories(categories, language);
        setTranslatedCategories(translated);
      }
    };
    translate();
  }, [categories, language]);
  return (
    <div className="bg-gray-200 border-b border-gray-400 sticky top-0 z-10 w-full overflow-x-hidden">
      <div className="px-2 sm:px-4 py-2 overflow-x-auto overflow-y-hidden">
        <div className="flex gap-1.5 min-w-max">
          <button
            onClick={() => onCategoryChange(null)}
            className={`px-2.5 py-1 text-sm rounded-full font-medium transition-colors whitespace-nowrap ${
              !selectedCategory
                ? 'bg-blue-500 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {t('all', language)}
          </button>
          {translatedCategories.map((category) => (
            <button
              key={category.id}
              onClick={() => onCategoryChange(category.slug)}
              className={`px-2.5 py-1 text-sm rounded-full font-medium transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                selectedCategory === category.slug
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <span className="text-base">{category.icon}</span>
              <span>{category.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CategoryFilter;
