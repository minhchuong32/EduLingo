import { apiCall } from './api';

export const communityService = {
  getPosts: async () => {
    return await apiCall('/v1/posts', { method: 'GET' });
  },
  
  getTopContributors: async () => {
    return await apiCall('/v1/posts/top-contributors', { method: 'GET' });
  },

  createPost: async (postData) => {
    return await apiCall('/v1/posts', {
      method: 'POST',
      body: JSON.stringify(postData),
    });
  },

  toggleLikePost: async (postId) => {
    return await apiCall(`/v1/posts/${postId}/like`, {
      method: 'POST',
    });
  },

  getComments: async (postId) => {
    return await apiCall(`/v1/posts/${postId}/comments`, {
      method: 'GET',
    });
  },

  createComment: async (postId, commentData) => {
    return await apiCall(`/v1/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify(commentData),
    });
  },

  deletePost: async (postId) => {
    return await apiCall(`/v1/posts/${postId}`, {
      method: 'DELETE',
    });
  },

  registerEvent: async (eventData) => {
    return await apiCall('/v1/posts/events/register', {
      method: 'POST',
      body: JSON.stringify(eventData),
    });
  },

  getEvents: async () => {
    return await apiCall('/v1/events', { method: 'GET' });
  },

  updateEvent: async (eventId, eventData) => {
    return await apiCall(`/v1/events/${eventId}`, {
      method: 'PUT',
      body: JSON.stringify(eventData),
    });
  },
};
