# AGENTS.md — EduLingo Frontend Guidelines

- **Stack:** React 19 + Vite 8 + Tailwind CSS v4 (JavaScript/JSX, không dùng TypeScript).
- **Cấu trúc:** `client/src/` (`app/`, `components/brand/`, `components/common/`, `components/layout/`, `config/`, `hooks/`, `pages/`, `services/`, `store/`, `styles/`, `utils/`).
- **Thương hiệu:**
  - Luôn lấy tên (`EduLingo`), slogan và màu chính từ `client/src/config/brand.js`.
  - Mọi logo phải dùng `<Logo />` (`client/src/components/brand/Logo.jsx`), không hard-code đường dẫn ảnh logo.
  - Mọi icon thuộc bộ thương hiệu phải dùng `<Icon name="..." />` (`client/src/components/brand/Icon.jsx`); icon UI điều hướng ngoài bộ dùng `lucide-react` (24x24, nét 2px, `currentColor`).
- **Ràng buộc:** Không thêm dependency mới ngoài quy trình; giữ thiết kế mobile-first, không cuộn ngang (360px → 1440px); kiểm tra `npm run lint` và `npm run build` sau khi chỉnh sửa.

