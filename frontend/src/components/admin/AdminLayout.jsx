import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Users, FileText, Tag, Settings, 
  LogOut, Menu, X, Shield, Database, Server, Bell, Building2
} from 'lucide-react';
import { adminLogout } from '../../services/adminApi';

const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');

  const handleLogout = () => {
    adminLogout();
    navigate('/admin/login');
  };

  const menuItems = [
    { path: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/admin/users', icon: Users, label: 'Kullanıcılar' },
    { path: '/admin/listings', icon: FileText, label: 'İlanlar' },
    { path: '/admin/business-listings', icon: Building2, label: 'İşletme İlanları' },
    { path: '/admin/categories', icon: Tag, label: 'Kategoriler' },
    { path: '/admin/database', icon: Database, label: 'Veritabanı' },
    { path: '/admin/server', icon: Server, label: 'Sunucu' },
    { path: '/admin/notifications', icon: Bell, label: 'Bildirimler' },
    { path: '/admin/settings', icon: Settings, label: 'Güvenlik' },
  ];

  return (
    <div className="min-h-screen bg-gray-200 flex">
      {/* Sidebar */}
      <aside className={`bg-gray-800 text-white transition-all duration-300 ${
        sidebarOpen ? 'w-64' : 'w-20'
      }`}>
        <div className="p-4 flex items-center justify-between border-b border-gray-700">
          <div className={`flex items-center gap-2 ${!sidebarOpen && 'justify-center w-full'}`}>
            <Shield className="w-6 h-6" />
            {sidebarOpen && <span className="font-bold text-lg">Admin Panel</span>}
          </div>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1 hover:bg-gray-700 rounded"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <nav className="p-4 space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-300 hover:bg-gray-700'
                }`}
                title={!sidebarOpen ? item.label : ''}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {sidebarOpen && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {/* Header with Logout */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex justify-end">
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors text-sm"
            title="Çıkış Yap"
          >
            <LogOut className="w-4 h-4" />
            <span>Çıkış Yap</span>
          </button>
        </div>
        <div className="p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;

