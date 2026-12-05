const env = require("./env");
const ApiError = require("../utils/ApiError");

const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser requests (health checks, curl, mobile apps, server-to-server)
    if (!origin) {
      return callback(null, true);
    }

    const normalizedOrigin = origin.replace(/\/$/, "");
    if (env.allowedOrigins.includes(normalizedOrigin)) {
      return callback(null, true);
    }

    return callback(new ApiError(403, `Origin ${origin} not allowed by CORS`));
  },
  credentials: true,
};

module.exports = corsOptions;

