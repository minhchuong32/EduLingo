import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { User, Menu, X, LayoutDashboard, BookOpen, Plus, LogOut } from 'lucide-react';
import Logo from '../../brand/Logo';
import { BRAND } from '../../../config/brand';
import { useNotifications } from '../../../hooks/useNotifications';
import NotificationDropdown from '../User/components/NotificationDropdown';

const TeacherHeader = ({ user, handleLogout }) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const dropdownRef = useRef(null);
  const location = useLocation();
  const { notifications, unreadCount, markAllRead, markRead } = useNotifications(!!user);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navLinks = [
    { to: '/teacher/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/teacher/courses', label: 'Khóa học', icon: BookOpen },
  ];

  const getLinkClass = (path) => {
    const isActive =
      location.pathname === path || (path !== '/' && location.pathname.startsWith(path));
    return isActive
      ? 'text-sm font-bold text-white bg-[#064E3B] px-4 py-2 rounded-full transition-all'
      : 'text-sm font-semibold text-gray-500 hover:text-[#064E3B] px-4 py-2 rounded-full hover:bg-gray-50 transition-all';
  };

  const avatarSrc =
    !user?.profile?.avatarUrl || user?.profile?.avatarUrl === 'default-avatar.png'
      ? `https://ui-avatars.com/api/?name=${user?.username || 'T'}&background=10B981&color=fff`
      : user.profile.avatarUrl;

  return (
    <>
      <nav className="fixed w-full top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link
              to="/"
              aria-label={`${BRAND.name} - Trang chủ`}
              className="min-h-[44px] inline-flex items-center shrink-0"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <Logo variant="full" size="sm" />
            </Link>

            {/* Desktop Nav */}
            <div className="hidden md:flex items-center space-x-1">
              {navLinks.map((link) => (
                <Link key={link.label} to={link.to} className={getLinkClass(link.to)}>
                  {link.label}
                </Link>
              ))}
            </div>

            {/* Desktop Right Actions */}
            <div className="hidden md:flex items-center gap-3">
              <Link
                to="/teacher/courses/create"
                className="flex items-center gap-2 px-4 py-2 bg-[#1f3f2d] hover:bg-[#152a1e] text-white text-sm font-bold rounded-full transition-all shadow-md shadow-green-900/20"
              >
                <span>+ Tạo khóa học mới</span>
              </Link>

              <NotificationDropdown
                notifications={notifications}
                unreadCount={unreadCount}
                markAllRead={markAllRead}
                markRead={markRead}
              />

              <div className="h-6 w-px bg-gray-200"></div>

              {user ? (
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    className="flex items-center gap-2 hover:opacity-85 transition-opacity cursor-pointer"
                  >
                    <div className="text-right">
                      <p className="text-sm font-bold text-gray-900 leading-tight">
                        {user.profile?.fullName || user.username}
                      </p>
                      <p className="text-[10px] text-[#10B981] font-bold uppercase tracking-wide">
                        Teacher
                      </p>
                    </div>
                    <img
                      src={avatarSrc}
                      className="w-9 h-9 rounded-full border-2 border-[#10B981] object-cover"
                      alt="Avatar"
                    />
                  </button>

                  {isDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-gray-100 py-1 z-50 overflow-hidden">
                      <div className="px-4 py-3 border-b border-gray-50">
                        <p className="text-sm font-bold text-gray-900 truncate">
                          {user.profile?.fullName || user.username}
                        </p>
                        <p className="text-xs text-[#10B981] font-semibold">Giảng viên</p>
                      </div>
                      <Link
                        to="/teacher/profile"
                        className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors font-semibold"
                        onClick={() => setIsDropdownOpen(false)}
                      >
                        <User size={15} /> Hồ sơ cá nhân
                      </Link>
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors border-t border-gray-50 mt-1 font-bold cursor-pointer"
                      >
                        Đăng xuất
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="w-9 h-9 bg-gray-100 rounded-full animate-pulse" />
              )}
            </div>

            {/* Mobile Right Controls */}
            <div className="flex md:hidden items-center gap-1.5">
              <NotificationDropdown
                notifications={notifications}
                unreadCount={unreadCount}
                markAllRead={markAllRead}
                markRead={markRead}
              />
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen((prev) => !prev)}
                className="w-10 h-10 flex items-center justify-center rounded-xl text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
                aria-label={isMobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
              >
                {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px] animate-fade-in-backdrop"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className="fixed top-16 inset-x-0 bg-white border-b border-gray-100 shadow-xl p-4 space-y-2 animate-slide-down-menu">
            {user && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-emerald-50/70 border border-emerald-100 mb-2">
                <img
                  src={avatarSrc}
                  className="w-10 h-10 rounded-full border-2 border-[#10B981] object-cover"
                  alt="Avatar"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-gray-900 truncate">
                    {user.profile?.fullName || user.username}
                  </p>
                  <p className="text-xs text-[#10B981] font-semibold">Giảng viên</p>
                </div>
              </div>
            )}

            {navLinks.map((link) => {
              const IconComp = link.icon;
              const isActive =
                location.pathname === link.to || location.pathname.startsWith(link.to);
              return (
                <Link
                  key={link.label}
                  to={link.to}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#064E3B] text-white font-bold'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <IconComp size={18} /> {link.label}
                </Link>
              );
            })}

            <Link
              to="/teacher/courses/create"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#1f3f2d] text-white text-sm font-bold"
            >
              <Plus size={18} /> Tạo khóa học mới
            </Link>

            <div className="pt-2 border-t border-gray-100 space-y-1">
              <Link
                to="/teacher/profile"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                <User size={18} /> Hồ sơ cá nhân
              </Link>
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  handleLogout();
                }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <LogOut size={18} /> Đăng xuất
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default TeacherHeader;
