<p align="center">
  <img src="docs/brand/logo.png" alt="EduLingo" width="280" />
</p>

# EduLingo

> *Learn English, grow every day.*

Nền tảng học tiếng Anh trực tuyến xây dựng theo kiến trúc **MERN Stack** (MongoDB, Express, React, Node.js), hỗ trợ học Flashcards (Spaced Repetition), Khóa học (Video/Quiz/Tự luận), Thanh toán VNPay, Cộng đồng, Bảng xếp hạng và Thông báo Realtime.

> **Lưu ý về định danh kỹ thuật:** Các định danh hạ tầng/mã nguồn nội bộ như tên package (`flashlearn-fullstack`, `flashcard_app`), tên database mẫu (`flashlearn`), tên Render service (`flashlearn-api`), hoặc tên thư mục Cloudinary (`flashcard_app`) được giữ nguyên để tránh ảnh hưởng tới cấu hình triển khai hiện có.

---

## 1. Công nghệ sử dụng

- **Backend (`server/`):** Node.js (`>= 20`, CommonJS), Express 5, Mongoose (MongoDB), JWT (`httpOnly` cookie + Refresh Token Rotation), Joi, Helmet, CORS whitelist, Rate Limit, Compression, Morgan, Socket.IO, Cloudinary, Nodemailer, Firebase Admin (FCM, tùy chọn), Redis Streams (tùy chọn, có fallback `DummyRedisClient`).
- **Frontend (`client/`):** React 19, Vite 8, React Router v7 (lazy loading), Redux Toolkit, Axios (single `axiosInstance` + auto refresh token), Tailwind CSS v4, Socket.IO Client, Recharts, Lucide Icons.

---

## 2. Cấu trúc thư mục

```text
LearningEnglishFullStack/
├── client/                     # Frontend React + Vite
│   ├── src/
│   │   ├── app/                # store.js, router.jsx, lazyPages.js, RootWrapper.jsx
│   │   ├── components/         # common/ và layout/ (User, Teacher, Admin)
│   │   ├── hooks/              # useNotifications.js
│   │   ├── pages/              # Auth, User, Course, Flashcard, Payment, Teacher, Admin, Legal
│   │   ├── services/           # axiosInstance.js, api.js, *.service.js
│   │   ├── store/              # authSlice.js, adminDashboardSlice.js
│   │   ├── styles/             # global.css
│   │   └── utils/              # toast.js
│   ├── .env.example
│   ├── vercel.json             # Rewrite /api/* -> Render + SPA fallback
│   └── package.json
├── server/                     # Backend Node + Express
│   ├── src/
│   │   ├── config/             # env.js, db.js, cors.js, cloudinary, firebase, redisClient, multerMemory
│   │   ├── controllers/        # Xử lý request/response chuẩn { success, message, data }
│   │   ├── jobs/               # reminderJob.js
│   │   ├── middlewares/        # authMiddleware.js, errorHandler.js, rateLimiter.js
│   │   ├── models/             # Mongoose schemas
│   │   ├── routes/             # index.js (mount /api/v1), authRoutes.js, uploadRoutes.js, api.js
│   │   ├── seeders/            # dataSeeder.js, seedAdmin.js
│   │   ├── services/           # Business logic
│   │   ├── utils/              # ApiError.js, asyncHandler.js, logger.js, ...
│   │   ├── validators/         # Joi schemas (stripUnknown: true)
│   │   ├── app.js              # Cấu hình Express (không listen)
│   │   └── server.js           # Connect DB + HTTP/Socket.IO listen
│   ├── .env.example
│   └── package.json
├── docs/
│   ├── audit.md                # Báo cáo khảo sát trước refactor
│   └── deployment.md           # Hướng dẫn deploy miễn phí (Atlas + Render + Vercel)
├── render.yaml                 # Blueprint deploy Render
└── package.json                # Script tiện ích gốc
```

---

## 3. Cách chạy Local

### Yêu cầu
- Node.js `>= 20`
- MongoDB Atlas (hoặc MongoDB local)

### Bước 1: Cài đặt dependencies
```bash
npm run install:all
```

