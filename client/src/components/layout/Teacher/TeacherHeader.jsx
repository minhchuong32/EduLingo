import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell, BookOpen, BarChart2, User } from 'lucide-react';
import { useNotifications } from '../../../hooks/useNotifications';
import NotificationDropdown from '../User/components/NotificationDropdown';

const TeacherHeader = ({ user, handleLogout }) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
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
    { to: '/teacher/dashboard', label: 'Dashboard' },
    { to: '/teacher/courses', label: 'Khóa học' },
    { to: '#', label: 'Cộng đồng' },
  ];

  const getLinkClass = (path) => {
    if (path === '#') return 'text-sm font-semibold text-gray-500 hover:text-[#064E3B] px-4 py-2 rounded-full hover:bg-gray-50 transition-all';
    const isActive = location.pathname === path || (path !== '/' && location.pathname.startsWith(path));
    return isActive
      ? 'text-sm font-bold text-white bg-[#064E3B] px-4 py-2 rounded-full transition-all'
      : 'text-sm font-semibold text-gray-500 hover:text-[#064E3B] px-4 py-2 rounded-full hover:bg-gray-50 transition-all';
  };

  return (
    <nav className="fixed w-full top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/teacher/dashboard" className="flex items-center gap-2">
            <svg className="w-8 h-8 text-[#1f3f2d]" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 3L1 9L4 10.63V15C4 16.66 7.58 18 12 18C16.42 18 20 16.66 20 15V10.63L23 9L12 3ZM12 16.5C8.69 16.5 5.5 15.54 5.5 14.5C5.5 13.46 8.69 12.5 12 12.5C15.31 12.5 18.5 13.46 18.5 14.5C18.5 15.54 15.31 16.5 12 16.5Z" />
            </svg>
            <span className="text-lg font-bold text-[#1f3f2d] tracking-tight">EduLingo</span>
          </Link>
 
          {/* Desktop Nav */}
          <div className="hidden md:flex items-center space-x-1">
            {navLinks.map((link) => (
              <Link key={link.label} to={link.to} className={getLinkClass(link.to)}>
                {link.label}
              </Link>
            ))}
          </div>
 
          {/* Right Actions */}
          <div className="hidden md:flex items-center gap-3">
            <Link
               to="/teacher/courses"
              className="flex items-center gap-2 px-4 py-2 bg-[#1f3f2d] hover:bg-[#152a1e] text-white text-sm font-bold rounded-full transition-all shadow-md shadow-green-900/20"
            >
              <span>+ Tạo khóa học mới</span>
            </Link>

            {/* Notification dropdown */}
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
                    <p className="text-sm font-bold text-gray-900 leading-tight">{user.profile?.fullName || user.username}</p>
                    <p className="text-[10px] text-[#10B981] font-bold uppercase tracking-wide">Teacher</p>
                  </div>
                  <img
                    src={(!user.profile?.avatarUrl || user.profile?.avatarUrl === 'default-avatar.png')
                      ? `https://ui-avatars.com/api/?name=${user.username}&background=10B981&color=fff`
                      : user.profile.avatarUrl}
                    className="w-9 h-9 rounded-full border-2 border-[#10B981] object-cover"
                    alt="Avatar"
                  />
                </button>

                {isDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-gray-100 py-1 z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-gray-50">
                      <p className="text-sm font-bold text-gray-900 truncate">{user.profile?.fullName || user.username}</p>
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
        </div>
      </div>
    </nav>
  );
};

export default TeacherHeader;
