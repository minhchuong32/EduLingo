# Hướng dẫn Deploy Miễn phí (PaaS) — FlashLearn

Tài liệu này hướng dẫn từng bước triển khai **FlashLearn (MERN Stack)** lên các nền tảng miễn phí, hoàn toàn không dùng hạ tầng tự host (Nginx/Docker/Cloudflared).

---

## 1. Kiến trúc & Lựa chọn nền tảng

| Thành phần | Nền tảng chọn | Lý do chọn | Hạn chế cần lưu ý |
| :--- | :--- | :--- | :--- |
| **Database** | **MongoDB Atlas (M0 Free)** | 512 MB miễn phí vĩnh viễn, hỗ trợ replica set & backups cơ bản. | Tự pause sau 60 ngày không có traffic. |
| **Backend** | **Render (Web Service Free)** | Không cần thẻ tín dụng, hỗ trợ Node `>= 20`, Blueprint `render.yaml`, hỗ trợ WebSocket (Socket.IO) cho realtime notifications. (Railway hiện chỉ cho trial \$5 giới hạn giờ). | **Cold start ~30–60s** sau 15 phút không có request; filesystem tạm thời (ephemeral) nên upload ảnh dùng Cloudinary & import CSV dùng memory buffer. |
| **Frontend** | **Vercel (Hobby Free)** | Tối ưu cho Vite/React, CDN toàn cầu, hỗ trợ `vercel.json` rewrite `/api/*` sang Render để giữ cookie `jwt`/`refreshToken` ở chế độ **first-party**. | Rewrite của Vercel **không proxy WebSocket**, nên Socket.IO phải kết nối thẳng tới URL Render (`VITE_SOCKET_URL`). |
| **Redis (Tùy chọn)** | **Upstash Redis (Free)** | Serverless Redis (`rediss://`), không cần quản lý server. | Giới hạn gói Free: **250 MB storage**, **500,000 commands/tháng**, **10 GB bandwidth/tháng**, tối đa 1 database. |

---

## 2. Lưu ý quan trọng trước khi Deploy

### 2.1 Cookie & CORS (First-party qua Vercel Rewrite vs Cross-site)
- **Cách khuyên dùng (đã cấu hình sẵn trong `client/vercel.json`):**
  - `client` gọi API qua `VITE_API_URL=/api/v1`.
  - Vercel rewrite `/api/(.*)` sang `https://<render-service>.onrender.com/api/$1`.
  - Nhờ cùng domain Vercel, cookie `httpOnly` (`jwt`, `refreshToken`) là **first-party** → đặt `COOKIE_SAMESITE=lax` (không bị trình duyệt chặn kể cả Safari/iOS).
