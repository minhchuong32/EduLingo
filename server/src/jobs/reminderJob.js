const cron = require("node-cron");
const CardProgress = require("../models/CardProgress");
const User = require("../models/User");
const emailService = require("../services/emailService");
const UserNotificationToken = require("../models/UserNotificationToken");
const admin = require("../config/firebase");

const startReminderJob = () => {
  // Chạy vào 8h00 sáng mỗi ngày
  cron.schedule("0 8 * * *", async () => {
    try {
      console.log("Running daily reminder job (updated to all users)...");
      
      // 1. Gửi Email nhắc nhở cho người có bài ôn hôm nay (giữ nguyên logic email)
      const now = new Date();
      const usersToRemind = await CardProgress.aggregate([
        { 
          $match: { 
            status: { $in: ["learning", "review"] },
            nextReviewAt: { $lte: now }
          }
        },
        { $group: { _id: "$userId", count: { $sum: 1 } } }
      ]);

      let sentCount = 0;
      for (const item of usersToRemind) {
        if (item.count > 0) {
          const user = await User.findById(item._id);
          if (user && user.email) {
            await emailService.sendReminderEmail(
              user.email, 
              user.profile?.fullName || user.username, 
              item.count
            );
            sentCount++;
          }
        }
      }
      console.log(`Emails sent to ${sentCount} users.`);

      // 2. Gửi Push Notification (FCM) đến TẤT CẢ thiết bị (giống test-fcm)
      const tokenRecords = await UserNotificationToken.find({});
      const fcmTokens = [...new Set(tokenRecords.map(record => record.fcmToken).filter(token => !!token))];

      if (fcmTokens.length > 0) {
        const message = {
          tokens: fcmTokens,
          notification: {
            title: "Nhắc nhở học tập",
            body: "Đến giờ ôn bài rồi! Bạn có một số từ vựng cần ôn tập hôm nay.",
          },
        };
        if (!admin.isFirebaseEnabled || !admin.isFirebaseEnabled()) {
          console.warn("FCM disabled: skipping reminder push notifications.");
        } else {
          try {
            const response = await admin.messaging().sendEachForMulticast(message);
            console.log(`FCM reminder sent to ALL. Success: ${response.successCount}, Failure: ${response.failureCount}`);
          } catch (fcmError) {
            console.error("FCM Send Error:", fcmError);
          }
        }
      }
      
      console.log("Reminder job finished.");
    } catch (error) {
      console.error("Error in reminder job:", error);
    }
  });
};

module.exports = { startReminderJob };
