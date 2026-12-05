const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const requiredVars = ["MONGO_URI", "JWT_SECRET", "REFRESH_SECRET"];
const missing = requiredVars.filter((key) => !process.env[key]);

if (missing.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missing.join(", ")}. Please check your .env file.`
  );
}

const nodeEnv = process.env.NODE_ENV || "development";
const isProduction = nodeEnv === "production";

if (isProduction && !process.env.FRONTEND_URL) {
  throw new Error(
    "Missing required environment variable FRONTEND_URL in production mode."
  );
}

const rawFrontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
const allowedOrigins = rawFrontendUrl
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

const cookieSameSite = (process.env.COOKIE_SAMESITE || "lax").toLowerCase();
if (!["lax", "strict", "none"].includes(cookieSameSite)) {
  throw new Error(
    `Invalid COOKIE_SAMESITE="${cookieSameSite}". Must be one of: lax, strict, none.`
  );
}

module.exports = {
  port: Number(process.env.PORT) || 8080,
  nodeEnv,
  isProduction,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  refreshSecret: process.env.REFRESH_SECRET,
  frontendUrl: allowedOrigins[0],
  allowedOrigins,
  cookieSameSite,
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
  googleClientId: process.env.GOOGLE_CLIENT_ID || "",
};