### Bước 2: Cấu hình biến môi trường
Tạo file `.env` từ file mẫu:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
- Trong `server/.env`, bắt buộc điền `MONGO_URI`, `JWT_SECRET`, `REFRESH_SECRET` (2 secret riêng biệt), `FRONTEND_URL=http://localhost:5173`.
- Trong `client/.env`, đặt `VITE_API_URL=/api/v1` (dùng Vite proxy tới `http://localhost:8080`) và `VITE_SOCKET_URL=http://localhost:8080`.

### Bước 3: Chạy ứng dụng (2 terminal)
```bash
# Terminal 1: Backend (http://localhost:8080)
npm run dev:server

# Terminal 2: Frontend (http://localhost:5173)
npm run dev:client
```

*(Tùy chọn) Tạo tài khoản Admin từ biến môi trường `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`:*
```bash
npm run seed:admin
```

---

## 4. Kiểm tra chất lượng & Build

```bash
npm run lint     # ESLint toàn bộ client
npm run build    # Build production client (dist/)
```

---

## 5. Deploy Miễn phí

Xem hướng dẫn từng bước tại [docs/deployment.md](docs/deployment.md) (MongoDB Atlas M0 + Render Web Service Free + Vercel Free + Upstash Redis tùy chọn + UptimeRobot).

---

## 6. Danh sách API chính

- **Health Check:** `GET /health`
- **Auth (`/api/v1/auth`):**
  - `POST /register`, `POST /login`, `POST /google`, `POST /refresh-token`, `POST /forgot-password`, `POST /verify-otp`, `POST /reset-password`, `POST /logout`
- **User & Profile (`/api/v1/user`):** `GET /profile`, `PUT /profile`, `GET /analytics`, `POST /learning-action`
- **Courses & Lessons (`/api/v1/courses`, `/api/v1/lessons`)**
- **Flashcards & Study (`/api/v1/flashcard-sets`, `/api/v1/cards`, `/api/v1/study-sessions`)**
- **Orders & Coupons (`/api/v1/orders`, `/api/v1/coupons`)**
- **Community & Leaderboard (`/api/v1/posts`, `/api/v1/events`, `/api/v1/leaderboard`)**
- **Notifications (`/api/v1/notifications`, `/api/v1/fcm-token`)**
- **Teacher (`/api/v1/teacher/*`) & Admin (`/api/v1/admin/*`)**
- **Upload (`/api/v1/upload`, `/api/v1/upload-document`)**

---

## 7. Nhận diện thương hiệu

- **Cấu hình trung tâm:** [client/src/config/brand.js](client/src/config/brand.js) (`BRAND.name`, `BRAND.tagline`, `BRAND.primaryColor`, `ICON_NAMES`).
- **Bảng màu Tailwind v4 (`@theme` trong [client/src/styles/global.css](client/src/styles/global.css)):**
  - `brand-50`: `#F0FDF4` (nền nhạt)
  - `brand-500`: `#22C55E` (xanh chính)
  - `brand-600`: `#16A34A` (xanh nút chính — đạt WCAG AA với chữ trắng)
  - `brand-700`: `#15803D` (gradient / hover)
  - `brand-900`: `#14532D` (xanh đậm chữ/tiêu đề)
  - Lá điểm nhấn (trong SVG logo): `#BEF264`
- **Component `<Logo />` ([client/src/components/brand/Logo.jsx](client/src/components/brand/Logo.jsx)):**
  - Props: `variant` (`"full"` | `"icon"`), `size` (`"sm"` | `"md"` | `"lg"`), `tone` (`"default"` | `"light"`), `className`.
- **Component `<Icon />` ([client/src/components/brand/Icon.jsx](client/src/components/brand/Icon.jsx)):**
  - Dùng SVG sprite tại `/icons/sprite.svg#icon-{name}` (`24x24`, nét `2px`, `currentColor`).
  - Xem trước toàn bộ 15 icon tại `/dev/icons` (chỉ hoạt động ở môi trường dev).
  - **Cách thêm icon mới:**
    1. Thêm `<symbol id="icon-<ten>" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">` vào [client/public/icons/sprite.svg](client/public/icons/sprite.svg) và lưu file SVG lẻ vào `client/src/assets/icons/`.
    2. Thêm tên icon vào `ICON_NAMES` trong [client/src/config/brand.js](client/src/config/brand.js) và union `@typedef IconName` trong [client/src/components/brand/Icon.jsx](client/src/components/brand/Icon.jsx).
