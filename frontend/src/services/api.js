import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Tự động thêm Bearer Token vào header nếu người dùng đã đăng nhập
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('gamestore_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export const gameApi = {
  getGames: (params) => api.get('/games', { params }).then((res) => res.data),
  getFilters: () => api.get('/games/filters').then((res) => res.data),
  getGameDetail: (id) => api.get(`/games/${id}`).then((res) => res.data),
  checkout: (items) => api.post('/games/checkout', { items }).then((res) => res.data),
  resetPurchases: (gameIds) => api.post('/games/reset-purchases', { gameIds }).then((res) => res.data),
  getSimilarGames: (id, limit = 8) => api.get(`/games/similar/${id}`, { params: { limit } }).then((res) => res.data),
};

export const adminApi = {
  getDashboard: () => api.get('/admin/dashboard').then((res) => res.data),

  // Games
  getGames: (params) => api.get('/admin/games', { params }).then((res) => res.data),
  createGame: (data) => api.post('/admin/games', data).then((res) => res.data),
  updateGame: (id, data) => api.put(`/admin/games/${id}`, data).then((res) => res.data),
  deleteGame: (id) => api.delete(`/admin/games/${id}`).then((res) => res.data),

  // Categories & Tags
  getCategories: (params) => api.get('/admin/categories', { params }).then((res) => res.data),
  syncCategories: () => api.post('/admin/categories/sync').then((res) => res.data),
  createCategory: (data) => api.post('/admin/categories', data).then((res) => res.data),
  updateCategory: (id, data) => api.put(`/admin/categories/${id}`, data).then((res) => res.data),
  deleteCategory: (id) => api.delete(`/admin/categories/${id}`).then((res) => res.data),

  // Users & Admins
  getUsers: (params) => api.get('/admin/users', { params }).then((res) => res.data),
  createUser: (data) => api.post('/admin/users', data).then((res) => res.data),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data).then((res) => res.data),
  toggleUserStatus: (id, isActive) => api.patch(`/admin/users/${id}/status`, { isActive }).then((res) => res.data),
  updateUserRole: (id, role) => api.patch(`/admin/users/${id}/role`, { role }).then((res) => res.data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`).then((res) => res.data),
};

export default api;
