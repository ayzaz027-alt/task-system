import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getCurrentUser: () => api.get('/auth/me'),
};

// Boards API
export const boardsAPI = {
  getAll: () => api.get('/boards'),
  getById: (id) => api.get(`/boards/${id}`),
  create: (data) => api.post('/boards', data),
  update: (id, data) => api.put(`/boards/${id}`, data),
  delete: (id) => api.delete(`/boards/${id}`),
  addMember: (boardId, data) => api.post(`/boards/${boardId}/members`, data),
  removeMember: (boardId, userId) => api.delete(`/boards/${boardId}/members/${userId}`),
};

// Lists API
export const listsAPI = {
  create: (data) => api.post('/lists', data),
  update: (id, data) => api.put(`/lists/${id}`, data),
  delete: (id) => api.delete(`/lists/${id}`),
  archive: (id) => api.post(`/lists/${id}/archive`),
};

// Cards API
export const cardsAPI = {
  create: (data) => api.post('/cards', data),
  getById: (id) => api.get(`/cards/${id}`),
  update: (id, data) => api.put(`/cards/${id}`, data),
  delete: (id) => api.delete(`/cards/${id}`),
  addMember: (cardId, data) => api.post(`/cards/${cardId}/members`, data),
  removeMember: (cardId, userId) => api.delete(`/cards/${cardId}/members/${userId}`),
  addComment: (cardId, data) => api.post(`/cards/${cardId}/comments`, data),
  deleteComment: (cardId, commentId) => api.delete(`/cards/${cardId}/comments/${commentId}`),
  addLabel: (cardId, data) => api.post(`/cards/${cardId}/labels`, data),
  removeLabel: (cardId, labelId) => api.delete(`/cards/${cardId}/labels/${labelId}`),
};

// Users API
export const usersAPI = {
  search: (query) => api.get(`/users/search?q=${query}`),
  getNotifications: () => api.get('/users/notifications'),
  markNotificationRead: (id) => api.put(`/users/notifications/${id}/read`),
  markAllNotificationsRead: () => api.put('/users/notifications/read-all'),
};

export default api;
