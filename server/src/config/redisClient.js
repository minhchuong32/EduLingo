const redis = require("redis");
const env = require("./env");
const logger = require("../utils/logger");

const redisUrl = env.redisUrl;
let redisClient = null;

class DummyRedisClient {
  constructor() {
    this.isMock = true;
  }
  on() {
    // No-op in mock mode
  }
  async connect() {
    // Already simulated connected
  }
  async xAdd(stream, id, fields) {
    logger.debug(`[Mock Redis xAdd] stream: ${stream}, id: ${id}`, fields);
    return "12345-0";
  }
  async xGroupCreate() {
    // Simulate consumer group creation
  }
  async xReadGroup(group, consumer, streams, options) {
    const blockTime = (options && options.BLOCK) || 2000;
    await new Promise((resolve) => setTimeout(resolve, blockTime));
    return null;
  }
  async xAck() {
    // Simulate acknowledgement
  }
}

const connectRedis = async () => {
  if (redisUrl === "mock" || !process.env.REDIS_URL) {
    logger.warn(
      "REDIS_URL is not configured or set to 'mock'. Running in DummyRedisClient (in-memory/mocked) mode — notification streams will NOT persist across restarts."
    );
    redisClient = new DummyRedisClient();
    return redisClient;
  }

  try {
    const client = redis.createClient({
      url: redisUrl,
      socket: {
        reconnectStrategy: (retries) => {
          if (retries > 2) {
            return new Error("Redis connection/reconnection failed.");
          }
          return 1000;
        },
      },
    });

    client.on("error", (err) => {
      if (redisClient !== client && !(redisClient instanceof DummyRedisClient)) {
        logger.error("Redis Client Error:", err.message);
      }
    });

    await client.connect();
    logger.info("Connected to Redis successfully.");
    redisClient = client;
    return redisClient;
  } catch (error) {
    logger.warn(
      `Failed to connect to Redis (${error.message}). Falling back to DummyRedisClient — notification streams are disabled/mocked.`
    );
    redisClient = new DummyRedisClient();
    return redisClient;
  }
};

const getRedisClient = () => {
  if (!redisClient) {
    logger.warn("Redis client not initialized. Returning DummyRedisClient.");
    redisClient = new DummyRedisClient();
  }
  return redisClient;
};

module.exports = {
  connectRedis,
  getRedisClient,
};
