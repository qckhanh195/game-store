import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../services/api';
import { ROLE_META } from '../../lib/rbac';
import {
  Gamepad2,
  Users,
  ShoppingBag,
  Coins,
  RefreshCw,
  ArrowRight,
  Plus,
  FolderTree,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await adminApi.getDashboard();
      if (res.success) {
        setData(res);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể tải dữ liệu Dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    adminApi
      .getDashboard()
      .then((res) => {
        if (!cancelled && res.success) {
          setData(res);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Không thể tải dữ liệu Dashboard.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading && !data) {
    return (
      <div className="space-y-6 animate-fade-up">
        <div className="h-10 w-64 bg-[#162232] border border-[#253549] animate-pulse-border" />
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-[#162232] border border-[#253549] animate-pulse-border" />
          ))}
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="border border-[#F87171]/40 bg-[#F87171]/10 p-6 text-[#F87171] flex items-center gap-3">
        <AlertCircle className="w-5 h-5 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  const stats = data?.stats || {
    games: { total: 0, free: 0, paid: 0 },
    users: { total: 0, regular: 0, admins: 0, superadmins: 0, locked: 0 },
    orders: { totalPurchases: 0, totalRevenue: 0 },
  };

  const maxTagCount = Math.max(1, ...(data?.topTags || []).map((t) => t.count));
  const maxCatCount = Math.max(1, ...(data?.topCategories || []).map((c) => c.count));

  const cards = [
    {
      ordinal: '01',
      label: 'Tổng số Game',
      value: stats.games.total.toLocaleString('vi-VN'),
      sub: `${stats.games.paid} có phí · ${stats.games.free} miễn phí`,
      icon: Gamepad2,
      accent: 'text-[#FF6B4A]',
      border: 'hover:border-[#FF6B4A]',
    },
    {
      ordinal: '02',
      label: 'Tài khoản hệ thống',
      value: stats.users.total.toLocaleString('vi-VN'),
      sub: `${stats.users.regular} user · ${stats.users.admins + stats.users.superadmins} admin · ${stats.users.locked} khóa`,
      icon: Users,
      accent: 'text-[#38BDF8]',
      border: 'hover:border-[#38BDF8]',
    },
    {
      ordinal: '03',
      label: 'Tổng lượt mua',
      value: stats.orders.totalPurchases.toLocaleString('vi-VN'),
      sub: 'Lượt sở hữu game toàn hệ thống',
      icon: ShoppingBag,
      accent: 'text-[#4ADE80]',
      border: 'hover:border-[#4ADE80]',
    },
    {
      ordinal: '04',
      label: 'Doanh thu ước tính',
      value: `${(stats.orders.totalRevenue || 0).toLocaleString('vi-VN')}₫`,
      sub: 'Tổng giá trị game đã kích hoạt',
      icon: Coins,
      accent: 'text-[#FFB830]',
      border: 'hover:border-[#FFB830]',
    },
  ];

  return (
    <div className="space-y-8 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#253549] pb-6">
        <div>
          <p className="font-display text-xs tracking-widest text-[#FF6B4A] uppercase mb-1">
            // DASHBOARD
          </p>
          <h1 className="font-display text-3xl font-bold text-[#F0EDE6]">
            Tổng quan hệ thống
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={fetchDashboard}
            disabled={loading}
            className="inline-flex items-center gap-2 border border-[#253549] bg-[#162232] px-4 py-2 text-xs font-display uppercase tracking-wider text-[#8B9DB5] hover:border-[#FF6B4A] hover:text-[#FF6B4A] transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
          <Link
            to="/admin/games"
            className="inline-flex items-center gap-2 bg-[#FF6B4A] px-4 py-2 text-xs font-display font-bold uppercase tracking-wider text-[#0F1923] hover:bg-[#FF6B4A]/90 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Quản lý Game
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.ordinal}
              className={`relative border border-[#253549] bg-[#162232] p-6 transition-all duration-300 hover:-translate-y-1 hover:bg-[#1E2F42] ${card.border}`}
            >
              <span className="absolute top-3 right-4 font-display text-5xl font-bold text-[#FFB830]/5 select-none pointer-events-none">
                {card.ordinal}
              </span>
              <div className="flex items-center gap-2 mb-3">
                <Icon className={`w-4 h-4 ${card.accent}`} />
                <span className="font-display text-xs uppercase tracking-wider text-[#8B9DB5]">
                  {card.label}
                </span>
              </div>
              <div className={`font-display text-3xl font-bold ${card.accent} mb-2`}>
                {card.value}
              </div>
              <p className="text-xs text-[#4A6180]">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts / Distribution */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Tags */}
        <div className="border border-[#253549] bg-[#162232] p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-base font-semibold text-[#F0EDE6] flex items-center gap-2">
              <span className="text-[#FF6B4A] text-xs tracking-widest">//</span>
              Phân bổ Tags phổ biến
            </h2>
            <Link to="/admin/categories" className="text-xs font-display text-[#8B9DB5] hover:text-[#FF6B4A] flex items-center gap-1">
              Chi tiết <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="space-y-3">
            {(data?.topTags || []).map((tag) => (
              <div key={tag.name}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-display text-[#F0EDE6]">{tag.name}</span>
                  <span className="font-display text-[#8B9DB5]">{tag.count} game</span>
                </div>
                <div className="h-2 bg-[#0F1923] border border-[#253549]">
                  <div
                    className="h-full bg-[#FF6B4A]"
                    style={{ width: `${Math.round((tag.count / maxTagCount) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
            {(!data?.topTags || data.topTags.length === 0) && (
              <p className="text-xs text-[#4A6180]">Chưa có dữ liệu tags.</p>
            )}
          </div>
        </div>

        {/* Top Categories */}
        <div className="border border-[#253549] bg-[#162232] p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-base font-semibold text-[#F0EDE6] flex items-center gap-2">
              <span className="text-[#FFB830] text-xs tracking-widest">//</span>
              Phân bổ Danh mục
            </h2>
            <Link to="/admin/categories" className="text-xs font-display text-[#8B9DB5] hover:text-[#FFB830] flex items-center gap-1">
              Chi tiết <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="space-y-3">
            {(data?.topCategories || []).map((cat) => (
              <div key={cat.name}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-display text-[#F0EDE6]">{cat.name}</span>
                  <span className="font-display text-[#8B9DB5]">{cat.count} game</span>
                </div>
                <div className="h-2 bg-[#0F1923] border border-[#253549]">
                  <div
                    className="h-full bg-[#FFB830]"
                    style={{ width: `${Math.round((cat.count / maxCatCount) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
            {(!data?.topCategories || data.topCategories.length === 0) && (
              <p className="text-xs text-[#4A6180]">Chưa có dữ liệu danh mục.</p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Top Purchased Games + Recent Accounts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Purchased Games */}
        <div className="border border-[#253549] bg-[#162232] p-6">
          <h2 className="font-display text-base font-semibold text-[#F0EDE6] flex items-center gap-2 mb-5">
            <span className="text-[#4ADE80] text-xs tracking-widest">//</span>
            Top Game được mua nhiều nhất
          </h2>
          {data?.topPurchasedGames?.length > 0 ? (
            <div className="divide-y divide-[#253549]">
              {data.topPurchasedGames.map((item, idx) => (
                <div key={item.gameId} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-display text-xs font-bold text-[#4A6180] w-5">
                      0{idx + 1}
                    </span>
                    <img
                      src={item.header_img || 'https://placehold.co/120x60/162232/F0EDE6'}
                      alt={item.name || `Game #${item.gameId}`}
                      className="w-14 h-8 object-cover border border-[#253549] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-display text-sm text-[#F0EDE6] truncate">
                        {item.name || `Game #${item.gameId}`}
                      </p>
                      <p className="text-[11px] text-[#4A6180] truncate">
                        {item.developer || 'Unknown'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-display text-sm font-bold text-[#4ADE80]">
                      {item.purchaseCount} lượt
                    </p>
                    <p className="text-[11px] font-display text-[#FFB830]">
                      {(item.revenue || 0).toLocaleString('vi-VN')}₫
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#4A6180] py-4">Chưa có giao dịch mua game nào.</p>
          )}
        </div>

        {/* Recent Users */}
        <div className="border border-[#253549] bg-[#162232] p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-base font-semibold text-[#F0EDE6] flex items-center gap-2">
              <span className="text-[#38BDF8] text-xs tracking-widest">//</span>
              Tài khoản mới gần đây
            </h2>
            <Link to="/admin/users" className="text-xs font-display text-[#8B9DB5] hover:text-[#38BDF8] flex items-center gap-1">
              Tất cả <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {data?.recentUsers?.length > 0 ? (
            <div className="divide-y divide-[#253549]">
              {data.recentUsers.map((u) => {
                const meta = ROLE_META[u.role || 'user'] || ROLE_META.user;
                return (
                  <div key={u._id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={u.avatar || 'https://placehold.co/150'}
                        alt={u.name}
                        className="w-9 h-9 object-cover border border-[#253549] shrink-0"
                        onError={(e) => { e.currentTarget.src = 'https://placehold.co/150'; }}
                      />
                      <div className="min-w-0">
                        <p className="font-display text-sm text-[#F0EDE6] truncate">{u.name}</p>
                        <p className="text-[11px] text-[#8B9DB5] truncate">{u.email}</p>
                      </div>
                    </div>
                    <span className={`border px-2 py-0.5 text-[10px] font-display font-bold uppercase shrink-0 ${meta.badgeClass}`}>
                      {meta.short}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[#4A6180] py-4">Chưa có tài khoản nào.</p>
          )}
        </div>
      </div>

      {/* Quick Navigation Shortcuts */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          to="/admin/categories"
          className="border border-[#253549] bg-[#162232] p-4 flex items-center justify-between hover:border-[#FFB830] hover:bg-[#1E2F42] transition-all"
        >
          <div className="flex items-center gap-3">
            <FolderTree className="w-5 h-5 text-[#FFB830]" />
            <div>
              <p className="font-display text-sm font-bold text-[#F0EDE6]">Danh mục & Tags</p>
              <p className="text-xs text-[#8B9DB5]">Đồng bộ & phân loại game</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#8B9DB5]" />
        </Link>

        <Link
          to="/admin/users"
          className="border border-[#253549] bg-[#162232] p-4 flex items-center justify-between hover:border-[#38BDF8] hover:bg-[#1E2F42] transition-all"
        >
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-[#38BDF8]" />
            <div>
              <p className="font-display text-sm font-bold text-[#F0EDE6]">Tài khoản User</p>
              <p className="text-xs text-[#8B9DB5]">Khóa/mở khóa, chỉnh sửa</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#8B9DB5]" />
        </Link>

        <Link
          to="/admin/admins"
          className="border border-[#253549] bg-[#162232] p-4 flex items-center justify-between hover:border-[#FF6B4A] hover:bg-[#1E2F42] transition-all"
        >
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-[#FF6B4A]" />
            <div>
              <p className="font-display text-sm font-bold text-[#F0EDE6]">Quản trị Admin & RBAC</p>
              <p className="text-xs text-[#8B9DB5]">Cấp quyền & quản lý Admin</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#8B9DB5]" />
        </Link>
      </div>
    </div>
  );
}
