import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Star, Send } from 'lucide-react';

const getApiUrl = () => {
  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return '/api';
  }
  return 'http://localhost:3000/api';
};

const getBaseUrl = () => {
  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return window.location.origin;
  }
  return 'http://localhost:3000';
};

const UserProfileCard = ({ userId, currentUserId, onClose }) => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [showImageModal, setShowImageModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (userId) {
      // State'leri sıfırla
      setProfile(null);
      setRating(0);
      setComment('');
      setShowImageModal(false);
      setSubmitting(false);
      setLoading(true);
      loadProfile();
    } else {
      // userId null ise state'leri temizle
      setProfile(null);
      setRating(0);
      setComment('');
      setShowImageModal(false);
      setSubmitting(false);
      setLoading(false);
    }
  }, [userId]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('userToken') || localStorage.getItem('token');
      console.log('Profil yükleniyor, userId:', userId);
      console.log('API URL:', `${getApiUrl()}/users/${userId}`);
      
      const response = await fetch(`${getApiUrl()}/users/${userId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      console.log('Response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('Profil verisi alındı:', data);
        console.log('Stats verisi:', data.stats);
        console.log('Average Rating:', data.stats?.averageRating);
        console.log('Total Ratings:', data.stats?.totalRatings);
        setProfile(data);
        if (data.userRating) {
          setRating(data.userRating.rating);
          setComment(data.userRating.comment || '');
        } else {
          // Eğer kullanıcının daha önce puanı yoksa state'leri sıfırla
          setRating(0);
          setComment('');
        }
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Bilinmeyen hata' }));
        console.error('Profil yüklenirken hata:', response.status, errorData);
        alert(errorData.error || 'Profil yüklenirken hata oluştu. Lütfen tekrar deneyin.');
        // Hata durumunda state'leri temizle ve kapat
        setProfile(null);
        setLoading(false);
        setTimeout(() => onClose(), 100);
      }
    } catch (error) {
      console.error('Profil yüklenirken hata:', error);
      alert('Profil yüklenirken hata oluştu: ' + (error.message || 'Bağlantı hatası'));
      // Hata durumunda state'leri temizle ve kapat
      setProfile(null);
      setLoading(false);
      setTimeout(() => onClose(), 100);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitRating = async () => {
    // Daha önce puan verilmişse engelle
    if (profile?.userRating) {
      alert('Bu kullanıcıya zaten puan verdiniz. Her kullanıcıya sadece bir kez puan verebilirsiniz.');
      return;
    }

    if (!rating || rating < 1 || rating > 10) {
      alert('Lütfen 1-10 arası bir puan verin');
      return;
    }

    try {
      setSubmitting(true);
      const token = localStorage.getItem('userToken') || localStorage.getItem('token');
      console.log('Puan gönderiliyor:', { userId, rating, comment });
      
      const response = await fetch(`${getApiUrl()}/users/${userId}/rate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ rating, comment: comment.trim() || null })
      });

      console.log('Puan verme response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('Puan başarıyla kaydedildi:', data);
        // Profili yeniden yükle
        await loadProfile();
        setComment('');
        alert('Puan ve yorumunuz kaydedildi');
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Bilinmeyen hata' }));
        console.error('Puan verme hatası:', response.status, errorData);
        alert(errorData.error || errorData.details || 'Puan verilirken hata oluştu');
      }
    } catch (error) {
      console.error('Puan verme hatası:', error);
      alert('Puan verilirken hata oluştu: ' + (error.message || 'Bağlantı hatası'));
    } finally {
      setSubmitting(false);
    }
  };

  const getImageUrl = (photoUrl) => {
    if (!photoUrl) return null;
    if (photoUrl.startsWith('http://') || photoUrl.startsWith('https://')) {
      return photoUrl;
    }
    return `${getBaseUrl()}${photoUrl}`;
  };

  if (!userId) {
    return null;
  }

  // Profile yüklenene kadar loading göster
  if (!profile) {
    return typeof document !== 'undefined' ? createPortal(
      <>
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-[10000]"
          onClick={onClose}
        />
        <div 
          className="fixed inset-0 z-[10001] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onClose();
            }
          }}
        >
          <div 
            className="bg-white rounded-lg shadow-xl max-w-md w-full p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center text-gray-500">
              Yükleniyor...
            </div>
          </div>
        </div>
      </>,
      document.body
    ) : null;
  }

  const photoUrl = getImageUrl(profile.user.photoUrl);
  const fullName = profile.user.fullName || profile.user.displayName || 'Kullanıcı';
  const displayName = profile.user.displayName || 'Kullanıcı';

  return typeof document !== 'undefined' ? createPortal(
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 z-[10000]"
        onClick={onClose}
      />
      
      {/* Profile Card */}
      <div 
        className="fixed inset-0 z-[10001] flex items-center justify-center p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onClose();
          }
        }}
      >
        <div 
          className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between z-10">
            <h3 className="text-lg font-semibold text-gray-800">Kullanıcı Profili</h3>
            <button
              onClick={onClose}
              className="text-gray-600 hover:text-gray-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {loading ? (
            <div className="p-8 text-center text-gray-500">
              Yükleniyor...
            </div>
          ) : (
            <div className="p-4">
              {/* Profile Photo */}
              <div className="flex justify-center mb-4">
                <div 
                  className="relative cursor-pointer"
                  onClick={() => setShowImageModal(true)}
                >
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt={displayName}
                      className="w-24 h-24 rounded-full object-cover border-4 border-gray-200 hover:border-blue-500 transition-colors"
                    />
                  ) : (
                    <div className="w-24 h-24 rounded-full bg-blue-600 flex items-center justify-center text-white text-3xl font-semibold border-4 border-gray-200 hover:border-blue-500 transition-colors">
                      {displayName[0].toUpperCase()}
                    </div>
                  )}
                </div>
              </div>

              {/* User Info */}
              <div className="text-center mb-4">
                <h4 className="text-xl font-bold text-gray-900 mb-1">
                  {fullName}
                </h4>
              </div>

              {/* Rating Stats */}
              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Star className="w-6 h-6 text-yellow-500 fill-yellow-500" />
                  <span className="text-2xl font-bold text-gray-900">
                    {profile.stats?.averageRating > 0 ? profile.stats.averageRating.toFixed(1) : '0.0'}
                  </span>
                </div>
                <p className="text-center text-sm text-gray-600 mb-2">
                  {profile.stats?.totalRatings || 0} değerlendirme
                </p>
                <div className="flex items-center justify-center gap-1.5 mt-3 pt-3 border-t border-gray-200">
                  <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                  <p className="text-center text-base font-bold text-gray-900">
                    Toplam: {profile.stats?.totalScore || 0} puan
                  </p>
                </div>
              </div>

              {/* Rate and Comment Form */}
              {currentUserId !== userId && (
                <div className="border-t border-gray-200 pt-4 mb-4">
                  {profile.userRating ? (
                    // Daha önce puan verilmişse
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Star className="w-5 h-5 text-yellow-600 fill-yellow-600" />
                        <h5 className="text-sm font-semibold text-yellow-800">Daha Önce Puan Verdiniz</h5>
                      </div>
                      <p className="text-sm text-yellow-700 mb-2">
                        Bu kullanıcıya <span className="font-semibold">{profile.userRating.rating}/10</span> puan verdiniz.
                      </p>
                      {profile.userRating.comment && (
                        <div className="mt-2">
                          <p className="text-xs text-yellow-600 font-medium mb-1">Yorumunuz:</p>
                          <p className="text-sm text-yellow-700 bg-white rounded p-2 border border-yellow-200">
                            {profile.userRating.comment}
                          </p>
                        </div>
                      )}
                      <p className="text-xs text-yellow-600 mt-2">
                        Her kullanıcıya sadece bir kez puan verebilirsiniz.
                      </p>
                    </div>
                  ) : (
                    // Daha önce puan verilmemişse
                    <>
                      <h5 className="text-sm font-semibold text-gray-800 mb-3">Puan Verin (1-10)</h5>
                      
                      {/* Number Rating */}
                      <div className="flex items-center gap-1 mb-3 flex-nowrap">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                          <button
                            key={num}
                            onClick={() => setRating(num)}
                            className={`w-8 h-8 rounded-full text-xs font-semibold transition-colors focus:outline-none flex-shrink-0 ${
                              rating === num
                                ? 'bg-green-500 text-white'
                                : num <= rating
                                ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                          >
                            {num}
                          </button>
                        ))}
                      </div>
                      {rating > 0 && (
                        <p className="text-sm text-gray-600 mb-3">
                          Seçilen puan: <span className="font-semibold">{rating}/10</span>
                        </p>
                      )}

                      {/* Comment */}
                      <textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Yorumunuzu yazın (isteğe bağlı)..."
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 mb-3 resize-none"
                        rows="3"
                      />

                      <button
                        onClick={handleSubmitRating}
                        disabled={!rating || submitting}
                        className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        <Send className="w-4 h-4" />
                        {submitting ? 'Kaydediliyor...' : 'Puan Ver'}
                      </button>
                    </>
                  )}
                </div>
              )}

              {/* Comments */}
              {profile.comments && profile.comments.length > 0 && (
                <div className="border-t border-gray-200 pt-4">
                  <h5 className="text-sm font-semibold text-gray-800 mb-3">Yorumlar</h5>
                  <div className="space-y-3">
                    {profile.comments.map((commentItem) => (
                      <div key={commentItem.id} className="bg-gray-50 rounded-lg p-3">
                        <div className="flex items-center gap-2 mb-2">
                          {commentItem.rater.photo ? (
                            <img
                              src={getImageUrl(commentItem.rater.photo)}
                              alt={commentItem.rater.name}
                              className="w-8 h-8 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-semibold">
                              {commentItem.rater.name[0].toUpperCase()}
                            </div>
                          )}
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-800">
                              {commentItem.rater.name}
                            </p>
                            <div className="flex items-center gap-1">
                              <span className="text-sm font-semibold text-blue-600">
                                {commentItem.rating}/10
                              </span>
                              <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                            </div>
                          </div>
                        </div>
                        {commentItem.comment && (
                          <p className="text-sm text-gray-700">{commentItem.comment}</p>
                        )}
                        <p className="text-xs text-gray-500 mt-2">
                          {new Date(commentItem.createdAt).toLocaleDateString('tr-TR')}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Image Modal */}
      {showImageModal && photoUrl && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-90 z-[10002] flex items-center justify-center p-4"
          onClick={() => setShowImageModal(false)}
        >
          <button
            onClick={() => setShowImageModal(false)}
            className="absolute top-4 right-4 text-white hover:text-gray-300 z-10"
          >
            <X className="w-8 h-8" />
          </button>
          <img
            src={photoUrl}
            alt={fullName}
            className="max-w-full max-h-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>,
    document.body
  ) : null;
};

export default UserProfileCard;

