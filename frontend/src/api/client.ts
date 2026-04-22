// Axios API client
// Change BASE_URL to your backend IP when running on a physical Android device

import axios from 'axios';

// ⚠️  IMPORTANT: Change this based on your setup:
// Android emulator: 'http://10.0.2.2:3000'
// Physical Android device: 'http://YOUR_LOCAL_IP:3000' (e.g. http://192.168.1.5:3000)
// iOS simulator: 'http://localhost:3000'
const BASE_URL = 'http://192.168.1.7:3000';

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor — logs every outgoing request
apiClient.interceptors.request.use((config) => {
  console.log(`🌐 API → ${config.method?.toUpperCase()} ${config.url}`);
  return config;
});

// Response interceptor — logs every response or error
apiClient.interceptors.response.use(
  (response) => {
    console.log(`✅ API ← ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    const status = error.response?.status ?? 'NET_ERR';
    const msg = error.response?.data?.error?.message ?? error.message;
    console.error(`❌ API ← ${status}: ${msg}`);
    return Promise.reject(error);
  }
);

// ─── Typed API helpers ────────────────────────────────────────────────────────

export const api = {
  // Users
  getUsers: () =>
    apiClient.get('/users'),

  // Entries
  getEntriesByDate: (date: string) =>
    apiClient.get(`/entries?date=${date}`),

  getCalendarData: (month: string) =>
    apiClient.get(`/entries/calendar?month=${month}`),

  createEntry: (data: { date: string; userId: number; hours: number; remark: string }) =>
    apiClient.post('/entries', data),

  updateEntry: (id: number, data: { hours?: number; remark?: string }) =>
    apiClient.put(`/entries/${id}`, data),

  // Tasks
  createTask: (data: { entryId: number; title: string }) =>
    apiClient.post('/tasks', data),

  updateTask: (id: number, data: { title?: string; status?: string }) =>
    apiClient.put(`/tasks/${id}`, data),

  deleteTask: (id: number) =>
    apiClient.delete(`/tasks/${id}`),
};
