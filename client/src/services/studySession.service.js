import { apiCall } from './api';
import { toast } from '../components/common/Toast';

const getQueue = () => {
  const queueStr = localStorage.getItem("offline_study_sessions_queue");
  if (!queueStr) return [];
  try {
    return JSON.parse(queueStr);
  } catch (e) {
    return [];
  }
};

const saveQueue = (queue) => {
  localStorage.setItem("offline_study_sessions_queue", JSON.stringify(queue));
};

export const studySessionService = {
  startSession: async (setId, sessionType = "mixed") => {
    return await apiCall("/v1/study-sessions/start", {
      method: "POST",
      body: JSON.stringify({ setId, sessionType }),
    });
  },

  saveAnswer: async (sessionId, data) => {
    if (!navigator.onLine) {
      const queue = getQueue();
      queue.push({ type: "saveAnswer", sessionId, data });
      saveQueue(queue);
      toast.warning("Mất kết nối mạng. Kết quả câu trả lời đã được lưu tạm cục bộ.");
      return { success: true, offline: true };
    }

    try {
      return await apiCall(`/v1/study-sessions/${sessionId}/answers`, {
        method: "POST",
        body: JSON.stringify(data),
      });
    } catch (error) {
      if (error instanceof TypeError || error.message?.includes("Failed to fetch") || error.message?.includes("NetworkError")) {
        const queue = getQueue();
        queue.push({ type: "saveAnswer", sessionId, data });
        saveQueue(queue);
        toast.warning("Mất kết nối mạng. Kết quả câu trả lời đã được lưu tạm cục bộ.");
        return { success: true, offline: true };
      }
      throw error;
    }
  },

  completeSession: async (sessionId) => {
    if (!navigator.onLine) {
      const queue = getQueue();
      queue.push({ type: "completeSession", sessionId });
      saveQueue(queue);
      toast.warning("Mất kết nối mạng. Trạng thái hoàn thành phiên học đã được lưu tạm cục bộ.");
      return { success: true, offline: true };
    }

    try {
      return await apiCall(`/v1/study-sessions/${sessionId}/complete`, {
        method: "POST",
      });
    } catch (error) {
      if (error instanceof TypeError || error.message?.includes("Failed to fetch") || error.message?.includes("NetworkError")) {
        const queue = getQueue();
        queue.push({ type: "completeSession", sessionId });
        saveQueue(queue);
        toast.warning("Mất kết nối mạng. Trạng thái hoàn thành phiên học đã được lưu tạm cục bộ.");
        return { success: true, offline: true };
      }
      throw error;
    }
  },

  syncOfflineQueue: async () => {
    if (!navigator.onLine) return;
    const queue = getQueue();
    if (queue.length === 0) return;

    const remainingQueue = [...queue];
    try {
      for (const item of queue) {
        if (item.type === "saveAnswer") {
          await apiCall(`/v1/study-sessions/${item.sessionId}/answers`, {
            method: "POST",
            body: JSON.stringify(item.data),
          });
        } else if (item.type === "completeSession") {
          await apiCall(`/v1/study-sessions/${item.sessionId}/complete`, {
            method: "POST",
          });
        }
        remainingQueue.shift();
      }
      localStorage.removeItem("offline_study_sessions_queue");
      toast.success("Đã đồng bộ thành công kết quả học tập offline lên hệ thống!");
    } catch (error) {
      if (error instanceof TypeError || error.message?.includes("Failed to fetch") || error.message?.includes("NetworkError")) {
        saveQueue(remainingQueue);
        toast.error("Vẫn mất kết nối. Kết quả sẽ được thử đồng bộ lại khi có mạng.");
      } else {
        // Discard permanent failures (4xx) and continue
        remainingQueue.shift();
        saveQueue(remainingQueue);
        // Retry remaining
        studySessionService.syncOfflineQueue();
      }
    }
  }
};

// Set up event listeners for reconnection
if (typeof window !== "undefined") {
  window.addEventListener("online", () => {
    studySessionService.syncOfflineQueue();
  });
}
