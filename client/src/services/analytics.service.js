import { apiCall } from './api';

export const analyticsService = {
  /**
   * Lấy dữ liệu tiến độ học của user hiện tại
   * @returns {{ overview: { totalLearned, totalMemorized, currentStreak, accuracy, estimatedLevel, ... } }}
   */
  getUserAnalytics: async () => {
    return await apiCall('/v1/user/analytics');
  },
};
