const { getRedisClient } = require("../config/redisClient");
const notificationService = require("./notificationService");
const { NOTIFICATION_EVENT_TYPES, NOTIFICATION_CATEGORIES } = require("../utils/notificationConstants");

/**
 * Publish an event to a Redis Stream
 * @param {string} streamName 
 * @param {object} eventData 
 */
const publishEvent = async (streamName, eventData) => {
  try {
    const client = getRedisClient();
    await client.xAdd(streamName, "*", { data: JSON.stringify(eventData) });
    console.log(`Event of type ${eventData.eventType} published to stream ${streamName}`);
  } catch (error) {
    console.error(`Failed to publish event to stream ${streamName}:`, error);
  }
};

const eventStrategies = {
  [NOTIFICATION_EVENT_TYPES.COURSE_PURCHASE_SUCCESS]: async (recipientId, payload) => {
    const title = "Mua khóa học thành công";
    const message = `Bạn đã đăng ký thành công khóa học: ${payload.courseName}.`;
    const actions = [
      {
        label: "Học ngay",
        actionType: "NAVIGATE",
        target: `/courses/${payload.courseId}`,
      },
    ];

    await notificationService.saveAndEmitNotification(
      recipientId,
      NOTIFICATION_CATEGORIES.COURSE,
      NOTIFICATION_EVENT_TYPES.COURSE_PURCHASE_SUCCESS,
      title,
      message,
      payload,
      actions
    );
  },

  [NOTIFICATION_EVENT_TYPES.POST_COMMENTED]: async (recipientId, payload) => {
    const title = "Bình luận mới";
    const message = `${payload.authorName} đã bình luận về bài viết của bạn.`;
    const actions = [
      {
        label: "Xem bình luận",
        actionType: "NAVIGATE",
        target: `/community?postId=${payload.postId}&commentId=${payload.commentId}`,
      },
    ];

    await notificationService.saveAndEmitNotification(
      recipientId,
      NOTIFICATION_CATEGORIES.COMMENT,
      NOTIFICATION_EVENT_TYPES.POST_COMMENTED,
      title,
      message,
      payload,
      actions
    );
  },

  [NOTIFICATION_EVENT_TYPES.COURSE_STUDENT_REGISTERED]: async (recipientId, payload) => {
    const title = "Học viên mới đăng ký";
    const message = `Học viên ${payload.studentName} đã đăng ký khóa học: ${payload.courseName}.`;
    const actions = [
      {
        label: "Xem chi tiết",
        actionType: "NAVIGATE",
        target: `/teacher/courses/${payload.courseId}`,
      },
    ];

    await notificationService.saveAndEmitNotification(
      recipientId,
      NOTIFICATION_CATEGORIES.COURSE,
      NOTIFICATION_EVENT_TYPES.COURSE_STUDENT_REGISTERED,
      title,
      message,
      payload,
      actions
    );
  },
};

/**
 * Process a single event read from the Redis Stream using Strategy Pattern
 * @param {object} eventData 
 */
const handleStreamEvent = async (eventData) => {
  try {
    const { eventType, recipientId, payload } = eventData;
    console.log(`Processing stream event: ${eventType} for user ${recipientId}`);

    const strategy = eventStrategies[eventType];
    if (strategy) {
      await strategy(recipientId, payload);
    } else {
      console.warn(`Unknown event type (No strategy registered): ${eventType}`);
    }
  } catch (error) {
    console.error("Error handling stream event:", error);
  }
};

/**
 * Start a stream consumer in a continuous loop using consumer groups
 * @param {string} streamName 
 * @param {string} groupName 
 * @param {string} consumerName 
 */
const startStreamConsumer = async (streamName, groupName, consumerName) => {
  const client = getRedisClient();

  // Create consumer group if not already exists
  try {
    await client.xGroupCreate(streamName, groupName, "0", { MKSTREAM: true });
    console.log(`Consumer group ${groupName} created for stream ${streamName}`);
  } catch (err) {
    if (err.message && !err.message.includes("BUSYGROUP")) {
      console.error(`Error creating consumer group: ${err.message}`);
    }
  }

  // Continuous loop to process stream messages
  const poll = async () => {
    while (true) {
      try {
        // Read new messages from group
        const response = await client.xReadGroup(
          groupName,
          consumerName,
          [{ key: streamName, id: ">" }],
          { COUNT: 1, BLOCK: 2000 }
        );

        if (response && response.length > 0) {
          for (const streamObj of response) {
            for (const message of streamObj.messages) {
              const messageId = message.id;
              const rawData = message.message.data;
              const eventData = JSON.parse(rawData);

              // Process event
              await handleStreamEvent(eventData);

              // Acknowledge processed message
              await client.xAck(streamName, groupName, messageId);
            }
          }
        }
      } catch (err) {
        console.error("Error reading/processing Redis Stream message:", err);
        // Wait briefly to avoid rapid crash loops
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }
  };

  // Start polling in background
  poll();
  console.log(`Started Redis Stream consumer group ${groupName} for stream ${streamName}`);
};

module.exports = {
  publishEvent,
  startStreamConsumer,
};
