import { Link, useLocation } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import { useAuth } from '../context/AuthContext';
import { isAdminRole } from '../lib/rbac';
import { Gamepad2, Home, Sparkles, Grid3X3, Package, ShoppingCart, LogOut, ShieldCheck } from 'lucide-react';

const tabs = [
  { to: '/', label: 'Trang chủ', icon: Home, exact: true },
  { to: '/goi-y', label: 'Gợi ý', icon: Sparkles },
  { to: '/danh-muc', label: 'Danh mục', icon: Grid3X3 },
  { to: '/da-mua', label: 'Đã mua', icon: Package },
];

export default function Navbar() {
  const { cartItems } = useCart();
  const { user, logout } = useAuth();
  const location = useLocation();

  const isActive = (tab) => {
    if (tab.exact) return location.pathname === tab.to;
    return location.pathname.startsWith(tab.to);
  };

  return (
    <nav className="bg-[#162232] border-b border-[#253549] sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center gap-2 font-display font-bold text-lg tracking-widest text-[#FF6B4A] shrink-0"
          >
            <Gamepad2 className="w-6 h-6" />
            GAMESTORE
          </Link>

          {/* Tab navigation */}
          <div className="flex items-center gap-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = isActive(tab);
              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  className={`flex items-center gap-1.5 px-3 py-2 text-xs font-display tracking-wide
                              transition-all duration-200 border-b-2
                              ${active
                                ? 'text-[#FF6B4A] border-[#FF6B4A]'
                                : 'text-[#8B9DB5] border-transparent hover:text-[#F0EDE6] hover:border-[#253549]'
                              }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Right Section: Cart & Auth */}
          <div className="flex items-center gap-3">
            {/* Cart icon */}
            <Link
              to="/cart"
              className="relative p-2 border border-[#253549] text-[#8B9DB5]
                         hover:border-[#FF6B4A] hover:text-[#FF6B4A] transition-all"
            >
              <ShoppingCart className="w-5 h-5" />
              {cartItems.length > 0 && (
                <span className="absolute -top-2 -right-2 bg-[#FF6B4A] text-[#0F1923]
                                 text-[10px] font-bold rounded-full w-4 h-4
                                 flex items-center justify-center animate-bounce-once">
                  {cartItems.length}
                </span>
              )}
            </Link>

            {/* Auth control */}
            <div className="flex items-center gap-3 pl-3 border-l border-[#253549]">
              {user ? (
                <div className="flex items-center gap-3">
                  {isAdminRole(user.role) && (
                    <Link
                      to="/admin"
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 border text-xs font-display font-bold uppercase tracking-wider transition-all ${
                        location.pathname.startsWith('/admin')
                          ? 'bg-[#FFB830] border-[#FFB830] text-[#0F1923]'
                          : 'border-[#FFB830]/50 bg-[#FFB830]/10 text-[#FFB830] hover:bg-[#FFB830] hover:text-[#0F1923]'
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span className="hidden md:inline">Admin</span>
                    </Link>
                  )}

                  <Link
                    to="/profile"
                    className="flex items-center group hover:text-[#FF6B4A] transition-colors"
                  >
                    <img
                      src={user.avatar || 'https://placehold.co/150'}
                      alt={user.name}
                      className="w-8 h-8 rounded-full border border-[#253549] group-hover:border-[#FF6B4A] transition-colors object-cover"
                      onError={(e) => { e.target.src = 'https://placehold.co/150'; }}
                    />
                  </Link>

                  <button
                    onClick={logout}
                    title="Đăng xuất"
                    className="p-2 text-[#8B9DB5] hover:text-[#F87171] transition-all cursor-pointer"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Link
                    to="/login"
                    className="px-3 py-1.5 border border-[#253549] text-xs font-display font-bold uppercase tracking-wider text-[#8B9DB5] hover:border-[#FF6B4A] hover:text-[#FF6B4A] transition-all"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    to="/register"
                    className="hidden sm:inline px-3 py-1.5 bg-[#FF6B4A] text-xs font-display font-bold uppercase tracking-wider text-[#0F1923] hover:bg-[#FF6B4A]/90 transition-all"
                  >
                    Đăng ký
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}