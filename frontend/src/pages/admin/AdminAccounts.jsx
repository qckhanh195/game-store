import { useState, useEffect, useCallback } from 'react';
import { adminApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { ROLE_META, isSuperAdmin } from '../../lib/rbac';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Lock,
  Unlock,
  X,
  CheckCircle,
  AlertCircle,
  Users,
  ShieldAlert,
} from 'lucide-react';

const EMPTY_ACCOUNT = {
  name: '',
  email: '',
  password: '',
  customId: '',
  role: 'user',
  isActive: true,
};

export default function AdminAccounts({ mode = 'users' }) {
  const { user: currentUser } = useAuth();
  const actorIsSuperAdmin = isSuperAdmin(currentUser?.role);
  const isStaffMode = mode === 'admins';

  const [accounts, setAccounts] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState(isStaffMode ? 'staff' : 'user');
  const [statusFilter, setStatusFilter] = useState('all');
  const [alert, setAlert] = useState({ type: '', text: '' });

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [form, setForm] = useState(EMPTY_ACCOUNT);
  const [saving, setSaving] = useState(false);

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const showAlert = (type, text) => {
    setAlert({ type, text });
    setTimeout(() => setAlert({ type: '', text: '' }), 4000);
  };

  const fetchAccounts = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminApi.getUsers({
        page,
        limit: 12,
        search,
        role: roleFilter,
        status: statusFilter,
      });
      if (res.success) {
        setAccounts(res.data);
        setTotalPages(res.totalPages);
        setTotalUsers(res.totalUsers);
      }
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Không thể tải danh sách tài khoản.');
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchAccounts, 250);
    return () => clearTimeout(timer);
  }, [fetchAccounts]);

  const canManageAccount = (target) => {
    if (!currentUser || !target) return false;
    const isSelf = target._id === currentUser.id;
    const targetRole = target.role || 'user';
    if (targetRole === 'user') return true;
    if (actorIsSuperAdmin) return !isSelf;
    return false;
  };

  const openCreateModal = () => {
    setEditingAccount(null);
    setForm({
      ...EMPTY_ACCOUNT,
      role: isStaffMode && actorIsSuperAdmin ? 'admin' : 'user',
    });
    setModalOpen(true);
  };

  const openEditModal = (account) => {
    setEditingAccount(account);
    setForm({
      name: account.name || '',
      email: account.email || '',
      password: '',
      customId: account.customId || '',
      role: account.role || 'user',
      isActive: account.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showAlert('error', 'Tên hiển thị không được để trống.');
      return;
    }
    if (!editingAccount && (!form.email.trim() || form.password.length < 6)) {
      showAlert('error', 'Vui lòng nhập Email hợp lệ và Mật khẩu tối thiểu 6 ký tự.');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        name: form.name.trim(),
        customId: form.customId.trim(),
        role: form.role,
        isActive: form.isActive,
      };
      if (!editingAccount) {
        payload.email = form.email.trim();
        payload.password = form.password;
      } else if (form.password.trim()) {
        payload.password = form.password.trim();
      }

      const res = editingAccount
        ? await adminApi.updateUser(editingAccount._id, payload)
        : await adminApi.createUser(payload);

      if (res.success) {
        showAlert('success', res.message);
        setModalOpen(false);
        fetchAccounts();
      }
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Lỗi khi lưu tài khoản.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (account) => {
    try {
      const nextStatus = account.isActive === false;
      const res = await adminApi.toggleUserStatus(account._id, nextStatus);
      if (res.success) {
        showAlert('success', res.message);
        fetchAccounts();
      }
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Không thể thay đổi trạng thái.');
    }
  };

  const handleQuickRoleChange = async (account, nextRole) => {
    try {
      const res = await adminApi.updateUserRole(account._id, nextRole);
      if (res.success) {
        showAlert('success', res.message);
        fetchAccounts();
      }
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Không thể cập nhật vai trò.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const res = await adminApi.deleteUser(deleteTarget._id);
      if (res.success) {
        showAlert('success', res.message);
        setDeleteTarget(null);
        fetchAccounts();
      }
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Không thể xóa tài khoản.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#253549] pb-6">
        <div>
          <p className="font-display text-xs tracking-widest text-[#38BDF8] uppercase mb-1">
            // {isStaffMode ? 'QUẢN TRỊ ADMIN' : 'QUẢN LÝ TÀI KHOẢN USER'}
          </p>
          <h1 className="font-display text-3xl font-bold text-[#F0EDE6]">
            {isStaffMode ? 'Tài khoản Quản trị viên' : 'Tài khoản Người dùng'} ({totalUsers})
          </h1>
        </div>

        {(!isStaffMode || actorIsSuperAdmin) && (
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 bg-[#FF6B4A] px-4 py-2.5 text-xs font-display font-bold uppercase tracking-wider text-[#0F1923] hover:bg-[#FF6B4A]/90 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {isStaffMode ? 'Thêm Admin mới' : 'Tạo User mới'}
          </button>
        )}
      </div>

      {/* RBAC Notice for Admin on Staff page */}
      {isStaffMode && !actorIsSuperAdmin && (
        <div className="border border-[#FFB830]/40 bg-[#FFB830]/10 p-4 flex items-start gap-3 text-xs text-[#FFB830]">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Bạn đang đăng nhập với vai trò <strong>Admin</strong>. Bạn có thể xem danh sách quản trị viên, nhưng chỉ{' '}
            <strong>Super Admin</strong> mới có quyền tạo, chỉnh sửa, khóa hoặc xóa tài khoản Admin khác.
          </span>
        </div>
      )}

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
            placeholder="Tìm theo tên, email hoặc Custom ID..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full border border-[#253549] bg-[#0F1923] pl-9 pr-3 py-2 text-sm text-[#F0EDE6] placeholder:text-[#4A6180] focus:border-[#FF6B4A] focus:outline-none"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] focus:border-[#FF6B4A] focus:outline-none"
        >
          {isStaffMode ? (
            <>
              <option value="staff">Tất cả Admin & Super Admin</option>
              <option value="admin">Chỉ Admin</option>
              <option value="superadmin">Chỉ Super Admin</option>
            </>
          ) : (
            <>
              <option value="user">Chỉ Người dùng (User)</option>
              <option value="all">Tất cả vai trò</option>
              <option value="staff">Admin & Super Admin</option>
            </>
          )}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] focus:border-[#FF6B4A] focus:outline-none"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="active">Đang hoạt động</option>
          <option value="locked">Đã khóa</option>
        </select>
      </div>

      {/* Table */}
      <div className="border border-[#253549] bg-[#162232] overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[780px]">
          <thead>
            <tr className="border-b border-[#253549] bg-[#0F1923] text-[11px] font-display uppercase tracking-wider text-[#8B9DB5]">
              <th className="py-3.5 px-4">Tài khoản</th>
              <th className="py-3.5 px-4">Vai trò</th>
              <th className="py-3.5 px-4">Trạng thái</th>
              <th className="py-3.5 px-4">Game đã mua</th>
              <th className="py-3.5 px-4">Ngày tạo</th>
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
            ) : accounts.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center">
                  <Users className="w-10 h-10 text-[#4A6180] mx-auto mb-2" />
                  <p className="font-display text-sm text-[#8B9DB5]">Không tìm thấy tài khoản nào.</p>
                </td>
              </tr>
            ) : (
              accounts.map((acc) => {
                const roleKey = acc.role || 'user';
                const roleMeta = ROLE_META[roleKey] || ROLE_META.user;
                const isSelf = acc._id === currentUser?.id;
                const manageable = canManageAccount(acc);
                const editable = manageable || isSelf;

                return (
                  <tr key={acc._id} className="hover:bg-[#1E2F42]/50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={acc.avatar || 'https://placehold.co/150'}
                          alt={acc.name}
                          className="w-9 h-9 object-cover border border-[#253549] shrink-0"
                          onError={(e) => {
                            e.currentTarget.src = 'https://placehold.co/150';
                          }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-display font-semibold text-[#F0EDE6] truncate max-w-[180px]">
                              {acc.name}
                            </p>
                            {isSelf && (
                              <span className="text-[9px] font-display uppercase border border-[#4ADE80]/40 text-[#4ADE80] px-1.5 py-0.5">
                                Bạn
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#8B9DB5] truncate max-w-[220px]">
                            {acc.email}
                            {acc.customId ? ` · @${acc.customId}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      {actorIsSuperAdmin && !isSelf ? (
                        <select
                          value={roleKey}
                          onChange={(e) => handleQuickRoleChange(acc, e.target.value)}
                          className={`border px-2 py-1 text-[11px] font-display font-bold uppercase bg-[#0F1923] focus:outline-none cursor-pointer ${roleMeta.badgeClass}`}
                        >
                          <option value="user" className="bg-[#0F1923] text-[#F0EDE6]">
                            User
                          </option>
                          <option value="admin" className="bg-[#0F1923] text-[#F0EDE6]">
                            Admin
                          </option>
                          <option value="superadmin" className="bg-[#0F1923] text-[#F0EDE6]">
                            Super Admin
                          </option>
                        </select>
                      ) : (
                        <span
                          className={`inline-block border px-2 py-0.5 text-[10px] font-display font-bold uppercase ${roleMeta.badgeClass}`}
                        >
                          {roleMeta.label}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      {acc.isActive !== false ? (
                        <span className="inline-block border border-[#4ADE80]/30 bg-[#4ADE80]/10 text-[#4ADE80] px-2 py-0.5 text-[10px] font-display font-bold uppercase">
                          Hoạt động
                        </span>
                      ) : (
                        <span className="inline-block border border-[#F87171]/30 bg-[#F87171]/10 text-[#F87171] px-2 py-0.5 text-[10px] font-display font-bold uppercase">
                          Đã khóa
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 font-display text-xs text-[#F0EDE6]">
                      {(acc.purchasedGames || []).length} game
                    </td>

                    <td className="py-3 px-4 font-display text-xs text-[#8B9DB5]">
                      {acc.createdAt
                        ? new Date(acc.createdAt).toLocaleDateString('vi-VN')
                        : '—'}
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          disabled={!editable}
                          onClick={() => openEditModal(acc)}
                          title="Chỉnh sửa"
                          className="p-2 border border-[#253549] text-[#8B9DB5] disabled:opacity-30 hover:border-[#FFB830] hover:text-[#FFB830] transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          disabled={!manageable}
                          onClick={() => handleToggleStatus(acc)}
                          title={acc.isActive !== false ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                          className="p-2 border border-[#253549] text-[#8B9DB5] disabled:opacity-30 hover:border-[#38BDF8] hover:text-[#38BDF8] transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                          {acc.isActive !== false ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : (
                            <Unlock className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          disabled={!manageable}
                          onClick={() => setDeleteTarget(acc)}
                          title="Xóa tài khoản"
                          className="p-2 border border-[#253549] text-[#8B9DB5] disabled:opacity-30 hover:border-[#F87171] hover:text-[#F87171] transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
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
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#162232] border border-[#253549] w-full max-w-md p-6">
            <div className="flex items-center justify-between border-b border-[#253549] pb-4 mb-5">
              <div>
                <p className="font-display text-[10px] tracking-widest text-[#38BDF8] uppercase">
                  // {editingAccount ? 'CHỈNH SỬA TÀI KHOẢN' : 'TẠO TÀI KHOẢN MỚI'}
                </p>
                <h2 className="font-display text-lg font-bold text-[#F0EDE6]">
                  {editingAccount ? editingAccount.email : 'Thêm tài khoản'}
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
                  className="w-full border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] focus:border-[#FF6B4A] focus:outline-none"
                />
              </div>

              {!editingAccount && (
                <div>
                  <label className="block text-xs font-display uppercase tracking-wider text-[#8B9DB5] mb-1.5">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] focus:border-[#FF6B4A] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-display uppercase tracking-wider text-[#8B9DB5] mb-1.5">
                  {editingAccount ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu *'}
                </label>
                <input
                  type="password"
                  required={!editingAccount}
                  minLength={editingAccount ? undefined : 6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] focus:border-[#FF6B4A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-display uppercase tracking-wider text-[#8B9DB5] mb-1.5">
                  Custom ID
                </label>
                <input
                  type="text"
                  value={form.customId}
                  onChange={(e) => setForm({ ...form, customId: e.target.value })}
                  placeholder="VD: gamer_pro"
                  className="w-full border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] focus:border-[#FF6B4A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-display uppercase tracking-wider text-[#8B9DB5] mb-1.5">
                  Vai trò (Role)
                </label>
                <select
                  disabled={!actorIsSuperAdmin || editingAccount?._id === currentUser?.id}
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full border border-[#253549] bg-[#0F1923] px-3 py-2 text-sm text-[#F0EDE6] disabled:opacity-50 focus:border-[#FF6B4A] focus:outline-none"
                >
                  <option value="user">Người dùng (User)</option>
                  {actorIsSuperAdmin && (
                    <>
                      <option value="admin">Admin</option>
                      <option value="superadmin">Super Admin</option>
                    </>
                  )}
                </select>
              </div>

              {editingAccount?._id !== currentUser?.id && (
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="w-4 h-4 accent-[#FF6B4A]"
                  />
                  <span className="text-xs font-display uppercase tracking-wider text-[#F0EDE6]">
                    Tài khoản đang hoạt động (không bị khóa)
                  </span>
                </label>
              )}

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
                  {saving ? 'Đang lưu...' : editingAccount ? 'Cập nhật' : 'Tạo tài khoản'}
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
              // XÁC NHẬN XÓA TÀI KHOẢN
            </p>
            <h3 className="font-display text-lg font-bold text-[#F0EDE6] mb-3">
              Xóa "{deleteTarget.email}"?
            </h3>
            <p className="text-xs text-[#8B9DB5] mb-6">
              Tài khoản và toàn bộ dữ liệu thư viện của người dùng này sẽ bị xóa vĩnh viễn.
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
