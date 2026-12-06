
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add authentication token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Handle API errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

// Authentication APIs
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  demoLogin: () => api.post('/auth/demo-login'),
  register: (userData) => api.post('/auth/register', userData),
  getCurrentUser: () => api.get('/auth/me'),
};

// Conversation APIs
export const conversationAPI = {
  create: (data) => api.post('/conversations', data),

  bulkUpload: (conversations) =>
    api.post('/conversations/bulk', { conversations }),

  getAll: (params = {}) => {
    const cleanParams = {};

    Object.entries(params).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        cleanParams[key] = value;
      }
    });

    return api.get('/conversations', {
      params: cleanParams,
    });
  },

  getById: (id) => api.get(`/conversations/${id}`),

  getViolations: (id) =>
    api.get(`/conversations/${id}/violations`),

  getInvariants: (id) =>
    api.get(`/conversations/${id}/invariants`),

  reprocess: (id) =>
    api.post(`/conversations/${id}/reprocess`),
};

// Audit APIs
export const auditAPI = {
  getAll: (params) => api.get('/audits', { params }),

  getByConversation: (conversationId) =>
    api.get(`/audits/conversation/${conversationId}`),

  getDetailed: (conversationId) =>
    api.get(`/audits/conversation/${conversationId}/detailed`),

  export: (conversationId, format = 'json') =>
    api.get(`/audits/conversation/${conversationId}/export`, {
      params: { format },
    }),

  search: (query, params) =>
    api.get('/audits/search', {
      params: { query, ...params },
    }),
};

// Analytics APIs
export const analyticsAPI = {
  getDashboard: (params) =>
    api.get('/analytics/dashboard', { params }),

  getViolationTrends: (days) =>
    api.get('/analytics/violations/trends', {
      params: { days },
    }),

  getViolationDistribution: () =>
    api.get('/analytics/violations/distribution'),

  getRiskTrends: (days) =>
    api.get('/analytics/risk/trends', {
      params: { days },
    }),

  getAgentPerformance: () =>
    api.get('/analytics/agents/performance'),

  getRecentAudits: (limit) =>
    api.get('/analytics/audits/recent', {
      params: { limit },
    }),
};

export default api;
