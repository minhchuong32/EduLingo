import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";

const routeTitles = {
  "/": "Trang chủ",
  "/courses": "Khóa học",
  "/my-courses": "Khóa học của tôi",
  "/user/profile": "Hồ sơ cá nhân",
  "/admin/profile": "Hồ sơ cá nhân",
  "/achievements": "Thành tích",
  "/community": "Cộng đồng",
  "/flashcards": "Flashcards",
  "/payment-success": "Thanh toán thành công",
  "/payment-failed": "Thanh toán thất bại",
  "/privacy-policy": "Chính sách bảo mật",
  "/terms-of-service": "Điều khoản dịch vụ",
  "/login": "Đăng nhập",
  "/register": "Đăng ký",
  "/forgot-password": "Quên mật khẩu",
  "/teacher/dashboard": "Bảng điều khiển Giảng viên",
  "/teacher/courses": "Khóa học Giảng viên",
  "/teacher/courses/new": "Tạo khóa học mới",
  "/teacher/profile": "Hồ sơ cá nhân",
  "/admin/dashboard": "Bảng điều khiển Admin",
  "/admin/courses": "Quản lý khóa học",
  "/admin/users": "Quản lý người dùng",
};

const getTitleFromPath = (pathname) => {
  if (routeTitles[pathname]) return `${routeTitles[pathname]} | FlashLearn`;
  if (pathname.startsWith("/courses/")) return "Chi tiết khóa học | FlashLearn";
  if (pathname.startsWith("/flashcards/")) {
    return pathname.endsWith("/study")
      ? "Học Flashcard | FlashLearn"
      : "Chi tiết Flashcard | FlashLearn";
  }
  if (pathname.startsWith("/checkout/")) return "Thanh toán | FlashLearn";
  if (pathname.startsWith("/teacher/courses/")) {
    return pathname.endsWith("/content")
      ? "Nội dung khóa học | FlashLearn"
      : "Chi tiết khóa học | FlashLearn";
  }
  return "FlashLearn";
};

export default function RootWrapper() {
  const location = useLocation();

  useEffect(() => {
    document.title = getTitleFromPath(location.pathname);
  }, [location.pathname]);

  return <Outlet />;
}

