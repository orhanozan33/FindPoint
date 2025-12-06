import React from 'react';
import ListingCard from './ListingCard';
import { useLanguage } from '../../contexts/LanguageContext';
import { t } from '../../utils/translations';

const ListingGrid = ({ listings, onListingClick, loading }) => {
  const { language } = useLanguage();
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">{t('loading', language)}</p>
        </div>
      </div>
    );
  }

  if (listings.length === 0) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <p className="text-6xl mb-4">📭</p>
          <p className="text-xl text-gray-600">{t('noListings', language)}</p>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-2 sm:gap-4 p-2 sm:p-4 w-full overflow-x-hidden listing-grid"
    >
      {listings.map((listing) => (
        <div key={listing.id} className="w-full aspect-square">
          <ListingCard
            listing={listing}
            onClick={onListingClick}
          />
        </div>
      ))}
    </div>
  );
};

export default ListingGrid;