- **Nếu gọi trực tiếp cross-site tới Render** (không qua Vercel rewrite):
  - Bắt buộc đặt `COOKIE_SAMESITE=none` trên Render.
  - `app.set("trust proxy", 1)` và `secure: true` đã được cấu hình sẵn trong [server/src/app.js](file:///g:/code/project/LearningEnglishFullStack/server/src/app.js) và [server/src/controllers/authController.js](file:///g:/code/project/LearningEnglishFullStack/server/src/controllers/authController.js).
- **CORS:** `server` chỉ cho phép các origin liệt kê trong `FRONTEND_URL` (phân cách bằng dấu phẩy, ví dụ `https://flashlearn.vercel.app,http://localhost:5173`). Không bao giờ dùng `*`.

### 2.2 Socket.IO & Notifications (Upstash Redis vs `DummyRedisClient`)
- **Socket.IO:** Vì Vercel rewrite không proxy WebSocket, `client` kết nối trực tiếp tới `VITE_SOCKET_URL` (URL Render) và xác thực qua `handshake.auth.token` (lấy `accessToken` trong RAM, không dựa vào cookie).
- **Upstash Redis (Free Tier):**
  - Giới hạn hiện hành của Upstash Free: **500,000 commands/tháng**, **250 MB**, **10 GB bandwidth**, **10,000 ops/sec**.
  - **Cảnh báo lưu lượng:** `redisStreamService` đọc `XREADGROUP` liên tục với `BLOCK: 2000` (2 giây/lần), tương đương ~43,200 commands/ngày (~1.3 triệu commands/tháng) nếu server chạy 24/7 — có thể chạm ngưỡng 500,000 commands/tháng của Upstash Free.
  - Nếu chưa cần Redis Streams trên môi trường free, hãy **bỏ trống `REDIS_URL`** hoặc đặt `REDIS_URL=mock`. Server sẽ tự chạy **`DummyRedisClient`** và **log cảnh báo rõ ràng** lúc khởi động (`REDIS_URL is not configured or set to 'mock'. Running in DummyRedisClient...`).

### 2.3 `reminderJob` & Cold Start trên Render Free
- Render Free đưa Web Service vào trạng thái sleep sau **15 phút** không có HTTP request. Khi server đang sleep, `node-cron` (`reminderJob`) **sẽ không chạy** đúng lịch.
- **Cách giảm nhẹ:** Dùng **UptimeRobot** (miễn phí) tạo HTTP monitor ping `GET https://<your-render-service>.onrender.com/health` mỗi **5 phút** để giữ server thức (lưu ý Render Free có giới hạn 750 giờ free/tháng cho toàn bộ account).

---

## 3. Danh sách Biến môi trường cần đặt

### 3.1 Trên Render (Backend `server/`)
| Biến | Bắt buộc | Giá trị mẫu / Ghi chú |
| :--- | :---: | :--- |
| `NODE_ENV` | Có | `production` |
| `MONGO_URI` | Có | `mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/flashlearn?retryWrites=true&w=majority` |
| `JWT_SECRET` | Có | Chuỗi ngẫu nhiên 64 ký tự hex (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |
| `REFRESH_SECRET` | Có | Chuỗi ngẫu nhiên 64 ký tự hex (**phải khác `JWT_SECRET`**) |
| `FRONTEND_URL` | Có | `https://<your-app>.vercel.app` (có thể thêm `,http://localhost:5173` nếu cần test) |
| `COOKIE_SAMESITE` | Có | `lax` (nếu dùng Vercel rewrite `/api/*`), hoặc `none` (nếu gọi cross-site trực tiếp) |
| `GOOGLE_CLIENT_ID` | Tùy chọn | Client ID Google OAuth |
| `EMAIL_USER` / `EMAIL_PASS` | Tùy chọn | Email Gmail + App Password để gửi OTP / nhắc nhở |
| `CLOUDINARY_NAME` / `CLOUDINARY_KEY` / `CLOUDINARY_SECRET` | Tùy chọn | Thông tin Cloudinary để upload ảnh |
| `REDIS_URL` | Tùy chọn | `rediss://default:<token>@<host>.upstash.io:6379` hoặc `mock` |
| `FIREBASE_*` | Tùy chọn | Bộ biến Firebase Admin (nếu thiếu, FCM tự tắt và log cảnh báo, không crash) |
| `VNP_TMNCODE` / `VNP_HASHSECRET` / `VNP_URL` | Tùy chọn | Cấu hình VNPay Sandbox / Production |

### 3.2 Trên Vercel (Frontend `client/`)
| Biến | Bắt buộc | Giá trị mẫu / Ghi chú |
| :--- | :---: | :--- |
| `VITE_API_URL` | Có | `/api/v1` (khớp với rewrite trong `client/vercel.json`) |
| `VITE_SOCKET_URL` | Có | `https://<your-render-service>.onrender.com` |
| `VITE_GOOGLE_CLIENT_ID` | Tùy chọn | Google OAuth Client ID (giống `GOOGLE_CLIENT_ID` ở BE) |

---

## 4. Các bước Deploy chi tiết

### Bước 1: Tạo MongoDB Atlas Cluster (M0 Free)
1. Đăng nhập [MongoDB Atlas](https://cloud.mongodb.com) → tạo Cluster **M0 Free** (region gần nhất: Singapore `ap-southeast-1`).
2. Vào **Database Access** → tạo user có quyền **Read and write to any database**.
3. Vào **Network Access** → **Add IP Address** → chọn **Allow Access from Anywhere (`0.0.0.0/0`)** (vì Render Free không có IP outbound cố định).
4. Copy `MONGO_URI` và thêm tên DB `/flashlearn` trước dấu `?`.

### Bước 2: Deploy Backend lên Render
1. Đăng nhập [Render Dashboard](https://dashboard.render.com) → **New + → Web Service** (hoặc **Blueprint** dùng file [render.yaml](file:///g:/code/project/LearningEnglishFullStack/render.yaml) ở gốc repo).
2. Chọn repo GitHub, nhánh `main` (sau khi merge).
3. Cấu hình (nếu tạo thủ công):
   - **Root Directory:** `server`
   - **Runtime:** `Node` (`>= 20`)
   - **Build Command:** `npm ci`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/health`
4. Nhập toàn bộ biến môi trường ở mục **3.1** (tạm đặt `FRONTEND_URL=http://localhost:5173` nếu chưa có domain Vercel).
5. Deploy và lấy URL Backend, ví dụ: `https://flashlearn-api.onrender.com`.
6. *(Tùy chọn)* Tạo tài khoản admin bằng Render Shell: `npm run seed:admin` (cần đặt tạm `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`).

### Bước 3: Cập nhật `client/vercel.json` & Deploy Frontend lên Vercel
1. Mở [client/vercel.json](file:///g:/code/project/LearningEnglishFullStack/client/vercel.json), sửa `destination` của `/api/(.*)` thành URL Render thật của bạn:
   ```json
   "destination": "https://<your-render-service>.onrender.com/api/$1"
   ```
   Commit và push thay đổi này lên GitHub.
2. Đăng nhập [Vercel Dashboard](https://vercel.com) → **Add New Project** → import repo GitHub.
3. Cấu hình:
   - **Root Directory:** `client`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Nhập các biến môi trường ở mục **3.2** (`VITE_API_URL=/api/v1`, `VITE_SOCKET_URL=https://<your-render-service>.onrender.com`, `VITE_GOOGLE_CLIENT_ID`).
5. Deploy và lấy URL Frontend, ví dụ: `https://flashlearn-app.vercel.app`.

### Bước 4: Cập nhật `FRONTEND_URL` trên Render & Google OAuth
1. Quay lại **Render → Environment**, cập nhật `FRONTEND_URL=https://flashlearn-app.vercel.app` (Render sẽ tự redeploy để áp dụng CORS mới).
2. Nếu dùng Google Login: vào Google Cloud Console → **Authorized JavaScript origins** thêm `https://flashlearn-app.vercel.app`.

### Bước 5: Cấu hình UptimeRobot chống Cold Start
1. Đăng ký tài khoản miễn phí tại [UptimeRobot](https://uptimerobot.com).
2. Tạo monitor loại **HTTP(s)**:
   - **URL:** `https://<your-render-service>.onrender.com/health`
   - **Monitoring Interval:** `5 minutes`

---

## 5. Checklist kiểm tra sau Deploy

- [ ] `GET https://<render-url>/health` trả về HTTP `200` với `{ "success": true, "message": "OK" }`.
- [ ] Mở `https://<vercel-url>/courses` rồi bấm **F5 (Refresh)** → không bị lỗi `404` của Vercel SPA.
- [ ] Mở DevTools → Network: request `POST /api/v1/auth/login` trả về `200` và set cookie `jwt`, `refreshToken` (`HttpOnly`, `Secure`).
- [ ] Chuyển sang `/user/profile`, chỉnh sửa profile và lưu lại thành công.
- [ ] Chức năng **Đăng ký** + **Quên mật khẩu (OTP)** gửi email và xác thực thành công.
- [ ] Console không báo lỗi CORS; Socket.IO kết nối tới `VITE_SOCKET_URL` thành công.
