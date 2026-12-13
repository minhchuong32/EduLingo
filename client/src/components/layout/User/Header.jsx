import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { authService } from '../../../services/auth.service';
import {
  ShoppingCart,
  Menu,
  X,
  Home,
  BookOpen,
  Layers,
  Users,
  User,
  Award,
  LogOut,
  Shield,
} from 'lucide-react';
import Logo from '../../brand/Logo';
import { BRAND } from '../../../config/brand';
import { useNotifications } from '../../../hooks/useNotifications';
import NotificationDropdown from './components/NotificationDropdown';

const DEFAULT_AVATAR =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23ffffff' style='background:%23045e3f;padding:4px;width:100%;height:100%;'><path fill-rule='evenodd' d='M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z' clip-rule='evenodd' /></svg>";

const Header = () => {
  const [user, setUser] = useState(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { notifications, unreadCount, markAllRead, markRead } = useNotifications(!!user);

  useEffect(() => {
    const fetchUser = async () => {
      const isLoggedIn = localStorage.getItem('isLoggedIn');
      const role = localStorage.getItem('role');
      if (isLoggedIn === 'true' && role) {
        try {
          const res = await authService.getProfile(role);
          setUser(res.data);
        } catch (error) {
          console.error('Failed to fetch user profile', error);
          if (error.message && error.message.includes('xác thực')) {
            localStorage.removeItem('isLoggedIn');
            localStorage.removeItem('role');
          }
        }
      }
    };
    fetchUser();
  }, []);

  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'isLoggedIn' && e.newValue !== 'true') {
        setUser(null);
        navigate('/login');
      }
    };

    const handlePageShow = () => {
      const isLoggedIn = localStorage.getItem('isLoggedIn');
      if (isLoggedIn !== 'true') {
        setUser(null);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [navigate]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout failed', error);
    } finally {
      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('role');
      setUser(null);
      setIsDropdownOpen(false);
      setIsMobileMenuOpen(false);
      navigate('/login');
    }
  };

  const isPathActive = (path, exact = false) =>
    exact
      ? location.pathname === path
      : location.pathname === path || (path !== '/' && location.pathname.startsWith(path));

  const getLinkClass = (path, exact = false) =>
    isPathActive(path, exact)
      ? 'text-sm font-bold text-white bg-[#064E3B] px-5 py-2 rounded-full transition-all'
      : 'text-sm font-semibold text-gray-500 hover:text-[#064E3B] px-5 py-2 rounded-full hover:bg-gray-50 transition-all';

  const getMobileLinkClass = (path, exact = false) =>
    isPathActive(path, exact)
      ? 'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-white bg-[#064E3B] transition-colors'
      : 'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50 hover:text-[#064E3B] transition-colors';

  const avatarSrc =
    !user?.profile?.avatarUrl || user?.profile?.avatarUrl === 'default-avatar.png'
      ? DEFAULT_AVATAR
      : user.profile.avatarUrl;

  const profileHref = user
    ? user.role === 'admin'
      ? '/admin/profile'
      : user.role === 'teacher'
      ? '/teacher/profile'
      : '/user/profile'
    : '/login';

  const bottomNavItems = [
    { to: '/', label: 'Trang chủ', icon: Home, exact: true },
    { to: '/courses', label: 'Khóa học', icon: BookOpen, exact: false },
    { to: '/flashcards', label: 'Flashcard', icon: Layers, exact: false },
    { to: '/community', label: 'Cộng đồng', icon: Users, exact: false },
    {
      to: user ? profileHref : '/login',
      label: user ? 'Cá nhân' : 'Đăng nhập',
      icon: User,
      exact: false,
    },
  ];

  return (
    <>
      <nav className="fixed w-full top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 md:h-20">
            {/* Logo */}
            <Link
              to="/"
              aria-label={`${BRAND.name} - Trang chủ`}
              className="min-h-[44px] inline-flex items-center shrink-0"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <span className="md:hidden">
                <Logo variant="full" size="sm" />
              </span>
              <span className="hidden md:inline-flex">
                <Logo variant="full" size="lg" />
              </span>
            </Link>

            {/* Desktop Menu */}
            <div className="hidden md:flex items-center space-x-2">
              <Link to="/" className={getLinkClass('/', true)}>
                Trang chủ
              </Link>
              <Link to="/courses" className={getLinkClass('/courses')}>
                Khóa học
              </Link>
              <Link to="/flashcards" className={getLinkClass('/flashcards')}>
                Flashcard
              </Link>
              {user && (
                <Link to="/achievements" className={getLinkClass('/achievements')}>
                  Thành tích
                </Link>
              )}
              <Link to="/community" className={getLinkClass('/community')}>
                Cộng đồng
              </Link>
            </div>

            {/* Desktop Auth Buttons / User Profile */}
            <div className="hidden md:flex items-center space-x-4">
              {user ? (
                <div className="flex items-center gap-3">
                  <Link
                    to="/my-courses"
                    state={{ activeTab: 'pending' }}
                    className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors"
                    aria-label="Khóa học của tôi"
                  >
                    <ShoppingCart size={20} />
                  </Link>

                  <NotificationDropdown
                    notifications={notifications}
                    unreadCount={unreadCount}
                    markAllRead={markAllRead}
                    markRead={markRead}
                  />

                  <div className="h-6 w-px bg-gray-200 mx-1"></div>

                  <div className="relative" ref={dropdownRef}>
                    <button
                      onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                      className="flex items-center gap-2 pl-2 hover:opacity-85 transition-opacity text-left cursor-pointer"
                    >
                      <div className="text-right hidden sm:block">
                        <p className="text-sm font-bold text-gray-900 truncate max-w-[120px]">
                          {user.profile?.fullName || user.username}
                        </p>
                        <p className="text-[10px] text-gray-500 capitalize">
                          {user.role || 'student'}
                        </p>
                      </div>

                      <img
                        src={avatarSrc}
                        className="w-10 h-10 rounded-full border-2 border-[#10B981] object-cover"
                        alt="Avatar"
                      />
                    </button>

                    {isDropdownOpen && (
                      <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50 overflow-hidden">
                        <div className="px-4 py-3 border-b border-gray-50">
                          <p className="text-sm text-gray-900 font-bold truncate">
                            {user.profile?.fullName || user.username}
                          </p>
                          <p className="text-xs text-gray-500 truncate">{user.email}</p>
                        </div>
                        <Link
                          to={profileHref}
                          className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-[#064E3B] transition-colors font-semibold"
                          onClick={() => setIsDropdownOpen(false)}
                        >
                          Hồ sơ cá nhân
                        </Link>
                        {user.role === 'admin' && (
                          <Link
                            to="/admin/dashboard"
                            className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-[#064E3B] transition-colors font-semibold"
                            onClick={() => setIsDropdownOpen(false)}
                          >
                            Trang quản trị
                          </Link>
                        )}
                        <Link
                          to="/my-courses"
                          className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-[#064E3B] transition-colors font-semibold"
                          onClick={() => setIsDropdownOpen(false)}
                        >
                          Khóa học của tôi
                        </Link>
                        <button
                          onClick={handleLogout}
                          className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors border-t border-gray-50 mt-1 font-bold cursor-pointer"
                        >
                          Đăng xuất
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="text-sm font-semibold text-[#1f3f2d] hover:text-green-800 transition-colors"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    to="/register"
                    className="px-5 py-2.5 rounded-full bg-[#1f3f2d] text-white text-sm font-semibold hover:bg-[#152a1e] transition-colors shadow-lg shadow-green-900/20"
                  >
                    Bắt đầu miễn phí
                  </Link>
                </>
              )}
            </div>

            {/* Mobile Right Controls */}
            <div className="flex md:hidden items-center gap-1.5">
              {user && (
                <>
                  <Link
                    to="/my-courses"
                    state={{ activeTab: 'pending' }}
                    className="w-10 h-10 flex items-center justify-center text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                    aria-label="Khóa học của tôi"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <ShoppingCart size={20} />
                  </Link>
                  <NotificationDropdown
                    notifications={notifications}
                    unreadCount={unreadCount}
                    markAllRead={markAllRead}
                    markRead={markRead}
                  />
                </>
              )}

              <button
                type="button"
                onClick={() => setIsMobileMenuOpen((prev) => !prev)}
                className="w-10 h-10 flex items-center justify-center rounded-xl text-gray-700 hover:bg-gray-100 active:scale-90 transition-all duration-150 cursor-pointer"
                aria-label={isMobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
                aria-expanded={isMobileMenuOpen}
              >
                {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Slide-Over Menu Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px] animate-fade-in-backdrop"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className="fixed top-16 inset-x-0 bottom-0 bg-white overflow-y-auto pb-24 px-4 pt-4 shadow-xl animate-slide-down-menu">
            {user ? (
              <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-100 mb-4">
                <img
                  src={avatarSrc}
                  className="w-12 h-12 rounded-full border-2 border-[#10B981] object-cover shrink-0"
                  alt="Avatar"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-gray-900 truncate">
                    {user.profile?.fullName || user.username}
                  </p>
                  <p className="text-xs text-gray-500 truncate">{user.email}</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 mb-5">
                <Link
                  to="/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-center min-h-[44px] rounded-xl border border-gray-200 text-sm font-bold text-[#1f3f2d] hover:bg-gray-50 transition-colors"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-center min-h-[44px] rounded-xl bg-[#064E3B] text-white text-sm font-bold hover:bg-[#053d2e] transition-colors"
                >
                  Đăng ký miễn phí
                </Link>
              </div>
            )}

            <div className="space-y-1">
              <Link
                to="/"
                className={getMobileLinkClass('/', true)}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <Home size={18} /> Trang chủ
              </Link>
              <Link
                to="/courses"
                className={getMobileLinkClass('/courses')}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <BookOpen size={18} /> Khóa học
              </Link>
              <Link
                to="/flashcards"
                className={getMobileLinkClass('/flashcards')}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <Layers size={18} /> Flashcard
              </Link>
              {user && (
                <Link
                  to="/achievements"
                  className={getMobileLinkClass('/achievements')}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Award size={18} /> Thành tích
                </Link>
              )}
              <Link
                to="/community"
                className={getMobileLinkClass('/community')}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <Users size={18} /> Cộng đồng
              </Link>
            </div>

            {user && (
              <div className="mt-4 pt-4 border-t border-gray-100 space-y-1">
                <Link
                  to="/my-courses"
                  className={getMobileLinkClass('/my-courses')}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <ShoppingCart size={18} /> Khóa học của tôi
                </Link>
                <Link
                  to={profileHref}
                  className={getMobileLinkClass(profileHref)}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <User size={18} /> Hồ sơ cá nhân
                </Link>
                {user.role === 'admin' && (
                  <Link
                    to="/admin/dashboard"
                    className={getMobileLinkClass('/admin/dashboard')}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <Shield size={18} /> Trang quản trị
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <LogOut size={18} /> Đăng xuất
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Điều hướng di động"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-100 shadow-[0_-2px_10px_rgba(0,0,0,0.04)] pb-safe"
      >
        <div className="grid grid-cols-5 h-14 max-w-lg mx-auto">
          {bottomNavItems.map((item) => {
            const IconComp = item.icon;
            const active = isPathActive(item.to, item.exact);
            return (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  window.scrollTo({ top: 0, left: 0, behavior: active ? 'smooth' : 'instant' });
                }}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-all duration-200 active:scale-90 ${
                  active ? 'text-[#064E3B]' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <span
                  className={`absolute top-0 w-6 h-0.5 rounded-full bg-[#064E3B] transition-all duration-200 ${
                    active ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0'
                  }`}
                />
                <IconComp
                  size={20}
                  strokeWidth={active ? 2.4 : 2}
                  className={`transition-transform duration-200 ${active ? '-translate-y-0.5' : ''}`}
                />
                <span className="truncate max-w-[64px]">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
};

export default Header;
