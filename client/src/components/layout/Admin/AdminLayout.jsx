import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Settings, Bell, HelpCircle, Search, Plus, Menu, X } from 'lucide-react';
import Logo from '../../brand/Logo';
import Icon from '../../brand/Icon';
import { BRAND } from '../../../config/brand';
import { authService } from '../../../services/auth.service';

const AdminLayout = () => {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navigation = [
    { name: 'Tổng quan hệ thống', href: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Quản lý người dùng', href: '/admin/users', brandIcon: 'user' },
    { name: 'Giám sát khóa học', href: '/admin/courses', brandIcon: 'course' },
    { name: 'Cài đặt', href: '/admin/settings', icon: Settings },
  ];

  const [user, setUser] = useState(null);

  useEffect(() => {
    const fetchUser = async () => {
      const isLoggedIn = localStorage.getItem('isLoggedIn');
      const role = localStorage.getItem('role');
      if (isLoggedIn === 'true' && role) {
        try {
          const res = await authService.getProfile(role);
          setUser(res.data);
        } catch (error) {
          console.error('Failed to fetch admin profile', error);
        }
      }
    };
    fetchUser();
  }, []);

  const avatarSrc =
    !user?.profile?.avatarUrl || user?.profile?.avatarUrl === 'default-avatar.png'
      ? "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23ffffff' style='background:%23045e3f;padding:4px;width:100%;height:100%;'><path fill-rule='evenodd' d='M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z' clip-rule='evenodd' /></svg>"
      : user.profile.avatarUrl;

  return (
    <div className="min-h-screen bg-[#f5f7f5] flex overflow-x-hidden">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/45 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`w-64 bg-[#045e3f] text-white flex flex-col fixed inset-y-0 left-0 z-40 transform transition-transform duration-200 ease-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 lg:p-6 flex items-start justify-between">
          <div>
            <Link
              to="/"
              aria-label={`${BRAND.name} - Trang chủ`}
              className="inline-flex items-center min-h-[44px] mb-1 hover:opacity-90 transition-opacity"
              onClick={() => setSidebarOpen(false)}
            >
              <Logo variant="full" size="sm" tone="light" />
            </Link>
            <p className="text-green-200 text-xs font-semibold px-1">Bảng điều khiển quản trị</p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-2 rounded-lg text-green-100 hover:bg-[#066a48] cursor-pointer"
            aria-label="Đóng thanh điều hướng"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto">
          {navigation.map((item) => {
            const isActive = location.pathname.includes(item.href);
            return (
              <Link
                key={item.name}
                to={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition-colors ${
                  isActive
                    ? 'bg-[#0f7652] text-white'
                    : 'text-green-100 hover:bg-[#066a48] hover:text-white'
                }`}
              >
                {item.brandIcon ? <Icon name={item.brandIcon} size={18} /> : <item.icon size={18} />}
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4">
          <Link
            to="/admin/courses"
            onClick={() => setSidebarOpen(false)}
            className="w-full flex items-center justify-center gap-2 py-3 bg-[#0f7652] hover:bg-[#158f64] text-white rounded-xl text-sm font-bold transition-colors"
          >
            <Plus size={16} /> Khóa học mới
          </Link>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen min-w-0">
        {/* Top Navbar */}
        <header className="bg-white h-16 lg:h-20 border-b border-gray-100 flex items-center justify-between gap-3 px-4 lg:px-8 sticky top-0 z-20">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl text-gray-700 hover:bg-gray-100 shrink-0 cursor-pointer"
              aria-label="Mở thanh điều hướng"
            >
              <Menu size={22} />
            </button>

            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Tìm kiếm đơn hàng, khóa học..."
                className="w-full pl-10 pr-4 py-2 lg:py-2.5 bg-gray-50 border border-gray-100 rounded-xl text-sm outline-none focus:bg-white focus:border-green-300 transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 lg:gap-5 shrink-0">
            <button className="text-gray-400 hover:text-gray-600 relative p-1.5" aria-label="Thông báo">
              <Bell size={20} />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <button className="hidden sm:inline-flex text-gray-400 hover:text-gray-600 p-1.5" aria-label="Trợ giúp">
              <HelpCircle size={20} />
            </button>
            <div className="hidden sm:block h-8 w-px bg-gray-200 mx-1"></div>
            <Link to="/admin/profile" className="flex items-center gap-2.5 hover:opacity-85 transition-all text-left">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-gray-900 truncate max-w-[140px]">
                  {user?.profile?.fullName || user?.username || 'Quản trị viên'}
                </p>
                <p className="text-[10px] font-bold text-[#10B981] uppercase tracking-wide">
                  QUẢN TRỊ VIÊN CẤP CAO
                </p>
              </div>
              <div className="w-9 h-9 lg:w-10 lg:h-10 rounded-full bg-green-100 overflow-hidden border-2 border-white shadow-sm flex items-center justify-center shrink-0">
                <img src={avatarSrc} alt="Admin" className="w-full h-full object-cover" />
              </div>
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-x-hidden">
          <div key={location.pathname} className="animate-page-enter">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
