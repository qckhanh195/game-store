export const ROLES = {
  USER: 'user',
  ADMIN: 'admin',
  SUPERADMIN: 'superadmin',
};

export const isAdminRole = (role) => role === ROLES.ADMIN || role === ROLES.SUPERADMIN;
export const isSuperAdmin = (role) => role === ROLES.SUPERADMIN;

export const ROLE_META = {
  superadmin: {
    label: 'Super Admin',
    short: 'SUPERADMIN',
    description: 'Toàn quyền hệ thống, quản lý Admin & phân quyền RBAC',
    badgeClass: 'border-[#FFB830]/50 bg-[#FFB830]/10 text-[#FFB830]',
  },
  admin: {
    label: 'Admin',
    short: 'ADMIN',
    description: 'Quản trị cửa hàng: Dashboard, Game, Danh mục & Tài khoản User',
    badgeClass: 'border-[#FF6B4A]/50 bg-[#FF6B4A]/10 text-[#FF6B4A]',
  },
  user: {
    label: 'Người dùng',
    short: 'USER',
    description: 'Khách hàng cửa hàng: Mua game, quản lý thư viện & hồ sơ',
    badgeClass: 'border-[#38BDF8]/40 bg-[#38BDF8]/10 text-[#38BDF8]',
  },
};

export const PERMISSION_MATRIX = [
  {
    module: 'Cửa hàng & Mua game',
    action: 'Xem danh mục, giỏ hàng, thanh toán, hồ sơ cá nhân',
    user: true,
    admin: true,
    superadmin: true,
  },
  {
    module: 'Admin Dashboard',
    action: 'Xem thống kê doanh thu, lượt mua, biểu đồ hệ thống',
    user: false,
    admin: true,
    superadmin: true,
  },
  {
    module: 'Quản lý Game',
    action: 'Thêm, sửa, xóa sản phẩm game và metadata',
    user: false,
    admin: true,
    superadmin: true,
  },
  {
    module: 'Quản lý Danh mục & Tags',
    action: 'Tạo, đổi tên đồng bộ, xóa danh mục & tags',
    user: false,
    admin: true,
    superadmin: true,
  },
  {
    module: 'Quản lý Tài khoản User',
    action: 'Xem, tạo, chỉnh sửa, khóa/mở khóa, xóa tài khoản User',
    user: false,
    admin: true,
    superadmin: true,
  },
  {
    module: 'Quản lý Tài khoản Admin',
    action: 'Tạo, chỉnh sửa, khóa/mở khóa, xóa tài khoản Admin',
    user: false,
    admin: false,
    superadmin: true,
  },
  {
    module: 'Phân quyền (RBAC)',
    action: 'Nâng/hạ quyền giữa User, Admin và Super Admin',
    user: false,
    admin: false,
    superadmin: true,
  },
];
