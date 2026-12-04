const UserNotificationToken = require("../models/UserNotificationToken");
const Notification = require("../models/Notification");
const { sendNotificationToUser } = require("./socketService");
const { NOTIFICATION_STATUS } = require("../utils/notificationConstants");

/**
 * Save or update FCM token for a user
 * @param {string} userId 
 * @param {string} token 
 * @returns {Promise}
 */
const saveFcmToken = async (userId, token) => {
  return await UserNotificationToken.findOneAndUpdate(
    { userId },
    { fcmToken: token },
    { upsert: true, new: true }
  );
};

/**
 * Save notification to database and emit over WebSocket if online
 */
const saveAndEmitNotification = async (
  recipientId,
  category,
  eventType,
  title,
  message,
  payload = {},
  actions = []
) => {
  try {
    const notification = new Notification({
      recipientId,
      category,
      eventType,
      title,
      message,
      payload,
      actions,
    });

    await notification.save();

    // Push via Socket.IO
    sendNotificationToUser(recipientId, notification);

    return notification;
  } catch (error) {
    console.error("Error saving and emitting notification:", error);
    throw error;
  }
};

/**
 * Retrieve notifications of the last 30 days
 */
const getUserNotifications = async (userId) => {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  return await Notification.find({
    recipientId: userId,
    createdAt: { $gte: thirtyDaysAgo },
  }).sort({ createdAt: -1 });
};

/**
 * Get count of unread notifications
 */
const getUnreadCount = async (userId) => {
  return await Notification.countDocuments({
    recipientId: userId,
    status: NOTIFICATION_STATUS.UNREAD,
  });
};

/**
 * Mark a single notification as read
 */
const markAsRead = async (notificationId, userId) => {
  return await Notification.findOneAndUpdate(
    { _id: notificationId, recipientId: userId },
    {
      status: NOTIFICATION_STATUS.READ,
      readAt: new Date(),
    },
    { new: true }
  );
};

/**
 * Mark all unread notifications of a user as read
 */
const markAllAsRead = async (userId) => {
  return await Notification.updateMany(
    { recipientId: userId, status: NOTIFICATION_STATUS.UNREAD },
    {
      status: NOTIFICATION_STATUS.READ,
      readAt: new Date(),
    }
  );
};

module.exports = {
  saveFcmToken,
  saveAndEmitNotification,
  getUserNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
};
