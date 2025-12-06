import React from 'react';
import { X } from 'lucide-react';

const StreetViewModal = ({ location, onClose }) => {
  if (!location) return null;

  const { lat, lng } = location;
  const streetViewUrl = `https://www.google.com/maps?q=&layer=c&cbll=${lat},${lng}&cbp=11,0,0,0,0&output=svembed`;

  return (
    <div className="fixed inset-0 bg-black z-[2000]">
      <div className="relative w-full h-full">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 bg-white/90 hover:bg-white rounded-full shadow-lg transition-colors"
        >
          <X size={24} className="text-gray-800" />
        </button>
        <iframe
          src={streetViewUrl}
          width="100%"
          height="100%"
          allowFullScreen
          loading="lazy"
          title="Street View"
          className="w-full h-full"
        />
      </div>
    </div>
  );
};

export default StreetViewModal;

