import React from 'react';
import { CheckCircle, XCircle, Info, AlertCircle } from 'lucide-react';

const Alert = ({ message, onClose, type = 'error' }) => {
  if (!message) return null;

  const getColors = () => {
    switch (type) {
      case 'success':
        return {
          bg: '#87CEEB', // Açık buz mavisi
          border: '#3B82F6',
          icon: CheckCircle,
          iconColor: '#3B82F6'
        };
      case 'warning':
        return {
          bg: '#FFE4B5', // Açık turuncu
          border: '#F59E0B',
          icon: AlertCircle,
          iconColor: '#F59E0B'
        };
      case 'info':
        return {
          bg: '#87CEEB', // Açık buz mavisi
          border: '#3B82F6',
          icon: Info,
          iconColor: '#3B82F6'
        };
      default: // error
        return {
          bg: '#FFB6C1', // Açık pembe/kırmızı
          border: '#EF4444',
          icon: XCircle,
          iconColor: '#EF4444'
        };
    }
  };

  const colors = getColors();
  const Icon = colors.icon;

  return (
    <div 
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      style={{
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        backdropFilter: 'blur(4px)'
      }}
      onClick={onClose}
    >
      <div 
        className="relative rounded-2xl p-4 max-w-xs w-full mx-4"
        style={{
          backgroundColor: colors.bg,
          border: `2px solid ${colors.border}`,
          boxShadow: `
            0 25px 50px -12px rgba(0, 0, 0, 0.4),
            0 0 0 1px rgba(255, 255, 255, 0.3) inset,
            0 1px 3px rgba(0, 0, 0, 0.1) inset,
            0 -2px 8px rgba(74, 144, 226, 0.2) inset,
            0 4px 16px rgba(0, 0, 0, 0.2)
          `,
          transform: 'perspective(1000px) rotateX(2deg) translateY(-5px) scale(0.72)',
          transition: 'transform 0.3s ease, box-shadow 0.3s ease',
        }}
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'perspective(1000px) rotateX(1deg) translateY(-8px) scale(0.74)';
          e.currentTarget.style.boxShadow = `
            0 30px 60px -12px rgba(0, 0, 0, 0.5),
            0 0 0 1px rgba(255, 255, 255, 0.4) inset,
            0 1px 3px rgba(0, 0, 0, 0.1) inset,
            0 -2px 12px rgba(74, 144, 226, 0.3) inset,
            0 6px 20px rgba(0, 0, 0, 0.3)
          `;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'perspective(1000px) rotateX(2deg) translateY(-5px) scale(0.72)';
          e.currentTarget.style.boxShadow = `
            0 25px 50px -12px rgba(0, 0, 0, 0.4),
            0 0 0 1px rgba(255, 255, 255, 0.3) inset,
            0 1px 3px rgba(0, 0, 0, 0.1) inset,
            0 -2px 8px rgba(74, 144, 226, 0.2) inset,
            0 4px 16px rgba(0, 0, 0, 0.2)
          `;
        }}
      >
        <div className="text-center">
          <Icon className="w-10 h-10 mx-auto mb-3" style={{ color: colors.iconColor }} />
          <h3 
            className="text-lg font-extrabold mb-2"
            style={{ color: '#111827', fontSize: '18px', fontWeight: 900 }}
          >
            {type === 'error' ? 'Hata' : type === 'success' ? 'Başarılı' : type === 'warning' ? 'Uyarı' : 'Bilgi'}
          </h3>
          <p 
            className="mb-4 text-xs leading-relaxed font-semibold"
            style={{ color: '#1F2937', fontSize: '13px', fontWeight: 600 }}
          >
            {message}
          </p>
          <button
            onClick={onClose}
            className="px-4 py-2 text-white rounded-lg font-bold transition-all duration-200 shadow-lg hover:shadow-xl text-sm"
            style={{
              backgroundColor: colors.border,
              boxShadow: `0 4px 12px ${colors.border}40`,
              fontSize: '13px',
              fontWeight: 700
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.boxShadow = `0 6px 16px ${colors.border}60`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.boxShadow = `0 4px 12px ${colors.border}40`;
            }}
          >
            Tamam
          </button>
        </div>
      </div>
    </div>
  );
};

export default Alert;

