import React, { useState, useEffect } from 'react';
import { Users, FileText, Tag, TrendingUp } from 'lucide-react';
import { getAdminUsers, getAdminListings, getAdminCategories } from '../../services/adminApi';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    users: 0,
    listings: 0,
    categories: 0,
    activeListings: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [usersData, listingsData, categoriesData] = await Promise.all([
        getAdminUsers({ limit: 1 }),
        getAdminListings({ limit: 1 }),
        getAdminCategories(),
      ]);

      const activeListings = await getAdminListings({ limit: 1, status: 'active' });

      setStats({
        users: usersData.total || 0,
        listings: listingsData.total || 0,
        categories: categoriesData.length || 0,
        activeListings: activeListings.total || 0,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { label: 'Toplam Kullanıcı', value: stats.users, icon: Users, color: 'bg-blue-500' },
    { label: 'Toplam İlan', value: stats.listings, icon: FileText, color: 'bg-green-500' },
    { label: 'Aktif İlan', value: stats.activeListings, icon: TrendingUp, color: 'bg-yellow-500' },
    { label: 'Kategori', value: stats.categories, icon: Tag, color: 'bg-purple-500' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Dashboard</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">{stat.label}</p>
                  <p className="text-3xl font-bold text-gray-800">{stat.value}</p>
                </div>
                <div className={`${stat.color} p-3 rounded-lg`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Hoş Geldiniz</h2>
        <p className="text-gray-600">
          Admin paneline hoş geldiniz. Sol menüden kullanıcılar, ilanlar, kategoriler ve ayarları yönetebilirsiniz.
        </p>
      </div>
    </div>
  );
};

export default AdminDashboard;













