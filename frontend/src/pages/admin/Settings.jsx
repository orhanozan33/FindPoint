import React, { useState, useEffect } from 'react';
import { Shield, Lock, History, Save } from 'lucide-react';
import { 
  getSecuritySettings, 
  updateSecuritySetting, 
  changeAdminPassword,
  getLoginHistory 
} from '../../services/adminApi';

const AdminSettings = () => {
  const [settings, setSettings] = useState([]);
  const [loginHistory, setLoginHistory] = useState([]);
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadSettings();
    loadLoginHistory();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const data = await getSecuritySettings();
      setSettings(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Ayarlar yüklenirken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const loadLoginHistory = async () => {
    try {
      const data = await getLoginHistory();
      setLoginHistory(data);
    } catch (err) {
      console.error('Login history error:', err);
    }
  };

  const handleSettingChange = async (key, value) => {
    try {
      setSaving(true);
      setError('');
      await updateSecuritySetting(key, value);
      setSettings(settings.map(s => s.key === key ? { ...s, value } : s));
      setSuccess('Ayar güncellendi');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Ayar güncellenirken hata oluştu');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError('Yeni şifreler eşleşmiyor');
      return;
    }

    if (passwordForm.newPassword.length < 8) {
      setError('Şifre en az 8 karakter olmalı');
      return;
    }

    try {
      setSaving(true);
      await changeAdminPassword(passwordForm.oldPassword, passwordForm.newPassword);
      setSuccess('Şifre başarıyla değiştirildi');
      setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setError(err.response?.data?.error || 'Şifre değiştirilirken hata oluştu');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Shield className="w-8 h-8 text-purple-600" />
        <h1 className="text-3xl font-bold text-gray-800">Güvenlik Ayarları</h1>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Güvenlik Ayarları */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Güvenlik Ayarları</h2>
          <div className="space-y-4">
            {settings.map((setting) => (
              <div key={setting.key}>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {setting.description || setting.key}
                </label>
                {setting.key === 'require_strong_password' || setting.key === 'enable_2fa' || setting.key === 'enable_rate_limiting' ? (
                  <select
                    value={setting.value}
                    onChange={(e) => handleSettingChange(setting.key, e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={saving}
                  >
                    <option value="true">Aktif</option>
                    <option value="false">Pasif</option>
                  </select>
                ) : (
                  <input
                    type={setting.key.includes('password') ? 'password' : 'text'}
                    value={setting.value}
                    onChange={(e) => handleSettingChange(setting.key, e.target.value)}
                    onBlur={(e) => handleSettingChange(setting.key, e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={saving}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Şifre Değiştirme */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Şifre Değiştir</h2>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Eski Şifre
              </label>
              <input
                type="password"
                value={passwordForm.oldPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Yeni Şifre
              </label>
              <input
                type="password"
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
                minLength={8}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Yeni Şifre (Tekrar)
              </label>
              <input
                type="password"
                value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
                minLength={8}
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Kaydediliyor...' : 'Şifreyi Değiştir'}
            </button>
          </form>
        </div>
      </div>

      {/* Giriş Geçmişi */}
      <div className="mt-6 bg-white rounded-lg shadow p-6">
        <div className="flex items-center gap-2 mb-4">
          <History className="w-5 h-5 text-blue-600" />
          <h2 className="text-xl font-bold text-gray-800">Giriş Geçmişi</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                  Kullanıcı
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                  Email
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                  IP Adresi
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                  Durum
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                  Tarih
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loginHistory.map((entry) => (
                <tr key={entry.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2 text-sm text-gray-900">
                    {entry.display_name || entry.email || 'Bilinmiyor'}
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-900">{entry.email}</td>
                  <td className="px-4 py-2 text-sm text-gray-900">{entry.ip_address || '-'}</td>
                  <td className="px-4 py-2 text-sm">
                    <span
                      className={`px-2 py-1 rounded text-xs font-semibold ${
                        entry.success
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {entry.success ? 'Başarılı' : 'Başarısız'}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-900">
                    {new Date(entry.created_at).toLocaleString('tr-TR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loginHistory.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              Henüz giriş geçmişi yok
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;
