const notificationService = require("../services/notificationService");
const UserNotificationToken = require("../models/UserNotificationToken");
const admin = require("../config/firebase");
const httpStatus = require("http-status").status || require("http-status");

/**
 * Handle saving FCM token
 */
const saveFcmToken = async (req, res) => {
  try {
    const { userId, token } = req.body;
    await notificationService.saveFcmToken(userId, token);
    return res.status(httpStatus.OK).json({ 
      message: "Lưu FCM token thành công." 
    });
  } catch (error) {
    console.error("Save FCM Token Error:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi lưu FCM token.",
      error: error.message,
    });
  }
};

/**
 * Send a test notification to all users who have a UserNotificationToken in the system
 */
const sendTestNotification = async (req, res) => {
  try {
    const tokenRecords = await UserNotificationToken.find({});
    const fcmTokens = [...new Set(tokenRecords.map(record => record.fcmToken).filter(token => !!token))];

    if (fcmTokens.length === 0) {
      return res.status(httpStatus.NOT_FOUND).json({
        message: "Không tìm thấy FCM Token nào trong hệ thống.",
      });
    }

    const message = {
      tokens: fcmTokens,
      notification: {
        title: "Nhắc nhở học tập",
        body: "Đến giờ ôn bài rồi! Bạn có một số từ vựng cần ôn tập hôm nay.",
      },
    };

    const response = await admin.messaging().sendEachForMulticast(message);

    return res.status(httpStatus.OK).json({
      success: true,
      message: `Đã gửi thông báo nhắc học thành công tới ${response.successCount} thiết bị. Thất bại: ${response.failureCount}`,
      data: message.notification
    });
  } catch (error) {
    console.error("Send Test Notification Error:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi gửi thông báo test.",
      error: error.message,
    });
  }
};

/**
 * Get notifications for authenticated user
 */
const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const notifications = await notificationService.getUserNotifications(userId);
    return res.status(httpStatus.OK).json(notifications);
  } catch (error) {
    console.error("Get Notifications Error:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi lấy danh sách thông báo.",
      error: error.message,
    });
  }
};

/**
 * Get unread count for authenticated user
 */
const getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id;
    const count = await notificationService.getUnreadCount(userId);
    return res.status(httpStatus.OK).json({ count });
  } catch (error) {
    console.error("Get Unread Count Error:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi lấy số lượng thông báo chưa đọc.",
      error: error.message,
    });
  }
};

/**
 * Mark a notification as read
 */
const markNotificationRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const notificationId = req.params.id;
    const updated = await notificationService.markAsRead(notificationId, userId);
    
    if (!updated) {
      return res.status(httpStatus.NOT_FOUND).json({
        message: "Không tìm thấy thông báo hoặc bạn không có quyền.",
      });
    }

    return res.status(httpStatus.OK).json(updated);
  } catch (error) {
    console.error("Mark Notification Read Error:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi đánh dấu thông báo đã đọc.",
      error: error.message,
    });
  }
};

/**
 * Mark all notifications as read
 */
const markAllRead = async (req, res) => {
  try {
    const userId = req.user.id;
    await notificationService.markAllAsRead(userId);
    return res.status(httpStatus.OK).json({
      message: "Đã đánh dấu tất cả thông báo là đã đọc.",
    });
  } catch (error) {
    console.error("Mark All Read Error:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi đánh dấu tất cả thông báo đã đọc.",
      error: error.message,
    });
  }
};

module.exports = {
  saveFcmToken,
  sendTestNotification,
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllRead,
};
