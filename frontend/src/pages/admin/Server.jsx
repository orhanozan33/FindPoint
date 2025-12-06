import React, { useState, useEffect } from 'react';
import { Server, RefreshCw, Power, Activity, Cpu, HardDrive } from 'lucide-react';
import { getServerStatus, restartServer, stopServer } from '../../services/adminApi';

const AdminServer = () => {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadStatus();
    const interval = setInterval(loadStatus, 5000); // Her 5 saniyede bir güncelle
    return () => clearInterval(interval);
  }, []);

  const loadStatus = async () => {
    try {
      const data = await getServerStatus();
      setStatus(data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Sunucu durumu alınırken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const handleRestart = async () => {
    if (!confirm('Sunucuyu yeniden başlatmak istediğinizden emin misiniz?')) {
      return;
    }
    try {
      setActionLoading(true);
      await restartServer();
      alert('Sunucu yeniden başlatılıyor...');
      setTimeout(() => {
        window.location.reload();
      }, 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Sunucu yeniden başlatılırken hata oluştu');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStop = async () => {
    if (!confirm('Sunucuyu durdurmak istediğinizden emin misiniz? Bu işlem geri alınamaz!')) {
      return;
    }
    try {
      setActionLoading(true);
      await stopServer();
      alert('Sunucu durduruluyor...');
    } catch (err) {
      setError(err.response?.data?.error || 'Sunucu durdurulurken hata oluştu');
    } finally {
      setActionLoading(false);
    }
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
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
        <Server className="w-8 h-8 text-green-600" />
        <h1 className="text-3xl font-bold text-gray-800">Sunucu Yönetimi</h1>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {status && (
        <>
          {/* Durum Kartları */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-600 text-sm">Durum</span>
                <div className={`w-3 h-3 rounded-full ${
                  status.status === 'running' ? 'bg-green-500' : 'bg-red-500'
                }`}></div>
              </div>
              <p className="text-2xl font-bold text-gray-800 capitalize">
                {status.status === 'running' ? 'Çalışıyor' : 'Durduruldu'}
              </p>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-600 text-sm">Çalışma Süresi</span>
                <Activity className="w-5 h-5 text-blue-600" />
              </div>
              <p className="text-2xl font-bold text-gray-800">
                {status.uptimeFormatted}
              </p>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-600 text-sm">Bellek Kullanımı</span>
                <HardDrive className="w-5 h-5 text-purple-600" />
              </div>
              <p className="text-2xl font-bold text-gray-800">
                {status.memory.used} MB
              </p>
              <p className="text-xs text-gray-500">
                {status.memory.total} MB toplam
              </p>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-600 text-sm">CPU Çekirdek</span>
                <Cpu className="w-5 h-5 text-orange-600" />
              </div>
              <p className="text-2xl font-bold text-gray-800">
                {status.cpu.count}
              </p>
            </div>
          </div>

          {/* Detaylı Bilgiler */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Sistem Belleği */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Sistem Belleği</h2>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Toplam:</span>
                  <span className="font-semibold">{status.memory.systemTotal} GB</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Kullanılan:</span>
                  <span className="font-semibold text-red-600">
                    {status.memory.systemUsed} GB
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Boş:</span>
                  <span className="font-semibold text-green-600">
                    {status.memory.systemFree} GB
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full"
                    style={{
                      width: `${(status.memory.systemUsed / status.memory.systemTotal) * 100}%`
                    }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Platform Bilgileri */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Platform Bilgileri</h2>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">İşletim Sistemi:</span>
                  <span className="font-semibold">{status.platform.type}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Platform:</span>
                  <span className="font-semibold">{status.platform.platform}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Mimari:</span>
                  <span className="font-semibold">{status.platform.arch}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Hostname:</span>
                  <span className="font-semibold">{status.platform.hostname}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">CPU Model:</span>
                  <span className="font-semibold text-sm">{status.cpu.model}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Sunucu Kontrolleri */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Sunucu Kontrolleri</h2>
            <div className="flex gap-4">
              <button
                onClick={handleRestart}
                disabled={actionLoading}
                className="px-6 py-3 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 disabled:opacity-50 flex items-center gap-2"
              >
                <RefreshCw className="w-5 h-5" />
                {actionLoading ? 'İşleniyor...' : 'Yeniden Başlat'}
              </button>
              <button
                onClick={handleStop}
                disabled={actionLoading}
                className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center gap-2"
              >
                <Power className="w-5 h-5" />
                {actionLoading ? 'İşleniyor...' : 'Durdur'}
              </button>
              <button
                onClick={loadStatus}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
              >
                <RefreshCw className="w-5 h-5" />
                Yenile
              </button>
            </div>
            <p className="text-sm text-gray-500 mt-4">
              ⚠️ Sunucu durdurma ve yeniden başlatma işlemleri geri alınamaz. Dikkatli kullanın!
            </p>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminServer;













