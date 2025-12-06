import React from 'react';
import { CheckCircle, XCircle } from 'lucide-react';

const ConfirmModal = ({ 
  isOpen, 
  title = 'Onay', 
  message, 
  confirmText = 'Tamam', 
  cancelText = 'İptal',
  onConfirm, 
  onCancel,
  type = 'confirm' // 'confirm', 'warning', 'danger'
}) => {
  if (!isOpen || !message) return null;

  // ESC tuşu ile kapat
  React.useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && onCancel) {
        onCancel();
      }
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen, onCancel]);

  const getColors = () => {
    switch (type) {
      case 'warning':
        return {
          bg: '#FFE4B5', // Açık turuncu
          border: '#FFA500',
          confirmBg: '#FF8C00',
          confirmHover: '#FF7F00'
        };
      case 'danger':
        return {
          bg: '#FFB6C1', // Açık pembe/kırmızı
          border: '#FF6B6B',
          confirmBg: '#EF4444',
          confirmHover: '#DC2626'
        };
      default:
        return {
          bg: '#B0E0E6', // Buz mavisi (Powder Blue)
          border: '#5F9EA0', // Cadet Blue
          confirmBg: '#4682B4', // Steel Blue
          confirmHover: '#4169E1' // Royal Blue
        };
    }
  };

  const colors = getColors();

  return (
    <div 
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      style={{
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        backdropFilter: 'blur(4px)'
      }}
      onClick={onCancel}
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
          transform: 'perspective(1000px) rotateX(2deg) translateY(-5px) scale(0.94)',
          transition: 'transform 0.3s ease, box-shadow 0.3s ease',
        }}
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'perspective(1000px) rotateX(1deg) translateY(-8px) scale(0.96)';
          e.currentTarget.style.boxShadow = `
            0 30px 60px -12px rgba(0, 0, 0, 0.5),
            0 0 0 1px rgba(255, 255, 255, 0.4) inset,
            0 1px 3px rgba(0, 0, 0, 0.1) inset,
            0 -2px 12px rgba(74, 144, 226, 0.3) inset,
            0 6px 20px rgba(0, 0, 0, 0.3)
          `;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'perspective(1000px) rotateX(2deg) translateY(-5px) scale(0.94)';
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
          {type === 'danger' ? (
            <XCircle className="w-10 h-10 mx-auto mb-3 text-red-600" />
          ) : (
            <CheckCircle className="w-10 h-10 mx-auto mb-3 text-blue-600" />
          )}
          <h3 
            className="text-lg font-extrabold mb-2"
            style={{ color: '#111827', fontSize: '18px', fontWeight: 900 }}
          >
            {title}
          </h3>
          <p 
            className="mb-4 text-xs leading-relaxed font-semibold"
            style={{ color: '#1F2937', fontSize: '13px', fontWeight: 600 }}
          >
            {message}
          </p>
          <div className="flex gap-2 justify-center">
            {onCancel && (
              <button
                onClick={onCancel}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg font-bold transition-all duration-200 shadow-md text-sm"
                style={{
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
                  fontSize: '13px',
                  fontWeight: 700
                }}
              >
                {cancelText}
              </button>
            )}
            <button
              onClick={onConfirm}
              className="px-4 py-2 text-white rounded-lg font-bold transition-all duration-200 shadow-lg hover:shadow-xl text-sm"
              style={{
                backgroundColor: colors.confirmBg,
                boxShadow: `0 4px 12px rgba(59, 130, 246, 0.4)`,
                fontSize: '13px',
                fontWeight: 700
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = colors.confirmHover;
                e.currentTarget.style.boxShadow = `0 6px 16px rgba(59, 130, 246, 0.5)`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = colors.confirmBg;
                e.currentTarget.style.boxShadow = `0 4px 12px rgba(59, 130, 246, 0.4)`;
              }}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;

