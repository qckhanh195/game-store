import { useState } from 'react';
import { NavLink, Link, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLE_META } from '../../lib/rbac';
import {
  LayoutDashboard,
  Gamepad2,
  FolderTree,
  Users,
  ShieldCheck,
  KeyRound,
  ArrowLeft,
  Menu,
  X,
} from 'lucide-react';

const navItems = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/games', label: 'Quản lý Game', icon: Gamepad2 },
  { to: '/admin/categories', label: 'Danh mục & Tags', icon: FolderTree },
  { to: '/admin/users', label: 'Tài khoản User', icon: Users },
  { to: '/admin/admins', label: 'Tài khoản Admin', icon: ShieldCheck },
  { to: '/admin/roles', label: 'Phân quyền (RBAC)', icon: KeyRound },
];

function SidebarContent({ user, roleMeta, onNavigate }) {
  return (
    <div className="flex flex-col h-full bg-[#162232] border-r border-[#253549]">
      {/* Header */}
      <div className="p-5 border-b border-[#253549]">
        <p className="font-display text-[10px] tracking-widest text-[#FF6B4A] uppercase mb-1">
          // HỆ THỐNG QUẢN TRỊ
        </p>
        <h2 className="font-display text-lg font-bold tracking-wider text-[#F0EDE6]">
          ADMIN PORTAL
        </h2>
      </div>

      {/* Current Admin Identity */}
      {user && (
        <div className="p-4 border-b border-[#253549] bg-[#0F1923]/60">
          <div className="flex items-center gap-3">
            <img
              src={user.avatar || 'https://placehold.co/150'}
              alt={user.name}
              className="w-10 h-10 object-cover border border-[#253549]"
              onError={(e) => { e.currentTarget.src = 'https://placehold.co/150'; }}
            />
            <div className="min-w-0 flex-1">
              <p className="font-display text-sm font-bold text-[#F0EDE6] truncate">
                {user.name}
              </p>
              <span className={`inline-block mt-1 border px-1.5 py-0.5 text-[9px] font-display font-bold uppercase tracking-wider ${roleMeta.badgeClass}`}>
                {roleMeta.short}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 text-xs font-display tracking-wide border transition-all ${
                  isActive
                    ? 'bg-[#FF6B4A]/10 border-[#FF6B4A] text-[#FF6B4A] font-bold'
                    : 'border-transparent text-[#8B9DB5] hover:bg-[#1E2F42] hover:text-[#F0EDE6] hover:border-[#253549]'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Back to store */}
      <div className="p-3 border-t border-[#253549]">
        <Link
          to="/"
          className="flex items-center gap-2 px-3.5 py-2.5 border border-[#253549] bg-[#0F1923] text-xs font-display text-[#8B9DB5] hover:border-[#FF6B4A] hover:text-[#FF6B4A] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Về cửa hàng
        </Link>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const roleMeta = ROLE_META[user?.role || 'user'] || ROLE_META.user;

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#0F1923] text-[#F0EDE6] font-body flex flex-col lg:flex-row">
      {/* Mobile Top Bar */}
      <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-[#162232] border-b border-[#253549]">
        <div className="flex items-center gap-2">
          <span className="font-display text-xs tracking-widest text-[#FF6B4A]">// ADMIN</span>
          <span className="font-display text-sm font-bold text-[#F0EDE6]">PORTAL</span>
        </div>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 border border-[#253549] text-[#8B9DB5] hover:border-[#FF6B4A] hover:text-[#FF6B4A]"
          aria-label="Mở menu quản trị"
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div className="w-64 h-full">
            <SidebarContent
              user={user}
              roleMeta={roleMeta}
              onNavigate={() => setSidebarOpen(false)}
            />
          </div>
          <div
            className="flex-1 bg-black/60"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0">
        <div className="sticky top-14 h-[calc(100vh-3.5rem)]">
          <SidebarContent user={user} roleMeta={roleMeta} />
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 p-6 md:p-8">
        <div className="max-w-7xl mx-auto">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
