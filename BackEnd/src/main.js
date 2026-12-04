import express from "express";
import httpStatus from "http-status";
import cookieParser from "cookie-parser";
import cors from "cors";
import dotenv from "dotenv";
dotenv.config();

import viewEngine from "./config/viewEngine";
import connectDB from "./config/configdb";
import authRoutes from "./routes/authRoutes";
import initAPI from "./routes/api";
import initUploadRoutes from "./routes/uploadRoutes";
import seedAll from "./seeders/dataSeeder";
const { startReminderJob } = require("./jobs/reminderJob");
const app = express();
const PORT = process.env.PORT || 8081;

connectDB().then(async () => {
  try {
    console.log("Running data seeder...");
    await seedAll();
  } catch (err) {
    console.error("Failed to seed data:", err);
  }
});
startReminderJob();

// Cấu hình CORS để cho phép frontend gọi API và gửi cookie
app.use(
  cors({
    origin: process.env.FRONTEND_URL ? [process.env.FRONTEND_URL] : "*",
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
viewEngine(app);

authRoutes(app);
initAPI(app);
initUploadRoutes(app);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
    message: "Đã có lỗi xảy ra từ phía server!",
    error: err.message // Hiện lỗi chi tiết để debug
  });
});

const server = app.listen(PORT, () => {
  console.log(`Server đang chạy tại cổng: ${PORT}`);
});

// Khởi tạo Socket.IO và Redis Streams
const { initSocket } = require("./services/socketService");
const { connectRedis } = require("./config/redisClient");
const { startStreamConsumer } = require("./services/redisStreamService");

initSocket(server);

connectRedis()
  .then(() => {
    // Start listening on Redis Stream "mystream:notifications"
    startStreamConsumer("mystream:notifications", "notification-group", "consumer-1");
  })
  .catch((err) => {
    console.error("Lỗi khi kết nối Redis & khởi tạo stream consumer:", err);
  });
