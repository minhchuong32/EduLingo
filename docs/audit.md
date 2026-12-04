# Báo cáo Khảo sát & Kiểm toán Hệ thống (Giai đoạn 0)

> **Nhánh làm việc:** `refactor/mern-cleanup` (tách từ `main`)  
> **Trạng thái:** Chỉ khảo sát, chưa chỉnh sửa code ứng dụng.

---

## 1. Tổng quan cấu trúc thư mục (bỏ qua `node_modules`, `.git`)

```text
LearningEnglishFullStack/
├── .dockerignore
├── deploymnet.md                   # (Sai chính tả, nội dung cũ Angular + ASP.NET + SQL Server)
├── docker-compose.yml              # Self-host stack (mongo, mongo-express, redis, api, nginx, cloudflared)
├── package-lock.json               # Thừa ở root (root không có package.json)
├── README.md                       # Outdated (chỉ mô tả FE auth cũ, mâu thuẫn về router)
├── cloudflared/
│   ├── config.yml
│   └── d401b4e6-7a47-4eb0-b9b4-a84f31029b8e.json   # ⚠️ SECRET ĐÃ COMMIT VÀO GIT
├── nginx/
│   ├── Dockerfile
│   └── nginx.conf
├── specs/                          # Tài liệu spec/plan/task cũ (dashboard, notifications v1/v2)
├── BackEnd/
│   ├── .babelrc
│   ├── .env                        # (Ignored bởi git, không commit)
│   ├── .gitignore
│   ├── docker-compose.yml
│   ├── Dockerfile
│   ├── package.json
│   ├── package-lock.json
│   ├── uploads/                    # Thư mục rỗng (multer disk dest cho CSV import)
│   └── src/
│       ├── main.js                 # Entry point (trộn ESM import + CommonJS require, dùng babel-node)
│       ├── config/                 # cloudinary.config.js, configdb.js, firebase.js, multerMemory.config.js, redisClient.js, viewEngine.js
│       ├── controllers/            # 20 controllers (auth, profile, course, lesson, flashcardSet, card, studySession, order, review, community, leaderboard, analytics, teacher, adminDashboard, adminUser, coupon, home, notification, upload, userStats)
│       ├── jobs/                   # reminderJob.js
│       ├── middleware/             # authMiddleware.js, rateLimiter.js
│       ├── models/                 # 19 Mongoose models
│       ├── routes/                 # api.js, authRoutes.js, uploadRoutes.js
│       ├── seeders/                # dataSeeder.js, flashcard_seed_data.js
│       ├── services/               # 18 services
│       ├── utils/                  # exportCsv.js, generateOtp.js, hashPassword.js, notificationConstants.js
│       └── validations/            # validator.js (Joi)
└── FrontEnd/
    ├── .env                        # (Ignored bởi git)
    ├── .gitignore
    ├── eslint.config.js
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── README.md                   # Template mặc định của Vite
    ├── vite.config.js
    ├── public/                     # favicon.svg, icons.svg
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── assets/                 # hero.png, react.svg, vite.svg
        ├── components/
        │   ├── common/             # Button, CourseCard, InputField, OtpInput, Toast
        │   └── layout/             # AdminLayout, TeacherLayout/Header/Footer, User MainLayout/Header/Footer/NotificationDropdown
        ├── hooks/                  # useNotifications.js
        ├── pages/                  # Auth, Admin, Course, Flashcard, Legal, Payment, Teacher, User, Home.jsx
        ├── router/                 # index.jsx (tất cả route import tĩnh, chưa lazy load)
        ├── services/               # api.js (fetch), auth.service.js, analytics, community, flashcardSet, notification, studySession
        ├── store/                  # index.js, authSlice.js, adminDashboardSlice.js
        └── styles/                 # global.css
```

