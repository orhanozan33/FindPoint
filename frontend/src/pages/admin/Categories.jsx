import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Save, X, ChevronUp, ChevronDown, ChevronRight, ChevronLeft, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { 
  getAdminCategories, createAdminCategory, updateAdminCategory, deleteAdminCategory, moveAdminCategory,
  getAdminSubcategories, createAdminSubcategory, updateAdminSubcategory, deleteAdminSubcategory, 
  moveAdminSubcategory, reorderAdminSubcategory, transferAdminSubcategory
} from '../../services/adminApi';

const AdminCategories = () => {
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState({});
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ name: '', slug: '', icon: '', color: '#6B7280' });
  
  // Alt kategoriler için state'ler
  const [expandedCategories, setExpandedCategories] = useState({});
  const [showSubcategoryForm, setShowSubcategoryForm] = useState(null); // categoryId
  const [editingSubcategoryId, setEditingSubcategoryId] = useState(null);
  const [subcategoryFormData, setSubcategoryFormData] = useState({ 
    name: '', slug: '', group_name: '', is_active: true 
  });
  const [transferTargetCategory, setTransferTargetCategory] = useState(null); // subcategoryId
  const [draggedSubcategory, setDraggedSubcategory] = useState(null); // {id, categoryId, groupName}
  const [dragOverIndex, setDragOverIndex] = useState(null); // {groupName, index}

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const data = await getAdminCategories();
      setCategories(data);
      // Tüm alt kategorileri yükle
      await loadAllSubcategories();
    } catch (error) {
      console.error('Error loading categories:', error);
      alert('Kategoriler yüklenirken hata oluştu: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  const loadAllSubcategories = async () => {
    try {
      console.log('🔄 Alt kategoriler yükleniyor...');
      const allSubcategories = await getAdminSubcategories();
      console.log('✅ Alt kategoriler yüklendi:', allSubcategories.length);
      // Kategori ID'ye göre grupla
      const grouped = {};
      allSubcategories.forEach(sub => {
        if (!grouped[sub.category_id]) {
          grouped[sub.category_id] = [];
        }
        grouped[sub.category_id].push(sub);
      });
      console.log('📦 Gruplanmış alt kategoriler:', Object.keys(grouped).length, 'kategori');
      setSubcategories(grouped);
    } catch (error) {
      console.error('❌ Error loading subcategories:', error);
      console.error('Error details:', error.response?.data || error.message);
    }
  };

  const loadCategorySubcategories = async (categoryId) => {
    try {
      console.log('🔄 Kategori alt kategorileri yükleniyor:', categoryId);
      const data = await getAdminSubcategories(categoryId);
      console.log('✅ Kategori alt kategorileri yüklendi:', data.length, 'alt kategori');
      setSubcategories(prev => ({
        ...prev,
        [categoryId]: data
      }));
    } catch (error) {
      console.error('❌ Error loading subcategories:', error);
      console.error('Error details:', error.response?.data || error.message);
    }
  };

  const toggleCategoryExpansion = (categoryId) => {
    const isExpanding = !expandedCategories[categoryId];
    
    setExpandedCategories(prev => ({
      ...prev,
      [categoryId]: !prev[categoryId]
    }));
    
    // İlk açılışta alt kategorileri yükle (eğer yüklenmemişse)
    if (isExpanding && (!subcategories[categoryId] || subcategories[categoryId].length === 0)) {
      console.log('🔄 Kategori genişletiliyor, alt kategoriler yükleniyor:', categoryId);
      loadCategorySubcategories(categoryId);
    } else if (isExpanding) {
      console.log('✅ Alt kategoriler zaten yüklü:', subcategories[categoryId]?.length || 0);
    }
  };

  const handleAdd = async () => {
    try {
      await createAdminCategory(formData);
      setShowAddForm(false);
      setFormData({ name: '', slug: '', icon: '', color: '#6B7280' });
      loadCategories();
    } catch (error) {
      alert(error.response?.data?.error || 'Kategori oluşturulurken hata oluştu');
    }
  };

  const handleEdit = (category) => {
    setEditingId(category.id);
    setFormData({
      name: category.name,
      slug: category.slug,
      icon: category.icon || '',
      color: category.color || '#6B7280',
    });
  };

  const handleUpdate = async (id) => {
    try {
      await updateAdminCategory(id, formData);
      setEditingId(null);
      setFormData({ name: '', slug: '', icon: '', color: '#6B7280' });
      loadCategories();
    } catch (error) {
      alert('Kategori güncellenirken hata oluştu');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Bu kategoriyi silmek istediğinize emin misiniz?')) return;
    try {
      await deleteAdminCategory(id);
      loadCategories();
    } catch (error) {
      alert(error.response?.data?.error || 'Kategori silinirken hata oluştu');
    }
  };

  const handleMove = async (id, direction) => {
    try {
      await moveAdminCategory(id, direction);
      loadCategories();
    } catch (error) {
      alert(error.response?.data?.error || 'Sıralama güncellenirken hata oluştu');
    }
  };

  // Alt kategori işlemleri
  const handleAddSubcategory = async (categoryId) => {
    try {
      await createAdminSubcategory({
        category_id: categoryId,
        ...subcategoryFormData
      });
      setShowSubcategoryForm(null);
      setSubcategoryFormData({ name: '', slug: '', group_name: '', is_active: true });
      loadCategorySubcategories(categoryId);
    } catch (error) {
      alert(error.response?.data?.error || 'Alt kategori oluşturulurken hata oluştu');
    }
  };

  const handleEditSubcategory = (subcategory) => {
    setEditingSubcategoryId(subcategory.id);
    setSubcategoryFormData({
      name: subcategory.name,
      slug: subcategory.slug,
      group_name: subcategory.group_name || '',
      is_active: subcategory.is_active !== false
    });
  };

  const handleUpdateSubcategory = async (id, categoryId) => {
    try {
      await updateAdminSubcategory(id, subcategoryFormData);
      setEditingSubcategoryId(null);
      setSubcategoryFormData({ name: '', slug: '', group_name: '', is_active: true });
      loadCategorySubcategories(categoryId);
    } catch (error) {
      alert(error.response?.data?.error || 'Alt kategori güncellenirken hata oluştu');
    }
  };

  const handleDeleteSubcategory = async (id, categoryId) => {
    if (!confirm('Bu alt kategoriyi silmek istediğinize emin misiniz?')) return;
    try {
      await deleteAdminSubcategory(id);
      loadCategorySubcategories(categoryId);
    } catch (error) {
      alert(error.response?.data?.error || 'Alt kategori silinirken hata oluştu');
    }
  };

  const handleMoveSubcategory = async (id, direction, categoryId) => {
    try {
      await moveAdminSubcategory(id, direction);
      loadCategorySubcategories(categoryId);
    } catch (error) {
      alert(error.response?.data?.error || 'Sıralama güncellenirken hata oluştu');
    }
  };

  // Sürükle-bırak işlemleri
  const handleDragStart = (e, subcategory, categoryId, groupName, index) => {
    setDraggedSubcategory({ id: subcategory.id, categoryId, groupName, index });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', e.target);
    e.currentTarget.style.opacity = '0.5';
  };

  const handleDragEnd = (e) => {
    e.currentTarget.style.opacity = '1';
    setDraggedSubcategory(null);
    setDragOverIndex(null);
  };

  const handleDragOver = (e, groupName, index) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverIndex({ groupName, index });
  };

  const handleDrop = async (e, targetSubcategory, categoryId, targetGroupName, targetIndex) => {
    e.preventDefault();
    
    if (!draggedSubcategory) return;

    const { id: draggedId, categoryId: draggedCategoryId, groupName: draggedGroupName, index: draggedIndex } = draggedSubcategory;

    // Aynı kategoride ve aynı grupta mı kontrol et
    if (draggedCategoryId !== categoryId || draggedGroupName !== targetGroupName) {
      setDraggedSubcategory(null);
      setDragOverIndex(null);
      return;
    }

    // Aynı pozisyona bırakılıyorsa işlem yapma
    if (draggedIndex === targetIndex) {
      setDraggedSubcategory(null);
      setDragOverIndex(null);
      return;
    }

    try {
      // Frontend'de "Diğer" olarak gösterilen NULL değerleri backend'e null olarak gönder
      const backendGroupName = (targetGroupName === 'Diğer' || targetGroupName === null || targetGroupName === undefined || targetGroupName === '') 
        ? null 
        : targetGroupName;

      console.log('🔄 Sıralama güncelleniyor:', {
        draggedId,
        draggedIndex,
        targetIndex,
        targetGroupName,
        backendGroupName,
        categoryId
      });

      // Backend'e yeni index'i gönder (backend tüm sıralamayı yeniden hesaplayacak)
      await reorderAdminSubcategory(draggedId, targetIndex, categoryId, backendGroupName);

      // Alt kategorileri yeniden yükle
      await loadCategorySubcategories(categoryId);
    } catch (error) {
      console.error('Sıralama hatası:', error);
      alert(error.response?.data?.error || 'Sıralama güncellenirken hata oluştu');
    } finally {
      setDraggedSubcategory(null);
      setDragOverIndex(null);
    }
  };

  const handleTransferSubcategory = async (subcategoryId, targetCategoryId) => {
    try {
      await transferAdminSubcategory(subcategoryId, targetCategoryId);
      setTransferTargetCategory(null);
      // Her iki kategorinin alt kategorilerini yeniden yükle
      const subcategory = Object.values(subcategories).flat().find(s => s.id === subcategoryId);
      if (subcategory) {
        loadCategorySubcategories(subcategory.category_id);
      }
      loadCategorySubcategories(targetCategoryId);
    } catch (error) {
      alert(error.response?.data?.error || 'Alt kategori taşınırken hata oluştu');
    }
  };

  // Alt kategorileri grup halinde göster
  const getGroupedSubcategories = (categoryId) => {
    const subs = subcategories[categoryId] || [];
    const grouped = {};
    subs.forEach(sub => {
      const group = sub.group_name || 'Diğer';
      if (!grouped[group]) {
        grouped[group] = [];
      }
      grouped[group].push(sub);
    });
    return grouped;
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Kategori Yönetimi</h1>
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-5 h-5" />
          Yeni Kategori
        </button>
      </div>

      {showAddForm && (
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">Yeni Kategori Ekle</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">İsim</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="Kategori İsmi"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Slug</label>
              <input
                type="text"
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="kategori-slug"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">İkon (Emoji)</label>
              <input
                type="text"
                value={formData.icon}
                onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="🏠"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Renk</label>
              <input
                type="color"
                value={formData.color}
                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                className="w-full h-10 border border-gray-300 rounded-lg"
              />
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <button
              onClick={handleAdd}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Ekle
            </button>
            <button
              onClick={() => {
                setShowAddForm(false);
                setFormData({ name: '', slug: '', icon: '', color: '#6B7280' });
              }}
              className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
            >
              İptal
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Kategoriler Tablosu */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase w-20">Sıra</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase w-12"></th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">İkon</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">İsim</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Slug</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Renk</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {categories.map((category, index) => (
                  <React.Fragment key={category.id}>
                    <tr className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          <button
                            onClick={() => handleMove(category.id, 'up')}
                            disabled={index === 0}
                            className={`p-1 rounded ${
                              index === 0
                                ? 'text-gray-300 cursor-not-allowed'
                                : 'text-blue-600 hover:bg-blue-50 hover:text-blue-700'
                            } transition-colors`}
                            title="Yukarı taşı"
                          >
                            <ChevronUp className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleMove(category.id, 'down')}
                            disabled={index === categories.length - 1}
                            className={`p-1 rounded ${
                              index === categories.length - 1
                                ? 'text-gray-300 cursor-not-allowed'
                                : 'text-blue-600 hover:bg-blue-50 hover:text-blue-700'
                            } transition-colors`}
                            title="Aşağı taşı"
                          >
                            <ChevronDown className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => toggleCategoryExpansion(category.id)}
                          className="text-gray-600 hover:text-gray-800"
                        >
                          {expandedCategories[category.id] ? (
                            <ChevronDown className="w-5 h-5" />
                          ) : (
                            <ChevronRight className="w-5 h-5" />
                          )}
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {editingId === category.id ? (
                          <input
                            type="text"
                            value={formData.icon}
                            onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                            className="w-16 px-2 py-1 border border-gray-300 rounded text-sm"
                          />
                        ) : (
                          <span className="text-2xl">{category.icon || '📦'}</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {editingId === category.id ? (
                          <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                          />
                        ) : (
                          <div className="text-sm font-medium text-gray-900">{category.name}</div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {editingId === category.id ? (
                          <input
                            type="text"
                            value={formData.slug}
                            onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                          />
                        ) : (
                          <div className="text-sm text-gray-500">{category.slug}</div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {editingId === category.id ? (
                          <input
                            type="color"
                            value={formData.color}
                            onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                            className="w-16 h-8 border border-gray-300 rounded"
                          />
                        ) : (
                          <div className="flex items-center gap-2">
                            <div
                              className="w-6 h-6 rounded"
                              style={{ backgroundColor: category.color || '#6B7280' }}
                            ></div>
                            <span className="text-sm text-gray-500">{category.color}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {editingId === category.id ? (
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleUpdate(category.id)}
                              className="text-green-600 hover:text-green-800"
                            >
                              <Save className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setEditingId(null);
                                setFormData({ name: '', slug: '', icon: '', color: '#6B7280' });
                              }}
                              className="text-gray-600 hover:text-gray-800"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleEdit(category)}
                              className="text-blue-600 hover:text-blue-800"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(category.id)}
                              className="text-red-600 hover:text-red-800"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                    
                    {/* Alt Kategoriler Bölümü */}
                    {expandedCategories[category.id] && (
                      <tr>
                        <td colSpan="7" className="px-6 py-4 bg-gray-50">
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <h3 className="text-lg font-semibold text-gray-800">Alt Kategoriler</h3>
                              <button
                                onClick={() => setShowSubcategoryForm(category.id)}
                                className="flex items-center gap-2 px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
                              >
                                <Plus className="w-4 h-4" />
                                Yeni Alt Kategori
                              </button>
                            </div>

                            {/* Alt Kategori Ekleme Formu */}
                            {showSubcategoryForm === category.id && (
                              <div className="bg-white rounded-lg border border-gray-200 p-4">
                                <h4 className="text-md font-semibold mb-3">Yeni Alt Kategori Ekle</h4>
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">İsim</label>
                                    <input
                                      type="text"
                                      value={subcategoryFormData.name}
                                      onChange={(e) => setSubcategoryFormData({ ...subcategoryFormData, name: e.target.value })}
                                      className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
                                      placeholder="Alt Kategori İsmi"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Slug</label>
                                    <input
                                      type="text"
                                      value={subcategoryFormData.slug}
                                      onChange={(e) => setSubcategoryFormData({ ...subcategoryFormData, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                                      className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
                                      placeholder="alt-kategori-slug"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Grup Adı (Opsiyonel)</label>
                                    <input
                                      type="text"
                                      value={subcategoryFormData.group_name}
                                      onChange={(e) => setSubcategoryFormData({ ...subcategoryFormData, group_name: e.target.value })}
                                      className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
                                      placeholder="Grup Adı"
                                    />
                                  </div>
                                  <div className="flex items-end">
                                    <label className="flex items-center gap-2 text-xs font-medium text-gray-700">
                                      <input
                                        type="checkbox"
                                        checked={subcategoryFormData.is_active}
                                        onChange={(e) => setSubcategoryFormData({ ...subcategoryFormData, is_active: e.target.checked })}
                                        className="rounded"
                                      />
                                      Aktif
                                    </label>
                                  </div>
                                </div>
                                <div className="flex gap-2 mt-3">
                                  <button
                                    onClick={() => handleAddSubcategory(category.id)}
                                    className="px-3 py-1.5 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                                  >
                                    Ekle
                                  </button>
                                  <button
                                    onClick={() => {
                                      setShowSubcategoryForm(null);
                                      setSubcategoryFormData({ name: '', slug: '', group_name: '', is_active: true });
                                    }}
                                    className="px-3 py-1.5 bg-gray-300 text-gray-700 rounded text-sm hover:bg-gray-400"
                                  >
                                    İptal
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Alt Kategoriler Listesi (Grup Halinde) */}
                            {(() => {
                              const categorySubs = subcategories[category.id];
                              console.log(`🔍 Kategori ${category.id} (${category.name}) alt kategorileri:`, categorySubs?.length || 0);
                              return categorySubs && categorySubs.length > 0;
                            })() ? (
                              <div className="space-y-4">
                                {Object.entries(getGroupedSubcategories(category.id)).map(([groupName, groupSubs]) => (
                                  <div key={groupName} className="bg-white rounded-lg border border-gray-200 p-4">
                                    <h4 className="text-sm font-semibold text-gray-700 mb-3">{groupName}</h4>
                                    <div className="space-y-2">
                                      {groupSubs.map((sub, subIndex) => (
                                        <div
                                          key={sub.id}
                                          draggable
                                          onDragStart={(e) => handleDragStart(e, sub, category.id, groupName, subIndex)}
                                          onDragEnd={handleDragEnd}
                                          onDragOver={(e) => handleDragOver(e, groupName, subIndex)}
                                          onDrop={(e) => handleDrop(e, sub, category.id, groupName, subIndex)}
                                          className={`flex items-center gap-3 p-2 rounded transition-all cursor-move ${
                                            draggedSubcategory?.id === sub.id
                                              ? 'bg-blue-100 opacity-50'
                                              : dragOverIndex?.groupName === groupName && dragOverIndex?.index === subIndex
                                              ? 'bg-blue-200 border-2 border-blue-500 border-dashed'
                                              : 'bg-gray-50 hover:bg-gray-100'
                                          }`}
                                        >
                                          <div className="flex items-center gap-2 text-gray-400 cursor-grab active:cursor-grabbing">
                                            <div className="flex flex-col gap-0.5">
                                              <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
                                              <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
                                              <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
                                            </div>
                                            <div className="flex flex-col gap-0.5">
                                              <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
                                              <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
                                              <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
                                            </div>
                                          </div>
                                          <div className="flex flex-col gap-1">
                                            <button
                                              onClick={() => handleMoveSubcategory(sub.id, 'up', category.id)}
                                              disabled={subIndex === 0}
                                              className={`p-0.5 rounded ${
                                                subIndex === 0
                                                  ? 'text-gray-300 cursor-not-allowed'
                                                  : 'text-blue-600 hover:bg-blue-50'
                                              }`}
                                              title="Yukarı taşı"
                                            >
                                              <ChevronUp className="w-3 h-3" />
                                            </button>
                                            <button
                                              onClick={() => handleMoveSubcategory(sub.id, 'down', category.id)}
                                              disabled={subIndex === groupSubs.length - 1}
                                              className={`p-0.5 rounded ${
                                                subIndex === groupSubs.length - 1
                                                  ? 'text-gray-300 cursor-not-allowed'
                                                  : 'text-blue-600 hover:bg-blue-50'
                                              }`}
                                              title="Aşağı taşı"
                                            >
                                              <ChevronDown className="w-3 h-3" />
                                            </button>
                                          </div>
                                          
                                          {editingSubcategoryId === sub.id ? (
                                            <>
                                              <input
                                                type="text"
                                                value={subcategoryFormData.name}
                                                onChange={(e) => setSubcategoryFormData({ ...subcategoryFormData, name: e.target.value })}
                                                className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm"
                                              />
                                              <input
                                                type="text"
                                                value={subcategoryFormData.slug}
                                                onChange={(e) => setSubcategoryFormData({ ...subcategoryFormData, slug: e.target.value })}
                                                className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm"
                                              />
                                              <button
                                                onClick={() => handleUpdateSubcategory(sub.id, category.id)}
                                                className="text-green-600 hover:text-green-800"
                                              >
                                                <Save className="w-4 h-4" />
                                              </button>
                                              <button
                                                onClick={() => {
                                                  setEditingSubcategoryId(null);
                                                  setSubcategoryFormData({ name: '', slug: '', group_name: '', is_active: true });
                                                }}
                                                className="text-gray-600 hover:text-gray-800"
                                              >
                                                <X className="w-4 h-4" />
                                              </button>
                                            </>
                                          ) : (
                                            <>
                                              <div className="flex-1 text-sm font-medium text-gray-900">{sub.name}</div>
                                              <div className="flex-1 text-xs text-gray-500">{sub.slug}</div>
                                              <div className="flex items-center gap-2">
                                                {sub.is_active ? (
                                                  <Eye className="w-4 h-4 text-green-600" title="Aktif" />
                                                ) : (
                                                  <EyeOff className="w-4 h-4 text-gray-400" title="Pasif" />
                                                )}
                                              </div>
                                              <div className="flex gap-1">
                                                <button
                                                  onClick={() => handleEditSubcategory(sub)}
                                                  className="text-blue-600 hover:text-blue-800"
                                                  title="Düzenle"
                                                >
                                                  <Edit className="w-4 h-4" />
                                                </button>
                                                <button
                                                  onClick={() => setTransferTargetCategory(sub.id)}
                                                  className="text-purple-600 hover:text-purple-800"
                                                  title="Kategoriye Taşı"
                                                >
                                                  <ArrowRight className="w-4 h-4" />
                                                </button>
                                                <button
                                                  onClick={() => handleDeleteSubcategory(sub.id, category.id)}
                                                  className="text-red-600 hover:text-red-800"
                                                  title="Sil"
                                                >
                                                  <Trash2 className="w-4 h-4" />
                                                </button>
                                              </div>
                                            </>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="text-sm text-gray-500 text-center py-4">
                                Henüz alt kategori eklenmemiş
                              </div>
                            )}

                            {/* Kategoriye Taşıma Modal */}
                            {transferTargetCategory && (
                              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                                <div className="bg-white rounded-lg p-6 max-w-md w-full">
                                  <h3 className="text-lg font-semibold mb-4">Alt Kategoriyi Taşı</h3>
                                  <p className="text-sm text-gray-600 mb-4">
                                    Alt kategoriyi hangi kategoriye taşımak istersiniz?
                                  </p>
                                  <select
                                    onChange={(e) => {
                                      if (e.target.value) {
                                        handleTransferSubcategory(transferTargetCategory, parseInt(e.target.value));
                                      }
                                    }}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg mb-4"
                                    defaultValue=""
                                  >
                                    <option value="">Kategori Seçin...</option>
                                    {categories.filter(c => c.id !== category.id).map(cat => (
                                      <option key={cat.id} value={cat.id}>
                                        {cat.name}
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    onClick={() => setTransferTargetCategory(null)}
                                    className="w-full px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
                                  >
                                    İptal
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCategories;
