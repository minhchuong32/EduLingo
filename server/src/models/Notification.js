const mongoose = require("mongoose");
const { 
  NOTIFICATION_CATEGORIES, 
  NOTIFICATION_EVENT_TYPES, 
  NOTIFICATION_STATUS, 
  NOTIFICATION_PRIORITIES,
  NOTIFICATION_ACTION_TYPES 
} = require("../utils/notificationConstants");

const notificationSchema = new mongoose.Schema(
  {
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    category: {
      type: String,
      enum: Object.values(NOTIFICATION_CATEGORIES),
      required: true,
    },
    eventType: {
      type: String,
      enum: Object.values(NOTIFICATION_EVENT_TYPES),
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(NOTIFICATION_STATUS),
      default: NOTIFICATION_STATUS.UNREAD,
    },
    priority: {
      type: String,
      enum: Object.values(NOTIFICATION_PRIORITIES),
      default: NOTIFICATION_PRIORITIES.NORMAL,
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    actions: [
      {
        label: {
          type: String,
          required: true,
        },
        actionType: {
          type: String,
          enum: Object.values(NOTIFICATION_ACTION_TYPES),
          default: NOTIFICATION_ACTION_TYPES.NAVIGATE,
        },
        target: {
          type: String,
          required: true,
        },
      },
    ],
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for performance
notificationSchema.index({ recipientId: 1, createdAt: -1 });
notificationSchema.index({ recipientId: 1, status: 1 });

const Notification = mongoose.model("Notification", notificationSchema);

module.exports = Notification;
