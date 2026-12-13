const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const compression = require("compression");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");

const env = require("./config/env");
const corsOptions = require("./config/cors");
const routes = require("./routes");
const { apiLimiter } = require("./middlewares/rateLimiter");
const { notFoundHandler, errorHandler } = require("./middlewares/errorHandler");

const app = express();

// Tin tưởng proxy (Render / Vercel / reverse proxy) để cookie secure & rate limit hoạt động đúng
app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
  })
);
app.use(cors(corsOptions));
app.use(compression());
app.use(morgan(env.isProduction ? "combined" : "dev"));

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());

// Health check cho PaaS & UptimeRobot
app.get("/health", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "OK",
    data: {
      status: "up",
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

// Toàn bộ API gắn dưới /api/v1
app.use("/api/v1", apiLimiter, routes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;

