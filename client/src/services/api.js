import axios from 'axios';

const API_URL = 'http://localhost:5005/api';

const api = axios.create({
  baseURL: API_URL,
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
};

export const userAPI = {
  getUsers: () => api.get('/users'),
  getUser: (id) => api.get(`/users/${id}`),
};

export const messageAPI = {
  getMessages: (userId) => api.get(`/messages/${userId}`),
  markAsRead: (userId) => api.put(`/messages/read/${userId}`),
  getUnreadCounts: () => api.get('/messages/unread/counts'),
  editMessage: (messageId, message) => api.put(`/messages/edit/${messageId}`, { message }),
  deleteMessage: (messageId) => api.delete(`/messages/delete/${messageId}`),
  deleteForEveryone: (messageId) => api.delete(`/messages/delete-everyone/${messageId}`),
};

export default api;
