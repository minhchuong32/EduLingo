import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { authService } from '../../../services/auth.service';
import { ShoppingCart, Bell } from 'lucide-react';
import { useNotifications } from '../../../hooks/useNotifications';
import NotificationDropdown from './components/NotificationDropdown';

const Header = () => {
  const [user, setUser] = useState(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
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
          console.error("Failed to fetch user profile", error);
          // If token expired or error, clear auth state
          if (error.message && error.message.includes('xác thực')) {
            localStorage.removeItem('isLoggedIn');
            localStorage.removeItem('role');
          }
        }
      }
    };
    fetchUser();
  }, []);

  // Sync auth state across tabs and handle BFcache back-button issue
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

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error("Logout failed", error);
    } finally {
      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('role');
      setUser(null);
      setIsDropdownOpen(false);
      navigate('/login');
    }
  };

  const getLinkClass = (path, exact = false) => {
    const isActive = exact 
      ? location.pathname === path
      : location.pathname === path || (path !== '/' && location.pathname.startsWith(path));
    return isActive
      ? "text-sm font-bold text-white bg-[#064E3B] px-5 py-2 rounded-full transition-all"
      : "text-sm font-semibold text-gray-500 hover:text-[#064E3B] px-5 py-2 rounded-full hover:bg-gray-50 transition-all";
  };

  return (
    <nav className="fixed w-full top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <svg className="w-8 h-8 text-[#1f3f2d]" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 3L1 9L4 10.63V15C4 16.66 7.58 18 12 18C16.42 18 20 16.66 20 15V10.63L23 9L12 3ZM12 16.5C8.69 16.5 5.5 15.54 5.5 14.5C5.5 13.46 8.69 12.5 12 12.5C15.31 12.5 18.5 13.46 18.5 14.5C18.5 15.54 15.31 16.5 12 16.5Z" />.63L23 9L12 3
            </svg>
            <span className="text-xl font-bold text-[#1f3f2d] tracking-tight">EduLingo</span>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center space-x-2">
            <Link to="/" className={getLinkClass('/', true)}>
              Trang chủ
            </Link>
            <Link to="/courses" className={getLinkClass('/courses', true)}>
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

          {/* Auth Buttons / User Profile */}
          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <div className="flex items-center gap-3">
                <Link to="/my-courses" state={{ activeTab: 'pending' }} className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors">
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
                      src={(!user.profile?.avatarUrl || user.profile?.avatarUrl === 'default-avatar.png')
                        ? "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23ffffff' style='background:%23045e3f;padding:4px;width:100%;height:100%;'><path fill-rule='evenodd' d='M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z' clip-rule='evenodd' /></svg>"
                        : user.profile.avatarUrl}
                      className="w-10 h-10 rounded-full border-2 border-[#10B981] object-cover"
                      alt="Avatar"
                    />
                  </button>

                  {/* Dropdown Menu */}
                  {isDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50 overflow-hidden">
                      <div className="px-4 py-3 border-b border-gray-50">
                        <p className="text-sm text-gray-900 font-bold truncate">{user.profile?.fullName || user.username}</p>
                        <p className="text-xs text-gray-500 truncate">{user.email}</p>
                      </div>
                      <Link
                        to={user.role === 'admin' ? '/admin/profile' : '/user/profile'}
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
                <Link to="/login" className="text-sm font-semibold text-[#1f3f2d] hover:text-green-800 transition-colors">
                  Đăng nhập
                </Link>
                <Link to="/register" className="px-5 py-2.5 rounded-full bg-[#1f3f2d] text-white text-sm font-semibold hover:bg-[#152a1e] transition-colors shadow-lg shadow-green-900/20">
                  Bắt đầu miễn phí
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Header;
