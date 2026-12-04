import { apiCall } from './api';

export const flashcardSetService = {
  getFlashcardSets: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return await apiCall(`/v1/flashcard-sets?${query}`, { method: "GET" });
  },
  getFlashcardSetById: async (id) => {
    return await apiCall(`/v1/flashcard-sets/${id}`, { method: "GET" });
  },
  createFlashcardSet: async (data) => {
    return await apiCall("/v1/flashcard-sets", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
  updateFlashcardSet: async (id, data) => {
    return await apiCall(`/v1/flashcard-sets/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },
  deleteFlashcardSet: async (id) => {
    return await apiCall(`/v1/flashcard-sets/${id}`, { method: "DELETE" });
  },
  getCardsBySetId: async (setId) => {
    return await apiCall(`/v1/flashcard-sets/${setId}/cards`, { method: "GET" });
  },
  getDailyPlan: async (setId) => {
    return await apiCall(`/v1/study-sessions/daily-plan/${setId}`, { method: "GET" });
  },
  createCard: async (setId, cardData) => {
    return await apiCall(`/v1/flashcard-sets/${setId}/cards`, {
      method: "POST",
      body: JSON.stringify(cardData),
    });
  }
};
