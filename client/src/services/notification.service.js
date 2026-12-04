import { apiCall } from "./api";

export const notificationService = {
  getNotifications: async () => {
    return await apiCall("/v1/notifications");
  },
  getUnreadCount: async () => {
    return await apiCall("/v1/notifications/unread-count");
  },
  markAsRead: async (id) => {
    return await apiCall(`/v1/notifications/${id}/read`, {
      method: "PATCH",
    });
  },
  markAllAsRead: async () => {
    return await apiCall("/v1/notifications/read-all", {
      method: "PATCH",
    });
  },
};
