# Hướng dẫn Deploy (PaaS Free Tier)

> Tài liệu này thay thế `deploymnet.md` cũ (đã xóa cùng hạ tầng tự host `nginx/`, `cloudflared/`, `docker-compose.yml`).  
> Các file cấu hình chi tiết (`render.yaml`, `vercel.json`, danh sách biến môi trường đầy đủ sau refactor) sẽ được hoàn thiện ở **Giai đoạn 4**.

## Kiến trúc triển khai mục tiêu

- **Database:** MongoDB Atlas (M0 Free Tier)
- **Redis (tùy chọn, dùng cho Notification Streams):** Upstash Redis (Free Tier) — nếu không cấu hình, server tự chạy chế độ `DummyRedisClient` kèm log cảnh báo.
- **Backend (`server/`):** Render (Web Service Free Tier, Native Node.js `>= 20`)
- **Frontend (`client/`):** Vercel (Free Tier) với `vercel.json` rewrite `/api/*` sang Render để cookie xác thực hoạt động ở chế độ first-party.
- **Realtime (Socket.IO):** Client kết nối trực tiếp tới `VITE_SOCKET_URL` (URL Render backend) vì Vercel rewrite không proxy WebSocket.
- **Giảm Cold Start:** Dùng UptimeRobot ping định kỳ `GET /health` trên Render (lưu ý `reminderJob` có thể bị bỏ lỡ nếu server đang sleep).

