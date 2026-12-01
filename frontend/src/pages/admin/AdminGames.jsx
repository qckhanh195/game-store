import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../services/api';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  ExternalLink,
  X,
  CheckCircle,
  AlertCircle,
  Gamepad2,
} from 'lucide-react';

const EMPTY_GAME = {
  id: '',
  name: '',
  developer: '',
  publisher: '',
  release_date: '',
  price_raw: 0,
  price: '',
  is_free: false,
  header_img: '',
  supported_languages: 'English',
  about: '',
  description: '',
  categories: [],
  tags: [],
};

export default function AdminGames() {
  const [games, setGames] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalGames, setTotalGames] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [priceType, setPriceType] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('');

  const [availableCategories, setAvailableCategories] = useState([]);
  const [availableTags, setAvailableTags] = useState([]);

  const [alert, setAlert] = useState({ type: '', text: '' });

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGame, setEditingGame] = useState(null);
  const [form, setForm] = useState(EMPTY_GAME);
  const [customCatInput, setCustomCatInput] = useState('');
  const [customTagInput, setCustomTagInput] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const showAlert = (type, text) => {
    setAlert({ type, text });
    setTimeout(() => setAlert({ type: '', text: '' }), 4000);
  };

  const fetchGames = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminApi.getGames({
        page,
        limit: 10,
        search,
        priceType,
        category: selectedCategory,
      });
      if (res.success) {
        setGames(res.data);
        setTotalPages(res.totalPages);
        setTotalGames(res.totalGames);
      }
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Không thể tải danh sách game.');
    } finally {
      setLoading(false);
    }
  }, [page, search, priceType, selectedCategory]);

  useEffect(() => {
    const timer = setTimeout(fetchGames, 250);
    return () => clearTimeout(timer);
  }, [fetchGames]);

  useEffect(() => {
    adminApi
      .getCategories()
      .then((res) => {
        if (res.success) {
          setAvailableCategories(res.data.filter((c) => c.type === 'category').map((c) => c.name));
          setAvailableTags(res.data.filter((c) => c.type === 'tag').map((c) => c.name));
        }
      })
      .catch(() => {});
  }, []);

  const openCreateModal = () => {
    setEditingGame(null);
    setForm({ ...EMPTY_GAME, release_date: new Date().toISOString().slice(0, 10) });
    setCustomCatInput('');
    setCustomTagInput('');
    setModalOpen(true);
  };

  const openEditModal = (game) => {
    setEditingGame(game);
    setForm({
      id: game.id,
      name: game.name || '',
      developer: game.developer || '',
      publisher: game.publisher || '',
      release_date: game.release_date || '',
      price_raw: game.price_raw ?? 0,
      price: game.price || '',
      is_free: Boolean(game.is_free) || game.price_raw === 0,
      header_img: game.header_img || '',
      supported_languages: game.supported_languages || 'English',
      about: game.about || '',
      description: game.description || '',
      categories: game.categories || [],
      tags: game.tags || [],
    });
    setCustomCatInput('');
    setCustomTagInput('');
    setModalOpen(true);
  };

  const toggleArrayItem = (field, value) => {
    setForm((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((item) => item !== value) : [...prev[field], value],
      };
    });
  };

  const addCustomItem = (field, value, clearFn) => {
    const clean = value.trim();
    if (!clean) return;
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(clean) ? prev[field] : [...prev[field], clean],
    }));
    clearFn('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showAlert('error', 'Tên game không được để trống.');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        ...form,
        price_raw: form.is_free ? 0 : Number(form.price_raw) || 0,
      };
      if (!editingGame && !String(form.id).trim()) {
        delete payload.id;
      }

      const res = editingGame
        ? await adminApi.updateGame(editingGame.id, payload)
        : await adminApi.createGame(payload);

      if (res.success) {
        showAlert('success', res.message);
        setModalOpen(false);
        fetchGames();
      }
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Lỗi khi lưu thông tin game.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const res = await adminApi.deleteGame(deleteTarget.id);
      if (res.success) {
        showAlert('success', res.message);
        setDeleteTarget(null);
        fetchGames();
      }
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Không thể xóa game.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#253549] pb-6">
        <div>
          <p className="font-display text-xs tracking-widest text-[#FF6B4A] uppercase mb-1">
            // QUẢN LÝ GAME
          </p>
          <h1 className="font-display text-3xl font-bold text-[#F0EDE6]">
            Kho sản phẩm ({totalGames.toLocaleString('vi-VN')})
          </h1>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 bg-[#FF6B4A] px-4 py-2.5 text-xs font-display font-bold uppercase tracking-wider text-[#0F1923] hover:bg-[#FF6B4A]/90 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Thêm Game mới
        </button>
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
      <div className="grid gap-3 md:grid-cols-4 bg-[#162232] border border-[#253549] p-4">
        <div className="relative md:col-span-2">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4A6180]" />
          <input
            type="text"
            placeholder="Tìm theo tên, developer hoặc Game ID..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full border border-[#253549] bg-[#0F1923] pl-9 pr-3 py-2 text-sm text-[#F0EDE6] placeholder:text-[#4A6180] focus:border-[#FF6B4A] focus:outline-none"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => {
            setSelectedCategory(e.target.value);
            setPage(1);
          }}
          className="border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] focus:border-[#FF6B4A] focus:outline-none"
        >
          <option value="">Tất cả danh mục</option>
          {availableCategories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={priceType}
          onChange={(e) => {
            setPriceType(e.target.value);
            setPage(1);
          }}
          className="border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] focus:border-[#FF6B4A] focus:outline-none"
        >
          <option value="all">Tất cả mức giá</option>
          <option value="paid">Game trả phí</option>
          <option value="free">Game miễn phí</option>
        </select>
      </div>

      {/* Table */}
      <div className="border border-[#253549] bg-[#162232] overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[760px]">
          <thead>
            <tr className="border-b border-[#253549] bg-[#0F1923] text-[11px] font-display uppercase tracking-wider text-[#8B9DB5]">
              <th className="py-3.5 px-4">ID</th>
              <th className="py-3.5 px-4">Game</th>
              <th className="py-3.5 px-4">Giá</th>
              <th className="py-3.5 px-4">Tags / Danh mục</th>
              <th className="py-3.5 px-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#253549] text-sm">
            {loading ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-[#8B9DB5] font-display text-xs">
                  Đang tải dữ liệu...
                </td>
              </tr>
            ) : games.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center">
                  <Gamepad2 className="w-10 h-10 text-[#4A6180] mx-auto mb-2" />
                  <p className="font-display text-sm text-[#8B9DB5]">Không tìm thấy game phù hợp.</p>
                </td>
              </tr>
            ) : (
              games.map((game) => (
                <tr key={game._id || game.id} className="hover:bg-[#1E2F42]/50 transition-colors">
                  <td className="py-3 px-4 font-display text-xs text-[#4A6180]">#{game.id}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={game.header_img || 'https://placehold.co/120x60/162232/F0EDE6'}
                        alt={game.name}
                        className="w-16 h-9 object-cover border border-[#253549] shrink-0"
                        onError={(e) => {
                          e.currentTarget.src = 'https://placehold.co/120x60/162232/F0EDE6';
                        }}
                      />
                      <div className="min-w-0">
                        <p className="font-display font-semibold text-[#F0EDE6] truncate max-w-[240px]">
                          {game.name}
                        </p>
                        <p className="text-xs text-[#8B9DB5] truncate max-w-[240px]">
                          {game.developer || 'Unknown Studio'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-display font-bold text-[#FFB830] whitespace-nowrap">
                    {game.is_free || game.price_raw === 0 ? (
                      <span className="text-[#4ADE80] text-xs border border-[#4ADE80]/30 bg-[#4ADE80]/10 px-2 py-0.5">
                        Miễn phí
                      </span>
                    ) : (
                      game.price || `${(game.price_raw || 0).toLocaleString('vi-VN')}₫`
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex flex-wrap gap-1 max-w-[260px]">
                      {(game.tags || []).slice(0, 2).map((t) => (
                        <span
                          key={t}
                          className="text-[10px] font-display border border-[#253549] bg-[#0F1923] text-[#8B9DB5] px-1.5 py-0.5"
                        >
                          {t}
                        </span>
                      ))}
                      {(game.categories || []).slice(0, 1).map((c) => (
                        <span
                          key={c}
                          className="text-[10px] font-display border border-[#FFB830]/30 bg-[#FFB830]/5 text-[#FFB830] px-1.5 py-0.5"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        to={`/game/${game.id}`}
                        title="Xem trên cửa hàng"
                        className="p-2 border border-[#253549] text-[#8B9DB5] hover:border-[#38BDF8] hover:text-[#38BDF8] transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        onClick={() => openEditModal(game)}
                        title="Chỉnh sửa"
                        className="p-2 border border-[#253549] text-[#8B9DB5] hover:border-[#FFB830] hover:text-[#FFB830] transition-colors cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(game)}
                        title="Xóa game"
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

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 pt-2">
          <button
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-4 py-2 border border-[#253549] text-xs font-display text-[#8B9DB5] disabled:opacity-30 hover:border-[#FF6B4A] hover:text-[#FF6B4A] cursor-pointer"
          >
            ← Trước
          </button>
          <span className="font-display text-xs text-[#8B9DB5]">
            Trang {page} / {totalPages}
          </span>
          <button
            disabled={page === totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-4 py-2 border border-[#253549] text-xs font-display text-[#8B9DB5] disabled:opacity-30 hover:border-[#FF6B4A] hover:text-[#FF6B4A] cursor-pointer"
          >
            Tiếp →
          </button>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#162232] border border-[#253549] w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 md:p-8 my-8">
            <div className="flex items-center justify-between border-b border-[#253549] pb-4 mb-6">
              <div>
                <p className="font-display text-[10px] tracking-widest text-[#FF6B4A] uppercase">
                  // {editingGame ? 'CẬP NHẬT SẢN PHẨM' : 'THÊM SẢN PHẨM MỚI'}
                </p>
                <h2 className="font-display text-xl font-bold text-[#F0EDE6]">
                  {editingGame ? `Sửa: ${editingGame.name}` : 'Tạo Game mới'}
                </h2>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-2 border border-[#253549] text-[#8B9DB5] hover:border-[#FF6B4A] hover:text-[#FF6B4A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-display uppercase tracking-wider text-[#8B9DB5] mb-1.5">
                    Tên Game *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] focus:border-[#FF6B4A] focus:outline-none"
                    placeholder="VD: Elden Ring"
                  />
                </div>
                <div>
                  <label className="block text-xs font-display uppercase tracking-wider text-[#8B9DB5] mb-1.5">
                    Game ID (tự động nếu trống)
                  </label>
                  <input
                    type="number"
                    disabled={Boolean(editingGame)}
                    value={form.id}
                    onChange={(e) => setForm({ ...form, id: e.target.value })}
                    className="w-full border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] disabled:opacity-50 focus:border-[#FF6B4A] focus:outline-none"
                    placeholder="Auto"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-display uppercase tracking-wider text-[#8B9DB5] mb-1.5">
                    Nhà phát triển (Developer)
                  </label>
                  <input
                    type="text"
                    value={form.developer}
                    onChange={(e) => setForm({ ...form, developer: e.target.value })}
                    className="w-full border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] focus:border-[#FF6B4A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-display uppercase tracking-wider text-[#8B9DB5] mb-1.5">
                    Nhà phát hành (Publisher)
                  </label>
                  <input
                    type="text"
                    value={form.publisher}
                    onChange={(e) => setForm({ ...form, publisher: e.target.value })}
                    className="w-full border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] focus:border-[#FF6B4A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-display uppercase tracking-wider text-[#8B9DB5] mb-1.5">
                    Ngày phát hành
                  </label>
                  <input
                    type="text"
                    value={form.release_date}
                    onChange={(e) => setForm({ ...form, release_date: e.target.value })}
                    className="w-full border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] focus:border-[#FF6B4A] focus:outline-none"
                    placeholder="YYYY-MM-DD"
                  />
                </div>
              </div>

              {/* Pricing */}
              <div className="grid gap-4 sm:grid-cols-3 items-end border border-[#253549] bg-[#0F1923]/60 p-4">
                <div>
                  <label className="block text-xs font-display uppercase tracking-wider text-[#8B9DB5] mb-1.5">
                    Giá gốc (số nguyên)
                  </label>
                  <input
                    type="number"
                    min={0}
                    disabled={form.is_free}
                    value={form.is_free ? 0 : form.price_raw}
                    onChange={(e) => setForm({ ...form, price_raw: Number(e.target.value) })}
                    className="w-full border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] disabled:opacity-40 focus:border-[#FF6B4A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-display uppercase tracking-wider text-[#8B9DB5] mb-1.5">
                    Chuỗi hiển thị giá
                  </label>
                  <input
                    type="text"
                    disabled={form.is_free}
                    value={form.is_free ? 'Miễn phí' : form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="VD: 590.000₫"
                    className="w-full border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] disabled:opacity-40 focus:border-[#FF6B4A] focus:outline-none"
                  />
                </div>
                <label className="flex items-center gap-2.5 py-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_free}
                    onChange={(e) => setForm({ ...form, is_free: e.target.checked })}
                    className="w-4 h-4 accent-[#FF6B4A]"
                  />
                  <span className="text-xs font-display uppercase tracking-wider text-[#F0EDE6]">
                    Game Miễn phí
                  </span>
                </label>
              </div>

              {/* Cover image */}
              <div>
                <label className="block text-xs font-display uppercase tracking-wider text-[#8B9DB5] mb-1.5">
                  URL Ảnh bìa (Header Image)
                </label>
                <div className="flex gap-3 items-center">
                  <input
                    type="text"
                    value={form.header_img}
                    onChange={(e) => setForm({ ...form, header_img: e.target.value })}
                    placeholder="https://..."
                    className="flex-1 border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] focus:border-[#FF6B4A] focus:outline-none"
                  />
                  {form.header_img && (
                    <img
                      src={form.header_img}
                      alt="Preview"
                      className="w-20 h-10 object-cover border border-[#253549]"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  )}
                </div>
              </div>

              {/* Categories selection */}
              <div>
                <label className="block text-xs font-display uppercase tracking-wider text-[#8B9DB5] mb-2">
                  Danh mục ({form.categories.length} đã chọn)
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2 max-h-28 overflow-y-auto border border-[#253549] bg-[#0F1923] p-2.5">
                  {[...new Set([...availableCategories, ...form.categories])].map((c) => {
                    const active = form.categories.includes(c);
                    return (
                      <button
                        type="button"
                        key={c}
                        onClick={() => toggleArrayItem('categories', c)}
                        className={`px-2 py-1 text-[11px] font-display border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#FFB830] border-[#FFB830] text-[#0F1923] font-bold'
                            : 'border-[#253549] text-[#8B9DB5] hover:border-[#FFB830]'
                        }`}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customCatInput}
                    onChange={(e) => setCustomCatInput(e.target.value)}
                    placeholder="Thêm danh mục mới..."
                    className="flex-1 border border-[#253549] bg-[#0F1923] px-3 py-1.5 text-xs text-[#F0EDE6] focus:border-[#FF6B4A] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => addCustomItem('categories', customCatInput, setCustomCatInput)}
                    className="px-3 py-1.5 border border-[#253549] text-xs font-display text-[#FFB830] hover:border-[#FFB830] cursor-pointer"
                  >
                    + Thêm
                  </button>
                </div>
              </div>

              {/* Tags selection */}
              <div>
                <label className="block text-xs font-display uppercase tracking-wider text-[#8B9DB5] mb-2">
                  Tags ({form.tags.length} đã chọn)
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2 max-h-28 overflow-y-auto border border-[#253549] bg-[#0F1923] p-2.5">
                  {[...new Set([...availableTags, ...form.tags])].map((t) => {
                    const active = form.tags.includes(t);
                    return (
                      <button
                        type="button"
                        key={t}
                        onClick={() => toggleArrayItem('tags', t)}
                        className={`px-2 py-1 text-[11px] font-display border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#FF6B4A] border-[#FF6B4A] text-[#0F1923] font-bold'
                            : 'border-[#253549] text-[#8B9DB5] hover:border-[#FF6B4A]'
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customTagInput}
                    onChange={(e) => setCustomTagInput(e.target.value)}
                    placeholder="Thêm tag mới..."
                    className="flex-1 border border-[#253549] bg-[#0F1923] px-3 py-1.5 text-xs text-[#F0EDE6] focus:border-[#FF6B4A] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => addCustomItem('tags', customTagInput, setCustomTagInput)}
                    className="px-3 py-1.5 border border-[#253549] text-xs font-display text-[#FF6B4A] hover:border-[#FF6B4A] cursor-pointer"
                  >
                    + Thêm
                  </button>
                </div>
              </div>

              {/* About / Description */}
              <div>
                <label className="block text-xs font-display uppercase tracking-wider text-[#8B9DB5] mb-1.5">
                  Giới thiệu ngắn (About)
                </label>
                <textarea
                  rows={2}
                  value={form.about}
                  onChange={(e) => setForm({ ...form, about: e.target.value })}
                  className="w-full border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] focus:border-[#FF6B4A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-display uppercase tracking-wider text-[#8B9DB5] mb-1.5">
                  Mô tả chi tiết
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] focus:border-[#FF6B4A] focus:outline-none"
                />
              </div>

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
                  className="px-5 py-2 bg-[#FF6B4A] text-xs font-display font-bold uppercase text-[#0F1923] hover:bg-[#FF6B4A]/90 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Đang lưu...' : editingGame ? 'Lưu thay đổi' : 'Tạo Game'}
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
              // XÁC NHẬN XÓA GAME
            </p>
            <h3 className="font-display text-lg font-bold text-[#F0EDE6] mb-3">
              Xóa "{deleteTarget.name}"?
            </h3>
            <p className="text-xs text-[#8B9DB5] mb-6">
              Hành động này sẽ xóa vĩnh viễn game #{deleteTarget.id} khỏi cơ sở dữ liệu và thư viện liên quan.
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
