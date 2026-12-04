const mongoose = require("mongoose");

const userNotificationTokenSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    fcmToken: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const UserNotificationToken = mongoose.model("UserNotificationToken", userNotificationTokenSchema);
module.exports = UserNotificationToken;
