import React, { useState, useEffect } from 'react';
import { X, ShoppingCart, CheckCircle } from 'lucide-react';
import { createOrder } from '../../services/api';
import Alert from '../Alert';
import { useLanguage } from '../../contexts/LanguageContext';
import { t } from '../../utils/translations';

const OrderModal = ({ isOpen, onClose, listing, currentUser, selectedItems = [], quantities = {}, orderNote = '', onSuccess }) => {
  const { language } = useLanguage();
  // Menü öğelerini sipariş için hazırla
  const menuItems = listing?.details?.businessData?.menuItems || [];
  
  // Seçili öğeleri orderData formatına çevir
  const initialItems = selectedItems.map(item => {
    const itemId = item.id || item.name;
    const qty = quantities[itemId] || 1;
    return {
      id: itemId,
      name: item.name,
      price: parseFloat(item.price || 0),
      quantity: qty
    };
  });
  
  const initialTotal = initialItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  
  const [orderData, setOrderData] = useState({
    items: initialItems,
    notes: orderNote,
    totalAmount: parseFloat(initialTotal.toFixed(2)),
    address: '',
    phone: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // Props değiştiğinde orderData'yı güncelle
  useEffect(() => {
    const newItems = selectedItems.map(item => {
      const itemId = item.id || item.name;
      const qty = quantities[itemId] || 1;
      return {
        id: itemId,
        name: item.name,
        price: parseFloat(item.price || 0),
        quantity: qty
      };
    });
    const newTotal = newItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    setOrderData(prev => ({
      items: newItems,
      notes: orderNote,
      totalAmount: parseFloat(newTotal.toFixed(2)),
      address: prev.address || '',
      phone: prev.phone || ''
    }));
  }, [selectedItems, quantities, orderNote]);

  const handleItemChange = (itemId, quantity) => {
    const item = menuItems.find(m => (m.id || menuItems.indexOf(m)) === itemId);
    if (!item) return;

    setOrderData(prev => {
      const existingIndex = prev.items.findIndex(i => i.id === itemId);
      let newItems = [...prev.items];

      if (quantity > 0) {
        if (existingIndex >= 0) {
          newItems[existingIndex] = { ...newItems[existingIndex], quantity };
        } else {
          newItems.push({
            id: itemId,
            name: item.name,
            price: parseFloat(item.price || 0),
            quantity
          });
        }
      } else {
        newItems = newItems.filter(i => i.id !== itemId);
      }

      const totalAmount = newItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

      return {
        ...prev,
        items: newItems,
        totalAmount: parseFloat(totalAmount.toFixed(2))
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (orderData.items.length === 0) {
      setError(t('pleaseSelectAtLeastOneProduct', language));
      return;
    }

    if (!orderData.address || !orderData.address.trim()) {
      setError(t('pleaseEnterDeliveryAddress', language));
      return;
    }

    if (!orderData.phone || !orderData.phone.trim()) {
      setError(t('pleaseEnterPhoneNumber', language));
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await createOrder({
        listingId: listing.id,
        orderData: orderData.items,
        notes: orderData.notes,
        totalAmount: orderData.totalAmount,
        address: orderData.address.trim(),
        phone: orderData.phone.trim()
      });

      setSuccessMessage(t('orderCreatedSuccessfully', language));
      setError(null);
      
      // Parent component'e başarı bildir
      if (onSuccess) {
        onSuccess(t('orderPlacedSuccessfully', language));
      }
      
      // 2 saniye sonra modal'ı kapat
      setTimeout(() => {
        onClose();
        setOrderData({ items: [], notes: '', totalAmount: 0, address: '', phone: '' });
        setSuccessMessage(null);
      }, 2000);
    } catch (error) {
      setError(error.response?.data?.error || t('orderCreationFailed', language));
      setSuccessMessage(null);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-blue-600" />
            {t('placeOrder', language)}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-4 bg-green-50 border-2 border-green-400 rounded-lg">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0" />
                <div className="flex-1">
                  <h4 className="font-bold text-green-900 mb-1">{t('success', language)}!</h4>
                  <p className="text-sm text-green-700">{successMessage}</p>
                </div>
              </div>
            </div>
          )}

          {/* Menü Öğeleri */}
          {menuItems.length > 0 ? (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">{t('menu', language)}</h3>
              <div className="space-y-3">
                {menuItems.map((item, idx) => {
                  const itemId = item.id || idx;
                  const currentItem = orderData.items.find(i => i.id === itemId);
                  const quantity = currentItem?.quantity || 0;

                  return (
                    <div key={itemId} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start gap-4">
                        {item.imageUrl && (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="w-20 h-20 object-cover rounded"
                          />
                        )}
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900">{item.name}</h4>
                          {item.description && (
                            <p className="text-sm text-gray-600 mt-1">{item.description}</p>
                          )}
                          <p className="text-lg font-bold text-blue-600 mt-2">
                            ${parseFloat(item.price || 0).toFixed(2)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleItemChange(itemId, Math.max(0, quantity - 1))}
                            className="w-8 h-8 rounded-full border border-gray-300 hover:bg-gray-100 flex items-center justify-center"
                          >
                            -
                          </button>
                          <span className="w-12 text-center font-semibold">{quantity}</span>
                          <button
                            type="button"
                            onClick={() => handleItemChange(itemId, quantity + 1)}
                            className="w-8 h-8 rounded-full border border-gray-300 hover:bg-gray-100 flex items-center justify-center"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mb-6 p-4 bg-gray-50 rounded-lg text-center text-gray-600">
              {t('menuNotFound', language)}
            </div>
          )}

          {/* Adres */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('deliveryAddress', language)} <span className="text-red-500">*</span>
            </label>
            <textarea
              value={orderData.address}
              onChange={(e) => setOrderData({ ...orderData, address: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
              placeholder={t('enterFullAddress', language)}
              required
            />
          </div>

          {/* Telefon */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('phoneNumber', language)} <span className="text-red-500">*</span>
            </label>
            <input
              type="tel"
              value={orderData.phone}
              onChange={(e) => setOrderData({ ...orderData, phone: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder={t('phoneNumberPlaceholder', language)}
              required
            />
          </div>

          {/* Notlar */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('notes', language)} ({t('optional', language)})
            </label>
            <textarea
              value={orderData.notes}
              onChange={(e) => setOrderData({ ...orderData, notes: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
              placeholder={t('orderNotesPlaceholder', language)}
            />
          </div>

          {/* Toplam */}
          {orderData.items.length > 0 && (
            <div className="mb-6 p-4 bg-blue-50 rounded-lg">
              <div className="flex items-center justify-between">
                <span className="text-lg font-semibold text-gray-800">{t('total', language)}:</span>
                <span className="text-2xl font-bold text-blue-600">
                  ${orderData.totalAmount.toFixed(2)} CAD
                </span>
              </div>
            </div>
          )}

          {/* Butonlar */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
            >
              {t('cancel', language)}
            </button>
            <button
              type="submit"
              disabled={loading || orderData.items.length === 0 || !orderData.address.trim() || !orderData.phone.trim()}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? t('sending', language) : t('placeOrder', language)}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default OrderModal;

