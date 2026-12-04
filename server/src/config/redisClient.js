const redis = require("redis");

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
let redisClient = null;

class DummyRedisClient {
  constructor() {
    this.isMock = true;
  }
  on(event, handler) {
    // Event listeners registration (e.g. error)
  }
  async connect() {
    // Already simulated connected
  }
  async xAdd(stream, id, fields) {
    console.log(`[Mock Redis xAdd] stream: ${stream}, id: ${id}, fields:`, fields);
    return "12345-0";
  }
  async xGroupCreate(stream, group, id, options) {
    // Simulate consumer group creation
  }
  async xReadGroup(group, consumer, streams, options) {
    const blockTime = (options && options.BLOCK) || 2000;
    await new Promise((resolve) => setTimeout(resolve, blockTime));
    return null;
  }
  async xAck(stream, group, id) {
    // Simulate acknowledgement
  }
}

const connectRedis = async () => {
  if (process.env.REDIS_URL === "mock") {
    console.warn("⚠️ REDIS_URL is explicitly set to 'mock'. Notification features will run in OFFLINE/MOCKED mode.");
    redisClient = new DummyRedisClient();
    return redisClient;
  }

  try {
    const client = redis.createClient({
      url: redisUrl,
      socket: {
        reconnectStrategy: (retries) => {
          // Stop trying to reconnect after 3 attempts on start/failure
          if (retries > 2) {
            return new Error("Redis connection/reconnection failed.");
          }
          return 1000; // retry after 1s
        },
      },
    });

    client.on("error", (err) => {
      // Only log if we haven't already fallen back to mock client
      if (redisClient !== client && !(redisClient instanceof DummyRedisClient)) {
        console.error("Redis Client Error:", err);
      }
    });

    await client.connect();
    console.log("Connected to Redis successfully.");
    redisClient = client;
    return redisClient;
  } catch (error) {
    console.warn("⚠️ Failed to connect to Redis on startup. Falling back to Mock Redis Client.");
    redisClient = new DummyRedisClient();
    return redisClient;
  }
};

const getRedisClient = () => {
  if (!redisClient) {
    console.warn("⚠️ Redis client not initialized. Returning Mock Redis Client.");
    redisClient = new DummyRedisClient();
  }
  return redisClient;
};

module.exports = {
  connectRedis,
  getRedisClient,
};

