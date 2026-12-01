import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_META } from '../lib/rbac';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#0F1923]">
        <div className="w-10 h-10 border-4 border-[#FF6B4A] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const userRole = user.role || 'user';
  if (allowedRoles && !allowedRoles.includes(userRole)) {
    const meta = ROLE_META[userRole] || ROLE_META.user;
    return (
      <div className="min-h-[75vh] bg-[#0F1923] text-[#F0EDE6] flex items-center justify-center px-6 py-12">
        <div className="max-w-lg w-full border border-[#F87171]/40 bg-[#162232] p-8 text-center animate-fade-up">
          <div className="w-14 h-14 mx-auto mb-5 flex items-center justify-center border border-[#F87171]/40 bg-[#F87171]/10 text-[#F87171]">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <p className="font-display text-xs tracking-widest text-[#F87171] uppercase mb-2">
            // 403 KHÔNG CÓ QUYỀN TRUY CẬP
          </p>
          <h1 className="font-display text-2xl font-bold text-[#F0EDE6] mb-3">
            Khu vực dành riêng cho Quản trị viên
          </h1>
          <p className="text-sm text-[#8B9DB5] mb-6">
            Tài khoản hiện tại của bạn đang ở vai trò{' '}
            <span className={`inline-block border px-2 py-0.5 text-[11px] font-display font-bold ${meta.badgeClass}`}>
              {meta.label}
            </span>{' '}
            và không được cấp quyền truy cập trang này.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 border border-[#253549] bg-[#1E2F42] px-5 py-2.5 text-xs font-display font-bold uppercase tracking-wider text-[#F0EDE6] hover:border-[#FF6B4A] hover:text-[#FF6B4A] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Quay về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
