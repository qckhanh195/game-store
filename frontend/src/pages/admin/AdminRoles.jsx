import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { PERMISSION_MATRIX, ROLE_META, isSuperAdmin } from '../../lib/rbac';
import { Check, X, ShieldCheck, Users, Crown, ArrowRight } from 'lucide-react';

export default function AdminRoles() {
  const { user } = useAuth();
  const [counts, setCounts] = useState({ regular: 0, admins: 0, superadmins: 0 });

  useEffect(() => {
    adminApi
      .getDashboard()
      .then((res) => {
        if (res.success && res.stats?.users) {
          setCounts({
            regular: res.stats.users.regular,
            admins: res.stats.users.admins,
            superadmins: res.stats.users.superadmins,
          });
        }
      })
      .catch(() => {});
  }, []);

  const roleCards = [
    {
      key: 'user',
      icon: Users,
      count: counts.regular,
      accent: 'text-[#38BDF8]',
      border: 'border-[#38BDF8]/40',
      link: '/admin/users',
      linkLabel: 'Quản lý User',
    },
    {
      key: 'admin',
      icon: ShieldCheck,
      count: counts.admins,
      accent: 'text-[#FF6B4A]',
      border: 'border-[#FF6B4A]/40',
      link: '/admin/admins',
      linkLabel: 'Danh sách Admin',
    },
    {
      key: 'superadmin',
      icon: Crown,
      count: counts.superadmins,
      accent: 'text-[#FFB830]',
      border: 'border-[#FFB830]/40',
      link: '/admin/admins',
      linkLabel: 'Quản trị cấp cao',
    },
  ];

  const currentRoleMeta = ROLE_META[user?.role || 'user'] || ROLE_META.user;

  return (
    <div className="space-y-8 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#253549] pb-6">
        <div>
          <p className="font-display text-xs tracking-widest text-[#FFB830] uppercase mb-1">
            // PHÂN QUYỀN (RBAC)
          </p>
          <h1 className="font-display text-3xl font-bold text-[#F0EDE6]">
            Ma trận vai trò & quyền hạn
          </h1>
        </div>
        <div className="flex items-center gap-2 border border-[#253549] bg-[#162232] px-4 py-2">
          <span className="text-xs text-[#8B9DB5]">Quyền hiện tại của bạn:</span>
          <span className={`border px-2 py-0.5 text-[10px] font-display font-bold uppercase ${currentRoleMeta.badgeClass}`}>
            {currentRoleMeta.label}
          </span>
        </div>
      </div>

      {/* Role Cards */}
      <div className="grid gap-5 md:grid-cols-3">
        {roleCards.map((card) => {
          const Icon = card.icon;
          const meta = ROLE_META[card.key];
          return (
            <div key={card.key} className={`border bg-[#162232] p-6 ${card.border}`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Icon className={`w-5 h-5 ${card.accent}`} />
                  <h2 className={`font-display text-lg font-bold ${card.accent}`}>
                    {meta.label}
                  </h2>
                </div>
                <span className="font-display text-2xl font-bold text-[#F0EDE6]">
                  {card.count}
                </span>
              </div>
              <p className="text-xs text-[#8B9DB5] leading-relaxed mb-5">
                {meta.description}
              </p>
              <Link
                to={card.link}
                className="inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-[#F0EDE6] hover:text-[#FF6B4A] transition-colors"
              >
                {card.linkLabel}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          );
        })}
      </div>

      {/* Permission Matrix Table */}
      <div className="border border-[#253549] bg-[#162232] overflow-hidden">
        <div className="p-5 border-b border-[#253549] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-[#F0EDE6]">
            Chi tiết quyền theo từng chức năng
          </h2>
          {!isSuperAdmin(user?.role) && (
            <span className="text-xs text-[#FFB830]">
              * Chỉ Super Admin có quyền thay đổi vai trò tài khoản trong hệ thống.
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#253549] bg-[#0F1923] text-[11px] font-display uppercase tracking-wider text-[#8B9DB5]">
                <th className="py-3.5 px-5">Phân hệ</th>
                <th className="py-3.5 px-5">Mô tả thao tác</th>
                <th className="py-3.5 px-5 text-center text-[#38BDF8]">User</th>
                <th className="py-3.5 px-5 text-center text-[#FF6B4A]">Admin</th>
                <th className="py-3.5 px-5 text-center text-[#FFB830]">Super Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#253549] text-sm">
              {PERMISSION_MATRIX.map((row) => (
                <tr key={row.module} className="hover:bg-[#1E2F42]/50 transition-colors">
                  <td className="py-3.5 px-5 font-display font-semibold text-[#F0EDE6]">
                    {row.module}
                  </td>
                  <td className="py-3.5 px-5 text-xs text-[#8B9DB5]">{row.action}</td>
                  {[row.user, row.admin, row.superadmin].map((allowed, idx) => (
                    <td key={idx} className="py-3.5 px-5 text-center">
                      {allowed ? (
                        <span className="inline-flex items-center justify-center w-6 h-6 border border-[#4ADE80]/40 bg-[#4ADE80]/10 text-[#4ADE80]">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      ) : (
                        <span className="inline-flex items-center justify-center w-6 h-6 border border-[#253549] bg-[#0F1923] text-[#4A6180]">
                          <X className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
