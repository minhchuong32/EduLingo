import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, ShoppingCart, MessageSquare, Inbox, Circle } from "lucide-react";

const formatRelativeTime = (dateStr) => {
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffSec < 60) return "Vừa xong";
    if (diffMin < 60) return `${diffMin} phút trước`;
    if (diffHour < 24) return `${diffHour} giờ trước`;
    if (diffDay < 30) return `${diffDay} ngày trước`;
    return date.toLocaleDateString("vi-VN");
  } catch {
    return "";
  }
};

const buildNotificationTarget = (notif, target) => {
  if (target === "/my-courses" && notif.payload?.courseId) {
    return `/courses/${notif.payload.courseId}`;
  }

  if (!target || !target.startsWith("/community")) {
    return target;
  }

  const payloadCommentId = notif.payload?.commentId;
  if (!payloadCommentId || target.includes("commentId=")) {
    return target;
  }

  const separator = target.includes("?") ? "&" : "?";
  return `${target}${separator}commentId=${payloadCommentId}`;
};

const NotificationDropdown = ({ notifications, unreadCount, markAllRead, markRead }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleToggleDropdown = () => {
    const newOpenState = !isOpen;
    setIsOpen(newOpenState);

    // Auto-mark all as read when user opens the dropdown
    if (newOpenState && unreadCount > 0) {
      markAllRead();
    }
  };

  const handleNotificationClick = (notif) => {
    // Mark this specific notification as read if not already
    if (notif.status === "UNREAD") {
      markRead(notif._id);
    }
    
    setIsOpen(false);

    // Perform target action if exists
    if (notif.actions && notif.actions.length > 0) {
      const action = notif.actions[0];
      if (action.actionType === "NAVIGATE" && action.target) {
        navigate(buildNotificationTarget(notif, action.target));
      }
    }
  };

  const getIcon = (category) => {
    switch (category) {
      case "COURSE":
        return (
          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-full">
            <ShoppingCart size={16} />
          </div>
        );
      case "COMMENT":
        return (
          <div className="p-2 bg-blue-50 text-blue-600 rounded-full">
            <MessageSquare size={16} />
          </div>
        );
      default:
        return (
          <div className="p-2 bg-gray-50 text-gray-600 rounded-full">
            <Bell size={16} />
          </div>
        );
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={handleToggleDropdown}
        className="p-2 text-gray-500 hover:bg-gray-100 rounded-full relative cursor-pointer transition-colors"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative flex rounded-full h-4 w-4 bg-red-500 text-[10px] font-bold text-white items-center justify-center">
              {unreadCount}
            </span>
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="fixed sm:absolute inset-x-3 sm:inset-x-auto sm:right-0 top-16 sm:top-auto sm:mt-3 w-auto sm:w-96 bg-white rounded-xl shadow-xl border border-gray-100 z-50 overflow-hidden transition-all duration-200">
          <div className="px-4 py-3 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
            <span className="font-bold text-gray-800 text-sm">Thông báo</span>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline cursor-pointer"
              >
                Đánh dấu đã đọc tất cả
              </button>
            )}
          </div>

          <div className="max-h-[380px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="py-8 px-4 text-center text-gray-400 flex flex-col items-center justify-center gap-2">
                <Inbox size={32} className="text-gray-300" />
                <span className="text-xs">Không có thông báo nào trong 30 ngày qua</span>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {notifications.map((notif) => (
                  <div
                    key={notif._id}
                    onClick={() => handleNotificationClick(notif)}
                    className={`p-4 flex gap-3 hover:bg-gray-50 cursor-pointer transition-colors ${
                      notif.status === "UNREAD" ? "bg-emerald-50/20" : ""
                    }`}
                  >
                    {getIcon(notif.category)}
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start gap-1">
                        <p className={`text-xs text-gray-900 truncate leading-snug ${notif.status === "UNREAD" ? "font-bold" : "font-medium"}`}>
                          {notif.title}
                        </p>
                        {notif.status === "UNREAD" && (
                          <span className="mt-1 flex-shrink-0 text-emerald-500">
                            <Circle size={8} fill="currentColor" />
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-600 mt-1 line-clamp-2 leading-relaxed">
                        {notif.message}
                      </p>
                      
                      <div className="flex justify-between items-center mt-2">
                        <span className="text-[10px] text-gray-400">
                          {formatRelativeTime(notif.createdAt)}
                        </span>
                        
                        {notif.actions && notif.actions.length > 0 && (
                          <span className="text-[10px] font-bold text-emerald-600 hover:text-emerald-700 transition-colors">
                            {notif.actions[0].label} &rarr;
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="px-4 py-2 border-t border-gray-100 bg-gray-50 text-center">
            <span className="text-[10px] text-gray-400">Hiển thị thông báo trong vòng 30 ngày</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;
