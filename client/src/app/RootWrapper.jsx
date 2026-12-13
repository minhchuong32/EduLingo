import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { BRAND } from "../config/brand";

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
  if (routeTitles[pathname]) return `${routeTitles[pathname]} | ${BRAND.name}`;
  if (pathname.startsWith("/courses/")) return `Chi tiết khóa học | ${BRAND.name}`;
  if (pathname.startsWith("/flashcards/")) {
    return pathname.endsWith("/study")
      ? `Học Flashcard | ${BRAND.name}`
      : `Chi tiết Flashcard | ${BRAND.name}`;
  }
  if (pathname.startsWith("/checkout/")) return `Thanh toán | ${BRAND.name}`;
  if (pathname.startsWith("/teacher/courses/")) {
    return pathname.endsWith("/content")
      ? `Nội dung khóa học | ${BRAND.name}`
      : `Chi tiết khóa học | ${BRAND.name}`;
  }
  return `${BRAND.name} - ${BRAND.taglineVi}`;
};

export default function RootWrapper() {
  const location = useLocation();

  useEffect(() => {
    document.title = getTitleFromPath(location.pathname);
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location.pathname]);

  return <Outlet />;
}