> **Lưu ý quan trọng về phạm vi dự án:** Ngoài luồng Auth & Profile, repo hiện tại là một hệ thống học tiếng Anh đầy đủ gồm Courses, Lessons, Flashcards, Study Sessions, VNPay Orders/Coupons, Community Forum, Leaderboard, Notifications (FCM + Redis Streams + Socket.IO), Teacher Portal và Admin Dashboard. Quá trình refactor cần giữ nguyên toàn bộ các tính năng này, không chỉ Auth/Profile.

---

## 2. Kết quả kiểm tra cài đặt, chạy và build

| Phía | Lệnh kiểm tra | Kết quả | Ghi chú |
| :--- | :--- | :--- | :--- |
| **FrontEnd** | `npm run build` | **Thành công** (`27.35s`) | Cảnh báo bundle lớn: `dist/assets/index-*.js` đạt **1,698.65 kB** (> 500 kB) do chưa code-split / lazy load. |
| **FrontEnd** | `npm run lint` | **Thất bại** | **178 lỗi/cảnh báo** (`163 errors`, `15 warnings`): `no-unused-vars` (`React` import thừa), `react-hooks/set-state-in-effect`, `react-refresh/only-export-components`, `no-empty`, `react-hooks/exhaustive-deps`. |
| **BackEnd** | `npx babel-node -e "..."` | **Thành công** | `babel-node` hoạt động. `npm run test` trỏ tới `node test-runner.js` nhưng file `test-runner.js` không tồn tại. |
| **BackEnd** | Khởi động server (`npm run dev` / `npm start`) | **Phụ thuộc dịch vụ ngoài** | Yêu cầu `MONGO_URI` kết nối được MongoDB và bộ biến `FIREBASE_*` hợp lệ (`firebase.js` sẽ crash ngay lúc import nếu thiếu). Redis tự fallback sang `DummyRedisClient` nếu không kết nối được. |

---

## 3. File / Thư mục thừa, Legacy hoặc Chưa được tham chiếu

### Đề xuất xóa chắc chắn (trong Giai đoạn 1)
1. **`package-lock.json` (ở thư mục gốc)**: Root không có `package.json`, file lock này thừa.
2. **`deploymnet.md`**: Sai chính tả + nội dung cũ không liên quan (hướng dẫn deploy Angular + ASP.NET + SQL Server). Sẽ chuyển thành `docs/deployment.md` viết mới cho MERN PaaS.
3. **`BackEnd/src/config/viewEngine.js`** & route `GET /v1/test-study` trong `BackEnd/src/routes/api.js`: Render `test-study.ejs`, nhưng thư mục `BackEnd/src/views` và `BackEnd/src/public` không tồn tại.
4. **Hạ tầng tự host không dùng khi deploy PaaS**:
   - `nginx/` (`Dockerfile`, `nginx.conf`)
   - `cloudflared/` (`config.yml`, `d401b4e6-7a47-4eb0-b9b4-a84f31029b8e.json`)
   - `docker-compose.yml` (root), `BackEnd/docker-compose.yml`, `.dockerignore`
   - *(Có thể giữ `server/Dockerfile` gọn nếu muốn, hoặc bỏ luôn nếu deploy Render Native Node).*

### Cần người dùng xác nhận trước khi xóa
1. **`specs/`** (`specs/dashboard/`, `specs/notifications/`): Tài liệu thiết kế/task cũ. Xác nhận có xóa hoàn toàn không?
2. **`BackEnd/uploads/`**: Thư mục rỗng dùng tạm cho `multer({ dest: "uploads/" })` khi import CSV ở `api.js:262`. Nên chuyển sang `multerMemory` để chạy stateless trên PaaS và xóa thư mục `uploads/`.
3. **`FrontEnd/src/assets/react.svg`, `FrontEnd/src/assets/vite.svg`, `FrontEnd/public/icons.svg`**: Cần kiểm tra lại xem còn tham chiếu trong `index.html` / component nào không trước khi xóa.
4. **Lưu ý về `header.jsx`, `auth-shell.jsx`**: Các file này chỉ còn được nhắc đến trong `README.md` cũ ở root; thực tế trong `FrontEnd/src/` **không còn tồn tại**.

