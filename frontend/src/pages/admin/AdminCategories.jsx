import { useState, useEffect, useCallback } from 'react';
import { adminApi } from '../../services/api';
import {
  Plus,
  Search,
  RefreshCw,
  Edit2,
  Trash2,
  X,
  CheckCircle,
  AlertCircle,
  FolderTree,
  Tag,
} from 'lucide-react';

const EMPTY_FORM = {
  name: '',
  type: 'category',
  description: '',
  isActive: true,
};

export default function AdminCategories() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const [typeFilter, setTypeFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [alert, setAlert] = useState({ type: '', text: '' });

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const showAlert = (type, text) => {
    setAlert({ type, text });
    setTimeout(() => setAlert({ type: '', text: '' }), 4000);
  };

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminApi.getCategories({ type: typeFilter, search });
      if (res.success) {
        setItems(res.data);
      }
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Không thể tải danh mục.');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, search]);

  useEffect(() => {
    const timer = setTimeout(fetchCategories, 200);
    return () => clearTimeout(timer);
  }, [fetchCategories]);

  const handleSync = async () => {
    try {
      setSyncing(true);
      const res = await adminApi.syncCategories();
      if (res.success) {
        showAlert('success', res.message);
        fetchCategories();
      }
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Lỗi khi đồng bộ.');
    } finally {
      setSyncing(false);
    }
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({
      ...EMPTY_FORM,
      type: typeFilter === 'tag' ? 'tag' : 'category',
    });
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      type: item.type,
      description: item.description || '',
      isActive: item.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showAlert('error', 'Tên không được để trống.');
      return;
    }

    try {
      setSaving(true);
      const res = editingItem
        ? await adminApi.updateCategory(editingItem._id, form)
        : await adminApi.createCategory(form);
      if (res.success) {
        showAlert('success', res.message);
        setModalOpen(false);
        fetchCategories();
      }
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Không thể lưu danh mục.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const res = await adminApi.deleteCategory(deleteTarget._id);
      if (res.success) {
        showAlert('success', res.message);
        setDeleteTarget(null);
        fetchCategories();
      }
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Không thể xóa danh mục.');
    } finally {
      setDeleting(false);
    }
  };

  const categoryCount = items.filter((i) => i.type === 'category').length;
  const tagCount = items.filter((i) => i.type === 'tag').length;

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#253549] pb-6">
        <div>
          <p className="font-display text-xs tracking-widest text-[#FFB830] uppercase mb-1">
            // DANH MỤC & TAGS
          </p>
          <h1 className="font-display text-3xl font-bold text-[#F0EDE6]">
            Quản lý phân loại ({items.length})
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleSync}
            disabled={syncing}
            className="inline-flex items-center gap-2 border border-[#253549] bg-[#162232] px-4 py-2.5 text-xs font-display uppercase tracking-wider text-[#8B9DB5] hover:border-[#38BDF8] hover:text-[#38BDF8] transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            Đồng bộ từ Game
          </button>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 bg-[#FFB830] px-4 py-2.5 text-xs font-display font-bold uppercase tracking-wider text-[#0F1923] hover:bg-[#FFB830]/90 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Thêm mới
          </button>
        </div>
      </div>

      {/* Alert */}
      {alert.text && (
        <div
          className={`p-4 border flex items-center gap-3 text-sm ${
            alert.type === 'success'
              ? 'bg-[#4ADE80]/10 border-[#4ADE80]/40 text-[#4ADE80]'
              : 'bg-[#F87171]/10 border-[#F87171]/40 text-[#F87171]'
          }`}
        >
          {alert.type === 'success' ? (
            <CheckCircle className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{alert.text}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row gap-4 justify-between bg-[#162232] border border-[#253549] p-4">
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'all', label: 'Tất cả' },
            { key: 'category', label: `Danh mục (${typeFilter === 'all' ? categoryCount : 'Cat'})` },
            { key: 'tag', label: `Tags (${typeFilter === 'all' ? tagCount : 'Tag'})` },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setTypeFilter(tab.key)}
              className={`px-3.5 py-2 text-xs font-display uppercase tracking-wider border transition-colors cursor-pointer ${
                typeFilter === tab.key
                  ? 'bg-[#FF6B4A] border-[#FF6B4A] text-[#0F1923] font-bold'
                  : 'border-[#253549] bg-[#0F1923] text-[#8B9DB5] hover:border-[#FF6B4A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4A6180]" />
          <input
            type="text"
            placeholder="Tìm danh mục hoặc tag..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full border border-[#253549] bg-[#0F1923] pl-9 pr-3 py-2 text-sm text-[#F0EDE6] placeholder:text-[#4A6180] focus:border-[#FF6B4A] focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="border border-[#253549] bg-[#162232] overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-[#253549] bg-[#0F1923] text-[11px] font-display uppercase tracking-wider text-[#8B9DB5]">
              <th className="py-3.5 px-4">Tên</th>
              <th className="py-3.5 px-4">Loại</th>
              <th className="py-3.5 px-4">Slug</th>
              <th className="py-3.5 px-4">Số Game</th>
              <th className="py-3.5 px-4">Trạng thái</th>
              <th className="py-3.5 px-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#253549] text-sm">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-[#8B9DB5] font-display text-xs">
                  Đang tải dữ liệu...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center">
                  <FolderTree className="w-10 h-10 text-[#4A6180] mx-auto mb-2" />
                  <p className="font-display text-sm text-[#8B9DB5]">
                    Chưa có danh mục nào. Nhấn "Đồng bộ từ Game" hoặc "Thêm mới".
                  </p>
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item._id} className="hover:bg-[#1E2F42]/50 transition-colors">
                  <td className="py-3 px-4">
                    <p className="font-display font-semibold text-[#F0EDE6]">{item.name}</p>
                    {item.description && (
                      <p className="text-xs text-[#8B9DB5] truncate max-w-[240px]">
                        {item.description}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {item.type === 'category' ? (
                      <span className="inline-flex items-center gap-1 border border-[#FFB830]/40 bg-[#FFB830]/10 text-[#FFB830] px-2 py-0.5 text-[10px] font-display font-bold uppercase">
                        <FolderTree className="w-3 h-3" />
                        Danh mục
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 border border-[#38BDF8]/40 bg-[#38BDF8]/10 text-[#38BDF8] px-2 py-0.5 text-[10px] font-display font-bold uppercase">
                        <Tag className="w-3 h-3" />
                        Tag
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 font-display text-xs text-[#4A6180]">{item.slug}</td>
                  <td className="py-3 px-4 font-display font-bold text-[#F0EDE6]">
                    {item.gameCount || 0}
                  </td>
                  <td className="py-3 px-4">
                    {item.isActive !== false ? (
                      <span className="text-[10px] font-display font-bold uppercase border border-[#4ADE80]/30 bg-[#4ADE80]/10 text-[#4ADE80] px-2 py-0.5">
                        Hiển thị
                      </span>
                    ) : (
                      <span className="text-[10px] font-display font-bold uppercase border border-[#4A6180]/40 bg-[#0F1923] text-[#8B9DB5] px-2 py-0.5">
                        Đang ẩn
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openEditModal(item)}
                        title="Chỉnh sửa"
                        className="p-2 border border-[#253549] text-[#8B9DB5] hover:border-[#FFB830] hover:text-[#FFB830] transition-colors cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(item)}
                        title="Xóa"
                        className="p-2 border border-[#253549] text-[#8B9DB5] hover:border-[#F87171] hover:text-[#F87171] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#162232] border border-[#253549] w-full max-w-md p-6">
            <div className="flex items-center justify-between border-b border-[#253549] pb-4 mb-5">
              <div>
                <p className="font-display text-[10px] tracking-widest text-[#FFB830] uppercase">
                  // {editingItem ? 'CHỈNH SỬA PHÂN LOẠI' : 'TẠO PHÂN LOẠI MỚI'}
                </p>
                <h2 className="font-display text-lg font-bold text-[#F0EDE6]">
                  {editingItem ? editingItem.name : 'Thêm Danh mục / Tag'}
                </h2>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-2 border border-[#253549] text-[#8B9DB5] hover:text-[#FF6B4A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-display uppercase tracking-wider text-[#8B9DB5] mb-1.5">
                  Tên hiển thị *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="VD: Action, RPG, Co-op..."
                  className="w-full border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] focus:border-[#FF6B4A] focus:outline-none"
                />
                {editingItem && (
                  <p className="mt-1 text-[11px] text-[#FFB830]">
                    * Đổi tên sẽ tự động cập nhật trên tất cả game đang gắn mục này.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-display uppercase tracking-wider text-[#8B9DB5] mb-1.5">
                  Loại phân loại
                </label>
                <select
                  disabled={Boolean(editingItem)}
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] disabled:opacity-50 focus:border-[#FF6B4A] focus:outline-none"
                >
                  <option value="category">Danh mục (Category)</option>
                  <option value="tag">Thẻ thể loại (Tag)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-display uppercase tracking-wider text-[#8B9DB5] mb-1.5">
                  Mô tả
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] focus:border-[#FF6B4A] focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="w-4 h-4 accent-[#FF6B4A]"
                />
                <span className="text-xs font-display uppercase tracking-wider text-[#F0EDE6]">
                  Hiển thị trên bộ lọc cửa hàng
                </span>
              </label>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#253549]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-[#253549] text-xs font-display uppercase text-[#8B9DB5] hover:text-[#F0EDE6] cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[#FFB830] text-xs font-display font-bold uppercase text-[#0F1923] hover:bg-[#FFB830]/90 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Đang lưu...' : 'Lưu lại'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#162232] border border-[#F87171]/50 max-w-md w-full p-6">
            <p className="font-display text-xs tracking-widest text-[#F87171] uppercase mb-2">
              // XÁC NHẬN XÓA
            </p>
            <h3 className="font-display text-lg font-bold text-[#F0EDE6] mb-3">
              Xóa "{deleteTarget.name}"?
            </h3>
            <p className="text-xs text-[#8B9DB5] mb-6">
              Mục này sẽ bị xóa và gỡ bỏ khỏi tất cả {deleteTarget.gameCount || 0} game đang sử dụng nó.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 border border-[#253549] text-xs font-display uppercase text-[#8B9DB5] hover:text-[#F0EDE6] cursor-pointer"
              >
                Hủy
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-2 bg-[#F87171] text-xs font-display font-bold uppercase text-[#0F1923] hover:bg-[#F87171]/90 disabled:opacity-50 cursor-pointer"
              >
                {deleting ? 'Đang xóa...' : 'Xóa ngay'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
