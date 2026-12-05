const http = require("http");
const env = require("./config/env");
const connectDB = require("./config/db");
const { connectRedis } = require("./config/redisClient");
const app = require("./app");
const seedAll = require("./seeders/dataSeeder");
const { startReminderJob } = require("./jobs/reminderJob");
const { initSocket } = require("./services/socketService");
const { startStreamConsumer } = require("./services/redisStreamService");
const logger = require("./utils/logger");

const startServer = async () => {
  await connectDB();

  try {
    logger.info("Checking initial seed data...");
    await seedAll();
  } catch (err) {
    logger.error("Failed to seed data:", err.message);
  }

  startReminderJob();

  const server = http.createServer(app);
  initSocket(server);

  connectRedis()
    .then(() => {
      startStreamConsumer(
        "mystream:notifications",
        "notification-group",
        "consumer-1"
      );
    })
    .catch((err) => {
      logger.error("Redis & stream consumer initialization error:", err.message);
    });

  server.listen(env.port, () => {
    logger.info(`Server running on port ${env.port} (${env.nodeEnv})`);
  });
};

startServer().catch((err) => {
  logger.error("Fatal error during server startup:", err);
  process.exit(1);
});