---

## 4. Dependency không dùng / dư thừa

Kiểm tra trực tiếp tất cả `import` / `require` trong `src/`:

- **FrontEnd (`FrontEnd/package.json`)**:
  - `axios` (`^1.18.1`): **Không được import ở bất kỳ đâu** (toàn bộ FE đang dùng `fetch`). Tuy nhiên trong Giai đoạn 3 sẽ thống nhất HTTP client bằng `axiosInstance.js` nên có thể giữ `axios` để dùng lại, hoặc bỏ nếu giữ `fetch` (khuyến nghị giữ `axios` và chuyển sang `axiosInstance` theo chuẩn Giai đoạn 3).
- **BackEnd (`BackEnd/package.json`)**:
  - `ejs` (`^5.0.2`): Chỉ dùng gián tiếp qua `viewEngine.js` cho `test-study.ejs` không tồn tại → **không dùng, nên xóa**.
  - `newman` (`^6.2.2`, devDependency): Không có script hay collection nào sử dụng → **nên xóa**.
  - `@babel/core`, `@babel/node`, `@babel/preset-env`: Đang dùng chỉ để chạy `import` ở `BackEnd/src/main.js` trong khi toàn bộ phần còn lại dùng CommonJS → **có thể xóa** nếu chuẩn hóa BackEnd về thuần CommonJS (hoặc ESM thuần trên Node 20+).

---

## 5. Vấn đề Bảo mật (Ưu tiên xử lý)

1. **[Nghiêm trọng] Secret đã bị commit vào Git**:
   - File `cloudflared/d401b4e6-7a47-4eb0-b9b4-a84f31029b8e.json` (credentials của Cloudflare Tunnel) đang được tracked trong git (`git ls-files`).
   - **Hành động bắt buộc:** Thu hồi/xóa tunnel cũ trên Cloudflare Dashboard và xóa file khỏi repo (và cân nhắc dọn git history bằng `git filter-repo` nếu repo public).
   - `BackEnd/.env` và `FrontEnd/.env` hiện **không** bị track trong git (tốt), nhưng thiếu `.env.example`.
2. **[Nghiêm trọng] Lỗ hổng leo thang đặc quyền (Privilege Escalation) khi đăng ký**:
   - `BackEnd/src/validations/validator.js:7` cấu hình `allowUnknown: true` và `BackEnd/src/services/authService.js:53,68` đọc trực tiếp `role` từ `req.body` (`role: role || 'user'`). Người dùng có thể gửi `role: "admin"` khi gọi `/register`.
3. **[Cao] CORS fallback về `*` kèm `credentials: true`**:
   - `BackEnd/src/main.js:31`: `origin: process.env.FRONTEND_URL ? [process.env.FRONTEND_URL] : "*"` với `credentials: true`. Khi thiếu `FRONTEND_URL`, CORS mở toàn bộ và không hợp lệ theo chuẩn trình duyệt khi dùng cookie.
4. **[Cao] Cấu hình Cookie chưa hỗ trợ Cross-site PaaS**:
   - `authController.js` đặt `httpOnly: true, secure: process.env.NODE_ENV === "production"`, nhưng **thiếu `sameSite`** và server chưa bật `app.set("trust proxy", 1)`. Khi deploy FE (Vercel) và BE (Render) khác domain, cookie `jwt` và `refreshToken` sẽ bị trình duyệt chặn nếu thiếu `sameSite: "none"` + `secure: true`.
   - Ngoài ra, `refreshToken` cookie được cấp khi login nhưng **chưa có endpoint `/refresh-token`**, và `login` vừa set cookie vừa trả `accessToken` trong JSON body (còn `googleLogin` không trả).
5. **[Trung bình] Thiếu các middleware bảo mật chuẩn**:
   - Thiếu `helmet`, `compression`, `morgan`.
   - Rate limiter mới gắn cho `/login`, `/register`, `/forgot-password`, `/verify-otp`; thiếu limiter cho `/google`, `/reset-password` và global API limiter.
