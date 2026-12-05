const mongoose = require("mongoose");
const env = require("./env");
const logger = require("../utils/logger");

const connectDB = async () => {
  try {
    if (process.env.DNS_SERVERS) {
      const servers = process.env.DNS_SERVERS.split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (servers.length > 0) {
        logger.info(`Using custom DNS servers for DB: ${servers.join(", ")}`);
      }
    }
    const conn = await mongoose.connect(env.mongoUri);
    logger.info(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    logger.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;