6. **[Trung bình] Route thông báo thiếu xác thực**:
   - `POST /v1/fcm-token` và `GET /v1/test-fcm` trong `BackEnd/src/routes/api.js:291-292` không có `verifyToken`.
7. **[Trung bình] Rò rỉ chi tiết lỗi & thiếu kiểm tra ENV khi khởi động**:
   - `main.js:49` trả `error: err.message` ở HTTP 500 ngay cả ở production.
   - `firebase.js` crash app nếu thiếu biến `FIREBASE_*`; `JWT_SECRET`, `MONGO_URI` chưa được validate lúc boot; `REFRESH_SECRET` tự fallback về `JWT_SECRET`.

---

## 6. Điểm không nhất quán

1. **Trộn lẫn hệ thống module ở BackEnd**: `main.js` dùng `import` (ESM qua Babel) trộn với `require()` (CommonJS), trong khi toàn bộ các file khác dùng CommonJS.
2. **Prefix route**: BackEnd mount `/v1/auth` và `/v1` thay vì chuẩn `/api/v1/...` (dù comment trong code ghi `/api/...` và `/api/v1/...`).
3. **Route trùng lặp trong `BackEnd/src/routes/api.js`**:
   - `GET /teacher/analytics` khai báo 2 lần (dòng 71 và 179).
   - `GET /admin/courses/pending` khai báo 2 lần (dòng 106 cho `["admin", "manager"]` và dòng 221 chỉ cho `["admin"]`).
4. **Format response không thống nhất**: Auth trả `{ message, redirect_url, accessToken }`, Profile trả `{ message, data }`, lỗi trả `{ message }` — chưa có `{ success, message, data }` thống nhất và chưa có `ApiError` / error middleware tập trung.
5. **URL Backend ở FrontEnd không nhất quán**:
   - `api.js`, `useNotifications.js`, `adminDashboardSlice.js` fallback `http://localhost:8081`.
   - `auth.service.js:68` fallback `http://localhost:8080`.
   - `FrontEnd/.env` đặt `VITE_BACKEND_URL=http://localhost:8080`, trong khi `BackEnd/src/main.js` fallback `PORT || 8081`.
6. **Gọi API ở FrontEnd phân mảnh**: `axios` cài sẵn nhưng không dùng; `api.js` dùng `fetch`; `auth.service.js` tự gọi `fetch` riêng cho `uploadAvatar`; `adminDashboardSlice.js` và `useNotifications.js` tự đọc `VITE_BACKEND_URL` riêng.
7. **Tài liệu & Thương hiệu**: `README.md` mô tả app cũ không khớp code thực tế; tên app lẫn lộn giữa `FlashLearn`, `Flashcard App`, và `EduLingo`.
8. **Chưa có endpoint `GET /health`** cho PaaS health check.

---

## 7. Đề xuất cho Giai đoạn 1 (Chờ xác nhận)

Sau khi bạn xác nhận báo cáo này và các mục cần quyết định:
1. Có đồng ý xóa thư mục `specs/` không?
2. Có đồng ý xóa `docker-compose.yml`, `BackEnd/docker-compose.yml`, `nginx/`, `cloudflared/`, `.dockerignore` (và chỉ giữ `server/Dockerfile` gọn hoặc bỏ hẳn)?
3. Xác nhận chuyển `BackEnd` sang thuần **CommonJS** (bỏ Babel để chạy `node src/server.js` trực tiếp, nhẹ và chuẩn PaaS) hay giữ ESM thuần? (Khuyến nghị: **CommonJS thuần** vì 99% file BE đang là CommonJS).
4. Xác nhận giữ cơ chế **httpOnly Cookie** (`jwt` + `refreshToken` với `sameSite: 'none'`, `secure: true` ở prod) làm chuẩn xác thực chính (BE đã cài sẵn cookie, chỉ cần hoàn thiện flags + `trust proxy` + `/refresh-token`)?

